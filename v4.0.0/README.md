<div align="center">

# Daymark v4.0.0

### Local-First Desktop OS for Deep Work, Habit Engineering & Knowledge Retention

[![Latest Release](https://img.shields.io/github/v/release/Abolfazl-Afkhami/Daymark?label=Latest%20Release&style=for-the-badge&color=2563EB)](https://github.com/Abolfazl-Afkhami/Daymark/releases/latest)
[![Platform](https://img.shields.io/badge/Platforms-macOS%20%7C%20Windows%20%7C%20Linux-0F172A?style=for-the-badge)](https://github.com/Abolfazl-Afkhami/Daymark/releases/latest)
[![Languages](https://img.shields.io/badge/i18n-FA%20%7C%20EN%20%7C%20AR%20%7C%20ES%20(RTL%2FLTR)-7C3AED?style=for-the-badge)](#highlights-in-v400)
[![Privacy](https://img.shields.io/badge/Privacy-100%25%20Offline%20Local--First-059669?style=for-the-badge)](#highlights-in-v400)
[![License: MIT](https://img.shields.io/badge/License-MIT-16A34A?style=for-the-badge)](https://github.com/Abolfazl-Afkhami/Daymark/blob/main/LICENSE)

**[Download Latest Release](https://github.com/Abolfazl-Afkhami/Daymark/releases/latest)**

</div>

---

## Direct Download (6 Cross-Platform Targets)

Native pre-compiled packages and combined `SHA256SUMS.txt` checksums are published at [**github.com/Abolfazl-Afkhami/Daymark/releases/latest**](https://github.com/Abolfazl-Afkhami/Daymark/releases/latest):

| Platform | Architecture | Rust Target | Local Build Script | CI Runner |
| :--- | :--- | :--- | :--- | :--- |
| **macOS** | Apple Silicon (`arm64`) | `aarch64-apple-darwin` | `./scripts/build-release.sh macos-arm64` | `macos-15` |
| **macOS** | Intel (`x64`) | `x86_64-apple-darwin` | `./scripts/build-release.sh macos-x64` | `macos-15` |
| **Windows** | 64-bit (`x64`) | `x86_64-pc-windows-msvc` | `./scripts/build-release.ps1 -Arch x64` | `windows-latest` |
| **Windows** | ARM64 (`arm64`) | `aarch64-pc-windows-msvc` | `./scripts/build-release.ps1 -Arch arm64` | `windows-11-arm` |
| **Linux** | 64-bit (`x64`) | `x86_64-unknown-linux-gnu` | `./scripts/build-release.sh linux-x64` | `ubuntu-22.04` |
| **Linux** | ARM64 (`arm64`) | `aarch64-unknown-linux-gnu` | `./scripts/build-release.sh linux-arm64` | `ubuntu-24.04-arm` |

---

## Highlights in v4.0.0

- **100% Standalone Clean Architecture:** Strictly layered into `src/domain`, `src/infrastructure`, `src/application`, and `src/components` / `src/views`, with zero external legacy dependencies.
- **Zero Native OS Dropdowns or Pickers:** Custom graphical **Radix UI** primitives (`Select`, `DatePicker`, `Dialog`, `ConfirmDialog`, `Switch`, `Tooltip`) synchronized with `@radix-ui/react-direction` for native RTL/LTR keyboard navigation and collision clamping.
- **Offline Bundled Multi-Script Typography:** 7 locally bundled WOFF2 font families (zero Arial/Tahoma/Segoe UI fallbacks):
  - **Persian (`fa`, RTL):** `Estedad Variable` (display) + `Vazirmatn Variable` (body)
  - **Arabic (`ar`, RTL):** `Cairo Variable` (display) + `IBM Plex Sans Arabic` (body)
  - **English & Spanish (`en`, `es`, LTR):** `Plus Jakarta Sans Variable` (display) + `Inter Variable` (body)
  - **Monospace/Tabular:** `JetBrains Mono Variable` with active-script `var(--font-body)` fallback.
- **Full 4-Language i18n & Triple-Calendar Engine:** Complete `fa`, `en`, `ar`, and `es` translations with Persian (Jalali), Gregorian, and Islamic Hijri calendars.
- **10-Step First-Run Interactive Guided Tour:** Launches automatically on clean first run (`onboarding_completed = 0`), starts with a live 4-language selector, suppresses the startup quote modal until completed, spotlights every workspace, persists state, and replays anytime from **Settings**.
- **Deep Focus Studio, Knowledge Vault & SM-2/Taraz Engine:** Stopwatch + Smart Timer (`25–120m`), 4-stage Active Break Protocol, procedural Brown/White noise, SQLite FTS5 notes, SM-2 spaced repetition deck, negative-marking practice logs, and normalized `0–10,000` mock exam analytics.
- **Safe v3 -> v4 Migration & SHA-256 Verified Backups:** Automatically writes a timestamped `.pre-v4.bak` safety backup before upgrading any v3.x database to schema version `4000`, with named-column SHA-256 JSON snapshots, SQLite `.db`, UTF-8 BOM CSV, and styled `.xlsx` exports.

---

## Development & Verification

```bash
pnpm install
pnpm typecheck      # Strict TypeScript check
pnpm test           # Vitest domain + UI/i18n/onboarding tests
pnpm build          # Production Vite bundle
pnpm audit:ui       # Zero native <select>/date/OS-font + 7/7 bundled WOFF2 audit
```

Rust backend tests:

```bash
cd src-tauri
cargo test --locked -- --nocapture
```

### GitHub Actions Release Workflow

The cross-platform workflow (`release-v4.yml`, synced at both the repository root `.github/workflows/release-v4.yml` and `v4.0.0/.github/workflows/release-v4.yml`) resolves `WORKING_DIR` automatically (`v4.0.0` in the monorepo, or `.` if `v4.0.0/` is pushed as its own repository) and publishes an official GitHub Release with all 6 platform builds plus a combined `SHA256SUMS.txt` on any `v4.*` tag push.
