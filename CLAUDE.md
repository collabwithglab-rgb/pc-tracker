# CLAUDE.md — Claude Code Instructions for PC Tracker

This repository uses [`AGENTS.md`](AGENTS.md) as the shared coding-agent map and [`GEMINI.md`](GEMINI.md) as the permanent architectural specification.

## Before Editing Code
1. Read `AGENTS.md` (fast architecture map, test gates, and guardrails).
2. Read `GEMINI.md` for full domain semantics, UI philosophy (Dual-Layer `Overview`/`Detailed` & Anti AI-Slop), and Git workflow rules.
3. Check the relevant skill under `.agent/skills/`:
   - `.agent/skills/pc-tracker-domain/SKILL.md`
   - `.agent/skills/pc-tracker-tauri-win32/SKILL.md`
   - `.agent/skills/pc-tracker-ai-patch/SKILL.md`

## Essential Guardrails
- **IndexedDB Single Source of Truth** (`src/storage/indexedDB.ts`): never add static `status` fields or duplicate domain records in `localStorage`.
- **Vanilla CSS only**: zero Tailwind/MUI/Bootstrap; centralize styles in `src/styles/components.css`.
- **6-Locale i18n Parity & Ratchet**: every new user-facing string goes into all 6 files (`src/locales/{it,en,es,fr,de,zh}.json`); zero hardcoded Italian strings in new `src/` files.
- **Live MCP Bridge Safety (`src-tauri/src/mcp_bridge.rs`, `mcp_server.rs`)**: Named Pipe IPC is strictly restricted to the current Windows user SID (`PIPE_REJECT_REMOTE_CLIENTS`, zero TCP ports); Tier 1 tools are read-only, while Tier 2 (`propose_changeset`) and Tier 3 (`propose_windows_action`) strictly require in-app Human-in-the-Loop confirmation.
- **Privacy Gate**: zero `.json`/`.csv` files in `public/` or `dist/`.
- **Verification**: always pass `npm run build`, `npm test`, `npm run audit:privacy`, and (if Rust touched) `cargo test --manifest-path src-tauri/Cargo.toml`.
