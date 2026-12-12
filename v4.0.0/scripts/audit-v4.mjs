import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT = path.resolve(__dirname, '..');
const SRC = path.join(ROOT, 'src');
const DIST_ASSETS = path.join(ROOT, 'dist', 'assets');

function walkFiles(dir, exts) {
  const out = [];
  if (!fs.existsSync(dir)) return out;
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      out.push(...walkFiles(full, exts));
    } else if (exts.some((e) => entry.name.endsWith(e))) {
      out.push(full);
    }
  }
  return out;
}

const failures = [];

function stripComments(code) {
  return code
    .replace(/\/\*[\s\S]*?\*\//g, '')
    .replace(/\/\/[^\n]*/g, '');
}

// 1. Zero native <select>, <input type="date">, window.confirm(), or escaping ../ imports in src/
const sourceFiles = walkFiles(SRC, ['.ts', '.tsx', '.css']);
for (const file of sourceFiles) {
  if (file.includes(`${path.sep}tests${path.sep}`)) continue;
  const raw = fs.readFileSync(file, 'utf8');
  const content = stripComments(raw);
  const rel = path.relative(ROOT, file);

  // Case-sensitive lowercase <select matches native HTML <select>, not our custom Radix <Select> component
  if (/<select[\s>]/.test(content)) {
    failures.push(`Native <select> detected in ${rel}`);
  }
  if (/type\s*=\s*["']date["']/.test(content)) {
    failures.push(`Native <input type="date"> detected in ${rel}`);
  }
  if (/window\.confirm\s*\(/.test(content)) {
    failures.push(`Native window.confirm() detected in ${rel}`);
  }

  // Ensure no relative import escapes v4.0.0/
  const importMatches = content.matchAll(/(?:from|import)\s+['"](\.\.[^'"]+)['"]/g);
  for (const m of importMatches) {
    const resolved = path.resolve(path.dirname(file), m[1]);
    if (!resolved.startsWith(ROOT)) {
      failures.push(`Import escaping v4.0.0/ detected in ${rel}: ${m[1]}`);
    }
  }

  // Ensure zero forbidden generic system fonts in CSS
  if (file.endsWith('.css')) {
    for (const forbidden of ['Arial', 'Tahoma', 'Segoe UI', 'Helvetica Neue']) {
      if (new RegExp(`\\b${forbidden}\\b`, 'i').test(content)) {
        failures.push(`Forbidden system font "${forbidden}" detected in ${rel}`);
      }
    }
  }
}

// 2. Verify all 7 bundled multi-script font families exist as local .woff2 assets in dist/assets/
const requiredFonts = [
  'estedad',
  'vazirmatn',
  'cairo',
  'ibm-plex-sans-arabic',
  'plus-jakarta-sans',
  'inter',
  'jetbrains-mono',
];

if (!fs.existsSync(DIST_ASSETS)) {
  failures.push('dist/assets directory not found — run `pnpm build` before running audit:ui');
} else {
  const assets = fs.readdirSync(DIST_ASSETS).filter((f) => f.endsWith('.woff2'));
  for (const fam of requiredFonts) {
    const found = assets.some((a) => a.toLowerCase().includes(fam));
    if (!found) {
      failures.push(`Missing locally bundled WOFF2 font asset for "${fam}" in dist/assets/`);
    }
  }
  console.log(`[audit:ui] Verified ${assets.length} locally bundled .woff2 font files across all 7 font families.`);
}

if (failures.length > 0) {
  console.error('[audit:ui] FAILED:');
  for (const f of failures) console.error(`  - ${f}`);
  process.exit(1);
}

console.log('[audit:ui] PASSED: 0 native <select>, 0 native date pickers, 0 window.confirm(), 0 escaping imports, 0 forbidden OS fonts, 7/7 bundled local fonts verified.');
