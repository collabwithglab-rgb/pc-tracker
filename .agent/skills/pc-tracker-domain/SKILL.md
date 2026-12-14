---
name: pc-tracker-domain
description: Rules and patterns for modifying PC Tracker pure domain engines, IndexedDB atomic storage, AppSettings, maintenance routines, and 6-locale i18n.
---

# PC Tracker Domain, Storage & i18n Playbook

## 1. Pure Domain Architecture (`src/domain/`)
- Keep every engine in `src/domain/` 100% pure TypeScript: no React, no `window`/`document`, no `IndexedDB`, and **no imports from `src/storage/`**.
- Never store derived fields (`status`, `netCost`, `daysInUse`, `MaintenanceReminder`) in IndexedDB. Always compute them via `lifecycleEngine.ts`, `financialEngine.ts`, `historyEngine.ts`, and `maintenanceSchedulerEngine.ts`.
- Preserve immutability of Checkpoints (`checkpointEngine.ts`): never rewrite a saved checkpoint snapshot when historical events change; surface discrepancies via `detectCheckpointDiscrepancy`.

## 2. Atomic Persistence (`src/storage/`)
- All multi-entity writes must use a single multi-store `readwrite` transaction in `src/storage/indexedDB.ts` (see `saveUpgradeAtomic`, `saveBatchComponentsWithEventsAtomic`, `applyAiPatchAtomic`, `replaceAllDataAtomic`).
- When extending `AppSettings` (`src/types/database.ts`), keep new fields optional and normalize them safely inside `normalizeSettings` (`src/storage/storageService.ts`) so `schemaVersion: 1` backups remain 100% backward compatible.
- In `src/storage/storageService.ts`, import pure helpers directly from their specific `src/domain/<file>` module (not the `../domain` barrel) to avoid ESM circular initialization issues.

## 3. 6-Locale i18n & Anti-Regression Ratchet
- Supported locales (`src/locales/registry.ts`): `it` (master), `en`, `es`, `fr`, `de`, `zh`.
- Every new key added to `it.json` must be added to all 5 other JSON files with identical `{param}` placeholders and CLDR `_one` plural variants when `{count}` is present.
- Never introduce hardcoded Italian words or accents in any new `.ts`/`.tsx` file under `src/` (enforced by `src/locales/__tests__/hardcodedStringsRatchet.test.ts`).
- Always verify with:
  ```powershell
  node ./node_modules/vitest/vitest.mjs run src/locales/__tests__/i18nParity.test.ts src/locales/__tests__/hardcodedStringsRatchet.test.ts
  ```
