use crate::db::{
    apply_pragmas, get_table_columns, rebuild_notes_fts, run_migrations, table_exists, ALL_TABLES,
    AppDb,
};
use rusqlite::{params_from_iter, Connection, OpenFlags, TransactionBehavior};
use serde_json::{Map, Value};
use sha2::{Digest, Sha256};
use std::collections::HashSet;
use std::fs;
use std::path::PathBuf;
use tauri::{AppHandle, Manager, State};

pub fn json_to_sqlite(val: &Value) -> rusqlite::types::Value {
    match val {
        Value::Null => rusqlite::types::Value::Null,
        Value::Bool(b) => rusqlite::types::Value::Integer(if *b { 1 } else { 0 }),
        Value::Number(n) => {
            if let Some(i) = n.as_i64() {
                rusqlite::types::Value::Integer(i)
            } else if let Some(f) = n.as_f64() {
                rusqlite::types::Value::Real(f)
            } else {
                rusqlite::types::Value::Text(n.to_string())
            }
        }
        Value::String(s) => rusqlite::types::Value::Text(s.clone()),
        _ => rusqlite::types::Value::Text(val.to_string()),
    }
}

pub fn sqlite_ref_to_json(val_ref: rusqlite::types::ValueRef<'_>) -> Value {
    match val_ref {
        rusqlite::types::ValueRef::Null => Value::Null,
        rusqlite::types::ValueRef::Integer(i) => Value::Number(i.into()),
        rusqlite::types::ValueRef::Real(r) => serde_json::Number::from_f64(r)
            .map(Value::Number)
            .unwrap_or(Value::Null),
        rusqlite::types::ValueRef::Text(t) => {
            Value::String(String::from_utf8_lossy(t).into_owned())
        }
        rusqlite::types::ValueRef::Blob(b) => {
            if let Ok(s) = std::str::from_utf8(b) {
                Value::String(s.to_string())
            } else {
                Value::Array(b.iter().map(|&byte| Value::Number(byte.into())).collect())
            }
        }
    }
}

pub fn query_table_as_objects(
    conn: &Connection,
    table: &str,
) -> Result<(Vec<String>, Vec<Map<String, Value>>), String> {
    if !ALL_TABLES.contains(&table) {
        return Err(format!("Unsupported table: {}", table));
    }
    if !table_exists(conn, table).map_err(|e| e.to_string())? {
        return Ok((Vec::new(), Vec::new()));
    }

    let mut stmt = conn
        .prepare(&format!("SELECT * FROM {};", table))
        .map_err(|e| e.to_string())?;
    let col_names: Vec<String> = stmt.column_names().iter().map(|s| s.to_string()).collect();
    let col_count = col_names.len();

    let mut rows = stmt.query([]).map_err(|e| e.to_string())?;
    let mut objects = Vec::new();
    while let Some(row) = rows.next().map_err(|e| e.to_string())? {
        let mut obj = Map::with_capacity(col_count);
        for (i, col_name) in col_names.iter().enumerate() {
            let val_ref = row.get_ref(i).map_err(|e| e.to_string())?;
            obj.insert(col_name.clone(), sqlite_ref_to_json(val_ref));
        }
        objects.push(obj);
    }

    Ok((col_names, objects))
}

pub fn sha256_hex(bytes: &[u8]) -> String {
    let mut hasher = Sha256::new();
    hasher.update(bytes);
    let digest = hasher.finalize();
    digest.iter().map(|b| format!("{:02x}", b)).collect()
}

