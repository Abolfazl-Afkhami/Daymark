<div align="center">

# Daymark v4.0.0

### Local-First Desktop OS for Deep Work, Habit Engineering & Knowledge Retention

[![Latest Release](https://img.shields.io/github/v/release/Abolfazl-Afkhami/Daymark?label=Latest%20Release&style=for-the-badge&color=2563EB)](https://github.com/Abolfazl-Afkhami/Daymark/releases/latest)
[![Platform](https://img.shields.io/badge/Platforms-macOS%20%7C%20Windows%20%7C%20Linux-0F172A?style=for-the-badge)](#direct-download-6-cross-platform-targets)
[![Languages](https://img.shields.io/badge/i18n-FA%20%7C%20EN%20%7C%20AR%20%7C%20ES%20(RTL%2FLTR)-7C3AED?style=for-the-badge)](#visual-gallery)
[![Privacy](https://img.shields.io/badge/Privacy-100%25%20Offline%20Local--First-059669?style=for-the-badge)](#power-user-quick-reference)
[![Stack](https://img.shields.io/badge/Stack-Tauri%20v2%20%C2%B7%20Rust%20%C2%B7%20React%2018%20%C2%B7%20SQLite-EA580C?style=for-the-badge)](#development--verification)
[![License: MIT](https://img.shields.io/badge/License-MIT-16A34A?style=for-the-badge)](https://github.com/Abolfazl-Afkhami/Daymark/blob/main/LICENSE)

<br />

**[Download Latest Release](https://github.com/Abolfazl-Afkhami/Daymark/releases/latest)** · **[Visual Gallery](#visual-gallery)** · **[Quick Reference](#power-user-quick-reference)** · **[Development](#development--verification)**

<br />

<img src="https://raw.githubusercontent.com/Abolfazl-Afkhami/Daymark/main/docs/screenshots/hero-dashboard.png" alt="Daymark v4.0.0 — Today's Command Center Dashboard" width="100%" />

</div>

---

## Visual Gallery

Built with a custom graphical **Radix UI** component library (zero native OS dropdowns), **4 curated themes** (**Light**, **Dark**, **Sepia**, and **Midnight OLED** plus `System`), **4-language RTL/LTR support** (**Persian**, **English**, **Arabic**, **Spanish**), and **7 locally bundled WOFF2 multi-script font families**.

<table>
  <tr>
    <td width="50%" valign="top">
      <img src="https://raw.githubusercontent.com/Abolfazl-Afkhami/Daymark/main/docs/screenshots/focus-studio.png" alt="Daymark Deep Focus Studio — Smart Timer, White Noise, and Custom Radix Selectors" width="100%" />
      <br />
      <strong>Deep Focus Studio</strong><br />
      Stopwatch &amp; Smart Timer (<code>25–120m</code>), procedural White/Brown focus noise, 4-stage Active Break Protocol, and custom Radix UI selectors linked to Life Areas, Goals, and Projects.
    </td>
    <td width="50%" valign="top">
      <img src="https://raw.githubusercontent.com/Abolfazl-Afkhami/Daymark/main/docs/screenshots/analytics-heatmap.png" alt="Daymark Insights and Analytics — 26-Week Activity Heatmap and Life Area Charts" width="100%" />
      <br />
      <strong>Insights &amp; Analytics</strong><br />
      26-week activity &amp; consistency heatmap, 14-day focus &amp; habit trends, Core Life Areas breakdown, 24h Golden Hours curve, and normalized <code>0–10,000</code> Taraz trajectories in tabular <code>JetBrains Mono</code>.
    </td>
  </tr>
  <tr>
    <td width="50%" valign="top">
      <img src="https://raw.githubusercontent.com/Abolfazl-Afkhami/Daymark/main/docs/screenshots/settings-themes-i18n.png" alt="Daymark Settings — Light, Dark, Sepia, Midnight OLED Themes and 4-Language Localization" width="100%" />
      <br />
      <strong>4 Themes, 4 Languages (RTL/LTR) &amp; Bundled Typography</strong><br />
      Switch seamlessly between <b>Light</b>, <b>Dark</b>, <b>Sepia</b>, and <b>Midnight OLED</b> (+ <code>System</code>), Persian/English/Arabic/Spanish with 7 offline WOFF2 font families, triple calendars (Jalali, Gregorian, Hijri), and custom Radix controls.
    </td>
    <td width="50%" valign="top">
      <img src="https://raw.githubusercontent.com/Abolfazl-Afkhami/Daymark/main/docs/screenshots/onboarding-tour.png" alt="Daymark 10-Step First-Run Interactive Guided Tour" width="100%" />
      <br />
      <strong>10-Step Interactive Guided Tour</strong><br />
      Auto-launches cleanly on first run with a live 4-language selector, spotlights every workspace across view transitions, and replays anytime from <b>Settings</b> or <code>Ctrl+K</code> / <code>⌘K</code>.
    </td>
  </tr>
</table>

---

## Direct Download (6 Cross-Platform Targets)

Native pre-compiled packages and the combined **`SHA256SUMS.txt`** checksum manifest are published at [**github.com/Abolfazl-Afkhami/Daymark/releases/latest**](https://github.com/Abolfazl-Afkhami/Daymark/releases/latest):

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

Press **`Ctrl+K`** (Windows/Linux) or **`⌘K`** (macOS) anywhere in Daymark to navigate workspaces, switch themes or languages, replay the Guided Tour, or execute inline CLI commands:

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
> Daymark runs **100% offline** on a local Rust + SQLite WAL/FTS5 engine under a strict Content Security Policy — zero cloud accounts, zero trackers, and zero network calls. Before upgrading any `v3.x` database to schema version `4000`, Daymark automatically creates a timestamped `*.pre-v4.bak` snapshot (via SQLite `VACUUM INTO`) in the same directory, and supports SHA-256 verified JSON, `.db`, UTF-8 BOM CSV, and styled `.xlsx` exports.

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

### Local Packaging & CI Release Matrix

| Target | Local Build Script | CI Runner |
| :--- | :--- | :--- |
| **macOS `arm64`** (`aarch64-apple-darwin`) | `./scripts/build-release.sh macos-arm64` | `macos-15` |
| **macOS `x64`** (`x86_64-apple-darwin`) | `./scripts/build-release.sh macos-x64` | `macos-15` |
| **Windows `x64`** (`x86_64-pc-windows-msvc`) | `./scripts/build-release.ps1 -Arch x64` | `windows-latest` |
| **Windows `arm64`** (`aarch64-pc-windows-msvc`) | `./scripts/build-release.ps1 -Arch arm64` | `windows-11-arm` |
| **Linux `x64`** (`x86_64-unknown-linux-gnu`) | `./scripts/build-release.sh linux-x64` | `ubuntu-22.04` |
| **Linux `arm64`** (`aarch64-unknown-linux-gnu`) | `./scripts/build-release.sh linux-arm64` | `ubuntu-24.04-arm` |

The cross-platform workflow (`release-v4.yml`, synced at `.github/workflows/release-v4.yml`) resolves `WORKING_DIR` automatically (`v4.0.0` in the monorepo, or `.` if `v4.0.0/` is pushed as its own repository) and publishes an official GitHub Release with all 6 platform builds plus a combined `SHA256SUMS.txt` on any `v4.*` tag push.
