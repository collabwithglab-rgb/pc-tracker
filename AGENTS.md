# AGENTS.md — AI Coding Agent Map for PC Tracker

> Primary project memory & architectural constitution: [`GEMINI.md`](GEMINI.md).
> Read `GEMINI.md` first before making structural changes. This file provides the fast operational map for **Antigravity**, **Codex**, **Claude Code**, and other coding agents working on this repository.

---

## 1. Project Identity & Core Invariants

**PC Tracker** is a 100% open-source, **local-first**, **zero-telemetry** desktop application (Tauri 2 + React 18 + TypeScript `strict: true` + Vite 6 + Vanilla CSS + Rust Win32 FFI).

Non-negotiable invariants:
1. **IndexedDB Single Source of Truth**: All domain data lives exclusively in IndexedDB (`pc_tracker_db`, 9 object stores in `src/storage/indexedDB.ts`). Never duplicate domain data in `localStorage` or external servers.
2. **Event-Driven Lifecycle**: Never store a static `status` column on `Component`. Status (`IN_USE`, `IN_STORAGE`, `SOLD`, `GIFTED`, `DISPOSED`), historical rigs, and all 4 financial metrics are deterministically derived from chronological `ComponentEvent[]` via pure functions in `src/domain/`.
3. **Pure Domain Layer**: `src/domain/` must stay pure TypeScript with **zero React/DOM dependencies** and no upward imports from `src/storage/` (breaks circular dependencies).
4. **Vanilla CSS Only (Anti AI-Slop)**: Never install Tailwind, Bootstrap, or MUI. Centralize styles in `src/styles/variables.css`, `global.css`, and `components.css`. Preserve the dual-layer `overview` (4 core sidebar sections, minimal header) vs `detailed` (all 10 sections) UX architecture.
5. **Human-in-the-Loop AI Safety**: All AI-generated database modifications must pass through `AiChangeSet v1` (`src/domain/aiPatchEngine.ts`), show a deterministic Diff Preview, and commit atomically via `applyAiPatchAtomic` only after explicit user confirmation. Never execute UAC/destructive Windows tools silently.
6. **General-Purpose Privacy**: Never embed personal hardware datasets or static `.json`/`.csv` files in `public/` or `dist/`.

---

## 2. Fast Codebase Map

| Area | Path | Responsibility |
| :--- | :--- | :--- |
| **Domain Types** | `src/types/` | Strict TS contracts (`component`, `events`, `upgrade`, `database`, `checkpoint`, `maintenance`, `tuning`, `scheduler`, `diagnostics`, `aiIntegration`) |
| **Pure Engines** | `src/domain/` | `financialEngine`, `lifecycleEngine`, `historyEngine`, `upgradeEngine`, `validators`, `healthEngine`, `optimizationEngine`, `maintenanceSchedulerEngine`, `rigExportEngine`, `careReportExportEngine`, `aiContextEngine`, `aiPatchEngine`, `aiWorkspaceEngine`, `mcpBridgeEngine` |
| **Persistence** | `src/storage/` | `indexedDB.ts` (ACID transactions), `storageService.ts` (settings normalization + atomic commits), `backupService.ts` (versioned JSON/CSV), `migrations.ts` |
| **Reactive Store** | `src/store/PCContext.tsx` | React Context binding IndexedDB state, derived metrics, scheduler reminders, and atomic actions |
| **Native Adapters** | `src/services/` | `desktopService`, `hardwareDetectionService`, `windowsToolsService`, `diagnosticsService`, `monitoringService`, `aiWorkspaceService`, `mcpBridgeService`, `updaterService` |
| **UI Components** | `src/components/` | `ai/` (AI Assistant Hub + Live MCP Bridge), `layout/` (`AppShell`, `Header`, `Sidebar`, `GlobalModalsHost`), `quickSetup/`, `export/`, `backup/`, `maintenance/`, `settings/`, `components/`, `common/` |
| **Pages** | `src/pages/` | 10 routes (`DashboardPage`, `CurrentRigPage`, `ArchivePage`, `SettingsPage`, plus lazy-loaded `TimeTravelPage`, `UpgradesPage`, `MarketplacePage`, `StatsPage`, `MaintenancePage`, `WikiPage`) |
| **i18n (6 Locales)** | `src/locales/` | `registry.ts`, `translator.ts`, `currencyRegistry.ts`, and 1:1 parity JSONs (`it`, `en`, `es`, `fr`, `de`, `zh`) |
| **Rust / Win32 Core** | `src-tauri/src/` | `lib.rs` (38 Tauri commands), `main.rs` (`--mcp-server` entrypoint), `hardware.rs`, `windows_tools.rs`, `diagnostics.rs`, `monitoring.rs`, `mcp_bridge.rs` (Named Pipe IPC), `mcp_server.rs` (MCP JSON-RPC 2.0 `stdio`) |
| **AI Skills** | `.agent/skills/` | Task-specific engineering playbooks for domain, Win32 Tauri, and AI Patch authoring |

---

## 3. Mandatory Verification Gates (Run Before Finishing Any Task)

```powershell
# 1. TypeScript strict check + production Vite bundle
npm run build

# 2. Full Vitest suite (domain, storage, i18n 6-locale parity, hardcoded string ratchet, UI contracts)
npm test

# 3. Privacy & data-leak gate (zero .json/.csv in public/ or dist/, zero personal seed strings)
npm run audit:privacy

# 4. Native Rust unit tests (when modifying src-tauri/)
cargo test --manifest-path src-tauri/Cargo.toml
```

### Critical Automated Guardrails to Watch
- **`src/locales/__tests__/hardcodedStringsRatchet.test.ts`**: Any new `.ts`/`.tsx` file in `src/` must contain **zero hardcoded Italian words/accents** (and watch out for capitalized `Data` inside multi-word strings!). Put all user-facing copy in `src/locales/*.json` and resolve via `t(...)` / `translate(locale, ...)`.
- **`src/locales/__tests__/i18nParity.test.ts`**: All 6 locale files (`it`, `en`, `es`, `fr`, `de`, `zh`) must maintain **100% 1:1 key and `{param}` placeholder parity**.
- **`src/components/layout/__tests__/uiModeSimplification.test.ts`**: `OVERVIEW_SECTIONS` (4) and `DETAILED_ONLY_SECTIONS` (6) are strictly enforced (10 total `NavSection`s).
- **`scripts/privacy-audit.cjs`**: Never place `.json` or `.csv` files in `public/` or `dist/`.

---

## 4. Available Repo Skills

Consult the matching playbook in `.agent/skills/` before implementing features in that domain:
- `.agent/skills/pc-tracker-domain/SKILL.md` — Adding domain logic, events, settings, routines, or i18n keys.
- `.agent/skills/pc-tracker-tauri-win32/SKILL.md` — Modifying Rust Win32 commands, telemetry, or Tauri permissions.
- `.agent/skills/pc-tracker-ai-patch/SKILL.md` — Authoring/extending `AiChangeSet v1` patches and AI Workspace workflows.

See [`docs/ai-integration.md`](docs/ai-integration.md) for the complete AI integration architecture (Zero-Friction Prompt+Import, Coding Agent Workspace Bridge, and Phase 3 Live Local MCP Bridge via `--mcp-server` + Windows Named Pipe).
