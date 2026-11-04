mod db;

use db::{apply_pragmas, run_migrations, AppDb};
use rusqlite::{params_from_iter, Connection, OpenFlags, TransactionBehavior};
use rust_xlsxwriter::Workbook;
use serde::Deserialize;
use std::fs;
use std::path::PathBuf;
use tauri::{AppHandle, Manager, State};

#[derive(Debug, Deserialize)]
pub struct BatchStatement {
    pub sql: String,
    pub params: Option<Vec<serde_json::Value>>,
}

#[derive(Debug, Deserialize)]
pub struct SheetData {
    pub sheet_name: String,
    pub headers: Vec<String>,
    pub rows: Vec<Vec<serde_json::Value>>,
}

fn json_to_sqlite(val: &serde_json::Value) -> rusqlite::types::Value {
    match val {
        serde_json::Value::Null => rusqlite::types::Value::Null,
        serde_json::Value::Bool(b) => rusqlite::types::Value::Integer(if *b { 1 } else { 0 }),
        serde_json::Value::Number(n) => {
            if let Some(i) = n.as_i64() {
                rusqlite::types::Value::Integer(i)
            } else if let Some(f) = n.as_f64() {
                rusqlite::types::Value::Real(f)
            } else {
                rusqlite::types::Value::Text(n.to_string())
            }
        }
        serde_json::Value::String(s) => rusqlite::types::Value::Text(s.clone()),
        _ => rusqlite::types::Value::Text(val.to_string()),
    }
}

fn row_to_json(row: &rusqlite::Row, col_count: usize) -> rusqlite::Result<Vec<serde_json::Value>> {
    let mut cols = Vec::with_capacity(col_count);
    for i in 0..col_count {
        let val_ref = row.get_ref(i)?;
        let j_val = match val_ref {
            rusqlite::types::ValueRef::Null => serde_json::Value::Null,
            rusqlite::types::ValueRef::Integer(i) => serde_json::Value::Number(i.into()),
            rusqlite::types::ValueRef::Real(r) => {
                if let Some(num) = serde_json::Number::from_f64(r) {
                    serde_json::Value::Number(num)
                } else {
                    serde_json::Value::Null
                }
            }
            rusqlite::types::ValueRef::Text(t) => {
                serde_json::Value::String(String::from_utf8_lossy(t).into_owned())
            }
            rusqlite::types::ValueRef::Blob(b) => {
                if let Ok(s) = std::str::from_utf8(b) {
                    serde_json::Value::String(s.to_string())
                } else {
                    serde_json::Value::Array(
                        b.iter().map(|&byte| serde_json::Value::Number(byte.into())).collect(),
                    )
                }
            }
        };
        cols.push(j_val);
    }
    Ok(cols)
}

#[tauri::command]
fn db_query(
    state: State<'_, AppDb>,
    sql: String,
    params: Option<Vec<serde_json::Value>>,
    method: String,
) -> Result<serde_json::Value, String> {
    let guard = state.0.lock().map_err(|e| e.to_string())?;
    let conn = guard.as_ref().ok_or_else(|| "Database connection is not available".to_string())?;

    let p_list = params.unwrap_or_default();
    let sql_params: Vec<rusqlite::types::Value> = p_list.iter().map(json_to_sqlite).collect();

    match method.as_str() {
        "run" => {
            let mut stmt = conn.prepare(&sql).map_err(|e| e.to_string())?;
            stmt.execute(params_from_iter(sql_params)).map_err(|e| e.to_string())?;
            Ok(serde_json::json!({ "rows": [] }))
        }
        "get" => {
            let mut stmt = conn.prepare(&sql).map_err(|e| e.to_string())?;
            let col_count = stmt.column_count();
            let mut rows = stmt.query(params_from_iter(sql_params)).map_err(|e| e.to_string())?;
            if let Some(row) = rows.next().map_err(|e| e.to_string())? {
                let json_row = row_to_json(row, col_count).map_err(|e| e.to_string())?;
                Ok(serde_json::json!({ "rows": json_row }))
            } else {
                Ok(serde_json::json!({ "rows": null }))
            }
        }
        "all" | "values" => {
            let mut stmt = conn.prepare(&sql).map_err(|e| e.to_string())?;
            let col_count = stmt.column_count();
            let mut rows = stmt.query(params_from_iter(sql_params)).map_err(|e| e.to_string())?;
            let mut result_rows = Vec::new();
            while let Some(row) = rows.next().map_err(|e| e.to_string())? {
                let json_row = row_to_json(row, col_count).map_err(|e| e.to_string())?;
                result_rows.push(json_row);
            }
            Ok(serde_json::json!({ "rows": result_rows }))
        }
        _ => Err(format!("Unsupported method: {}", method)),
    }
}