pub fn export_json_to_string(conn: &Connection) -> Result<(String, String), String> {
    let mut tables_obj = Map::new();
    for &table in ALL_TABLES {
        let (_cols, rows) = query_table_as_objects(conn, table)?;
        tables_obj.insert(
            table.to_string(),
            Value::Array(rows.into_iter().map(Value::Object).collect()),
        );
    }

    let tables_val = Value::Object(tables_obj);
    let canonical_tables = serde_json::to_string(&tables_val).map_err(|e| e.to_string())?;
    let checksum = sha256_hex(canonical_tables.as_bytes());

    let exported_at: String = conn
        .query_row(
            "SELECT strftime('%Y-%m-%dT%H:%M:%SZ', 'now');",
            [],
            |r| r.get(0),
        )
        .unwrap_or_else(|_| "1970-01-01T00:00:00Z".to_string());

    let payload = serde_json::json!({
        "appVersion": "4.1.0",
        "backupFormatVersion": "2.0.0",
        "exportedAtUtc": exported_at,
        "checksumSha256": checksum,
        "tables": tables_val,
    });

    let serialized = serde_json::to_string_pretty(&payload).map_err(|e| e.to_string())?;
    Ok((serialized, checksum))
}

pub fn restore_json_from_str(conn: &mut Connection, json_text: &str) -> Result<(), String> {
    let raw: Value = serde_json::from_str(json_text).map_err(|e| format!("Invalid JSON: {}", e))?;

    // Verify SHA-256 integrity if checksum field is present
    if let Some(expected_hash) = raw.get("checksumSha256").and_then(|v| v.as_str()) {
        if let Some(tables_val) = raw.get("tables") {
            let canonical = serde_json::to_string(tables_val).map_err(|e| e.to_string())?;
            let actual_hash = sha256_hex(canonical.as_bytes());
            if !expected_hash.eq_ignore_ascii_case(&actual_hash) {
                return Err("ERR_BACKUP_INTEGRITY".to_string());
            }
        }
    }

    // Resolve tables map supporting both v2 (`tables: { ... }`) and legacy v1 camelCase root keys
    let tables_map: Map<String, Value> = if let Some(t) = raw.get("tables").and_then(|v| v.as_object()) {
        t.clone()
    } else {
        let mut fallback = Map::new();
        let mappings = [
            ("app_preferences", "preferences"),
            ("categories", "categories"),
            ("habits", "habits"),
            ("habit_schedule_versions", "habitScheduleVersions"),
            ("habit_pause_periods", "habitPausePeriods"),
            ("habit_logs", "habitLogs"),
            ("goals", "goals"),
            ("projects", "projects"),
            ("tasks", "tasks"),
            ("study_sessions", "studySessions"),
            ("study_reviews", "studyReviews"),
            ("practice_logs", "practiceLogs"),
            ("knowledge_notes", "knowledgeNotes"),
            ("mock_exams", "mockExams"),
            ("mock_exam_subjects", "mockExamSubjects"),
            ("exam_institutes", "examInstitutes"),
        ];
        for (snake, camel) in mappings {
            if let Some(val) = raw.get(camel) {
                fallback.insert(snake.to_string(), val.clone());
            }
        }
        fallback
    };

    if tables_map.is_empty() {
        return Err("ERR_INVALID_INPUT".to_string());
    }

    // Pre-fetch valid schema columns per table to guard against legacy extra columns & SQL injection
    let mut allowed_columns_by_table = std::collections::HashMap::<String, HashSet<String>>::new();
    for &table in ALL_TABLES {
        let cols = get_table_columns(conn, table).map_err(|e| e.to_string())?;
        allowed_columns_by_table.insert(table.to_string(), cols.into_iter().collect());
    }

    conn.execute("PRAGMA foreign_keys = OFF;", [])
        .map_err(|e| e.to_string())?;

    let restore_res: Result<(), String> = (|| {
        let tx = conn
            .transaction_with_behavior(TransactionBehavior::Immediate)
            .map_err(|e| e.to_string())?;

        // Clear all tables in reverse FK order
        for &table in ALL_TABLES.iter().rev() {
            if table_exists(&tx, table).map_err(|e| e.to_string())? {
                tx.execute(&format!("DELETE FROM {};", table), [])
                    .map_err(|e| e.to_string())?;
            }
        }

        for &table in ALL_TABLES {
            let Some(rows_val) = tables_map.get(table).and_then(|v| v.as_array()) else {
                continue;
            };
            let Some(allowed_cols) = allowed_columns_by_table.get(table) else {
                continue;
            };

            for row_val in rows_val {
                let Some(row_obj) = row_val.as_object() else {
                    continue;
                };

                let mut cols: Vec<&str> = Vec::new();
                let mut params: Vec<rusqlite::types::Value> = Vec::new();

                for (k, v) in row_obj {
                    if !allowed_cols.contains(k) {
                        // Silently strip legacy columns like knowledge_notes.tags_csv / updated_at
                        continue;
                    }
                    cols.push(k.as_str());
                    params.push(json_to_sqlite(v));
                }

                if cols.is_empty() {
                    continue;
                }

                let placeholders = vec!["?"; cols.len()].join(", ");
                let sql = format!(
                    "INSERT OR REPLACE INTO {} ({}) VALUES ({});",
                    table,
                    cols.join(", "),
                    placeholders
                );
                let mut stmt = tx.prepare(&sql).map_err(|e| e.to_string())?;
                stmt.execute(params_from_iter(params))
                    .map_err(|e| format!("Restore error on {}: {}", table, e))?;
            }
        }

        // Ensure default preferences & institutes exist even if restoring an older partial backup
        let pref_count: i64 = tx
            .query_row("SELECT COUNT(*) FROM app_preferences;", [], |r| r.get(0))
            .unwrap_or(0);
        if pref_count == 0 {
            tx.execute(
                "INSERT INTO app_preferences (id, updated_at) VALUES (1, datetime('now'));",
                [],
            )
            .map_err(|e| e.to_string())?;
        }

        let inst_count: i64 = tx
            .query_row("SELECT COUNT(*) FROM exam_institutes;", [], |r| r.get(0))
            .unwrap_or(0);
        if inst_count == 0 {
            tx.execute_batch(
                "
                INSERT OR IGNORE INTO exam_institutes (id, name_key, custom_name, ceiling_taraz, is_system) VALUES
                  ('ghalamchi', 'institute.ghalamchi', NULL, 8283, 1),
                  ('maze', 'institute.maze', NULL, 13400, 1),
                  ('classino', 'institute.classino', NULL, 10000, 1),
                  ('kheilisabz', 'institute.kheilisabz', NULL, 10000, 1),
                  ('gaj', 'institute.gaj', NULL, 10000, 1),
                  ('gozine2', 'institute.gozine2', NULL, 10000, 1),
                  ('sanjesh', 'institute.sanjesh', NULL, 10000, 1);
                ",
            )
            .map_err(|e| e.to_string())?;
        }

        rebuild_notes_fts(&tx).map_err(|e| e.to_string())?;
        tx.commit().map_err(|e| e.to_string())?;
        Ok(())
    })();

    let _ = conn.execute("PRAGMA foreign_keys = ON;", []);
    restore_res
}

