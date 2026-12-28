<img src=".github/assets/logo.png" width="96" alt="PC Tracker logo">

# PC Tracker — Hardware Lifecycle, Diagnostics & AI Workspace

[![Release](https://img.shields.io/github/v/release/collabwithglab-rgb/pc-tracker?color=38bdf8&label=Release&logo=windows)](https://github.com/collabwithglab-rgb/pc-tracker/releases/latest)
[![CI](https://github.com/collabwithglab-rgb/pc-tracker/actions/workflows/ci.yml/badge.svg)](https://github.com/collabwithglab-rgb/pc-tracker/actions/workflows/ci.yml)
[![Tests](https://img.shields.io/badge/tests-1250%20Vitest%20%7C%2083%20Rust%20passed-10b981.svg)](https://github.com/collabwithglab-rgb/pc-tracker)
[![Locales](https://img.shields.io/badge/locales-6%20(IT%20%C2%B7%20EN%20%C2%B7%20ES%20%C2%B7%20FR%20%C2%B7%20DE%20%C2%B7%20ZH)-38bdf8.svg)](src/locales/)
[![TypeScript](https://img.shields.io/badge/typescript-strict%20100%25-3178c6.svg)](https://www.typescriptlang.org/)
[![Platform](https://img.shields.io/badge/platform-Windows%20x64-0078d4.svg?logo=windows)](https://github.com/collabwithglab-rgb/pc-tracker/releases/latest)
[![Architecture](https://img.shields.io/badge/architecture-Local--First%20%7C%20Zero--Telemetry-818cf8.svg)](https://github.com/collabwithglab-rgb/pc-tracker)
[![License](https://img.shields.io/badge/license-MIT-10b981.svg)](LICENSE)

> **PC Tracker** is a 100% open-source, **local-first**, **zero-telemetry** Windows desktop application engineered for hardware enthusiasts, custom PC builders, and power users. It tracks the full event-driven lifespan of every component you own, calculates deterministic lifecycle finances across generational upgrades, runs native Win32 hardware telemetry and diagnostics, and integrates natively with both conversational AIs and coding agents (**Antigravity**, **Claude Code**, **Codex**) without requiring any API key or cloud account.

---

## 📥 Download & Installation

Get the latest signed Windows installer (`.exe`) directly from the official GitHub release:

👉 **[Download PC Tracker v1.1.2 (Latest Release)](https://github.com/collabwithglab-rgb/pc-tracker/releases/latest)**

- **Zero Admin Rights Required**: Installs cleanly into `%LOCALAPPDATA%` with a dark hardware-branded, multi-language NSIS installer (`IT`, `EN`, `ES`, `FR`, `DE`, `ZH`).
- **Cryptographically Signed Auto-Updates**: Background update checks verified via **Minisign Ed25519** signatures.
- **Instant Clean Start**: Launches ready to use — configure manually, detect your current Windows hardware in one click, or onboard with your preferred AI.

> [!NOTE]
> **Versioning Realignment (`v0.1.0–v0.9.0 → v1.0.0`)**: Prior pre-1.0 builds (including legacy `v3.1.0`–`v3.2.1` and earlier `v1.0.0`–`v1.0.3` iterations) have been cleanly renumbered to `v0.4.0`–`v0.9.0` so this milestone marks the official **v1.0.0** release. If you previously installed an earlier build (`v3.2.1` or `v1.0.3`), download and run the **v1.0.0** installer manually once (all local IndexedDB data, receipts, and checkpoints are preserved). From `v1.0.0` onward, automatic updates resume normally.

---

## 💡 Core Philosophy: Local-First, Clean Dual-Layer UI & Zero-Telemetry

1. **100% Local-First & IndexedDB Single Source of Truth**: Every component, event, receipt blob, checkpoint, and setting lives exclusively in your local **IndexedDB** (`pc_tracker_db`). No cloud logins, no mandatory accounts, no telemetry beacons.
2. **Event-Driven Lifecycle (No Static Status Tables)**: Hardware status (`IN_USE`, `IN_STORAGE`, `SOLD`, `GIFTED`, `DISPOSED`), historical builds, and all four financial metrics are computed deterministically from chronological events (`PURCHASE`, `INSTALL`, `UNINSTALL`, `SALE`, `EXTRA_EXPENSE`, `GIFT`, `DISPOSAL`).
3. **Dual-Layer Interface (`Overview` vs `Detailed`) & Native `F11` Fullscreen**:
   - **Overview (Default)**: Clean 4-section sidebar (*Dashboard*, *My PC*, *Archive*, *Settings*), minimal translucent header, collapsible sidebar, and zero cognitive overload.
   - **Detailed (Power-User)**: Unlocks all 10 sections (*Time Travel*, *Upgrades*, *Marketplace*, *Statistics*, *PC Care Center*, *Wiki*) and deep diagnostic/customization panels in one click — sharing the exact same unified calm left-rail Settings layout with live cross-section search (adding dedicated *Views* & *Reminders* sections) plus native borderless `F11` fullscreen support.
4. **Handcrafted Vanilla CSS ("Anti AI-Slop")**: Zero external CSS frameworks (no Tailwind/Bootstrap/MUI). Centralized design tokens in `src/styles/` with functional color semantics and `JetBrains Mono` monetary alignment.

---

## 🤖 AI Integration & Coding Agent Bridge (100% Local-First, Zero API Keys)

PC Tracker is built from the ground up to work seamlessly both for users who configure everything by hand and for users who want AI assistance or full coding-agent automation — while keeping strict **Human-in-the-Loop** safety.

### 1. Zero-Friction "Ask Your AI" Hub (ChatGPT, Gemini, Claude, Local LLMs)
- **4 Contextual Prompt Modes**: Generate ready-to-paste prompts tailored to your current goal (*Initial Rig Setup*, *Updates & Upgrades*, *Diagnostics & PC Care*, *Preferences & Maintenance Routines*), automatically embedding your compact rig state (binary receipts excluded) and live Windows hardware scan.
- **Deterministic `AiChangeSet v1` Engine**: Paste any AI response (even wrapped in prose or Markdown fences); PC Tracker extracts, validates, and normalizes the structured patch deterministically.
- **Interactive Diff Preview & Self-Repair**: Review every proposed component, event, upgrade, setting, and recurring routine with per-item checkboxes before touching the database. If the AI returned malformed JSON, copy a 1-click self-repair prompt with exact validation errors.
- **Single-Transaction ACID Commit**: Confirmed changes commit atomically to IndexedDB (`merge` default or `replace_rig_data`), always preserving your Receipt Vault and historical Checkpoints.

### 2. Local AI Workspace Bridge (**Antigravity**, **Claude Code**, **Codex**)
- **1-Click Workspace Sync**: Pick any local folder in **AI Assistant → Connect Coding Agent** and PC Tracker materializes a complete, self-documenting workspace:
  - `AGENTS.md` & `CLAUDE.md` — Operational rules and patch authoring instructions.
  - `schema/ai-changeset.schema.json` — Dynamically generated JSON Schema for `AiChangeSet v1`.
  - `context/rig-state.json` & `context/system-facts.json` — Sanitized snapshot of your build and Windows hardware facts.
  - `skills/*.md` — Focused playbooks for rig curation and patch validation.
  - `inbox/` — Drop-box folder for `*.pctracker-patch.json` files authored by your coding agent.
- **Human-in-the-Loop Inbox Review & Global Drag-and-Drop**: Scan `inbox/` directly inside PC Tracker (or drag and drop any `*.pctracker-patch.json` anywhere onto the app window), inspect the exact diff, confirm atomic apply, and automatically archive processed patches to `inbox/applied/`.
- **Tailored 1-Click Agent Prompts**: Copy pre-crafted starter prompts specifically formatted for **Antigravity**, **Claude Code**, and **Codex**.

### 3. Live Local MCP Bridge (`stdio` + Windows Named Pipe — Phase 3)
Connect **Antigravity**, **Claude Code**, or **Codex** directly to a running PC Tracker instance in real time — **zero external Node.js installation required** (the MCP `stdio` server is built straight into `pc-tracker.exe --mcp-server`):
- **Per-User Isolated Named Pipe IPC (`src-tauri/src/mcp_bridge.rs`)**: Listens on a local per-user Windows Named Pipe (`\\.\pipe\pc-tracker-mcp-<user>`) protected by a Windows user SID Security Descriptor and `PIPE_REJECT_REMOTE_CLIENTS` (**zero open TCP ports**). Toggle ON/OFF anytime from **AI Hub → Live MCP** or **Settings**.
- **7 MCP Tools Across 3 Human-in-the-Loop Security Tiers**:
  - **Tier 1 (Read-Only)**: `get_rig_summary`, `list_components`, `run_hardware_detection`, `get_diagnostics_snapshot` (with optional `includeExtendedProbes`), and `get_monitoring_snapshot`. Binary receipt blobs are never exposed.
  - **Tier 2 (Staged Write)**: `propose_changeset` — validates and queues an `AiChangeSet v1` patch, automatically surfacing the in-app **Diff Preview** for explicit user confirmation and atomic ACID commit to IndexedDB. **Zero silent DB writes.**
  - **Tier 3 (System / UAC Tools)**: `propose_windows_action` — queues an allowlisted PC Care maintenance action with technical rationale in the Live MCP queue for explicit user confirmation. **Never executes UAC or system tools silently.**
- **1-Click Client Registration (`AI Hub → Live MCP`)**:
  - **Antigravity** (`~/.gemini/antigravity/mcp_config.json`) & **Claude Code** (`.mcp.json` / `claude mcp add`):
    ```json
    {
      "mcpServers": {
        "pc-tracker": {
          "command": "%LOCALAPPDATA%\\PC Tracker\\pc-tracker.exe",
          "args": ["--mcp-server"]
        }
      }
    }
    ```
  - **Codex** (`~/.codex/config.toml` / `codex mcp add`):
    ```toml
    [mcp_servers.pc-tracker]
    command = "%LOCALAPPDATA%\\PC Tracker\\pc-tracker.exe"
    args = ["--mcp-server"]
    ```

### 4. Repository AI Maps for Contributors
Developing or customizing PC Tracker with an AI coding agent? The repository ships with built-in architectural maps and playbooks:
- [`AGENTS.md`](AGENTS.md) & [`CLAUDE.md`](CLAUDE.md) — Fast repository map, core invariants, and verification gates.
- [`GEMINI.md`](GEMINI.md) — Primary architectural constitution and design decisions.
- [`.agent/skills/`](.agent/skills/) — Dedicated engineering skills (`pc-tracker-domain`, `pc-tracker-tauri-win32`, `pc-tracker-ai-patch`).
- [`docs/ai-integration.md`](docs/ai-integration.md) — Full AI integration architecture, safety boundaries, BYOK trade-off analysis, and Phase 3 Live MCP Bridge specification.

---

## 🌟 Key Features & Functional Tour

```
┌────────────────────────────────────────────────────────────────────────────────┐
│                           PC TRACKER v1.1.2 ECOSYSTEM                          │
├─────────────────────────────────┬──────────────────────────────────────────────┤
│ 🤖 AI Assistant Hub             │ Zero-key prompts, AiChangeSet v1 Diff & ACID │
│ 🔌 Live Local MCP Bridge        │ --mcp-server stdio + per-user Named Pipe IPC │
│ 🧩 Coding Agent Workspace       │ 1-click folder sync + inbox/ for AI agents   │
│ 🪟 Dual-Layer UI Mode           │ Overview (4 core views) ↔ Detailed (10 views)│
│ 📊 Pure SVG Analytics Charts    │ History timeline (Cum./Yearly) & Rig Donut   │
│ 🖥️ My Current Rig               │ 2-row deck, spotlight, 2x2 workbench & PSU   │
│ 💰 4-Metric Financial Engine    │ Purchased, Recovered, Net Cost, Active Rig   │
│ ⏳ Time Travel & Checkpoints    │ Frosted transport console & frozen snapshots │
│ ⚡ Power Budget & PSU Sizing     │ Real-time TDP, 12V headroom & PCIe cables    │
│ 🧾 Receipt Vault & Warranty     │ In-IndexedDB Blob storage & expiry counters  │
│ 🛒 Marketplace Generator        │ 1-click listings for eBay, Subito, Vinted    │
│ 🔍 Global Command Palette       │ Ctrl+K fuzzy search, actions & deep links    │
│ ⚖️ Rig Comparison Tool          │ Side-by-side Hardware, Cost & TDP deltas     │
│ 🩺 PC Care Center & Win32 FFI   │ NVML, AMD ADL, Health Score 0-100 & Routines │
│ 🎛️ Unified Calm Settings        │ Overview & Detailed rail + live cross search │
│ 📰 Master-Detail Changelog      │ Scrollable version rail & grouped What's New │
│ 🖥️ Native F11 Fullscreen        │ Borderless Tauri 2 fullscreen + Ctrl+K toggle│
│ 📦 Portable Backup & Restore    │ Versioned JSON (schemaVersion: 1) & CSV      │
└─────────────────────────────────┴──────────────────────────────────────────────┘
```

### 1. 🖥️ My Current Rig, SVG Analytics & Hardware Lifecycle
- **Pure SVG Dashboard Storytelling**: Interactive zero-dependency SVG charts showing your PC's financial history (*Cumulative* & *Yearly* modes across Purchased, Net Cost, Rig Value, and Sales Recovered with upgrade milestones) paired with a Current Rig Cost Breakdown Donut chart.
- **Refined 2-Row Rig Deck**: Balanced spotlight + spec sheet + 2x2 workbench layout with compact Power Budget gauge, organized visual slots across Core, Storage & Cooling, Power & Chassis, and Displays & Peripherals.
- Tracks exact active installation days per component and supports atomic component swaps (`UNINSTALL` old + `INSTALL` new) and generational upgrade wizards.

### 2. 💰 4-Metric Disambiguated Financial Engine
1. **Historical Total Purchased**: Gross total across all hardware purchases and extra modifications (custom cables, thermal pads, waterblocks).
2. **Total Recovered from Sales**: Net revenue recovered from selling retired parts (subtracting shipping costs and platform fees).
3. **Historical Net Cost**: True lifetime out-of-pocket spend (`Total Purchased - Total Recovered`).
4. **Current Rig Cost**: Historical acquisition cost of only the components currently mounted inside your case.

### 3. ⏳ Time Travel, Immutable Checkpoints & Cross-Page Frosted Glass
- **Dynamic Time Travel**: Jump to any historical date (`YYYY-MM-DD`) using the unified frosted-glass transport console to deterministically reconstruct the exact PC configuration you had on that day.
- **Frozen Checkpoints**: Capture immutable milestone snapshots (*"RTX 4090 Upgrade"*, *"2026 Workstation"*) with transparent discrepancy detection if historical events are edited later.
- **Unified Glass Design System & Calm Settings**: Clean translucent surfaces (zero vertical left accent stripes) across Component Detail, Archive, Statistics, Marketplace, Mini-Wiki, and Settings — where both `Overview` and `Detailed` modes share the exact same sticky left-rail layout with real-time cross-section search (`Views` & `Reminders` added seamlessly in Detailed).
- **Master-Detail What's New & Native `F11` Fullscreen**: Redesigned two-column **What's New** modal with a scrollable release rail (`v0.1.0`–`v1.1.2`), grouped category cards, and native `F11` borderless fullscreen on Tauri 2 Windows Desktop (with Web Fullscreen API fallback and `Ctrl+K` Command Palette action).

### 4. ⚡ Power Budget, 🧾 Receipt Vault, 🛒 Marketplace & ⚖️ Rig Comparison
- **Power Budget & PSU Headroom**: Aggregate TDP estimation, PSU load zone indicators (Optimal 50–70%, Safe 70–85%, Warning >85%), and 8-pin / 12V-2x6 connector checks.
- **Receipt Vault**: Store PNG, JPG, WebP, or PDF invoices directly as local IndexedDB Blobs with live warranty expiration countdowns.
- **Marketplace Listing Generator**: Generate structured sales descriptions for **eBay**, **Subito.it**, **Vinted**, and hardware forums with real usage stats.
- **Command Palette (`Ctrl+K`) & Rig Comparison**: Navigate anywhere from the keyboard and diff any two builds or checkpoints side by side with a 1-click swap (`⇄`).

---

## 🩺 PC Care Center, Maintenance Routines & Native Win32 Diagnostics

Powered by direct Rust Win32 FFI bindings with zero background bloat and automatic smart-pause when minimized:

```
┌─────────────────────────────────────────────────────────────────────────────┐
│                        PC CARE CENTER ARCHITECTURE                          │
├─────────────────────────────────────────────────────────────────────────────┤
│  Win32 API (GetSystemTimes, GlobalMemoryStatusEx, PSAPI, CfgMgr32, EVTX)    │
│  NVIDIA NVML (Dynamic FFI)  │  AMD Radeon ADL (Dynamic FFI)                 │
│  Windows IP Helper (NetAPI) │  Native Wi-Fi wlanapi.dll                     │
└──────────────────────────────────────┬──────────────────────────────────────┘
                                       ▼
┌─────────────────────────────────────────────────────────────────────────────┐
│                    DETERMINISTIC HEALTH ENGINE (0-100)                      │
│      Strict Penalty Rules • Diagnostic Coverage • Anti-Double Penalty       │
└──────────────────────────────────────┬──────────────────────────────────────┘
                                       ▼
┌─────────────────────────────────────────────────────────────────────────────┐
│  • Care Overview (Health Score, Findings & Safe One-Click System Tools)     │
│  • Live Monitoring (CPU, RAM, NVIDIA NVML / AMD ADL GPU, S.M.A.R.T.)        │
│  • Hardware Diagnostics (Displays, WASAPI Audio, Ethernet Link, Wi-Fi RSSI) │
│  • Startup Apps (StartupApproved\Run) & On-Demand ICMP Network Benchmark    │
│  • Recurring Maintenance Routines & Persistent Smart Scheduler Reminders    │
│  • Comprehensive Health Report Export (Structured Markdown & JSON)          │
└─────────────────────────────────────────────────────────────────────────────┘
```

- **Live Multi-Vendor GPU Telemetry**: Dynamic FFI for **NVIDIA** (`nvml.dll`) and **AMD Radeon** (`atiadlxx.dll` / `atiadlxy.dll`) covering VRAM, clocks, edge & hotspot (Tjunction) temperatures, and fan RPMs.
- **Deep Win32 Diagnostics**: Intercepts `CfgMgr32` device errors (Code 43/10/28), `PSAPI` memory commit pressure, **WHEA** / **Kernel-Power 41** / NTFS event logs, Windows SCM service health, 100 Mbps Ethernet link downgrades, Wi-Fi band/RSSI (`wlanapi.dll`), refresh-rate caps (e.g., 144Hz panel stuck at 60Hz), and WASAPI audio endpoints.
- **Recurring Maintenance Routines**: Define custom recurring routines (dust filter cleaning, thermal paste inspection, backup cadence, S.M.A.R.T. checks) manually or via `AiChangeSet v1` patches, integrated into the persistent in-app reminder scheduler.

---

## 🌐 Internationalization (100% 6-Locale Coverage) & Multi-Currency

- **6 Complete Native Languages**: **Italian (`it`)**, **English (`en`)**, **Spanish (`es`)**, **French (`fr`)**, **German (`de`)**, and **Simplified Chinese (`zh`)** — **4,217 keys per language** with automated **100% 1:1 key and `{param}` parity tests** across UI, pure domain engines, diagnostics, CSV exports, and modals.
- **Native 6-Language Mini-Wiki & Master-Detail Changelog**: All **12 Wiki categories**, **32 built-in knowledge base articles** (including the AI & Live MCP Bridge guide), and every historical **What's New** release (`v0.1.0`–`v1.1.2`) in the Master-Detail viewer are natively translated in all 6 languages with zero English fallback.
- **Zero-Hardcoded String Ratchet (`{}`)**: Automated Vitest guard (`hardcodedStringsBaseline.json` at `0 files / 0 lines`) prevents hardcoded user-facing strings from ever re-entering the codebase.
- **Multi-Currency Formatting**: Switch seamlessly between **EUR (€)**, **USD ($)**, **GBP (£)**, **CHF**, **CAD**, **AUD**, **JPY (¥)**, and custom currencies with instant UI updates.

---

## 🔒 Privacy, Security & Data Sovereignty

| Area | PC Tracker Guarantee |
| :--- | :--- |
| **Data Storage** | 100% local in IndexedDB (`pc_tracker_db`) & `%LOCALAPPDATA%`. Zero remote databases. |
| **Tracking / Telemetry** | Zero analytics, zero crash beacons, zero outbound telemetry. |
| **AI Safety Boundary** | Human-in-the-Loop mandatory Diff Preview + ACID apply. Zero silent DB mutations or UAC execution. |
| **Network Requests** | Only GitHub Releases update checks (and optional user-triggered ICMP ping benchmarks). |
| **Backup Standard** | Versioned JSON (`schemaVersion: 1`) with pre-restore validation + CSV export. |
| **Privacy Audit Gate** | Automated CI check (`npm run audit:privacy`) ensuring zero `.json`/`.csv` datasets ship in `public/` or `dist/`. |

---

## 🗺️ Future Horizons (`v1.1+`)

- **All 3 Core AI Phases Delivered in `v1.0.0`**: Phase 1 (Zero-Friction "Ask Your AI"), Phase 2 (Local AI Workspace), and Phase 3 (Live Local MCP Bridge via `stdio` + Windows Named Pipe) are now 100% live and tested.
- **Optional Local LLM / BYOK Exploration (Post-1.0)**: Any future optional direct inference integration will remain strictly opt-in, starting with local-first runners (`Ollama` / `LM Studio` on `localhost`) and Windows DPAPI key protection (see [`docs/ai-integration.md`](docs/ai-integration.md)).

---

## 🛠️ Technology Stack & Quality Gates

- **Desktop Shell & Native Core**: [Tauri 2](https://v2.tauri.app/) (Rust Win32 FFI + Microsoft Edge WebView2 on Windows).
- **Frontend**: React 18 + TypeScript (`strict: true`) + Vite 6 + Vanilla CSS + [Lucide React](https://lucide.dev/).
- **Automated Quality Gates**:
  - **Vitest**: **1,247** unit & integration tests across **103** suites covering domain engines, ACID storage (including real `fake-indexeddb` integration), AI patch validation, Live MCP Bridge config/service adapters, 6-locale parity (4,217 keys, changelogs & Mini-Wiki), zeroed string ratchet, and UI contracts.
  - **Cargo Test**: **81** native Rust tests covering Win32 FFI, telemetry parsing, registry decoders, per-user SID Named Pipe IPC, scoped AI Workspace commands, and end-to-end JSON-RPC 2.0 MCP server flows.
  - **Type Safety & Privacy**: Zero `tsc --noEmit` errors and clean `npm run audit:privacy`.

---

## 💻 Local Development & Build

### Prerequisites
1. **Node.js** v20+
2. **Rust** stable toolchain (`x86_64-pc-windows-msvc`)
3. **Windows 10/11 x64**

### Commands

```powershell
# 1. Clone the repository
git clone https://github.com/collabwithglab-rgb/pc-tracker.git
cd pc-tracker

# 2. Install dependencies
npm install

# 3. Launch Tauri desktop app in live-reload dev mode
npm run tauri:dev

# 4. Run TypeScript strict check + production Vite build
npm run build

# 5. Run the complete frontend test suite
npm test

# 6. Run the Rust native test suite
cargo test --manifest-path src-tauri/Cargo.toml

# 7. Run the privacy & data-leak audit gate
npm run audit:privacy

# 8. Build the signed Windows NSIS installer
npm run tauri:build
```

---

## 🤝 Contributing

Contributions, bug reports, and hardware telemetry improvements are welcome! Before opening a Pull Request, check [`AGENTS.md`](AGENTS.md) / [`GEMINI.md`](GEMINI.md) and ensure all verification gates pass (`npm run build`, `npm test`, `cargo test`, `npm run audit:privacy`).

---

## 📄 License

Distributed under the **MIT License**. See [`LICENSE`](LICENSE) for details.

---

<p align="center">
  <b>PC Tracker</b> — Engineered with precision by <b><a href="https://github.com/collabwithglab-rgb">Peppe</a></b>
  (<a href="https://www.youtube.com/@giuseppz">YouTube @giuseppz</a> · <a href="https://www.instagram.com/giuseppz_/">Instagram @giuseppz_</a> · <a href="https://x.com/giuseppz_">X @giuseppz_</a> · <a href="https://github.com/collabwithglab-rgb">GitHub</a>)
</p>