#[tauri::command]
fn db_batch(
    state: State<'_, AppDb>,
    statements: Vec<BatchStatement>,
) -> Result<serde_json::Value, String> {
    let mut guard = state.0.lock().map_err(|e| e.to_string())?;
    let conn = guard.as_mut().ok_or_else(|| "Database connection is not available".to_string())?;

    let tx = conn.transaction_with_behavior(TransactionBehavior::Immediate).map_err(|e| e.to_string())?;
    for stmt_item in statements {
        let p_list = stmt_item.params.unwrap_or_default();
        let sql_params: Vec<rusqlite::types::Value> = p_list.iter().map(json_to_sqlite).collect();
        let mut prep = tx.prepare(&stmt_item.sql).map_err(|e| e.to_string())?;
        prep.execute(params_from_iter(sql_params)).map_err(|e| e.to_string())?;
    }
    tx.commit().map_err(|e| e.to_string())?;

    Ok(serde_json::json!({ "success": true }))
}

#[tauri::command]
fn backup_db_binary(
    state: State<'_, AppDb>,
    target_path: String,
) -> Result<serde_json::Value, String> {
    let guard = state.0.lock().map_err(|e| e.to_string())?;
    let conn = guard.as_ref().ok_or_else(|| "Database connection is not available".to_string())?;

    let path = PathBuf::from(&target_path);
    if path.exists() {
        let _ = fs::remove_file(&path);
    }

    let escaped_path = target_path.replace('\'', "''");
    conn.execute(&format!("VACUUM INTO '{}';", escaped_path), [])
        .map_err(|e| format!("VACUUM failed: {}", e))?;

    // Verify integrity
    let test_conn = Connection::open_with_flags(&path, OpenFlags::SQLITE_OPEN_READ_ONLY)
        .map_err(|e| format!("Failed to open backup for verification: {}", e))?;
    let integrity: String = test_conn
        .query_row("PRAGMA integrity_check;", [], |r| r.get(0))
        .map_err(|e| format!("Integrity check failed: {}", e))?;

    if integrity.to_lowercase() != "ok" {
        let _ = fs::remove_file(&path);
        return Err(format!("Corrupt backup detected: {}", integrity));
    }

    Ok(serde_json::json!({ "success": true, "path": target_path }))
}

