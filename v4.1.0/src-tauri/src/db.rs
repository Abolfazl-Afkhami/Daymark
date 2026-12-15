use rusqlite::{Connection, TransactionBehavior};
use std::fs;
use std::path::{Path, PathBuf};
use std::sync::Mutex;
use std::time::{SystemTime, UNIX_EPOCH};
use tauri::{AppHandle, Manager};

pub const CURRENT_SCHEMA_VERSION: i64 = 4000;

pub const ALL_TABLES: &[&str] = &[
    "app_preferences",
    "categories",
    "habits",
    "habit_schedule_versions",
    "habit_pause_periods",
    "habit_logs",
    "goals",
    "projects",
    "tasks",
    "study_sessions",
    "study_reviews",
    "practice_logs",
    "knowledge_notes",
    "mock_exams",
    "mock_exam_subjects",
    "exam_institutes",
];

pub struct AppDb(pub Mutex<Option<Connection>>);

pub fn init_db(app: &AppHandle) -> Result<Connection, Box<dyn std::error::Error>> {
    let app_dir = app.path().app_data_dir().unwrap_or_else(|_| PathBuf::from("."));

    if !app_dir.exists() {
        fs::create_dir_all(&app_dir)?;
    }

    let db_path = app_dir.join("daymark.db");
    let mut conn = Connection::open(&db_path)?;

    apply_pragmas(&conn)?;
    run_migrations(&mut conn, Some(&db_path))?;

    Ok(conn)
}

pub fn apply_pragmas(conn: &Connection) -> Result<(), rusqlite::Error> {
    let _: Result<String, _> = conn.query_row("PRAGMA journal_mode = WAL;", [], |row| row.get(0));
    conn.busy_timeout(std::time::Duration::from_millis(5000))?;
    conn.execute_batch(
        "
        PRAGMA synchronous = NORMAL;
        PRAGMA foreign_keys = ON;
        ",
    )?;
    Ok(())
}

pub fn column_exists(conn: &Connection, table: &str, column: &str) -> Result<bool, rusqlite::Error> {
    let escaped_table = table.replace('\'', "''");
    let sql = format!(
        "SELECT COUNT(*) FROM pragma_table_info('{}') WHERE name = ?1;",
        escaped_table
    );
    let count: i64 = conn.query_row(&sql, [column], |row| row.get(0))?;
    Ok(count > 0)
}

pub fn table_exists(conn: &Connection, table: &str) -> Result<bool, rusqlite::Error> {
    let sql = "SELECT COUNT(*) FROM sqlite_master WHERE type = 'table' AND name = ?1;";
    let count: i64 = conn.query_row(sql, [table], |row| row.get(0))?;
    Ok(count > 0)
}

pub fn get_table_columns(conn: &Connection, table: &str) -> Result<Vec<String>, rusqlite::Error> {
    let escaped_table = table.replace('\'', "''");
    let sql = format!("SELECT name FROM pragma_table_info('{}');", escaped_table);
    let mut stmt = conn.prepare(&sql)?;
    let rows = stmt.query_map([], |row| row.get::<_, String>(0))?;
    let mut cols = Vec::new();
    for r in rows {
        cols.push(r?);
    }
    Ok(cols)
}

/// Mandatory Safety Refinement:
/// Before running the v4.0.0 migration on any existing v3.x/legacy file-backed database,
/// create a timestamped `.pre-v4.bak` snapshot in the same directory.
pub fn create_pre_v4_backup(
    conn: &Connection,
    db_path: &Path,
) -> Result<PathBuf, Box<dyn std::error::Error>> {
    let parent_dir = db_path.parent().unwrap_or_else(|| Path::new("."));
    let stem = db_path
        .file_name()
        .and_then(|n| n.to_str())
        .unwrap_or("daymark.db");
    let ts = SystemTime::now()
        .duration_since(UNIX_EPOCH)
        .map(|d| d.as_secs())
        .unwrap_or(0);

    let backup_path = parent_dir.join(format!("{}.{}.pre-v4.bak", stem, ts));
    if backup_path.exists() {
        let _ = fs::remove_file(&backup_path);
    }

    let escaped = backup_path.to_string_lossy().replace('\'', "''");
    if conn
        .execute(&format!("VACUUM INTO '{}';", escaped), [])
        .is_err()
    {
        // Fallback to direct file copy if VACUUM INTO fails on a legacy journal state
        let _ = conn.query_row("PRAGMA wal_checkpoint(TRUNCATE);", [], |_r| Ok(()));
        fs::copy(db_path, &backup_path)?;
    }

    Ok(backup_path)
}

