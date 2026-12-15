use crate::backup::query_table_as_objects;
use crate::db::{ALL_TABLES, AppDb};
use rusqlite::Connection;
use rust_xlsxwriter::{Color, Format, Workbook};
use serde_json::Value;
use std::fs;
use tauri::State;

pub fn build_csv_bundle(conn: &Connection) -> Result<String, String> {
    // UTF-8 BOM for proper Persian/Arabic display in Microsoft Excel
    let mut csv = String::from("\u{FEFF}");

    for &table in ALL_TABLES {
        let (cols, rows) = query_table_as_objects(conn, table)?;
        csv.push_str(&format!("=== TABLE: {} ===\n", table));

        if !cols.is_empty() {
            let header_line = cols
                .iter()
                .map(|c| format!("\"{}\"", c.replace('"', "\"\"")))
                .collect::<Vec<_>>()
                .join(",");
            csv.push_str(&header_line);
            csv.push('\n');

            for row in rows {
                let line = cols
                    .iter()
                    .map(|c| match row.get(c) {
                        None | Some(Value::Null) => String::new(),
                        Some(Value::String(s)) => format!("\"{}\"", s.replace('"', "\"\"")),
                        Some(other) => {
                            let s = other.to_string();
                            format!("\"{}\"", s.replace('"', "\"\""))
                        }
                    })
                    .collect::<Vec<_>>()
                    .join(",");
                csv.push_str(&line);
                csv.push('\n');
            }
        }
        csv.push('\n');
    }

    Ok(csv)
}

#[tauri::command]
pub fn export_csv_bundle(
    state: State<'_, AppDb>,
    target_path: String,
) -> Result<Value, String> {
    let guard = state.0.lock().map_err(|e| e.to_string())?;
    let conn = guard
        .as_ref()
        .ok_or_else(|| "Database connection is not available".to_string())?;

    let csv = build_csv_bundle(conn)?;
    fs::write(&target_path, csv.as_bytes()).map_err(|e| e.to_string())?;

    Ok(serde_json::json!({ "success": true, "path": target_path }))
}

#[tauri::command]
pub fn export_csv_string(state: State<'_, AppDb>) -> Result<Value, String> {
    let guard = state.0.lock().map_err(|e| e.to_string())?;
    let conn = guard
        .as_ref()
        .ok_or_else(|| "Database connection is not available".to_string())?;

    let csv = build_csv_bundle(conn)?;
    Ok(serde_json::json!({ "success": true, "content": csv }))
}

#[tauri::command]
pub fn export_excel_workbook(
    state: State<'_, AppDb>,
    target_path: String,
) -> Result<Value, String> {
    let guard = state.0.lock().map_err(|e| e.to_string())?;
    let conn = guard
        .as_ref()
        .ok_or_else(|| "Database connection is not available".to_string())?;

    let mut workbook = Workbook::new();
    let header_format = Format::new()
        .set_bold()
        .set_background_color(Color::RGB(0x1E293B))
        .set_font_color(Color::White);

    for &table in ALL_TABLES {
        let (cols, rows) = query_table_as_objects(conn, table)?;
        let sheet_name = &table[..table.len().min(31)];
        let worksheet = workbook
            .add_worksheet()
            .set_name(sheet_name)
            .map_err(|e| e.to_string())?;

        worksheet.set_freeze_panes(1, 0).map_err(|e| e.to_string())?;

        for (col_idx, header) in cols.iter().enumerate() {
            worksheet
                .write_string_with_format(0, col_idx as u16, header, &header_format)
                .map_err(|e| e.to_string())?;
        }

        for (row_idx, row_obj) in rows.iter().enumerate() {
            let row_num = (row_idx + 1) as u32;
            for (col_idx, col_name) in cols.iter().enumerate() {
                let col_num = col_idx as u16;
                match row_obj.get(col_name) {
                    None | Some(Value::Null) => {}
                    Some(Value::Bool(b)) => {
                        worksheet
                            .write_boolean(row_num, col_num, *b)
                            .map_err(|e| e.to_string())?;
                    }
                    Some(Value::Number(n)) => {
                        if let Some(f) = n.as_f64() {
                            worksheet
                                .write_number(row_num, col_num, f)
                                .map_err(|e| e.to_string())?;
                        } else {
                            worksheet
                                .write_string(row_num, col_num, &n.to_string())
                                .map_err(|e| e.to_string())?;
                        }
                    }
                    Some(Value::String(s)) => {
                        worksheet
                            .write_string(row_num, col_num, s)
                            .map_err(|e| e.to_string())?;
                    }
                    Some(other) => {
                        worksheet
                            .write_string(row_num, col_num, &other.to_string())
                            .map_err(|e| e.to_string())?;
                    }
                }
            }
        }

        worksheet.autofit();
    }

    workbook.save(&target_path).map_err(|e| e.to_string())?;
    Ok(serde_json::json!({ "success": true, "path": target_path }))
}

#[cfg(test)]
mod tests {
    use super::*;
    use crate::db::{apply_pragmas, run_migrations};

    #[test]
    fn test_csv_bundle_has_utf8_bom_and_real_column_names() {
        let mut conn = Connection::open_in_memory().unwrap();
        apply_pragmas(&conn).unwrap();
        run_migrations(&mut conn, None).unwrap();

        let csv = build_csv_bundle(&conn).unwrap();
        assert!(csv.starts_with('\u{FEFF}'));
        assert!(csv.contains("\"ui_locale\""));
        assert!(csv.contains("\"onboarding_completed\""));
        assert!(!csv.contains("\"0\",\"1\",\"2\""));
    }
}
