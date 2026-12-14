# Architettura di Integrazione AI & Coding Agent — PC Tracker

> Documento tecnico di riferimento per l'integrazione di **PC Tracker** con AI conversazionali (ChatGPT, Gemini, Claude, ecc.) e Coding Agent (**Antigravity**, **Claude Code**, **Codex**), preservando al 100% i principi **open-source**, **local-first**, **zero-telemetry** e **IndexedDB Single Source of Truth**.

---

## 1. Strategia a 3 Pilastri

### Pilastro 1 — Modalità Zero-Friction "Chiedi alla tua AI" (Implementato — Fase 1)
Pensato per tutti gli utenti (anche non tecnici): **zero API key**, **zero configurazioni cloud**, funziona con qualsiasi AI già usata dall'utente.

1. **Prompt Builder Contestuale (`src/domain/aiContextEngine.ts`)**:
   - Genera in 1 click un prompt localizzato in base allo scenario:
     - `setup_rig`: parte dal rilevamento hardware reale Windows (`detectHardware`) per guidare l'utente a completare PSU, Case, Dissipatore, Monitor, prezzi, date e vecchi pezzi.
     - `update_and_upgrades`: traduce acquisti, vendite, spese extra e upgrade descritti in linguaggio naturale in patch strutturate riutilizzando gli ID esistenti.
     - `diagnostics_and_care`: allega stato salute e sensori reali (`SystemFactsInput`) per ottenere analisi tecniche, voci di manutenzione, routine periodiche e profili di tuning.
     - `preferences_and_routines`: configura identità PC, tema, valuta, UI mode e scheduler.
   - Privacy controllata dall'utente (toggle `includePrices`, allegati hardware/diagnostica on-demand, esclusione totale delle ricevute binarie).