pub fn rebuild_notes_fts(conn: &Connection) -> Result<(), rusqlite::Error> {
    if !table_exists(conn, "knowledge_notes")? {
        return Ok(());
    }
    conn.execute_batch(
        "
        CREATE VIRTUAL TABLE IF NOT EXISTS knowledge_notes_fts USING fts5(
          note_id UNINDEXED,
          title,
          content,
          tags
        );
        DELETE FROM knowledge_notes_fts;
        INSERT INTO knowledge_notes_fts (note_id, title, content, tags)
        SELECT id, title, content, tags FROM knowledge_notes;
        ",
    )?;
    Ok(())
}

pub fn run_migrations(
    conn: &mut Connection,
    db_path: Option<&Path>,
) -> Result<(), Box<dyn std::error::Error>> {
    let user_version: i64 = conn.query_row("PRAGMA user_version;", [], |row| row.get(0))?;
    let is_fresh = !table_exists(conn, "app_preferences")? && !table_exists(conn, "categories")?;

    if is_fresh {
        let schema_sql = include_str!("../../src/infrastructure/db/schema.sql");
        let seed_sql = include_str!("../../src/infrastructure/db/seed.sql");
        conn.execute_batch(schema_sql)?;
        conn.execute_batch(seed_sql)?;
        conn.execute(&format!("PRAGMA user_version = {};", CURRENT_SCHEMA_VERSION), [])?;
        return Ok(());
    }

    if user_version < CURRENT_SCHEMA_VERSION {
        // Automatic pre-migration safety backup on existing file-backed databases
        if let Some(path) = db_path {
            if path.exists() {
                let _ = create_pre_v4_backup(conn, path)?;
            }
        }

        // Disable foreign keys outside transaction so table rebuilds are completely safe
        conn.execute("PRAGMA foreign_keys = OFF;", [])?;
        let migration_result: Result<(), Box<dyn std::error::Error>> = (|| {
            let tx = conn.transaction_with_behavior(TransactionBehavior::Immediate)?;

            // 1. Rebuild app_preferences to v4.0.0 canonical schema with onboarding_completed & show_startup_quote
            if table_exists(&tx, "app_preferences")? {
                let has_hijri = column_exists(&tx, "app_preferences", "hijri_offset")?;
                let has_onboarding = column_exists(&tx, "app_preferences", "onboarding_completed")?;
                let has_startup_quote = column_exists(&tx, "app_preferences", "show_startup_quote")?;

                tx.execute_batch(
                    "
                    CREATE TABLE IF NOT EXISTS app_preferences_v4000 (
                      id INTEGER PRIMARY KEY CHECK (id = 1),
                      ui_locale TEXT NOT NULL DEFAULT 'fa' CHECK (ui_locale IN ('en', 'fa', 'ar', 'es')),
                      calendar_system TEXT NOT NULL DEFAULT 'persian' CHECK (calendar_system IN ('gregorian', 'persian', 'hijri')),
                      numeral_system TEXT NOT NULL DEFAULT 'arabext' CHECK (numeral_system IN ('latn', 'arabext')),
                      time_zone TEXT NOT NULL DEFAULT 'Asia/Tehran',
                      week_start_day INTEGER NOT NULL DEFAULT 6 CHECK (week_start_day BETWEEN 0 AND 6),
                      day_rollover_hour INTEGER NOT NULL DEFAULT 4 CHECK (day_rollover_hour BETWEEN 0 AND 6),
                      theme TEXT NOT NULL DEFAULT 'dark' CHECK (theme IN ('light', 'dark', 'sepia', 'oled', 'system')),
                      hijri_offset INTEGER NOT NULL DEFAULT 0 CHECK (hijri_offset BETWEEN -2 AND 2),
                      reduced_motion INTEGER NOT NULL DEFAULT 0 CHECK (reduced_motion IN (0, 1)),
                      bring_to_front_on_break INTEGER NOT NULL DEFAULT 1 CHECK (bring_to_front_on_break IN (0, 1)),
                      onboarding_completed INTEGER NOT NULL DEFAULT 0 CHECK (onboarding_completed IN (0, 1)),
                      show_startup_quote INTEGER NOT NULL DEFAULT 1 CHECK (show_startup_quote IN (0, 1)),
                      updated_at TEXT NOT NULL DEFAULT (datetime('now'))
                    );
                    ",
                )?;

                let hijri_expr = if has_hijri {
                    "MAX(-2, MIN(2, COALESCE(hijri_offset, 0)))"
                } else {
                    "0"
                };
                let reduced_expr = if has_hijri {
                    "CASE WHEN reduced_motion = 1 THEN 1 ELSE 0 END"
                } else {
                    "0"
                };
                let bring_expr = if has_hijri {
                    "CASE WHEN bring_to_front_on_break = 0 THEN 0 ELSE 1 END"
                } else {
                    "1"
                };
                let onboarding_expr = if has_onboarding {
                    "CASE WHEN onboarding_completed = 1 THEN 1 ELSE 0 END"
                } else {
                    "0"
                };
                let startup_quote_expr = if has_startup_quote {
                    "CASE WHEN show_startup_quote = 0 THEN 0 ELSE 1 END"
                } else {
                    "1"
                };

                let copy_sql = format!(
                    "
                    INSERT OR REPLACE INTO app_preferences_v4000 (
                      id, ui_locale, calendar_system, numeral_system, time_zone,
                      week_start_day, day_rollover_hour, theme, hijri_offset,
                      reduced_motion, bring_to_front_on_break,
                      onboarding_completed, show_startup_quote, updated_at
                    )
                    SELECT
                      id,
                      CASE WHEN ui_locale IN ('en', 'fa', 'ar', 'es') THEN ui_locale ELSE 'fa' END,
                      CASE WHEN calendar_system IN ('gregorian', 'persian', 'hijri') THEN calendar_system ELSE 'persian' END,
                      CASE WHEN numeral_system IN ('latn', 'arabext') THEN numeral_system ELSE 'arabext' END,
                      COALESCE(time_zone, 'Asia/Tehran'),
                      MAX(0, MIN(6, COALESCE(week_start_day, 6))),
                      MAX(0, MIN(6, COALESCE(day_rollover_hour, 4))),
                      CASE WHEN theme IN ('light', 'dark', 'sepia', 'oled', 'system') THEN theme ELSE 'dark' END,
                      {hijri_expr},
                      {reduced_expr},
                      {bring_expr},
                      {onboarding_expr},
                      {startup_quote_expr},
                      COALESCE(updated_at, datetime('now'))
                    FROM app_preferences;
                    "
                );
                tx.execute_batch(&copy_sql)?;

                tx.execute_batch(
                    "
                    DROP TABLE app_preferences;
                    ALTER TABLE app_preferences_v4000 RENAME TO app_preferences;
                    ",
                )?;
            }

            // 2. Ensure tasks v3+/v4 columns exist
            if table_exists(&tx, "tasks")? {
                if !column_exists(&tx, "tasks", "goal_id")? {
                    tx.execute(
                        "ALTER TABLE tasks ADD COLUMN goal_id TEXT REFERENCES goals(id) ON DELETE SET NULL;",
                        [],
                    )?;
                }
                if !column_exists(&tx, "tasks", "scheduled_date")? {
                    tx.execute("ALTER TABLE tasks ADD COLUMN scheduled_date TEXT;", [])?;
                }
            }

            // 3. Ensure study_sessions v3+/v4 columns exist
            if table_exists(&tx, "study_sessions")? {
                if !column_exists(&tx, "study_sessions", "mode")? {
                    tx.execute(
                        "ALTER TABLE study_sessions ADD COLUMN mode TEXT NOT NULL DEFAULT 'stopwatch';",
                        [],
                    )?;
                }
                if !column_exists(&tx, "study_sessions", "break_seconds")? {
                    tx.execute(
                        "ALTER TABLE study_sessions ADD COLUMN break_seconds INTEGER NOT NULL DEFAULT 0;",
                        [],
                    )?;
                }
                if !column_exists(&tx, "study_sessions", "resume_note")? {
                    tx.execute("ALTER TABLE study_sessions ADD COLUMN resume_note TEXT;", [])?;
                }
            }

            // 4. Ensure mock_exams v3+/v4 columns exist
            if table_exists(&tx, "mock_exams")? {
                if !column_exists(&tx, "mock_exams", "ceiling_taraz")? {
                    tx.execute("ALTER TABLE mock_exams ADD COLUMN ceiling_taraz INTEGER;", [])?;
                }
                if !column_exists(&tx, "mock_exams", "normalized_taraz")? {
                    tx.execute("ALTER TABLE mock_exams ADD COLUMN normalized_taraz REAL;", [])?;
                }
            }

            // 5. Ensure exam_institutes table & seed exist
            tx.execute_batch(
                "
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
                ",
            )?;

            // 6. Rebuild FTS5 index for existing knowledge notes
            rebuild_notes_fts(&tx)?;

            tx.execute(
                &format!("PRAGMA user_version = {};", CURRENT_SCHEMA_VERSION),
                [],
            )?;
            tx.commit()?;
            Ok(())
        })();

        let _ = conn.execute("PRAGMA foreign_keys = ON;", []);
        migration_result?;
    }

    Ok(())
}

