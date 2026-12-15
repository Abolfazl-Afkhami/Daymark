<div align="center">

# Daymark v4.1.0

### Local-First Desktop OS for Deep Work, Habit Engineering & Knowledge Retention

[![Latest Release](https://img.shields.io/github/v/release/Abolfazl-Afkhami/Daymark?label=Latest%20Release&style=for-the-badge&color=2563EB)](https://github.com/Abolfazl-Afkhami/Daymark/releases/latest)
[![Release Pipeline](https://img.shields.io/github/actions/workflow/status/Abolfazl-Afkhami/Daymark/release-v4.yml?label=GitHub%20Actions&style=for-the-badge)](https://github.com/Abolfazl-Afkhami/Daymark/actions)
[![Platforms](https://img.shields.io/badge/Platforms-macOS%20%7C%20Windows%20%7C%20Linux-0F172A?style=for-the-badge)](#direct-download-6-native-desktop-targets)
[![Languages](https://img.shields.io/badge/i18n-FA%20%7C%20EN%20%7C%20AR%20%7C%20ES%20(RTL%2FLTR)-7C3AED?style=for-the-badge)](#whats-new-in-v410)
[![Privacy](https://img.shields.io/badge/Privacy-100%25%20Offline%20Local--First-059669?style=for-the-badge)](#development--verification)
[![Stack](https://img.shields.io/badge/Stack-Tauri%20v2%20%C2%B7%20Rust%20%C2%B7%20React%2018%20%C2%B7%20SQLite-EA580C?style=for-the-badge)](#development--verification)
[![License: MIT](https://img.shields.io/badge/License-MIT-16A34A?style=for-the-badge)](https://github.com/Abolfazl-Afkhami/Daymark/blob/main/LICENSE)

<br />

**[Download Latest Release](https://github.com/Abolfazl-Afkhami/Daymark/releases/latest)** · **[GitHub Actions Builds](https://github.com/Abolfazl-Afkhami/Daymark/actions)** · **[What's New](#whats-new-in-v410)** · **[Development](#development--verification)**

<br />

<img src="https://raw.githubusercontent.com/Abolfazl-Afkhami/Daymark/main/docs/screenshots/hero-dashboard.png" alt="Daymark v4.1.0 — Today's Dashboard" width="100%" />

</div>

---

## What's New in v4.1.0

- **Rebuilt Smart Timer & Visible Progress Ring:** Pure wall-clock timestamp FSM (`src/domain/sessions/timer-engine.ts`), drift-free across pause/resume and sleep, custom durations (`1–240m`), live `+5m` extend, reset, accurate net-focus calculation excluding pauses, and a vivid dual-layer SVG progress ring with moving tip dot (`--accent-primary`).
- **Native `F11` Fullscreen & Fullscreen-Bypassing Break Alerts:** Press `F11` (or use the header button / Command Palette) to toggle fullscreen. A native Rust background watchdog (`src-tauri/src/timer.rs`) and Win32 foreground promotion (`src-tauri/src/window_ctrl.rs`) surface Daymark above other apps — including fullscreen applications — the instant your focus timer completes.
- **Rebuilt Today's Dashboard:** Full-viewport 12-column bento workspace with Daily Score ring, 4 KPI cards with 7-day trend comparisons, interactive 7-day momentum chart, today's focus timeline & category breakdown, live timer / 1-click quick-focus presets (`25m`, `45m`, `60m`, `90m`), SM-2 due review previews, and active goal progress.
- **Rebuilt Analytics + Custom Multi-Calendar Date Range Picker:** Supports `7D`, `14D`, `30D`, `90D`, `All`, and custom **From → To** date ranges via a custom Radix Popover **Jalali / Gregorian / Hijri** calendar (`DateRangePicker.tsx`) with *This Week*, *This Month*, and *Last Month* shortcuts, period-over-period delta badges, 6 interactive Recharts visualizations, 26-week aligned activity calendar, and per-habit consistency leaderboard.
- **Full-Viewport Desktop Architecture & Centered `Ctrl+K` Palette:** Removed the `max-w-6xl` ceiling in favor of a fluid `max-w-[2200px]` responsive workspace across all 8 views, centered the `Ctrl+K` / `⌘K` Command Palette vertically, and unified crisp, natural navigation & section names across **Persian (`fa`)**, **English (`en`)**, **Arabic (`ar`)**, and **Spanish (`es`)**.
- **Stability & Integrity Fixes:** Fixed project `ON_HOLD` status constraint, habit pause-period tracking, custom exam institute labels, practice-log session cascade deletion, logical-day midnight rollover, and live `System` theme tracking.

---

## Direct Download (6 Native Desktop Targets)

Native pre-compiled packages and the combined **`SHA256SUMS.txt`** checksum manifest are built via [**GitHub Actions**](https://github.com/Abolfazl-Afkhami/Daymark/actions) and published at [**github.com/Abolfazl-Afkhami/Daymark/releases/latest**](https://github.com/Abolfazl-Afkhami/Daymark/releases/latest):

| Platform | Architecture | Rust Target | Release Artifacts (`v4.1.0`) | Download |
| :--- | :--- | :--- | :--- | :--- |
| **macOS** | Apple Silicon (`arm64`) | `aarch64-apple-darwin` | `Daymark_4.1.0_aarch64.dmg` · `Daymark_4.1.0_macos-arm64.app.tar.gz` | [Latest Release](https://github.com/Abolfazl-Afkhami/Daymark/releases/latest) |
| **macOS** | Intel (`x64`) | `x86_64-apple-darwin` | `Daymark_4.1.0_x64.dmg` · `Daymark_4.1.0_macos-x64.app.tar.gz` | [Latest Release](https://github.com/Abolfazl-Afkhami/Daymark/releases/latest) |
| **Windows** | 64-bit (`x64`) | `x86_64-pc-windows-msvc` | `Daymark_4.1.0_windows-x64_setup.exe` · `Daymark_4.1.0_windows-x64_portable.exe` | [Latest Release](https://github.com/Abolfazl-Afkhami/Daymark/releases/latest) |
| **Windows** | ARM64 (`arm64`) | `aarch64-pc-windows-msvc` | `Daymark_4.1.0_windows-arm64_setup.exe` · `Daymark_4.1.0_windows-arm64_portable.exe` | [Latest Release](https://github.com/Abolfazl-Afkhami/Daymark/releases/latest) |
| **Linux** | 64-bit (`x64`) | `x86_64-unknown-linux-gnu` | `Daymark_4.1.0_amd64.deb` · `Daymark_4.1.0_amd64.AppImage` · `Daymark_4.1.0_linux-x64` | [Latest Release](https://github.com/Abolfazl-Afkhami/Daymark/releases/latest) |
| **Linux** | ARM64 (`arm64`) | `aarch64-unknown-linux-gnu` | `Daymark_4.1.0_arm64.deb` · `Daymark_4.1.0_aarch64.AppImage` · `Daymark_4.1.0_linux-arm64` | [Latest Release](https://github.com/Abolfazl-Afkhami/Daymark/releases/latest) |

---

## Power-User Quick Reference

| Shortcut / Command | Syntax / Example | Action |
| :--- | :--- | :--- |
| **`F11`** | Global desktop shortcut | Toggle distraction-free native fullscreen mode |
| **`Ctrl+K` / `⌘K`** | Global shortcut | Toggle the centered Command Palette |
| **`↑` / `↓` · `Enter` · `Esc`** | Palette navigation | Navigate items, run action, or dismiss |
| **Quick Focus (`f`)** | `f 45 #physics` | Start Smart Timer (`5–240m`) with optional `#tag` and open Focus |
| **SM-2 Flashcard (`r`)** | `r Kirchhoff's Voltage Law` | Add a new SuperMemo-2 flashcard in Study & Exams |
| **Quick Note (`til`)** | `til SQLite WAL checkpoints #db` | Save a Markdown note into SQLite FTS5 search |
| **Practice Log (`test`)** | `test 30 22 4 Electrostatics` | Log `<total> <correct> <wrong> <topic>` with `1/3` negative marking |

---

## Development & Verification

```bash
pnpm install
pnpm typecheck      # Strict TypeScript check
pnpm test           # Vitest domain, timer, analytics, i18n & UI suite
pnpm build          # Production Vite bundle
pnpm audit:ui       # Zero native <select>/date/OS-font + 7/7 bundled WOFF2 audit
```

Rust backend tests:

```bash
cd src-tauri
cargo test --locked -- --nocapture
```

### Local Packaging & CI Release Matrix

| Target | Local Build Script | CI Runner |
| :--- | :--- | :--- |
| **macOS `arm64`** (`aarch64-apple-darwin`) | `./scripts/build-release.sh macos-arm64` | `macos-15` |
| **macOS `x64`** (`x86_64-apple-darwin`) | `./scripts/build-release.sh macos-x64` | `macos-15` |
| **Windows `x64`** (`x86_64-pc-windows-msvc`) | `./scripts/build-release.ps1 -Arch x64` | `windows-latest` |
| **Windows `arm64`** (`aarch64-pc-windows-msvc`) | `./scripts/build-release.ps1 -Arch arm64` | `windows-11-arm` |
| **Linux `x64`** (`x86_64-unknown-linux-gnu`) | `./scripts/build-release.sh linux-x64` | `ubuntu-22.04` |
| **Linux `arm64`** (`aarch64-unknown-linux-gnu`) | `./scripts/build-release.sh linux-arm64` | `ubuntu-24.04-arm` |

The cross-platform workflow (`release-v4.yml`, synced with root `.github/workflows/release-v4.yml`) resolves `WORKING_DIR` automatically (`v4.1.0` in the monorepo, or `.` if `v4.1.0/` is pushed standalone) and publishes an official GitHub Release with all 6 desktop targets plus a combined `SHA256SUMS.txt` on any `v4.*` tag push.
