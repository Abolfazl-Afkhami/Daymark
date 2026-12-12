<div align="center">

# Daymark

### Local-First Desktop OS for Deep Work, Habit Engineering & Knowledge Retention

[![Latest Release](https://img.shields.io/github/v/release/Abolfazl-Afkhami/Daymark?label=Latest%20Release&style=for-the-badge&color=2563EB)](https://github.com/Abolfazl-Afkhami/Daymark/releases/latest)
[![Platform](https://img.shields.io/badge/Platforms-macOS%20%7C%20Windows%20%7C%20Linux-0F172A?style=for-the-badge)](#direct-download-6-cross-platform-targets)
[![Languages](https://img.shields.io/badge/i18n-FA%20%7C%20EN%20%7C%20AR%20%7C%20ES%20(RTL%2FLTR)-7C3AED?style=for-the-badge)](#visual-gallery)
[![Privacy](https://img.shields.io/badge/Privacy-100%25%20Offline%20Local--First-059669?style=for-the-badge)](#power-user-quick-reference)
[![Stack](https://img.shields.io/badge/Stack-Tauri%20v2%20%C2%B7%20Rust%20%C2%B7%20React%2018%20%C2%B7%20SQLite-EA580C?style=for-the-badge)](#local-development--building-from-source)
[![License: MIT](https://img.shields.io/badge/License-MIT-16A34A?style=for-the-badge)](./LICENSE)

<br />

**[Download Daymark v4.0.0 (All Platforms)](https://github.com/Abolfazl-Afkhami/Daymark/releases/latest)** · **[Visual Gallery](#visual-gallery)** · **[Quick Reference](#power-user-quick-reference)** · **[Build from Source](#local-development--building-from-source)**

<br />

<img src="./docs/screenshots/hero-dashboard.png" alt="Daymark v4.0.0 — Today's Command Center Dashboard" width="100%" />

</div>

---

## Visual Gallery

Crafted with a custom graphical **Radix UI** component system (zero native OS dropdowns), **4 curated themes** (**Light**, **Dark**, **Sepia**, and **Midnight OLED** plus `System`), **4-language RTL/LTR support** (**Persian**, **English**, **Arabic**, **Spanish**), and **7 locally bundled WOFF2 multi-script font families**.

<table>
  <tr>
    <td width="50%" valign="top">
      <img src="./docs/screenshots/focus-studio.png" alt="Daymark Deep Focus Studio — Smart Timer, White Noise, and Custom Radix Selectors" width="100%" />
      <br />
      <strong>Deep Focus Studio</strong><br />
      Stopwatch &amp; Smart Timer (<code>25–120m</code>), procedural White/Brown focus noise, 4-stage Active Break Protocol, and custom Radix UI selectors linked to Life Areas, Goals, and Projects.
    </td>
    <td width="50%" valign="top">
      <img src="./docs/screenshots/analytics-heatmap.png" alt="Daymark Insights and Analytics — 26-Week Activity Heatmap and Life Area Charts" width="100%" />
      <br />
      <strong>Insights &amp; Analytics</strong><br />
      26-week activity &amp; consistency heatmap, 14-day focus &amp; habit trends, Core Life Areas breakdown, 24h Golden Hours curve, and normalized <code>0–10,000</code> Taraz trajectories in tabular <code>JetBrains Mono</code>.
    </td>
  </tr>
  <tr>
    <td width="50%" valign="top">
      <img src="./docs/screenshots/settings-themes-i18n.png" alt="Daymark Settings — Light, Dark, Sepia, Midnight OLED Themes and 4-Language Localization" width="100%" />
      <br />
      <strong>4 Themes, 4 Languages (RTL/LTR) &amp; Bundled Typography</strong><br />
      Switch seamlessly between <b>Light</b>, <b>Dark</b>, <b>Sepia</b>, and <b>Midnight OLED</b> (+ <code>System</code>), Persian/English/Arabic/Spanish with 7 offline WOFF2 font families, triple calendars (Jalali, Gregorian, Hijri), and custom Radix controls.
    </td>
    <td width="50%" valign="top">
      <img src="./docs/screenshots/onboarding-tour.png" alt="Daymark 10-Step First-Run Interactive Guided Tour" width="100%" />
      <br />
      <strong>10-Step Interactive Guided Tour</strong><br />
      Auto-launches cleanly on first run with a live 4-language selector, spotlights every workspace across view transitions, and replays anytime from <b>Settings</b> or <code>Ctrl+K</code> / <code>⌘K</code>.
    </td>
  </tr>
</table>

---

## Direct Download (6 Cross-Platform Targets)

Pre-compiled native installers and standalone binaries are published on the [**Latest GitHub Release**](https://github.com/Abolfazl-Afkhami/Daymark/releases/latest) — zero runtime dependencies (no Node.js, Python, or database setup required). Verify any download against the release's combined **`SHA256SUMS.txt`** manifest.

| Platform | Architecture | Rust Target | Release Artifacts (`v4.0.0`) | Download |
| :--- | :--- | :--- | :--- | :--- |
| **macOS** | Apple Silicon (`arm64`) | `aarch64-apple-darwin` | `Daymark_4.0.0_aarch64.dmg` · `Daymark_4.0.0_macos-arm64.app.tar.gz` | [Latest Release](https://github.com/Abolfazl-Afkhami/Daymark/releases/latest) |
| **macOS** | Intel (`x64`) | `x86_64-apple-darwin` | `Daymark_4.0.0_x64.dmg` · `Daymark_4.0.0_macos-x64.app.tar.gz` | [Latest Release](https://github.com/Abolfazl-Afkhami/Daymark/releases/latest) |
| **Windows** | 64-bit (`x64`) | `x86_64-pc-windows-msvc` | `Daymark_4.0.0_windows-x64_setup.exe` · `Daymark_4.0.0_windows-x64_portable.exe` | [Latest Release](https://github.com/Abolfazl-Afkhami/Daymark/releases/latest) |
| **Windows** | ARM64 (`arm64`) | `aarch64-pc-windows-msvc` | `Daymark_4.0.0_windows-arm64_setup.exe` · `Daymark_4.0.0_windows-arm64_portable.exe` | [Latest Release](https://github.com/Abolfazl-Afkhami/Daymark/releases/latest) |
| **Linux** | 64-bit (`x64`) | `x86_64-unknown-linux-gnu` | `Daymark_4.0.0_amd64.deb` · `Daymark_4.0.0_amd64.AppImage` · `Daymark_4.0.0_linux-x64` | [Latest Release](https://github.com/Abolfazl-Afkhami/Daymark/releases/latest) |
| **Linux** | ARM64 (`arm64`) | `aarch64-unknown-linux-gnu` | `Daymark_4.0.0_arm64.deb` · `Daymark_4.0.0_aarch64.AppImage` · `Daymark_4.0.0_linux-arm64` | [Latest Release](https://github.com/Abolfazl-Afkhami/Daymark/releases/latest) |

<details>
<summary><strong>OS Security &amp; First-Launch Notes (Unsigned Open-Source Builds)</strong></summary>

Daymark releases are built transparently from public source via GitHub Actions without paid commercial code-signing certificates. On first launch, your OS may show a standard unsigned-app prompt:

- **Windows (SmartScreen):** Click **More info** → **Run anyway**.
- **macOS (Gatekeeper):** After dragging `Daymark.app` into **Applications**, run the following once in Terminal (or click **Open Anyway** in **System Settings → Privacy & Security**):
  ```bash
  xattr -cr /Applications/Daymark.app
  ```
- **Linux:**
  - **AppImage:** `chmod +x Daymark_*.AppImage && ./Daymark_*.AppImage`
  - **Debian / Ubuntu (`.deb`):** `sudo apt install ./Daymark_*.deb`
  - **Standalone binary:** `chmod +x Daymark_4.0.0_linux-* && ./Daymark_4.0.0_linux-*`
- **Checksum Verification:** Download `SHA256SUMS.txt` alongside your installer and run `sha256sum -c --ignore-missing SHA256SUMS.txt` (Linux), `shasum -a 256 -c --ignore-missing SHA256SUMS.txt` (macOS), or `Get-FileHash <file> -Algorithm SHA256` (Windows PowerShell).

</details>

---

## Power-User Quick Reference

Press **`Ctrl+K`** (Windows/Linux) or **`⌘K`** (macOS) from anywhere in Daymark to jump across workspaces, switch themes or languages, replay the Guided Tour, or execute inline CLI commands:

| Shortcut / Command | Syntax / Example | Action |
| :--- | :--- | :--- |
| **`Ctrl+K` / `⌘K`** | Global shortcut | Toggle the Command Palette (navigation, themes, languages, CLI) |
| **`↑` / `↓` · `Enter` · `Esc`** | Palette navigation | Move through matches, run selected action, or dismiss modal/tour |
| **Quick Focus (`f`)** | `f 45 #physics` | Start a Smart Timer (`5–240m`) with an optional `#tag` and open Deep Focus Studio |
| **SM-2 Review Card (`r`)** | `r Kirchhoff's Voltage Law` | Create a new SuperMemo-2 spaced repetition card in Knowledge Vault |
| **Quick Note (`til`)** | `til SQLite WAL checkpoints #db` | Save a "Today I Learned" Markdown note with an optional `#tag` into FTS5 Vault |
| **Practice Log (`test`)** | `test 30 22 4 Electrostatics` | Log `<total> <correct> <wrong> <topic>` with automatic `1/3` negative-marking accuracy |

> [!NOTE]
> **Zero-Telemetry Privacy & Automatic v3 → v4 Pre-Migration Backup (`.pre-v4.bak`)**
> Daymark runs **100% offline** on a local Rust + SQLite WAL/FTS5 engine under a strict Content Security Policy — zero cloud accounts, zero trackers, and zero network calls. When upgrading an existing `v3.x` database, Daymark automatically writes a timestamped `*.pre-v4.bak` snapshot (via SQLite `VACUUM INTO`) in the same directory before migrating to schema version `4000`, and supports SHA-256 verified JSON, `.db`, UTF-8 BOM CSV, and styled `.xlsx` exports anytime.

---

## What's New in v4.0.0

Daymark **v4.0.0** is a ground-up architectural rewrite in [`v4.0.0/`](./v4.0.0), engineered for modularity, offline speed, expressive multi-script typography, and zero visual friction:

- **Clean Local-First Architecture:** Strict layering across pure domain engines (`src/domain/`), SQLite WAL + FTS5 Rust backend (`src-tauri/`), Zod-validated application services (`src/application/`), and modular React 18 / TypeScript 5 views.
- **Custom Graphical UI Primitives:** Every dropdown, filter, switcher, triple-calendar date picker, switch, tooltip, and confirmation dialog is built on **Radix UI** with keyboard navigation, portal collision clamping, and `@radix-ui/react-direction` RTL/LTR sync.
- **4-Language i18n & 7 Bundled WOFF2 Font Families:**
  - Complete translations in **Persian (`فارسی` · RTL)**, **English (`EN` · LTR)**, **Arabic (`العربية` · RTL)**, and **Spanish (`Español` · LTR)** with logical CSS layout and triple calendars (**Jalali**, **Gregorian**, **Islamic Hijri** with `-2..+2` sighting offset and `0..6` day-rollover hour).
  - Zero OS system font fallbacks: `Estedad` + `Vazirmatn` (Persian), `Cairo` + `IBM Plex Sans Arabic` (Arabic), `Plus Jakarta Sans` + `Inter` (English/Spanish), and `JetBrains Mono` for tabular timers, metrics, and charts.
- **Deep Focus Studio & Active Break Protocol:** Stopwatch + Smart Timer (`25–120m`), 4-stage cognitive recovery break modal with resume anchor notes, 20-20-20 eye-care reminders, overlap-safe net focus math, and procedural WebAudio Brown/White noise.
- **Knowledge Vault, SM-2 SRS & Mock Exam Taraz Engine:** SQLite FTS5 full-text searchable notes, SuperMemo-2 spaced repetition deck, practice logs with `1/3` negative marking, and weighted multi-subject Mock Exam analytics normalized to `0–10,000`.
- **5 Surface Modes:** `System`, `Light`, `Dark`, `Sepia`, and `Midnight OLED` with instant switching from the header, Settings, or Command Palette.

---

## Local Development & Building from Source

All v4.0.0 source code, dependencies, bundled fonts, Rust backend, and build scripts are self-contained inside [`v4.0.0/`](./v4.0.0).

### Prerequisites

- **Node.js** 22+ and **pnpm** 12+
- **Rust** toolchain (`rustup`, `cargo`)
- Platform desktop build dependencies for [Tauri v2](https://v2.tauri.app/start/prerequisites/) (on Linux: `libwebkit2gtk-4.1-dev`, `libayatana-appindicator3-dev`, `librsvg2-dev`, `libxdo-dev`, `libssl-dev`, `patchelf`, `pkg-config`)

### Development & Verification

```bash
cd v4.0.0
pnpm install

# Run Web dev server or full native Tauri v2 desktop app
pnpm dev
pnpm tauri dev

# Full quality & UI/font verification suite
pnpm typecheck      # Strict TypeScript check
pnpm test           # Vitest domain + UI/i18n/onboarding suite
pnpm build          # Production Vite bundle
pnpm audit:ui       # Zero native <select>/date/OS-font & 7/7 bundled WOFF2 check

# Rust backend tests (migrations, .pre-v4.bak safety backup, SHA-256 export/restore)
cd src-tauri && cargo test --locked -- --nocapture
```

### Packaging Release Binaries

```powershell
# Windows (PowerShell) -> stages into v4.0.0/releases/windows-<arch>/
cd v4.0.0
./scripts/build-release.ps1 -Arch x64        # or -Arch arm64
```

```bash
# macOS / Linux -> stages into v4.0.0/releases/<target>/
cd v4.0.0
chmod +x ./scripts/build-release.sh
./scripts/build-release.sh macos-arm64       # or macos-x64 | linux-x64 | linux-arm64
```

Automated 6-target builds are configured in [`.github/workflows/release-v4.yml`](./.github/workflows/release-v4.yml) and publish automatically on any `v4.*` Git tag push (or via `workflow_dispatch`).

---

## Archived Previous Versions

Historical versions (such as `v3.16.3/`) remain archived untouched in this repository for reference and migration traceability. Active development and releases live exclusively in [`v4.0.0/`](./v4.0.0).

---

## Author & License

Designed and engineered by **Abolfazl Afkhami**:

- **GitHub:** [github.com/Abolfazl-Afkhami](https://github.com/Abolfazl-Afkhami)
- **Telegram:** [t.me/Afkhami_AI](https://t.me/Afkhami_AI)
- **LinkedIn:** [linkedin.com/in/abolfazl-afkhami](https://linkedin.com/in/abolfazl-afkhami)

Released as open-source software under the **[MIT License](./LICENSE)**.