#[tauri::command]
fn restore_db_binary(
    app: AppHandle,
    state: State<'_, AppDb>,
    source_path: String,
) -> Result<serde_json::Value, String> {
    let src = PathBuf::from(&source_path);
    if !src.exists() {
        return Err("Source backup file does not exist".to_string());
    }

    // Verify integrity of source file first
    let test_conn = Connection::open_with_flags(&src, OpenFlags::SQLITE_OPEN_READ_ONLY)
        .map_err(|e| format!("Failed to open restore source file: {}", e))?;
    let integrity: String = test_conn
        .query_row("PRAGMA integrity_check;", [], |r| r.get(0))
        .map_err(|e| format!("Source file integrity check failed: {}", e))?;
    if integrity.to_lowercase() != "ok" {
        return Err(format!("Corrupted source file: {}", integrity));
    }
    drop(test_conn);

    let app_dir = app.path().app_data_dir()
        .unwrap_or_else(|_| PathBuf::from("."));
    let active_db_path = app_dir.join("daymark.db");
    let backup_temp_path = app_dir.join("daymark.db.bak");

    let mut guard = state.0.lock().map_err(|e| e.to_string())?;

    // Close active connection by dropping it
    *guard = None;

    if active_db_path.exists() {
        let _ = fs::copy(&active_db_path, &backup_temp_path);
        let _ = fs::remove_file(&active_db_path);
    }
    let wal_path = app_dir.join("daymark.db-wal");
    let shm_path = app_dir.join("daymark.db-shm");
    let _ = fs::remove_file(&wal_path);
    let _ = fs::remove_file(&shm_path);

    let copy_res = fs::copy(&src, &active_db_path);
    if let Err(e) = copy_res {
        // Rollback
        if backup_temp_path.exists() {
            let _ = fs::copy(&backup_temp_path, &active_db_path);
        }
        if let Ok(mut restored_conn) = Connection::open(&active_db_path) {
            let _ = apply_pragmas(&restored_conn);
            let _ = run_migrations(&mut restored_conn);
            *guard = Some(restored_conn);
        }
        return Err(format!("Failed to copy restore file: {}", e));
    }

    // Open connection to newly restored database and run migrations
    match Connection::open(&active_db_path) {
        Ok(mut new_conn) => {
            if let Err(e) = apply_pragmas(&new_conn) {
                return Err(format!("Failed to apply pragmas to restored db: {}", e));
            }
            if let Err(e) = run_migrations(&mut new_conn) {
                return Err(format!("Failed to migrate restored db: {}", e));
            }
            *guard = Some(new_conn);
            let _ = fs::remove_file(&backup_temp_path);
            Ok(serde_json::json!({ "success": true }))
        }
        Err(e) => {
            if backup_temp_path.exists() {
                let _ = fs::copy(&backup_temp_path, &active_db_path);
                if let Ok(mut rolled_back) = Connection::open(&active_db_path) {
                    let _ = apply_pragmas(&rolled_back);
                    let _ = run_migrations(&mut rolled_back);
                    *guard = Some(rolled_back);
                }
            }
            Err(format!("Failed to open restored database: {}", e))
        }
    }
}

#[tauri::command]
fn export_excel_file(
    target_path: String,
    sheets_data: Vec<SheetData>,
) -> Result<serde_json::Value, String> {
    let mut workbook = Workbook::new();

    for sheet in sheets_data {
        let worksheet = workbook
            .add_worksheet()
            .set_name(&sheet.sheet_name)
            .map_err(|e| e.to_string())?;

        // Write headers
        for (col_idx, header) in sheet.headers.iter().enumerate() {
            worksheet
                .write_string(0, col_idx as u16, header)
                .map_err(|e| e.to_string())?;
        }

        // Write rows
        for (row_idx, row_values) in sheet.rows.iter().enumerate() {
            let row_num = (row_idx + 1) as u32;
            for (col_idx, val) in row_values.iter().enumerate() {
                let col_num = col_idx as u16;
                match val {
                    serde_json::Value::Null => {}
                    serde_json::Value::Bool(b) => {
                        worksheet.write_boolean(row_num, col_num, *b).map_err(|e| e.to_string())?;
                    }
                    serde_json::Value::Number(n) => {
                        if let Some(f) = n.as_f64() {
                            worksheet.write_number(row_num, col_num, f).map_err(|e| e.to_string())?;
                        } else {
                            worksheet.write_string(row_num, col_num, &n.to_string()).map_err(|e| e.to_string())?;
                        }
                    }
                    serde_json::Value::String(s) => {
                        worksheet.write_string(row_num, col_num, s).map_err(|e| e.to_string())?;
                    }
                    _ => {
                        worksheet.write_string(row_num, col_num, &val.to_string()).map_err(|e| e.to_string())?;
                    }
                }
            }
        }
    }

    workbook.save(&target_path).map_err(|e| e.to_string())?;

    Ok(serde_json::json!({ "success": true, "path": target_path }))
}

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    tauri::Builder::default()
        .plugin(tauri_plugin_opener::init())
        .plugin(tauri_plugin_dialog::init())
        .plugin(tauri_plugin_fs::init())
        .setup(|app| {
            let conn = db::init_db(app.handle())?;
            app.manage(AppDb(std::sync::Mutex::new(Some(conn))));
            Ok(())
        })
        .invoke_handler(tauri::generate_handler![
            db_query,
            db_batch,
            backup_db_binary,
            restore_db_binary,
            export_excel_file
        ])
        .run(tauri::generate_context!())
        .expect("error while running tauri application");
}
