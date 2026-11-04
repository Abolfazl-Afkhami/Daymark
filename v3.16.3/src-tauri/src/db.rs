use std::fs;
use std::path::PathBuf;
use std::sync::Mutex;
use rusqlite::{Connection, TransactionBehavior};
use tauri::{AppHandle, Manager};

pub struct AppDb(pub Mutex<Option<Connection>>);

pub fn init_db(app: &AppHandle) -> Result<Connection, Box<dyn std::error::Error>> {
    let app_dir = app.path().app_data_dir()
        .unwrap_or_else(|_| PathBuf::from("."));

    if !app_dir.exists() {
        fs::create_dir_all(&app_dir)?;
    }

    let db_path = app_dir.join("daymark.db");
    let mut conn = Connection::open(&db_path)?;

    apply_pragmas(&conn)?;
    run_migrations(&mut conn)?;

    Ok(conn)
}

pub fn apply_pragmas(conn: &Connection) -> Result<(), rusqlite::Error> {
    // PRAGMA journal_mode returns a row with the resulting mode, so query_row is used
    let _: Result<String, _> = conn.query_row("PRAGMA journal_mode = WAL;", [], |row| row.get(0));
    conn.busy_timeout(std::time::Duration::from_millis(5000))?;
    conn.execute_batch("
        PRAGMA synchronous = NORMAL;
        PRAGMA foreign_keys = ON;
    ")?;
    Ok(())
}

fn column_exists(conn: &Connection, table: &str, column: &str) -> Result<bool, rusqlite::Error> {
    let sql = format!("SELECT COUNT(*) FROM pragma_table_info('{}') WHERE name = '{}';", table, column);
    let count: i64 = conn.query_row(&sql, [], |row| row.get(0))?;
    Ok(count > 0)
}

fn table_exists(conn: &Connection, table: &str) -> Result<bool, rusqlite::Error> {
    let sql = "SELECT COUNT(*) FROM sqlite_master WHERE type = 'table' AND name = ?1;";
    let count: i64 = conn.query_row(sql, [table], |row| row.get(0))?;
    Ok(count > 0)
}

pub fn run_migrations(conn: &mut Connection) -> Result<(), Box<dyn std::error::Error>> {
    let user_version: i64 = conn.query_row("PRAGMA user_version;", [], |row| row.get(0))?;

    let is_fresh = !table_exists(conn, "app_preferences")? && !table_exists(conn, "settings")?;

    if is_fresh {
        let schema_sql = include_str!("../../src/db/schema.sql");
        let seed_sql = include_str!("../../src/db/seed.sql");

        conn.execute_batch(schema_sql)?;
        conn.execute_batch(seed_sql)?;
    }

    if user_version < 3163 {
        let tx = conn.transaction_with_behavior(TransactionBehavior::Immediate)?;



        // 1. Rebuild app_preferences table if needed to support en, fa, ar, es and gregorian, persian, hijri
        let has_pref = table_exists(&tx, "app_preferences")?;
        if has_pref {
            tx.execute_batch("
                PRAGMA foreign_keys = OFF;
                CREATE TABLE IF NOT EXISTS app_preferences_v3163 (
                    id INTEGER PRIMARY KEY CHECK (id = 1),
                    ui_locale TEXT NOT NULL DEFAULT 'fa' CHECK (ui_locale IN ('en', 'fa', 'ar', 'es')),
                    calendar_system TEXT NOT NULL DEFAULT 'persian' CHECK (calendar_system IN ('gregorian', 'persian', 'hijri')),
                    numeral_system TEXT NOT NULL DEFAULT 'arabext' CHECK (numeral_system IN ('latn', 'arabext')),
                    time_zone TEXT NOT NULL DEFAULT 'Asia/Tehran',
                    week_start_day INTEGER NOT NULL DEFAULT 6 CHECK (week_start_day BETWEEN 0 AND 6),
                    day_rollover_hour INTEGER NOT NULL DEFAULT 4 CHECK (day_rollover_hour BETWEEN 0 AND 6),
                    theme TEXT NOT NULL DEFAULT 'system' CHECK (theme IN ('light', 'dark', 'sepia', 'oled', 'system')),
                    hijri_offset INTEGER NOT NULL DEFAULT 0,
                    reduced_motion INTEGER NOT NULL DEFAULT 0,
                    bring_to_front_on_break INTEGER NOT NULL DEFAULT 1,
                    updated_at TEXT NOT NULL DEFAULT (datetime('now'))
                );
            ")?;

            let cols_exist = column_exists(&tx, "app_preferences", "hijri_offset")?;
            if cols_exist {
                tx.execute_batch("
                    INSERT OR REPLACE INTO app_preferences_v3163 (
                        id, ui_locale, calendar_system, numeral_system, time_zone,
                        week_start_day, day_rollover_hour, theme, hijri_offset,
                        reduced_motion, bring_to_front_on_break, updated_at
                    )
                    SELECT
                        id,
                        CASE WHEN ui_locale IN ('en', 'fa', 'ar', 'es') THEN ui_locale ELSE 'fa' END,
                        CASE WHEN calendar_system IN ('gregorian', 'persian', 'hijri') THEN calendar_system ELSE 'persian' END,
                        numeral_system, time_zone, week_start_day, day_rollover_hour, theme,
                        hijri_offset, reduced_motion, bring_to_front_on_break, updated_at
                    FROM app_preferences;
                ")?;
            } else {
                tx.execute_batch("
                    INSERT OR REPLACE INTO app_preferences_v3163 (
                        id, ui_locale, calendar_system, numeral_system, time_zone,
                        week_start_day, day_rollover_hour, theme, hijri_offset,
                        reduced_motion, bring_to_front_on_break, updated_at
                    )
                    SELECT
                        id,
                        CASE WHEN ui_locale IN ('en', 'fa', 'ar', 'es') THEN ui_locale ELSE 'fa' END,
                        CASE WHEN calendar_system IN ('gregorian', 'persian', 'hijri') THEN calendar_system ELSE 'persian' END,
                        numeral_system, time_zone, week_start_day, day_rollover_hour, theme,
                        0, 0, 1, updated_at
                    FROM app_preferences;
                ")?;
            }

            tx.execute_batch("
                DROP TABLE app_preferences;
                ALTER TABLE app_preferences_v3163 RENAME TO app_preferences;
                PRAGMA foreign_keys = ON;
            ")?;
        }

        // 2. tasks columns: goal_id, scheduled_date
        if table_exists(&tx, "tasks")? {
            if !column_exists(&tx, "tasks", "goal_id")? {
                tx.execute("ALTER TABLE tasks ADD COLUMN goal_id TEXT REFERENCES goals(id) ON DELETE SET NULL;", [])?;
            }
            if !column_exists(&tx, "tasks", "scheduled_date")? {
                tx.execute("ALTER TABLE tasks ADD COLUMN scheduled_date TEXT;", [])?;
            }
        }

        // 3. study_sessions columns: mode, break_seconds, resume_note
        if table_exists(&tx, "study_sessions")? {
            if !column_exists(&tx, "study_sessions", "mode")? {
                tx.execute("ALTER TABLE study_sessions ADD COLUMN mode TEXT NOT NULL DEFAULT 'stopwatch';", [])?;
            }
            if !column_exists(&tx, "study_sessions", "break_seconds")? {
                tx.execute("ALTER TABLE study_sessions ADD COLUMN break_seconds INTEGER NOT NULL DEFAULT 0;", [])?;
            }
            if !column_exists(&tx, "study_sessions", "resume_note")? {
                tx.execute("ALTER TABLE study_sessions ADD COLUMN resume_note TEXT;", [])?;
            }
        }

        // 4. mock_exams columns: ceiling_taraz, normalized_taraz
        if table_exists(&tx, "mock_exams")? {
            if !column_exists(&tx, "mock_exams", "ceiling_taraz")? {
                tx.execute("ALTER TABLE mock_exams ADD COLUMN ceiling_taraz INTEGER;", [])?;
            }
            if !column_exists(&tx, "mock_exams", "normalized_taraz")? {
                tx.execute("ALTER TABLE mock_exams ADD COLUMN normalized_taraz REAL;", [])?;
            }
        }

        // 5. exam_institutes table
        tx.execute_batch("
            CREATE TABLE IF NOT EXISTS exam_institutes (
                id TEXT PRIMARY KEY,
                name_key TEXT,
                custom_name TEXT,
                ceiling_taraz INTEGER NOT NULL,
                is_system INTEGER NOT NULL DEFAULT 1
            );

            INSERT OR IGNORE INTO exam_institutes (id, name_key, custom_name, ceiling_taraz, is_system) VALUES
            ('ghalamchi', 'institute.ghalamchi', NULL, 8283, 1),
            ('maze', 'institute.maze', NULL, 13400, 1),
            ('classino', 'institute.classino', NULL, 10000, 1),
            ('kheilisabz', 'institute.kheilisabz', NULL, 10000, 1),
            ('gaj', 'institute.gaj', NULL, 10000, 1),
            ('gozine2', 'institute.gozine2', NULL, 10000, 1),
            ('sanjesh', 'institute.sanjesh', NULL, 10000, 1);
        ")?;

        tx.execute("PRAGMA user_version = 3163;", [])?;
        tx.commit()?;
    }

    Ok(())
}

#[cfg(test)]
mod tests {
    use super::*;
    use rusqlite::Connection;

    #[test]
    fn test_migrations() {
        let mut conn = Connection::open_in_memory().unwrap();
        apply_pragmas(&conn).unwrap();
        run_migrations(&mut conn).unwrap();
    }
}