#[tauri::command]
pub fn backup_db_binary(
    state: State<'_, AppDb>,
    target_path: String,
) -> Result<Value, String> {
    let guard = state.0.lock().map_err(|e| e.to_string())?;
    let conn = guard
        .as_ref()
        .ok_or_else(|| "Database connection is not available".to_string())?;

    let path = PathBuf::from(&target_path);
    if path.exists() {
        let _ = fs::remove_file(&path);
    }

    let escaped_path = target_path.replace('\'', "''");
    conn.execute(&format!("VACUUM INTO '{}';", escaped_path), [])
        .map_err(|e| format!("VACUUM failed: {}", e))?;

    let test_conn = Connection::open_with_flags(&path, OpenFlags::SQLITE_OPEN_READ_ONLY)
        .map_err(|e| format!("Failed to open backup for verification: {}", e))?;
    let integrity: String = test_conn
        .query_row("PRAGMA integrity_check;", [], |r| r.get(0))
        .map_err(|e| format!("Integrity check failed: {}", e))?;
    drop(test_conn);

    if integrity.to_lowercase() != "ok" {
        let _ = fs::remove_file(&path);
        return Err(format!("ERR_BACKUP_INTEGRITY: {}", integrity));
    }

    let bytes = fs::read(&path).map_err(|e| e.to_string())?;
    let digest = sha256_hex(&bytes);

    Ok(serde_json::json!({
        "success": true,
        "path": target_path,
        "checksumSha256": digest
    }))
}

