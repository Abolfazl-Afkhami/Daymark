<div align="center">

# Daymark

### Local-First Desktop OS for Deep Work, Habit Engineering & Knowledge Retention

[![Latest Release](https://img.shields.io/github/v/release/Abolfazl-Afkhami/Daymark?label=Latest%20Release&style=for-the-badge&color=2563EB)](https://github.com/Abolfazl-Afkhami/Daymark/releases/latest)
[![Platform](https://img.shields.io/badge/Platforms-macOS%20%7C%20Windows%20%7C%20Linux-0F172A?style=for-the-badge)](https://github.com/Abolfazl-Afkhami/Daymark/releases/latest)
[![Languages](https://img.shields.io/badge/i18n-FA%20%7C%20EN%20%7C%20AR%20%7C%20ES%20(RTL%2FLTR)-7C3AED?style=for-the-badge)](#4-language-i18n--bundled-multi-script-typography)
[![Privacy](https://img.shields.io/badge/Privacy-100%25%20Offline%20Local--First-059669?style=for-the-badge)](#whats-new-in-v400)
[![Stack](https://img.shields.io/badge/Stack-Tauri%20v2%20%C2%B7%20Rust%20%C2%B7%20React%2018%20%C2%B7%20SQLite-EA580C?style=for-the-badge)](#local-development--building-from-source)
[![License: MIT](https://img.shields.io/badge/License-MIT-16A34A?style=for-the-badge)](./LICENSE)

<br/>

**[Download Daymark v4.0.0 (All Platforms)](https://github.com/Abolfazl-Afkhami/Daymark/releases/latest)**

</div>

---

## Direct Download (6 Cross-Platform Targets)

Pre-compiled native installers and standalone binaries are published on the [**Latest GitHub Release**](https://github.com/Abolfazl-Afkhami/Daymark/releases/latest) — zero runtime dependencies (no Node.js, Python, or database setup required). Every release ships with a combined `SHA256SUMS.txt` checksum manifest.

| Platform | Architecture | Rust Target | Release Artifacts | Download |
| :--- | :--- | :--- | :--- | :--- |
| **macOS** | Apple Silicon (`arm64`) | `aarch64-apple-darwin` | `.dmg` installer & `.app.tar.gz` bundle | [Releases](https://github.com/Abolfazl-Afkhami/Daymark/releases/latest) |
| **macOS** | Intel (`x64`) | `x86_64-apple-darwin` | `.dmg` installer & `.app.tar.gz` bundle | [Releases](https://github.com/Abolfazl-Afkhami/Daymark/releases/latest) |
| **Windows** | 64-bit (`x64`) | `x86_64-pc-windows-msvc` | NSIS `_setup.exe` & standalone `_portable.exe` | [Releases](https://github.com/Abolfazl-Afkhami/Daymark/releases/latest) |
| **Windows** | ARM64 (`arm64`) | `aarch64-pc-windows-msvc` | NSIS `_setup.exe` & standalone `_portable.exe` | [Releases](https://github.com/Abolfazl-Afkhami/Daymark/releases/latest) |
| **Linux** | 64-bit (`x64`) | `x86_64-unknown-linux-gnu` | `.deb`, `.AppImage` & native binary | [Releases](https://github.com/Abolfazl-Afkhami/Daymark/releases/latest) |
| **Linux** | ARM64 (`arm64`) | `aarch64-unknown-linux-gnu` | `.deb`, `.AppImage` & native binary | [Releases](https://github.com/Abolfazl-Afkhami/Daymark/releases/latest) |

---

## What's New in v4.0.0

Daymark **v4.0.0** is a ground-up architectural rewrite in [`v4.0.0/`](./v4.0.0), built around strict modularity, offline reliability, expressive typography, and zero visual friction:

- **100% Offline, Local-First Clean Architecture:** Strict layering across pure domain engines (`src/domain/`), SQLite WAL + FTS5 Rust backend (`src-tauri/`), Zod-validated application services (`src/application/`), and modular React 18 / TypeScript 5 views. Zero cloud accounts, zero telemetry.
- **Custom Graphical UI Primitives (Zero Native OS Dropdowns):** Every dropdown, filter, switcher, triple-calendar date picker, switch, tooltip, and confirmation dialog is built on custom graphical **Radix UI** primitives with keyboard navigation, portal collision clamping, and `@radix-ui/react-direction` RTL/LTR synchronization.
- **4-Language i18n & Bundled Multi-Script Typography:**
  - Full 100% UI translation in **Persian (`فارسی` · RTL)**, **English (`EN` · LTR)**, **Arabic (`العربية` · RTL)**, and **Spanish (`Español` · LTR)** with dynamic `dir`/`lang`/`data-script` switching and logical CSS layout.
  - **7 locally bundled WOFF2 font families** (zero OS system font fallbacks): `Estedad` + `Vazirmatn` (Persian), `Cairo` + `IBM Plex Sans Arabic` (Arabic), `Plus Jakarta Sans` + `Inter` (English/Spanish), and `JetBrains Mono` with active-script numeral fallback for tabular timers, metrics, and charts.
  - Triple-calendar engine (**Persian Jalali**, **Gregorian**, and **Islamic Hijri** with configurable `-2..+2` sighting offset and `0..6` day-rollover hour).
- **10-Step First-Run Interactive Guided Tour:** Auto-launches cleanly on the very first run, starts with a live 4-language selector, suppresses the startup quote modal until onboarding finishes, spotlights every workspace across view transitions, persists completion, and can be replayed anytime from **Settings** or `Ctrl+K` / `⌘K`.
- **Deep Focus Studio & Active Break Protocol:** Stopwatch + Smart Timer presets (`25–120m`), 4-stage cognitive recovery break modal with resume anchor notes, 20-20-20 eye-care reminders, overlap-safe net focus math, and procedural WebAudio Brown/White focus noise.
- **Knowledge Vault, SM-2 SRS & Mock Exam Taraz Engine:** SQLite FTS5 full-text searchable notes, SuperMemo-2 spaced repetition deck, practice session logs with `1/3` negative marking, and weighted multi-subject Mock Exam analytics with customizable institute ceilings normalized to `0–10,000`.
- **Pre-Migration Safety Backups & SHA-256 Verified Exports:** Automatically creates a timestamped `.pre-v4.bak` copy before migrating any existing v3.x SQLite database to schema version `4000`. Export and restore named-column SHA-256 verified JSON snapshots, SQLite `.db` binaries, UTF-8 BOM CSV bundles, and styled multi-sheet Excel (`.xlsx`) workbooks.
- **5 Curated Themes & Power Command Palette:** `System`, `Light`, `Dark`, `Sepia`, and `OLED`, plus `Ctrl+K` / `⌘K` instant navigation and quick CLI actions (`f 45 #physics`, `r <concept>`, `til <note> #tag`, `test <total> <correct> <wrong> <topic>`).

---

## Local Development & Building from Source

All v4.0.0 source code, dependencies, bundled fonts, Rust backend, and scripts are self-contained inside [`v4.0.0/`](./v4.0.0).

### Prerequisites

- **Node.js** 22+ and **pnpm** 12+
- **Rust** toolchain (`rustup`, `cargo`)
- Platform desktop build dependencies for [Tauri v2](https://v2.tauri.app/start/prerequisites/) (on Linux: `libwebkit2gtk-4.1-dev`, `libayatana-appindicator3-dev`, `librsvg2-dev`, `libssl-dev`, `patchelf`, `pkg-config`)

### Commands

```bash
cd v4.0.0
pnpm install

# Development server (Web or full Tauri desktop app)
pnpm dev
pnpm tauri dev

# Full verification suite
pnpm typecheck      # Strict TypeScript check
pnpm test           # Vitest domain + UI/i18n/onboarding suite
pnpm build          # Production Vite bundle
pnpm audit:ui       # Zero native <select>/date/OS-font & bundled WOFF2 check

# Rust backend tests (migrations, pre-v4 backup, SHA-256 export/restore)
cd src-tauri && cargo test --locked -- --nocapture
```

### Packaging Release Binaries

```powershell
# Windows (PowerShell) -> stages into v4.0.0/releases/windows-x64/
cd v4.0.0
./scripts/build-release.ps1 -Arch x64
```

```bash
# macOS / Linux -> stages into v4.0.0/releases/<target>/
cd v4.0.0
chmod +x ./scripts/build-release.sh
./scripts/build-release.sh macos-arm64   # or macos-x64 | linux-x64 | linux-arm64
```

Automated 6-target releases are configured in [`.github/workflows/release-v4.yml`](./.github/workflows/release-v4.yml) and run automatically when pushing any `v4.*` Git tag (or via `workflow_dispatch`).

---

## Archived Previous Versions

Previous historical versions (such as `v3.16.3/`) remain archived untouched in this repository for reference and migration traceability. Active development and releases live exclusively in [`v4.0.0/`](./v4.0.0).

---

## Author & License

Designed and engineered by **Abolfazl Afkhami**:

- **GitHub:** [github.com/Abolfazl-Afkhami](https://github.com/Abolfazl-Afkhami)
- **Telegram:** [t.me/Afkhami_AI](https://t.me/Afkhami_AI)
- **LinkedIn:** [linkedin.com/in/abolfazl-afkhami](https://linkedin.com/in/abolfazl-afkhami)

Released as open-source software under the **[MIT License](./LICENSE)**.
