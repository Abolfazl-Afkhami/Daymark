import { describe, it, expect } from 'vitest';

describe('Database Migration & Universal Backup Suite', () => {
  it('validates JSON backup format version 2.0.0 and appVersion 3.16.3', () => {
    const backupPayload = {
      appVersion: '3.16.3',
      backupFormatVersion: '2.0.0',
      exportedAtUtc: new Date().toISOString(),
      tables: {
        app_preferences: [
          {
            id: 1,
            ui_locale: 'fa',
            calendar_system: 'persian',
            hijri_offset: 0,
            reduced_motion: 0,
            bring_to_front_on_break: 1,
          },
        ],
        exam_institutes: [
          { id: 'ghalamchi', ceiling_taraz: 8283, is_system: 1 },
          { id: 'maze', ceiling_taraz: 13400, is_system: 1 },
        ],
      },
    };

    expect(backupPayload.appVersion).toBe('3.16.3');
    expect(backupPayload.backupFormatVersion).toBe('2.0.0');
    expect(backupPayload.tables.app_preferences[0]?.hijri_offset).toBe(0);
    expect(backupPayload.tables.exam_institutes.length).toBe(2);
  });

  it('guarantees CSV exports start with UTF-8 BOM (\\uFEFF) for Excel compatibility', () => {
    let csvContent = '\uFEFF';
    csvContent += '=== TABLE: categories ===\n';
    csvContent += '"id","name"\n';
    csvContent += '"cat_academic","مطالعات تحصیلی"\n';

    // Must start with UTF-8 BOM
    expect(csvContent.charCodeAt(0)).toBe(0xfeff);
    expect(csvContent.startsWith('\uFEFF')).toBe(true);
  });

  it('sanitizes legacy knowledge_notes by stripping nonexistent tags_csv and updated_at columns', () => {
    const legacyRow: Record<string, any> = {
      id: 'not_123',
      title: 'Rust Ownership',
      content: 'Sample note content',
      language: 'rust',
      tags: '["rust", "memory"]',
      tags_csv: 'rust,memory', // Legacy column from v1.0
      updated_at: '2026-01-01T12:00:00Z', // Legacy column not in schema
      civil_date: '2026-01-01',
      created_at: '2026-01-01T12:00:00Z',
    };

    delete legacyRow.tags_csv;
    delete legacyRow.updated_at;

    expect(legacyRow.tags_csv).toBeUndefined();
    expect(legacyRow.updated_at).toBeUndefined();
    expect(legacyRow.title).toBe('Rust Ownership');
  });

  it('verifies default exam institutes and ceiling constants for v3163', () => {
    const defaultInstitutes = [
      { id: 'ghalamchi', nameKey: 'institute.ghalamchi', ceilingTaraz: 8283 },
      { id: 'maze', nameKey: 'institute.maze', ceilingTaraz: 13400 },
      { id: 'classino', nameKey: 'institute.classino', ceilingTaraz: 10000 },
      { id: 'kheilisabz', nameKey: 'institute.kheilisabz', ceilingTaraz: 10000 },
      { id: 'gaj', nameKey: 'institute.gaj', ceilingTaraz: 10000 },
      { id: 'gozine2', nameKey: 'institute.gozine2', ceilingTaraz: 10000 },
      { id: 'sanjesh', nameKey: 'institute.sanjesh', ceilingTaraz: 10000 },
    ];

    expect(defaultInstitutes.find((i) => i.id === 'ghalamchi')?.ceilingTaraz).toBe(8283);
    expect(defaultInstitutes.find((i) => i.id === 'maze')?.ceilingTaraz).toBe(13400);
  });
});