#[tauri::command]
pub fn restore_db_binary(
    app: AppHandle,
    state: State<'_, AppDb>,
    source_path: String,
) -> Result<Value, String> {
    let src = PathBuf::from(&source_path);
    if !src.exists() {
        return Err("Source backup file does not exist".to_string());
    }

    let test_conn = Connection::open_with_flags(&src, OpenFlags::SQLITE_OPEN_READ_ONLY)
        .map_err(|e| format!("Failed to open restore source file: {}", e))?;
    let integrity: String = test_conn
        .query_row("PRAGMA integrity_check;", [], |r| r.get(0))
        .map_err(|e| format!("ERR_BACKUP_INTEGRITY: {}", e))?;
    if integrity.to_lowercase() != "ok" {
        return Err(format!("ERR_BACKUP_INTEGRITY: {}", integrity));
    }
    drop(test_conn);

    let app_dir = app.path().app_data_dir().unwrap_or_else(|_| PathBuf::from("."));
    let active_db_path = app_dir.join("daymark.db");
    let backup_temp_path = app_dir.join("daymark.db.restore.bak");

    let mut guard = state.0.lock().map_err(|e| e.to_string())?;
    *guard = None;

    if active_db_path.exists() {
        let _ = fs::copy(&active_db_path, &backup_temp_path);
        let _ = fs::remove_file(&active_db_path);
    }
    let _ = fs::remove_file(app_dir.join("daymark.db-wal"));
    let _ = fs::remove_file(app_dir.join("daymark.db-shm"));

    if let Err(e) = fs::copy(&src, &active_db_path) {
        if backup_temp_path.exists() {
            let _ = fs::copy(&backup_temp_path, &active_db_path);
        }
        if let Ok(mut restored_conn) = Connection::open(&active_db_path) {
            let _ = apply_pragmas(&restored_conn);
            let _ = run_migrations(&mut restored_conn, Some(&active_db_path));
            *guard = Some(restored_conn);
        }
        return Err(format!("ERR_RESTORE_FAILED: {}", e));
    }

    match Connection::open(&active_db_path) {
        Ok(mut new_conn) => {
            if let Err(e) = apply_pragmas(&new_conn)
                .map_err(|e| e.to_string())
                .and_then(|_| {
                    run_migrations(&mut new_conn, Some(&active_db_path)).map_err(|e| e.to_string())
                })
            {
                drop(new_conn);
                if backup_temp_path.exists() {
                    let _ = fs::copy(&backup_temp_path, &active_db_path);
                    if let Ok(rolled_back) = Connection::open(&active_db_path) {
                        let _ = apply_pragmas(&rolled_back);
                        *guard = Some(rolled_back);
                    }
                }
                return Err(format!("ERR_RESTORE_FAILED: {}", e));
            }
            *guard = Some(new_conn);
            let _ = fs::remove_file(&backup_temp_path);
            Ok(serde_json::json!({ "success": true }))
        }
        Err(e) => {
            if backup_temp_path.exists() {
                let _ = fs::copy(&backup_temp_path, &active_db_path);
                if let Ok(rolled_back) = Connection::open(&active_db_path) {
                    let _ = apply_pragmas(&rolled_back);
                    *guard = Some(rolled_back);
                }
            }
            Err(format!("ERR_RESTORE_FAILED: {}", e))
        }
    }
}

#[tauri::command]
pub fn export_json_snapshot(
    state: State<'_, AppDb>,
    target_path: String,
) -> Result<Value, String> {
    let guard = state.0.lock().map_err(|e| e.to_string())?;
    let conn = guard
        .as_ref()
        .ok_or_else(|| "Database connection is not available".to_string())?;

    let (serialized, checksum) = export_json_to_string(conn)?;
    fs::write(&target_path, serialized.as_bytes()).map_err(|e| e.to_string())?;

    Ok(serde_json::json!({
        "success": true,
        "path": target_path,
        "checksumSha256": checksum
    }))
}