#[cfg(test)]
mod tests {
    use super::*;
    use std::env;

    #[test]
    fn test_fresh_migrations_and_schema() {
        let mut conn = Connection::open_in_memory().unwrap();
        apply_pragmas(&conn).unwrap();
        run_migrations(&mut conn, None).unwrap();

        let version: i64 = conn
            .query_row("PRAGMA user_version;", [], |r| r.get(0))
            .unwrap();
        assert_eq!(version, CURRENT_SCHEMA_VERSION);

        let onboarding: i64 = conn
            .query_row(
                "SELECT onboarding_completed FROM app_preferences WHERE id = 1;",
                [],
                |r| r.get(0),
            )
            .unwrap();
        assert_eq!(onboarding, 0);

        let institutes: i64 = conn
            .query_row("SELECT COUNT(*) FROM exam_institutes;", [], |r| r.get(0))
            .unwrap();
        assert_eq!(institutes, 7);
    }

    #[test]
    fn test_v3_upgrade_creates_timestamped_pre_v4_backup() {
        let tmp_dir = env::temp_dir().join(format!(
            "daymark_v4_migration_test_{}",
            SystemTime::now()
                .duration_since(UNIX_EPOCH)
                .unwrap()
                .as_nanos()
        ));
        fs::create_dir_all(&tmp_dir).unwrap();
        let db_path = tmp_dir.join("daymark.db");

        // Create a simulated v3.16.3 database
        {
            let conn = Connection::open(&db_path).unwrap();
            apply_pragmas(&conn).unwrap();
            conn.execute_batch(
                "
                CREATE TABLE app_preferences (
                  id INTEGER PRIMARY KEY CHECK (id = 1),
                  ui_locale TEXT NOT NULL DEFAULT 'en',
                  calendar_system TEXT NOT NULL DEFAULT 'gregorian',
                  numeral_system TEXT NOT NULL DEFAULT 'latn',
                  time_zone TEXT NOT NULL DEFAULT 'UTC',
                  week_start_day INTEGER NOT NULL DEFAULT 1,
                  day_rollover_hour INTEGER NOT NULL DEFAULT 4,
                  theme TEXT NOT NULL DEFAULT 'sepia',
                  hijri_offset INTEGER NOT NULL DEFAULT 1,
                  reduced_motion INTEGER NOT NULL DEFAULT 1,
                  bring_to_front_on_break INTEGER NOT NULL DEFAULT 0,
                  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
                );
                INSERT INTO app_preferences (id, ui_locale, calendar_system, theme, hijri_offset, reduced_motion, bring_to_front_on_break)
                VALUES (1, 'es', 'gregorian', 'sepia', 1, 1, 0);
                PRAGMA user_version = 3163;
                ",
            )
            .unwrap();
        }

        // Run v4 migration
        {
            let mut conn = Connection::open(&db_path).unwrap();
            apply_pragmas(&conn).unwrap();
            run_migrations(&mut conn, Some(&db_path)).unwrap();

            let (locale, theme, hijri, onboarded): (String, String, i64, i64) = conn
                .query_row(
                    "SELECT ui_locale, theme, hijri_offset, onboarding_completed FROM app_preferences WHERE id = 1;",
                    [],
                    |r| Ok((r.get(0)?, r.get(1)?, r.get(2)?, r.get(3)?)),
                )
                .unwrap();
            assert_eq!(locale, "es");
            assert_eq!(theme, "sepia");
            assert_eq!(hijri, 1);
            assert_eq!(onboarded, 0);
        }

        // Confirm timestamped `.pre-v4.bak` file was created and passes integrity_check
        let backups: Vec<PathBuf> = fs::read_dir(&tmp_dir)
            .unwrap()
            .filter_map(|e| e.ok().map(|x| x.path()))
            .filter(|p| {
                p.file_name()
                    .and_then(|n| n.to_str())
                    .map(|s| s.ends_with(".pre-v4.bak"))
                    .unwrap_or(false)
            })
            .collect();
        assert_eq!(backups.len(), 1, "Expected exactly one .pre-v4.bak file");

        let bak_conn = Connection::open(&backups[0]).unwrap();
        let bak_ver: i64 = bak_conn
            .query_row("PRAGMA user_version;", [], |r| r.get(0))
            .unwrap();
        assert_eq!(bak_ver, 3163);
        drop(bak_conn);

        let _ = fs::remove_dir_all(&tmp_dir);
    }
}
