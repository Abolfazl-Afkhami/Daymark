<div align="center">

# Daymark

### Local-First Desktop OS for Deep Work, Habit Engineering & Knowledge Retention

[![Latest Release](https://img.shields.io/github/v/release/Abolfazl-Afkhami/Daymark?label=Latest%20Release&style=for-the-badge&color=2563EB)](https://github.com/Abolfazl-Afkhami/Daymark/releases/latest)
[![Release Pipeline](https://img.shields.io/github/actions/workflow/status/Abolfazl-Afkhami/Daymark/release-v4.yml?label=GitHub%20Actions&style=for-the-badge)](https://github.com/Abolfazl-Afkhami/Daymark/actions)
[![Platforms](https://img.shields.io/badge/Platforms-macOS%20%7C%20Windows%20%7C%20Linux-0F172A?style=for-the-badge)](#direct-download-6-native-desktop-targets)
[![Languages](https://img.shields.io/badge/i18n-FA%20%7C%20EN%20%7C%20AR%20%7C%20ES%20(RTL%2FLTR)-7C3AED?style=for-the-badge)](#workspaces--architecture)
[![Privacy](https://img.shields.io/badge/Privacy-100%25%20Offline%20Local--First-059669?style=for-the-badge)](#privacy-migrations--verified-backups)
[![Stack](https://img.shields.io/badge/Stack-Tauri%20v2%20%C2%B7%20Rust%20%C2%B7%20React%2018%20%C2%B7%20SQLite-EA580C?style=for-the-badge)](#local-development--building-from-source)
[![License: MIT](https://img.shields.io/badge/License-MIT-16A34A?style=for-the-badge)](./LICENSE)

<br />

**[Download Daymark v4.1.0](https://github.com/Abolfazl-Afkhami/Daymark/releases/latest)** · **[What's New in v4.1.0](#whats-new-in-v410)** · **[Visual Gallery](#visual-gallery)** · **[Quick Reference](#power-user-quick-reference)** · **[Build from Source](#local-development--building-from-source)**

<br />

<img src="./docs/screenshots/hero-dashboard.png" alt="Daymark — Local-First Personal OS Dashboard" width="100%" />

</div>

---

## What's New in v4.1.0

Daymark **v4.1.0** (in [`v4.1.0/`](./v4.1.0)) is a major desktop refinement release engineered for accuracy, widescreen/fullscreen ergonomics, custom-range analytics, and reliable native focus alerts:

- **Rebuilt Smart Timer Engine & Visible Progress Ring:**
  - Replaced interval-drifting ticks with a pure wall-clock timestamp finite-state machine (`timer-engine.ts`) that stays exact across pause/resume cycles, window occlusion, and system sleep.
  - Fixed CSS variable resolution (`--accent-primary`) and rebuilt the focus ring as a high-contrast dual-layer glowing SVG arc with a moving tip indicator, live completion `%`, elapsed/target readout, estimated end time, custom durations (`1–240m`), live `+5m` extension, and clean reset.
  - Net session duration math strictly excludes pause gaps and break time.
- **Native `F11` Fullscreen & Fullscreen-Bypassing Break Alerts:**
  - Toggle fullscreen anytime via **`F11`**, the top header button, or the Command Palette (`Ctrl+K` / `⌘K`).
  - A native Rust background watchdog thread (`src-tauri/src/timer.rs`) immune to WebView background throttling triggers at the exact completion millisecond and invokes native Win32 foreground promotion (`HWND_TOPMOST` + `AttachThreadInput` + `SetForegroundWindow` in `window_ctrl.rs`), surfacing Daymark reliably even when you are working inside another **fullscreen** application.
- **Rebuilt Today's Dashboard:**
  - Completely redesigned into a responsive 12-column workspace with time-of-day greeting, a live **Daily Score** ring, 4 KPI cards with 7-day average deltas, overdue task tracking, an interactive **Last 7 Days** momentum chart, **Today's Focus Sessions** timeline & category bar, a **Quick Focus** launcher (`25m / 45m / 60m / 90m` or live ticking timer widget), **Today's Reviews (SM-2)** preview, and **Active Goals** pace cards.
- **Rebuilt Analytics Suite + Custom Multi-Calendar Date Range Picker:**
  - Analyze any timeframe: `7D`, `14D`, `30D`, `90D`, `All`, or any custom **From → To** range using a custom graphical **Triple-Calendar Date Range Picker** (**Jalali**, **Gregorian**, and **Islamic Hijri**) with month/year navigation and one-click shortcuts (*This Week*, *This Month*, *Last Month*).
  - Includes period-over-period delta comparisons, timezone-accurate hour-boundary-splitting 24h distribution, paused-habit exclusion, weekday performance ordered by `weekStartDay`, session-type mix & focus efficiency ratio, dual-axis normalized Taraz & score trends, a responsive 26-week activity heatmap highlighting the active range, and a per-habit consistency breakdown.
- **Full-Viewport Responsive Desktop Layout & Centered `Ctrl+K` Palette:**
  - Lifted the narrow `max-w-6xl` ceiling to a fluid `max-w-[2200px]` responsive canvas across all 8 views so laptops, widescreens, and fullscreen monitors are utilized cleanly with balanced multi-column grids.
  - Vertically centered the `Ctrl+K` / `⌘K` Command Palette with smooth keyboard auto-scrolling.
  - Unified clear, concise, idiomatic workspace and section names across **Persian (`fa`)**, **English (`en`)**, **Arabic (`ar`)**, and **Spanish (`es`)**.
- **Stability & Data Integrity Fixes:**
  - Fixed project pause status (`ON_HOLD`) SQLite constraint, automatic `habit_pause_periods` recording on pause/resume, custom exam institute display labels, cascade cleanup when deleting practice logs, live logical-day midnight rollover, and live `System` theme tracking.

---

## Workspaces & Architecture

Daymark organizes your entire local-first workflow into **8 cohesive workspaces**, powered by a custom graphical **Radix UI** component system (zero native `<select>`, zero native `<input type="date">`, zero `window.confirm()`), **5 surface modes** (`System`, `Light`, `Dark`, `Sepia`, `Midnight OLED`), **4-language RTL/LTR localization**, and **7 locally bundled offline WOFF2 font families**:

| Workspace | Capabilities |
| :--- | :--- |
| **Dashboard** (`Today`) | Daily Score gauge, 4 KPI cards, 7-day momentum chart, today's habits & prioritized tasks, today's focus log, live quick-focus widget, SM-2 due reviews, active goals, and 7-day retroactive gap recovery |
| **Focus** (`Focus Timer`) | Drift-free Smart Timer (`1–240m`) & Stopwatch, glowing SVG progress ring, procedural WebAudio Brown/White noise, 20-20-20 eye-care reminders, 4-stage Active Break Protocol with resumption bookmarks, and side-by-side recent sessions |
| **Study & Exams** (`Vault`) | SQLite FTS5 full-text searchable notes, SuperMemo-2 (`SM-2`) spaced-repetition flashcards, topic practice sets with `1/3` negative-marking accuracy, and weighted multi-subject Mock Exams normalized to `0–10,000` Taraz |
| **Habits** | Binary & quantitative habits with daily, selected-weekday, weekly-target, and every-N-days schedules; truthful streak protection with Leave/Skip and pause periods |
| **Goals** | Manual or auto-synced goals linked to focus hours, solved questions, habit totals, or project tasks with live pace telemetry (*Ahead*, *On Track*, *Behind*, *Overdue*) |
| **Projects & Tasks** | Master-detail project workspaces linked to goals with priority levels, triple-calendar deadlines, and executable task checklists |
| **Analytics** | Preset & custom calendar date-range reports, 6 interactive Recharts charts, 26-week aligned activity calendar, automated insights, and per-habit consistency leaderboard |
| **Settings** | Language (`fa` / `en` / `ar` / `es`), triple calendar (`Jalali` / `Gregorian` / `Hijri` + sighting offset & day-rollover hour), themes, categories, exam institute ceilings, guided tour replay, and SHA-256 verified backup/restore |

---

## Visual Gallery

<table>
  <tr>
    <td width="50%" valign="top">
      <img src="./docs/screenshots/focus-studio.png" alt="Daymark Focus Timer — Smart Timer, Ambient Sound, and Custom Radix Selectors" width="100%" />
      <br />
      <strong>Focus Timer &amp; Active Break Protocol</strong><br />
      Drift-free Smart Timer (<code>1–240m</code>) &amp; Stopwatch, procedural Brown/White noise, 4-stage recovery breaks, and Rust-backed fullscreen-bypassing alerts.
    </td>
    <td width="50%" valign="top">
      <img src="./docs/screenshots/analytics-heatmap.png" alt="Daymark Analytics — 26-Week Activity Calendar and Telemetry Charts" width="100%" />
      <br />
      <strong>Analytics &amp; Custom Date Ranges</strong><br />
      Triple-calendar custom date-range picker, 26-week activity calendar, 24h hourly curve, weekday rhythm, category breakdown, and <code>0–10,000</code> Taraz trajectories.
    </td>
  </tr>
  <tr>
    <td width="50%" valign="top">
      <img src="./docs/screenshots/settings-themes-i18n.png" alt="Daymark Settings — 5 Surface Modes, 4 Languages, and Triple Calendar" width="100%" />
      <br />
      <strong>5 Surface Modes, 4 Languages &amp; Offline Typography</strong><br />
      <b>System</b>, <b>Light</b>, <b>Dark</b>, <b>Sepia</b>, and <b>Midnight OLED</b> with Persian, English, Arabic, and Spanish powered by 7 bundled offline WOFF2 font families.
    </td>
    <td width="50%" valign="top">
      <img src="./docs/screenshots/onboarding-tour.png" alt="Daymark 10-Step First-Run Interactive Guided Tour" width="100%" />
      <br />
      <strong>10-Step Interactive Guided Tour</strong><br />
      Auto-launches cleanly on first run with a live 4-language selector, spotlights every workspace, and replays anytime from <b>Settings</b> or <code>Ctrl+K</code> / <code>⌘K</code>.
    </td>
  </tr>
</table>

---

## Direct Download (6 Native Desktop Targets)

Pre-compiled installers and standalone binaries are built transparently via [**GitHub Actions**](https://github.com/Abolfazl-Afkhami/Daymark/actions) and published on the [**Latest GitHub Release**](https://github.com/Abolfazl-Afkhami/Daymark/releases/latest) — zero runtime dependencies (no Node.js, Python, or database setup required). Verify any download against the release's combined **`SHA256SUMS.txt`** manifest.

| Platform | Architecture | Rust Target | Release Artifacts (`v4.1.0`) | Download |
| :--- | :--- | :--- | :--- | :--- |
| **macOS** | Apple Silicon (`arm64`) | `aarch64-apple-darwin` | `Daymark_4.1.0_aarch64.dmg` · `Daymark_4.1.0_macos-arm64.app.tar.gz` | [Latest Release](https://github.com/Abolfazl-Afkhami/Daymark/releases/latest) |
| **macOS** | Intel (`x64`) | `x86_64-apple-darwin` | `Daymark_4.1.0_x64.dmg` · `Daymark_4.1.0_macos-x64.app.tar.gz` | [Latest Release](https://github.com/Abolfazl-Afkhami/Daymark/releases/latest) |
| **Windows** | 64-bit (`x64`) | `x86_64-pc-windows-msvc` | `Daymark_4.1.0_windows-x64_setup.exe` · `Daymark_4.1.0_windows-x64_portable.exe` | [Latest Release](https://github.com/Abolfazl-Afkhami/Daymark/releases/latest) |
| **Windows** | ARM64 (`arm64`) | `aarch64-pc-windows-msvc` | `Daymark_4.1.0_windows-arm64_setup.exe` · `Daymark_4.1.0_windows-arm64_portable.exe` | [Latest Release](https://github.com/Abolfazl-Afkhami/Daymark/releases/latest) |
| **Linux** | 64-bit (`x64`) | `x86_64-unknown-linux-gnu` | `Daymark_4.1.0_amd64.deb` · `Daymark_4.1.0_amd64.AppImage` · `Daymark_4.1.0_linux-x64` | [Latest Release](https://github.com/Abolfazl-Afkhami/Daymark/releases/latest) |
| **Linux** | ARM64 (`arm64`) | `aarch64-unknown-linux-gnu` | `Daymark_4.1.0_arm64.deb` · `Daymark_4.1.0_aarch64.AppImage` · `Daymark_4.1.0_linux-arm64` | [Latest Release](https://github.com/Abolfazl-Afkhami/Daymark/releases/latest) |

<details>
<summary><strong>OS Security &amp; First-Launch Notes (Unsigned Open-Source Builds)</strong></summary>

Daymark releases are compiled transparently from public source via GitHub Actions without commercial code-signing certificates. On first launch, your OS may display a standard unsigned-app prompt:

- **Windows (SmartScreen):** Click **More info** → **Run anyway**.
- **macOS (Gatekeeper):** After dragging `Daymark.app` into **Applications**, run once in Terminal (or click **Open Anyway** in **System Settings → Privacy & Security**):
  ```bash
  xattr -cr /Applications/Daymark.app
  ```
- **Linux:**
  - **AppImage:** `chmod +x Daymark_*.AppImage && ./Daymark_*.AppImage`
  - **Debian / Ubuntu (`.deb`):** `sudo apt install ./Daymark_*.deb`
  - **Standalone binary:** `chmod +x Daymark_4.1.0_linux-* && ./Daymark_4.1.0_linux-*`
- **Checksum Verification:** Download `SHA256SUMS.txt` alongside your package and verify with `sha256sum -c --ignore-missing SHA256SUMS.txt` (Linux), `shasum -a 256 -c --ignore-missing SHA256SUMS.txt` (macOS), or `Get-FileHash <file> -Algorithm SHA256` (Windows PowerShell).

</details>

---

## Power-User Quick Reference

Press **`Ctrl+K`** (Windows/Linux) or **`⌘K`** (macOS) from anywhere in Daymark to open the centered Command Palette for instant workspace navigation, theme/language switching, fullscreen toggle, or inline CLI commands:

| Shortcut / Command | Syntax / Example | Action |
| :--- | :--- | :--- |
| **`F11`** | Global desktop shortcut | Toggle distraction-free native fullscreen mode |
| **`Ctrl+K` / `⌘K`** | Global shortcut | Toggle the centered Command Palette |
| **`↑` / `↓` · `Enter` · `Esc`** | Palette navigation | Move through matches, run selected action, or close modal |
| **Quick Focus (`f`)** | `f 45 #physics` | Start a Smart Timer (`5–240m`) with an optional `#tag` and open Focus |
| **SM-2 Flashcard (`r`)** | `r Kirchhoff's Voltage Law` | Create a new SuperMemo-2 flashcard in Study & Exams |
| **Quick Note (`til`)** | `til SQLite WAL checkpoints #db` | Save a Markdown note with an optional `#tag` into FTS5 search |
| **Practice Log (`test`)** | `test 30 22 4 Electrostatics` | Log `<total> <correct> <wrong> <topic>` with `1/3` negative marking |

---

## Privacy, Migrations & Verified Backups

> [!NOTE]
> **100% Offline Local-First & Seamless Database Continuity**
> Daymark runs **completely offline** on a local Rust + SQLite WAL/FTS5 database under a strict Content Security Policy — zero accounts, zero cloud sync, zero telemetry, and zero external network calls.
>
> - **Upgrading from `v4.0.0`:** Your existing local database (`com.daymark.app`) opens directly with full compatibility.
> - **Upgrading from `v3.x`:** Daymark automatically creates a timestamped `*.pre-v4.bak` snapshot (via SQLite `VACUUM INTO`) in the same folder before migrating to schema `4000`.
> - **Verified Backups:** Export anytime to **SQLite (`.db`)**, **SHA-256 verified JSON (`.json`)**, **UTF-8 BOM CSV (`.csv`)**, or **multi-sheet Excel (`.xlsx`)**, with atomic integrity-checked restore.

---

## Local Development & Building from Source

All `v4.1.0` source code, bundled offline fonts, Rust backend, tests, and packaging scripts live inside [`v4.1.0/`](./v4.1.0).

### Prerequisites

- **Node.js** `22+` and **pnpm** `12+`
- **Rust** toolchain (`rustup`, `cargo`)
- Native desktop build prerequisites for [Tauri v2](https://v2.tauri.app/start/prerequisites/) (on Linux: `libwebkit2gtk-4.1-dev`, `libayatana-appindicator3-dev`, `librsvg2-dev`, `libxdo-dev`, `libssl-dev`, `patchelf`, `pkg-config`)

### Development & Quality Verification

```bash
cd v4.1.0
pnpm install

# Run Web dev server or full native Tauri v2 desktop app
pnpm dev
pnpm tauri dev

# Full quality & UI/font verification suite
pnpm typecheck      # Strict TypeScript check
pnpm test           # Vitest domain, timer, analytics, i18n & UI suite
pnpm build          # Production Vite bundle
pnpm audit:ui       # Zero native <select>/date/OS-font & 7/7 bundled WOFF2 audit

# Rust backend tests (migrations, .pre-v4.bak safety backup, focus watchdog & SHA-256 exports)
cd src-tauri && cargo test --locked -- --nocapture
```

### Automated & Local Packaging

Automated 6-target desktop builds run in [**GitHub Actions**](https://github.com/Abolfazl-Afkhami/Daymark/actions) via [`.github/workflows/release-v4.yml`](./.github/workflows/release-v4.yml) on every `v4.*` tag push (or manual `workflow_dispatch`), automatically publishing all binaries and a combined `SHA256SUMS.txt` to GitHub Releases.

To package locally:

```powershell
# Windows (PowerShell) -> stages into v4.1.0/releases/windows-<arch>/
cd v4.1.0
./scripts/build-release.ps1 -Arch x64        # or -Arch arm64
```

```bash
# macOS / Linux -> stages into v4.1.0/releases/<target>/
cd v4.1.0
chmod +x ./scripts/build-release.sh
./scripts/build-release.sh macos-arm64       # or macos-x64 | linux-x64 | linux-arm64
```

---

## Bundled Multi-Script Typography

Zero OS fallback fonts (`Arial`, `Tahoma`, `Segoe UI`, `Helvetica Neue` are enforced absent by `pnpm audit:ui`). All **7 variable/static WOFF2 font families** are bundled locally offline:

- **Persian (`fa` · RTL):** `Estedad Variable` (display) + `Vazirmatn Variable` (body)
- **Arabic (`ar` · RTL):** `Cairo Variable` (display) + `IBM Plex Sans Arabic` (body)
- **English & Spanish (`en`, `es` · LTR):** `Plus Jakarta Sans Variable` (display) + `Inter Variable` (body)
- **Timers, Metrics & Code:** `JetBrains Mono Variable` with tabular numerals (`tabular-nums`)

---

## Archived Previous Versions

Previous releases ([`v4.0.0/`](./v4.0.0), [`v3.16.3/`](./v3.16.3)) remain archived untouched in this repository for historical reference and migration traceability. Active development and releases live in [`v4.1.0/`](./v4.1.0).

---

## Author & License

Designed and engineered by **Abolfazl Afkhami**:

- **GitHub:** [github.com/Abolfazl-Afkhami](https://github.com/Abolfazl-Afkhami)
- **Telegram:** [t.me/Afkhami_AI](https://t.me/Afkhami_AI)
- **LinkedIn:** [linkedin.com/in/abolfazl-afkhami](https://linkedin.com/in/abolfazl-afkhami)

Released as open-source software under the **[MIT License](./LICENSE)**.