2. **Import Strutturato Deterministico (`src/domain/aiPatchEngine.ts`)**:
   - Estrae automaticamente il JSON da risposte chat (anche con testo prima/dopo o blocchi ```` ```json ````) con difesa anti prototype-pollution (CWE-1321).
   - Valida ogni singola operazione tramite i motori di dominio esistenti (`validateComponent`, `validateLifecycleSequence`, `validateMaintenanceEntry`, `validateTuningProfile`, `normalizeMaintenanceRoutines`).
   - Se la validazione fallisce, elenca gli errori esatti con percorso JSON e offre **"Copia prompt di correzione per l'AI"** (`buildAiRepairPrompt`).
   - Mostra una **Preview Diff interattiva** con checkbox selettive e gestione automatica delle dipendenze prima del commit atomico su IndexedDB (`applyAiPatchAtomic`).

### Pilastro 2 — Mappa AI & Coding Agent Workspace Bridge (Implementato — Fase 2)
Progettato per chi usa **Antigravity**, **Claude Code** o **Codex** sia per sviluppare sul repository sia per automatizzare il proprio PC personale.

#### A. Mappa del Repository (Developer / Contributor)
- `AGENTS.md`: mappa canonica letta nativamente da Antigravity e Codex.
- `CLAUDE.md`: entrypoint dedicato per Claude Code sincronizzato con `AGENTS.md` e `GEMINI.md`.
- `.agent/skills/`: playbook specializzati (`pc-tracker-domain`, `pc-tracker-tauri-win32`, `pc-tracker-ai-patch`).

#### B. AI Workspace Locale per Utente Finale (`src/domain/aiWorkspaceEngine.ts` + `src/services/aiWorkspaceService.ts`)
Poiché IndexedDB risiede all'interno di WebView2 (storage binario opaco/bloccato a processi esterni), PC Tracker espone un **bridge sicuro su cartella autorizzata**:
- Con 1 click (**Prepara / Aggiorna Workspace**), PC Tracker genera nella cartella scelta dall'utente:
  - `AGENTS.md` e `CLAUDE.md` orientati ai dati personali del PC.
  - `schema/ai-changeset.schema.json` (JSON Schema Draft 2020-12 generato in codice — zero `.json` in `public/` o `dist/`).
  - `context/rig-state.json` (stato compatto senza blob ricevute) e `context/system-facts.json` (hardware detection + diagnostica Win32).
  - `skills/` (`setup-and-enrich-rig.md`, `diagnose-and-optimize.md`, `log-upgrade-or-movement.md`).
  - `inbox/` (drop-box dove l'agente salva `*.pctracker-patch.json`) e `inbox/applied/`.
- In-app l'utente sceglie **Antigravity / Claude Code / Codex**, copia percorso + prompt in 1 click e usa **Controlla `inbox/`** (o Drag & Drop del file `.pctracker-patch.json` sulla finestra) per aprire la stessa Anteprima Diff & conferma atomica del Pilastro 1.

#### C. Live Local MCP Bridge (`stdio` + Named Pipe IPC) (Implementato — Fase 3)
Per interazione live in tempo reale senza export manuale del workspace né dipendenze Node.js esterne:
- **Server MCP `stdio` integrato nel binario nativo (`pc-tracker.exe --mcp-server`)**: gestito in `src-tauri/src/mcp_server.rs`, compatibile out-of-the-box anche nell'installazione desktop NSIS su **Antigravity** (`mcp_config.json`), **Claude Code** (`.mcp.json` / `claude mcp add`) e **Codex** (`config.toml` / `codex mcp add`).
- **Windows Named Pipe Locale con Isolamento per Utente (`src-tauri/src/mcp_bridge.rs`)**: l'istanza Tauri attiva espone una pipe locale per-user (`\\.\pipe\pc-tracker-mcp-<user>`) protetta da Security Descriptor SDDL limitato esclusivamente al SID dell'utente Windows corrente e `SYSTEM`, con flag `PIPE_REJECT_REMOTE_CLIENTS` e `FILE_FLAG_FIRST_PIPE_INSTANCE` (**ZERO porte TCP aperte**). Disattivabile istantaneamente tramite `AppSettings.mcpBridgeEnabled` (in Impostazioni e nella tab **Live MCP**).
- **7 Tool MCP a 3 Tier di Sicurezza**:
  - **Tier 1 (Read-Only)**: `get_rig_summary`, `list_components`, `run_hardware_detection`, `get_diagnostics_snapshot` (con flag opzionale `includeExtendedProbes`), `get_monitoring_snapshot`. Le ricevute binarie non vengono mai esposte.
  - **Tier 2 (Staged Write — Human-in-the-Loop)**: `propose_changeset` → sanifica chiavi prototype-pollution, valida lo scheletro `AiChangeSet v1`, accoda la proposta in memoria ed emette `mcp://proposal-received` aprendo in PC Tracker la modale **Anteprima Diff & Conferma atomica** (`applyAiPatchAtomic`). **ZERO scritture silenziose su IndexedDB.**
  - **Tier 3 (System / UAC Tools — Human-in-the-Loop)**: `propose_windows_action` → valida contro allowlist esplicita di 14 azioni `windows_tools.rs` + motivo tecnico, accoda la richiesta ed emette `mcp://windows-action-proposed` guidando l'utente alla conferma esplicita (doppia conferma + UAC) dentro PC Tracker. **MAI** esecuzione silenziosa.

### Pilastro 3 — Valutazione BYOK (Posticipato / Opzionale — Fase 4+)
- Non incluso nelle fasi iniziali perché introduce attrito (chiavi API a consumo), complessità di sicurezza (le chiavi non devono mai stare in chiaro in IndexedDB/localStorage ma cifrate con Windows DPAPI in Rust + CSP dedicata) e traffico HTTP verso provider terzi.
- Eventuale futura apertura opt-in partendo da **LLM locali (`Ollama` / `LM Studio` su `localhost`)** coerenti con la filosofia local-first.

---

## 2. Contratto `AiChangeSet v1`

```json
{
  "patchVersion": 1,
  "mode": "merge",
  "summary": "Short human-readable description",
  "settingsPatch": {
    "rigName": "My Rig",
    "uiMode": "overview",
    "accentColor": "cyan",
    "scheduler": { "enabled": true, "notificationMode": "important_only", "leadTimeDays": 3 }
  },
  "upsertComponents": [
    {
      "ref": "psu-1",
      "category": "psu",
      "brand": "Seasonic",
      "name": "Focus GX-850",
      "model": "ATX 3.1",
      "powerRating": 850,
      "events": [
        { "type": "PURCHASE", "date": "2026-12-01", "price": 139.9, "store": "Amazon" },
        { "type": "INSTALL", "date": "2026-12-01", "slotOrLocation": "PSU Bay" }
      ]
    }
  ],
  "addEvents": [],
  "recordUpgrades": [],
  "addMaintenance": [],
  "addTuningProfiles": [],
  "upsertRoutines": [
    {
      "id": "routine-filters",
      "title": "Clean dust filters",
      "type": "filter_cleaning",
      "intervalDays": 90,
      "enabled": true
    }
  ]
}
```

### Garanzie di Sicurezza Human-in-the-Loop
- **Zero scritture silenziose**: nessun agente o AI scrive mai su IndexedDB senza Anteprima Diff e conferma esplicita dell'utente.
- **Zero perdita dati**: `receipts`, `checkpoints` e `optimizationHistory` sono sempre preservati; il commit avviene in un'unica transazione atomica ACID (`applyAiPatchAtomic`) con rollback automatico su errore.
- **Zero esecuzione silenziosa di tool Windows/UAC**: i tool di `src-tauri/src/windows_tools.rs` restano vincolati all'interazione esplicita dell'utente.
