-- Default Application Preferences (first run: onboarding_completed = 0)
INSERT OR IGNORE INTO app_preferences (
  id, ui_locale, calendar_system, numeral_system, time_zone, week_start_day,
  day_rollover_hour, theme, hijri_offset, reduced_motion, bring_to_front_on_break,
  onboarding_completed, show_startup_quote, updated_at
) VALUES (
  1, 'fa', 'persian', 'arabext', 'Asia/Tehran', 6,
  4, 'dark', 0, 0, 1,
  0, 1, datetime('now')
);

-- 4 Protected Core Life Areas (Categories)
INSERT OR IGNORE INTO categories (id, name, slug, color_hex, icon_name, sort_order, is_archived, created_at, updated_at)
VALUES
  ('cat_academic', 'مطالعات تحصیلی (Academic Studies)', 'academic-studies', '#4F46E5', 'GraduationCap', 1, 0, datetime('now'), datetime('now')),
  ('cat_ai', 'مهندسی هوش مصنوعی (AI Engineering)', 'ai-engineering', '#7C3AED', 'Bot', 2, 0, datetime('now'), datetime('now')),
  ('cat_programming', 'برنامه‌نویسی و توسعه (Programming & Dev)', 'programming-dev', '#0891B2', 'Code', 3, 0, datetime('now'), datetime('now')),
  ('cat_personal', 'رشد و توسعه فردی (Personal Development)', 'personal-development', '#059669', 'Heart', 4, 0, datetime('now'), datetime('now'));

-- 7 Pre-Seeded Exam Institutes
INSERT OR IGNORE INTO exam_institutes (id, name_key, custom_name, ceiling_taraz, is_system) VALUES
  ('ghalamchi', 'institute.ghalamchi', NULL, 8283, 1),
  ('maze', 'institute.maze', NULL, 13400, 1),
  ('classino', 'institute.classino', NULL, 10000, 1),
  ('kheilisabz', 'institute.kheilisabz', NULL, 10000, 1),
  ('gaj', 'institute.gaj', NULL, 10000, 1),
  ('gozine2', 'institute.gozine2', NULL, 10000, 1),
  ('sanjesh', 'institute.sanjesh', NULL, 10000, 1);
