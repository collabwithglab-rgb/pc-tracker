---
name: pc-tracker-ai-patch
description: Contract and validation rules for generating or extending AiChangeSet v1 payloads (*.pctracker-patch.json) and the local AI Workspace bridge.
---

# PC Tracker AI Patch (`AiChangeSet v1`) Playbook

## 1. Purpose
`AiChangeSet v1` (`src/types/aiIntegration.ts`) is the unified deterministic contract shared by:
1. **Zero-Friction "Ask Your AI"** (Prompt export -> ChatGPT/Gemini/Claude -> Paste JSON -> Preview Diff -> Atomic IndexedDB apply).
2. **Coding Agent AI Workspace** (`AGENTS.md`, `CLAUDE.md`, `schema/ai-changeset.schema.json`, `context/*.json`, `inbox/*.pctracker-patch.json`).

## 2. Core Rules
- Always include `"patchVersion": 1` and default to `"mode": "merge"`.
- Never emit static `"status"` fields on components.
- Never fabricate UUIDs: use symbolic `"ref"` keys for newly created components (`upsertComponents[].ref`) and link them via `componentRef`, `oldComponentRef`, `newComponentRef`, or `componentRefs`.
- For existing components, always reference the exact `componentId` from `context/rig-state.json` or the exported prompt context.
- Every date must be a valid Gregorian ISO date (`YYYY-MM-DD`).
- Lifecycle sequences (`PURCHASE`, `INSTALL`, `UNINSTALL`, `SALE`, `EXTRA_EXPENSE`, `GIFT`, `DISPOSAL`) are validated across existing + added events via `validateLifecycleSequence`.
- `recordUpgrades` automatically synthesizes missing `UNINSTALL` (on `oldComponent`), `INSTALL` (on `newComponent`), and optional `SALE` (`saleOldComponent`) events on the upgrade date.
- `upsertRoutines` creates/updates recurring `MaintenanceRoutine` entries persisted in `AppSettings.maintenanceRoutines` and evaluated deterministically by `maintenanceSchedulerEngine.ts`.

## 3. Protection Guarantees
- Prototype pollution keys (`__proto__`, `constructor`, `prototype`) are stripped during parsing.
- `receipts`, `checkpoints`, and `optimizationHistory` are **never deleted or overwritten** by AI patches (even in `replace_rig_data` mode).
- All writes execute in a single multi-store ACID IndexedDB transaction (`applyAiPatchAtomic`).