#[tauri::command]
pub fn restore_json_snapshot(
    state: State<'_, AppDb>,
    source_path: String,
) -> Result<Value, String> {
    let text = fs::read_to_string(&source_path).map_err(|e| format!("ERR_RESTORE_FAILED: {}", e))?;
    let mut guard = state.0.lock().map_err(|e| e.to_string())?;
    let conn = guard
        .as_mut()
        .ok_or_else(|| "Database connection is not available".to_string())?;

    restore_json_from_str(conn, &text)?;
    Ok(serde_json::json!({ "success": true }))
}

#[tauri::command]
pub fn export_json_string(state: State<'_, AppDb>) -> Result<Value, String> {
    let guard = state.0.lock().map_err(|e| e.to_string())?;
    let conn = guard
        .as_ref()
        .ok_or_else(|| "Database connection is not available".to_string())?;

    let (serialized, checksum) = export_json_to_string(conn)?;
    Ok(serde_json::json!({
        "success": true,
        "content": serialized,
        "checksumSha256": checksum
    }))
}

#[tauri::command]
pub fn restore_json_string(
    state: State<'_, AppDb>,
    json_text: String,
) -> Result<Value, String> {
    let mut guard = state.0.lock().map_err(|e| e.to_string())?;
    let conn = guard
        .as_mut()
        .ok_or_else(|| "Database connection is not available".to_string())?;

    restore_json_from_str(conn, &json_text)?;
    Ok(serde_json::json!({ "success": true }))
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn test_json_named_export_checksum_and_roundtrip_restore() {
        let mut conn = Connection::open_in_memory().unwrap();
        apply_pragmas(&conn).unwrap();
        run_migrations(&mut conn, None).unwrap();

        conn.execute(
            "INSERT INTO knowledge_notes (id, title, content, language, tags, area_id, is_pinned, civil_date, created_at)
             VALUES ('n1', 'Euler Identity', 'e^{i*pi} + 1 = 0', 'math', '[\"math\"]', 'cat_academic', 1, '2026-04-01', '2026-04-01T10:00:00Z');",
            [],
        )
        .unwrap();

        let (json_str, checksum) = export_json_to_string(&conn).unwrap();
        assert_eq!(checksum.len(), 64);

        // Verify named column keys exist (not numeric indices 0, 1, 2!)
        let parsed: Value = serde_json::from_str(&json_str).unwrap();
        assert_eq!(parsed["appVersion"], "4.1.0");
        assert_eq!(parsed["tables"]["knowledge_notes"][0]["title"], "Euler Identity");
        assert_eq!(parsed["tables"]["app_preferences"][0]["ui_locale"], "fa");

        // Tamper checksum and verify rejection
        let tampered = json_str.replace(&checksum, &"0".repeat(64));
        let err = restore_json_from_str(&mut conn, &tampered).unwrap_err();
        assert_eq!(err, "ERR_BACKUP_INTEGRITY");

        // Restore into a fresh DB and verify exact data parity
        let mut conn2 = Connection::open_in_memory().unwrap();
        apply_pragmas(&conn2).unwrap();
        run_migrations(&mut conn2, None).unwrap();
        restore_json_from_str(&mut conn2, &json_str).unwrap();

        let title: String = conn2
            .query_row(
                "SELECT title FROM knowledge_notes WHERE id = 'n1';",
                [],
                |r| r.get(0),
            )
            .unwrap();
        assert_eq!(title, "Euler Identity");

        // Verify FTS5 index was rebuilt on restore
        let fts_hits: i64 = conn2
            .query_row(
                "SELECT COUNT(*) FROM knowledge_notes_fts WHERE knowledge_notes_fts MATCH 'Euler';",
                [],
                |r| r.get(0),
            )
            .unwrap();
        assert_eq!(fts_hits, 1);
    }
}
