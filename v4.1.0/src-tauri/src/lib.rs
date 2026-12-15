mod backup;
mod db;
mod export;
mod timer;
mod window_ctrl;

use backup::{
    backup_db_binary, export_json_snapshot, export_json_string, json_to_sqlite, restore_db_binary,
    restore_json_snapshot, restore_json_string, sqlite_ref_to_json,
};
use db::AppDb;
use export::{export_csv_bundle, export_csv_string, export_excel_workbook};
use rusqlite::{params_from_iter, TransactionBehavior};
use serde::Deserialize;
use serde_json::Value;
use tauri::{Manager, State};
use timer::{cancel_focus_alarm, schedule_focus_alarm, FocusAlarmState};
use window_ctrl::{
    bring_to_front_urgent, is_fullscreen, release_urgent_topmost, toggle_fullscreen,
};

#[derive(Debug, Deserialize)]
pub struct BatchStatement {
    pub sql: String,
    pub params: Option<Vec<Value>>,
}

fn row_to_json_array(row: &rusqlite::Row<'_>, col_count: usize) -> rusqlite::Result<Vec<Value>> {
    let mut cols = Vec::with_capacity(col_count);
    for i in 0..col_count {
        let val_ref = row.get_ref(i)?;
        cols.push(sqlite_ref_to_json(val_ref));
    }
    Ok(cols)
}

#[tauri::command]
fn db_query(
    state: State<'_, AppDb>,
    sql: String,
    params: Option<Vec<Value>>,
    method: String,
) -> Result<Value, String> {
    let guard = state.0.lock().map_err(|e| e.to_string())?;
    let conn = guard
        .as_ref()
        .ok_or_else(|| "Database connection is not available".to_string())?;

    let p_list = params.unwrap_or_default();
    let sql_params: Vec<rusqlite::types::Value> = p_list.iter().map(json_to_sqlite).collect();

    match method.as_str() {
        "run" => {
            let mut stmt = conn.prepare(&sql).map_err(|e| e.to_string())?;
            stmt.execute(params_from_iter(sql_params))
                .map_err(|e| e.to_string())?;
            Ok(serde_json::json!({ "rows": [] }))
        }
        "get" => {
            let mut stmt = conn.prepare(&sql).map_err(|e| e.to_string())?;
            let col_count = stmt.column_count();
            let mut rows = stmt
                .query(params_from_iter(sql_params))
                .map_err(|e| e.to_string())?;
            if let Some(row) = rows.next().map_err(|e| e.to_string())? {
                let json_row = row_to_json_array(row, col_count).map_err(|e| e.to_string())?;
                Ok(serde_json::json!({ "rows": json_row }))
            } else {
                Ok(serde_json::json!({ "rows": null }))
            }
        }
        "all" | "values" => {
            let mut stmt = conn.prepare(&sql).map_err(|e| e.to_string())?;
            let col_count = stmt.column_count();
            let mut rows = stmt
                .query(params_from_iter(sql_params))
                .map_err(|e| e.to_string())?;
            let mut result_rows = Vec::new();
            while let Some(row) = rows.next().map_err(|e| e.to_string())? {
                let json_row = row_to_json_array(row, col_count).map_err(|e| e.to_string())?;
                result_rows.push(json_row);
            }
            Ok(serde_json::json!({ "rows": result_rows }))
        }
        _ => Err(format!("Unsupported method: {}", method)),
    }
}

#[tauri::command]
fn db_batch(state: State<'_, AppDb>, statements: Vec<BatchStatement>) -> Result<Value, String> {
    let mut guard = state.0.lock().map_err(|e| e.to_string())?;
    let conn = guard
        .as_mut()
        .ok_or_else(|| "Database connection is not available".to_string())?;

    let tx = conn
        .transaction_with_behavior(TransactionBehavior::Immediate)
        .map_err(|e| e.to_string())?;
    for stmt_item in statements {
        let p_list = stmt_item.params.unwrap_or_default();
        let sql_params: Vec<rusqlite::types::Value> = p_list.iter().map(json_to_sqlite).collect();
        let mut prep = tx.prepare(&stmt_item.sql).map_err(|e| e.to_string())?;
        prep.execute(params_from_iter(sql_params))
            .map_err(|e| e.to_string())?;
    }
    tx.commit().map_err(|e| e.to_string())?;

    Ok(serde_json::json!({ "success": true }))
}

#[tauri::command]
fn search_notes_fts(state: State<'_, AppDb>, query: String) -> Result<Vec<String>, String> {
    let trimmed = query.trim();
    if trimmed.is_empty() {
        return Ok(Vec::new());
    }
    let guard = state.0.lock().map_err(|e| e.to_string())?;
    let conn = guard
        .as_ref()
        .ok_or_else(|| "Database connection is not available".to_string())?;

    // Quote each token with prefix wildcard so special chars (C++, :, -) never break FTS5 syntax
    let fts_query = trimmed
        .split_whitespace()
        .map(|tok| format!("\"{}\"*", tok.replace('"', "")))
        .collect::<Vec<_>>()
        .join(" AND ");

    let mut stmt = conn
        .prepare("SELECT note_id FROM knowledge_notes_fts WHERE knowledge_notes_fts MATCH ?1 ORDER BY rank LIMIT 100;")
        .map_err(|e| e.to_string())?;
    let rows = stmt
        .query_map([fts_query], |r| r.get::<_, String>(0))
        .map_err(|e| e.to_string())?;

    let mut ids = Vec::new();
    for id in rows {
        ids.push(id.map_err(|e| e.to_string())?);
    }
    Ok(ids)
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
            app.manage(FocusAlarmState::spawn(app.handle().clone()));
            Ok(())
        })
        .invoke_handler(tauri::generate_handler![
            db_query,
            db_batch,
            search_notes_fts,
            backup_db_binary,
            restore_db_binary,
            export_json_snapshot,
            restore_json_snapshot,
            export_json_string,
            restore_json_string,
            export_csv_bundle,
            export_csv_string,
            export_excel_workbook,
            toggle_fullscreen,
            is_fullscreen,
            bring_to_front_urgent,
            release_urgent_topmost,
            schedule_focus_alarm,
            cancel_focus_alarm
        ])
        .run(tauri::generate_context!())
        .expect("error while running tauri application");
}
