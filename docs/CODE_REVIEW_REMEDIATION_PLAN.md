# Piano di Remediation Code Review — PC Tracker `v1.1.0`

> **Documento operativo pronto per l'Orchestratore AI.**
> Origine: [GitHub Issue #1 (`iz0eyj`)](https://github.com/collabwithglab-rgb/pc-tracker/issues/1) — Report completo su `https://git.uncino.eu/iz0eyj/pc-tracker` (cartella `review/`, incluso audit statico, probe dinamica e dimostrazioni formali in Lean 4.37.1).
> Baseline attuale: **`v1.0.2`** (commit `1f54580`, già pushato con link X e GitHub nei crediti).
> Obiettivo finale: **Release consolidata `v1.1.0`** — *Hardening Sicurezza Win32/UAC/MCP, Zero-Telemetry Reale, Invarianti di Dominio & Integrità Backup*.

---

## 0. Regole Operative e Invarianti per l'Orchestratore

### Invarianti Non Negoziabili (`AGENTS.md` & `GEMINI.md`)
1. **IndexedDB Single Source of Truth**: tutti i dati di dominio risiedono solo in IndexedDB (`pc_tracker_db`, 9 object store in `src/storage/indexedDB.ts`). Mai duplicare dati di dominio in `localStorage`.
2. **Event-Driven Lifecycle**: mai salvare uno `status` statico su `Component`. Stato, configurazione storica e 4 metriche finanziarie sono derivati cronologicamente da `ComponentEvent[]` tramite funzioni pure in `src/domain/`.
3. **Pure Domain Layer**: `src/domain/` deve restare TypeScript puro con **zero dipendenze React/DOM** e **zero import verso l'alto** (`src/storage/`, `src/store/`, `src/services/`).
4. **Vanilla CSS Only**: mai installare Tailwind, Bootstrap o MUI. Centralizzare gli stili in `src/styles/variables.css`, `global.css`, `components.css`. Preservare il dual-layer `overview` (4 sezioni) / `detailed` (10 sezioni).
5. **Human-in-the-Loop AI Safety**: tutte le mutazioni AI passano da `AiChangeSet v1` → Diff Preview → commit atomico dopo conferma esplicita. Mai eseguire tool UAC/distruttivi Windows silenziosamente.
6. **6-Locale 1:1 i18n Parity**: ogni nuova stringa utente va in tutti e 6 i file `src/locales/{it,en,es,fr,de,zh}.json` con identiche chiavi e placeholder `{param}`. Zero nuove stringhe italiane hardcoded nei file `.ts`/`.tsx` (`hardcodedStringsRatchet.test.ts`).
7. **Privacy Audit**: mai inserire `.json`/`.csv` in `public/` o `dist/`, mai inserire percorsi Windows personali o dataset reali nel repository.
8. **Shell Windows PowerShell 5.1**: non usare `&&` o `||`; usare `;` e verificare `$LASTEXITCODE`.

### Strategia Git a 3 Livelli
- **Livello 1 (Tranche locali)**: al termine di **ogni singolo blocco verificato verde**, eseguire **un `git commit` locale** (mai push intermedi!).
- **Livello 2 & 3 (Release consolidata)**: eseguire il `git push origin main --tags` una sola volta al termine del Blocco 5 con il tag annotato `v1.1.0`.

### Nota Sui Test Rust
- Il report `04` indicava `62` test Rust invece di `67` perché la verifica era eseguita su Linux; su **Windows** girano tutti e **`67`** (5 test sono sotto `#[cfg(target_os = "windows")]`). Non rimuovere né abbassare quel conteggio nei badge o nella documentazione.

### Mappa di Ownership File & Ordine / Parallelismo Consigliato

| Blocco | Aree / File Principali | Dipendenze | Esecuzione |
| :--- | :--- | :--- | :--- |
| **Blocco 1** | `src-tauri/src/*`, `src-tauri/examples/verify_facts.rs`, `src/components/ai/LiveMcpBridgeTab.tsx`, chiavi i18n `mcp_*` | Nessuna | **Parallelo con Blocco 3** (se su workspace separati) |
| **Blocco 3** | `src/domain/*` (escluso `aiPatchEngine.ts` per la parte UI/storage), nuovi test di regressione dominio | Nessuna | **Parallelo con Blocco 1** (se su workspace separati) |
| **Blocco 2** | `index.html`, `vite.config.ts`, `src-tauri/tauri.conf.json`, `src-tauri/capabilities/default.json`, `src/services/aiWorkspaceService.ts`, `src/components/components/ReceiptVaultModal.tsx`, `src/pages/ComponentDetailPage.tsx`, `src/components/common/Modal.tsx`, `scripts/tauri.cjs`, `scripts/privacy-audit.cjs`, `src/domain/__tests__/fixtures/userRigSeed.json` | Dopo **Blocco 1** (se si aggiungono comandi Rust per AI Workspace) | Sequenziale dopo Blocco 1 |
| **Blocco 4** | `src/storage/*`, `src/store/PCContext.tsx`, `src/domain/aiPatchEngine.ts`, `src/components/layout/AppShell.tsx`, `src/components/ai/AiAssistantModal.tsx`, `src/components/ai/AiPatchPreviewView.tsx` | Dopo **Blocco 3** (evita conflitti su `aiPatchEngine.ts` e `lifecycleEngine.ts`) | Sequenziale dopo Blocco 3 |
| **Blocco 5** | `.github/workflows/{ci,release}.yml`, `src/storage/__tests__/securityVulnerabilitiesFix.test.ts`, nuovi test `fake-indexeddb`, `README.md`, 6 file di versione + 6 changelog `v1.1.0` | Dopo **Blocchi 1–4** | **Sempre per ultimo** |

### Gate di Verifica Standard (a fine di ogni blocco)
```powershell
npm run build; if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }
npm test; if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }
npm run audit:privacy; if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }
# Quando viene toccato src-tauri/:
cargo test --manifest-path src-tauri/Cargo.toml; if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }
```

---

## Blocco 1 — Sicurezza Rust, Win32 FFI, UAC & Live MCP Hardening

**Obiettivo**: chiudere tutte le vulnerabilità critiche e ad alta priorità nel backend nativo `src-tauri/` e nella UI di conferma delle azioni MCP (`LiveMcpBridgeTab.tsx`).

### Interventi Obbligatori

#### 1.1 `RUST-CRIT-1` / `ST-CRIT-1` — Command Injection PowerShell Elevato (UAC) & Bug Espansione Variabili
- **File**: `src-tauri/src/windows_tools.rs:776-797, 1432-1444, 1594-1629, 3226`; `src-tauri/src/mcp_bridge.rs:880-892`; `src/components/ai/LiveMcpBridgeTab.tsx:298-305`
- **Problema**: `create_restore_point_native` fa solo `replace('\'', "''")`, poi `run_powershell_elevated_uac` inserisce l'intero script tra doppi apici `"..."` dove PowerShell valuta `$(...)`, `$var` e backtick. Inoltre `$res`/`$_` (e `$disks`/`$counters` in SMART health) vengono espansi a vuoto prima dell'elevazione. `LiveMcpBridgeTab.tsx` non mostra `act.description` all'utente prima della conferma.
- **Fix**:
  1. In `run_powershell_elevated_uac`, codificare lo script interno in **UTF-16LE Base64** e passarlo via `-EncodedCommand <base64>` (zero interpolazione tra doppi apici).
  2. Applicare una allowlist stretta `[A-Za-z0-9 _.:-]{1,64}` a `description` sia in `mcp_bridge.rs` sia in `create_restore_point_native` (rifiutando caratteri non ammessi con errore esplicito).
  3. In `LiveMcpBridgeTab.tsx`, mostrare esplicitamente `act.description` (e stato `act.enabled` se presente) dentro la card di conferma, aggiungendo eventuali label nei 6 file `src/locales/*.json`.
- **Test/Verifica**: test unitari Rust che confermino il rifiuto di `$(calc)`, `"; whoami`, backtick e stringhe >64 char, più test di codifica `-EncodedCommand` UTF-16LE Base64.

#### 1.2 `RUST-CRIT-2` — `std::mem::transmute` su `GetProcAddress` Non Verificati in `query_nvml_gpus`
- **File**: `src-tauri/src/monitoring.rs:400-412`
- **Problema**: 11 `transmute` senza `.is_null()` (UB immediato e crash se un simbolo manca).
- **Fix**: verificare `.is_null()` su ogni `GetProcAddress`; usare `Option<Fn...>` per le metriche opzionali seguendo lo stesso pattern già presente in `query_adl_gpus`. Azzerare inoltre l'ultimo byte del buffer nome GPU prima di `CStr::from_ptr` (`RUST-LOW-2.9`, righe `430-433`).

#### 1.3 `RUST-HIGH-1` — DLL Hijacking su `LoadLibraryA` Non Qualificato
- **File**: `src-tauri/src/monitoring.rs:385-393, 617-630`; `src-tauri/src/diagnostics.rs:949, 1039, 1283`; `src-tauri/src/windows_tools.rs:2254, 2775, 2973`
- **Fix**: sostituire `LoadLibraryA("nome.dll")` con un helper condiviso che usa `LoadLibraryExW(name, null_mut(), LOAD_LIBRARY_SEARCH_SYSTEM32)` (`0x0000_0800`) oppure risolve il percorso completo tramite `GetSystemDirectoryW`.

#### 1.4 `RUST-HIGH-2` — File Temporaneo Prevedibile per Output UAC
- **File**: `src-tauri/src/windows_tools.rs:777-787, 815-818`
- **Fix**: creare il file di output con `OpenOptions::new().create_new(true).write(true)` e nonce casuale (CSPRNG/SystemTime+PID+atomic counter) in una sottodirectory dedicata e controllata dall'app; passare il percorso allo script elevato tramite `-EncodedCommand` / base64 (safe anche se lo username Windows contiene apostrofi `'`).

#### 1.5 `RUST-HIGH-3` — Binary Planting sui 14 Comandi di Sistema
- **File**: `src-tauri/src/windows_tools.rs:769, 790, 794, 971, 1230, 1234, 1293, 1319, 1354, 1382, 1385, 1695, 1778, 1797, 1956, 2010, 2651, 2679, 2858, 2899, 2994`
- **Fix**: risolvere una volta `GetSystemDirectoryW` e invocare `<System32>\powershell.exe`, `fsutil.exe`, `powercfg.exe`, `cleanmgr.exe`, `sfc.exe`, `chkdsk.exe`, `cmd.exe`, `ping.exe`, `ipconfig.exe`, `netsh.exe`, `DISM.exe`, `shutdown.exe` tramite path assoluto. Per gli URI `ms-settings:*`, usare `ShellExecuteW` al posto di `cmd.exe /c start`.

#### 1.6 `RUST-HIGH-4` — DoS OOM su `read_line` Illimitato (Named Pipe & `stdio` MCP)
- **File**: `src-tauri/src/mcp_bridge.rs:1259-1274, 1464-1468`; `src-tauri/src/mcp_server.rs:349-350`
- **Fix**: usare `reader.by_ref().take((MCP_MAX_PAYLOAD_BYTES * 2 + 1) as u64).read_line(&mut line)` e chiudere/rifiutare la richiesta se il buffer raggiunge il limite senza `\n`.

#### 1.7 `RUST-HIGH-5` & `RUST-MED-1` — Fail-Closed sulla SDDL della Named Pipe + Mandatory Integrity Label
- **File**: `src-tauri/src/mcp_bridge.rs:240-252, 1215-1225`
- **Fix**:
  1. Se `build_per_user_security_descriptor()` fallisce, restituire `Err(...)` e **rifiutare** l'avvio della pipe (mai passare `null_mut()`).
  2. Rafforzare la SDDL con DACL protetta e Mandatory Integrity Label: `D:P(A;;GA;;;{sid})(A;;GA;;;SY)S:(ML;;NW;;;ME)`.

#### 1.8 `RUST-HIGH-6` — Data Race su Stato Globale NVML / ADL
- **File**: `src-tauri/src/monitoring.rs:384-512, 616-856`
- **Fix**: proteggere `query_nvml_gpus` e `query_adl_gpus` con `static GPU_TELEMETRY_LOCK: Mutex<()>` (o `OnceLock` sicuro).

#### 1.9 `RUST-HIGH-7` — Cast FFI Non Allineati e Bounds Check
- **File**: `src-tauri/src/diagnostics.rs:1161-1203, 1646-1666`; `src-tauri/src/windows_tools.rs:2781-2805`; `src-tauri/src/mcp_bridge.rs:1066-1088`
- **Fix**: usare buffer allineati (`[0u16; 512]`, `Vec<u64>`), clampare sempre le lunghezze restituite dalle API Win32, verificare `reg_type == REG_SZ`, controllare `buffer.len() >= size_of::<...>()` e `sid_ptr.is_null()` prima di `ConvertSidToStringSidW`.

#### 1.10 Fix Medium & Low Prioritari (`src-tauri/`)
- **`RUST-MED-2`** (`mcp_bridge.rs:1174-1476`): limitare la concorrenza dei worker della Named Pipe (es. `AtomicUsize` cap), evitare deadlock su `stop_server`, chiudere `first_handle` in caso di errore spawn.
- **`RUST-MED-3`** (`windows_tools.rs:1987-2013`): in `is_valid_host` rifiutare `-` iniziale (impedisce `ping -t` infinito) e validare come `IpAddr` o hostname RFC 1123.
- **`RUST-MED-4`** (`windows_tools.rs:2151-2187, 2331-2337`): correggere offset/campo `DEVMODEW` per leggere `dmDisplayOrientation` (`u32` a offset 84) anziché `dm_orientation` della stampante.
- **`RUST-MED-5`** (`monitoring.rs:681, 686, 699`): `checked_mul` e `i32::try_from` in `query_adl_gpus`.
- **`RUST-MED-6`** (`diagnostics.rs:1361-1423`): clampare `returned_count`, `needed_words`, `words` in `query_event_log_measured`.
- **`RUST-MED-7`** (`hardware.rs:96-97`, `examples/verify_facts.rs:392`): usare `to_ascii_uppercase()` in `clean_cpu_name`.
- **`RUST-MED-8`** (`diagnostics.rs:1817`, `monitoring.rs:221, 257`, `windows_tools.rs:3036-3590`): usare `tokio::task::spawn_blocking` per chiamate sincrone/bloccanti e non tenere un `std::sync::Mutex` durante `sleep`.
- **`RUST-MED-9`** (`mcp_bridge.rs:226-231`, `mcp_server.rs:393`): richiedere prefisso `\\.\pipe\pc-tracker-mcp-` e suffisso `[A-Za-z0-9_-]{1,64}` senza `\0`.
- **`RUST-MED-10`** (`examples/verify_facts.rs:370`): proteggere con `#[cfg(target_os = "windows")]`.
- **`ST-MED-3`** (`mcp_bridge.rs:776-783`, `lib.rs:25`): se `includePrices: false`, rimuovere anche `price`/`amount` dentro `obj["events"]` in `list_components`; evitare di avviare la Named Pipe prima che IndexedDB carichi `settings.mcpBridgeEnabled`.
- **`RUST-LOW-1` & `RUST-LOW-2`**: verificare `"jsonrpc": "2.0"`, contatore atomico per ID IPC e verifica `resp.id == req.id`; fix `PendingFileRenameOperations` (`chunks_exact(2)`); `check_audio_services_status` ritorna `(false, false)` su errore; `is_ssd` calcolato per singolo volume/disco fisico dove possibile; `%SystemDrive%` per `hiberfil.sys`; rimuovere caricamento inutile di `wlanapi.dll`; chiamare `GetLastError()` prima di `scm_start.elapsed()`; mock non-Windows restituiscono `"unsupported"` invece di dati fittizi; correggere parsing colonne `winget` e rimuovere warning `dead_code` su non-Windows.

### Commit Locale Blocco 1
```powershell
git commit -m "fix(security): harden Win32 FFI, PowerShell UAC, NVML/ADL and MCP Named Pipe"
```

---

## Blocco 2 — Privacy Zero-Telemetry Reale, CSP & Sicurezza Frontend

**Obiettivo**: rendere la promessa *"100% Local-First / Zero-Telemetry"* vera al 100% a livello di rete e file system, attivare una CSP rigorosa, blindare l'anteprima/download ricevute e rimuovere tracce personali dal repo pubblico.

### Interventi Obbligatori

#### 2.1 `FE-HIGH-2` — Self-Host dei Font (Rimuovere Google Fonts)
- **File**: `index.html:10-12`, `src/main.tsx` (o `src/styles/`)
- **Fix**: installare `@fontsource/inter`, `@fontsource/outfit`, `@fontsource/jetbrains-mono` (oppure includere i `.woff2` locali in `src/assets/fonts/`), importarli nel bundle locale e rimuovere tutti i `<link>` verso `fonts.googleapis.com` e `fonts.gstatic.com`.
- **Nota**: controllare anche `index.html:2,8` (`lang` / meta description neutra, `FE-LOW-3`).

#### 2.2 `FE-CRIT-1` / `RUST-HIGH-8` — Attivare CSP Rigorosa nella WebView Desktop
- **File**: `src-tauri/tauri.conf.json:27-29`
- **Fix**: sostituire `"csp": null` con una policy stretta compatibile con Vite/Tauri e font locali:
  ```json
  "csp": "default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; font-src 'self' data:; object-src 'none'; frame-ancestors 'none'; connect-src 'self' ipc: http://ipc.localhost"
  ```
  Verificare in produzione che UI, icone, font e anteprima ricevute continuino a funzionare correttamente.

#### 2.3 `RUST-HIGH-8` / `ST-HIGH-2` — Rimuovere `"path": "**"` da `fs:scope` e Proteggere AI Workspace
- **File**: `src-tauri/capabilities/default.json:14-18`; `src/services/aiWorkspaceService.ts:117-132`; `src/storage/storageService.ts` / `backupService.ts` (normalizzazione/import `aiWorkspacePath`)
- **Fix**:
  1. Rimuovere `"path": "**"` dalla capability `fs:scope`.
  2. Spostare le operazioni I/O del workspace AI su comandi Rust dedicati e scoped (canonicalizzazione del root scelto via folder picker nativo, rifiuto di `..`, separatori nidificati, nomi riservati Windows e limite massimo in byte per lettura file in `inbox/`).
  3. Durante l'import di backup JSON (`executeImport`), **ignorare** `aiWorkspacePath` (è un percorso locale della macchina, non portabile da backup esterni non fidati).

#### 2.4 `FE-CRIT-2` — Rimuovere Sandbox Escape dall'`<iframe>` PDF
- **File**: `src/components/components/ReceiptVaultModal.tsx:168-173`
- **Fix**: rimuovere `allow-same-origin` quando è presente `allow-scripts` (usare `sandbox="allow-downloads"` oppure convertire la `dataUrl` validata in un `Blob` URL opaco senza `allow-same-origin` / offrire apertura nel viewer di sistema). Verificare sempre il prefisso MIME consentito prima del render.

#### 2.5 `FE-HIGH-1` — Validazione Unificata Ricevute & Download Sicuro
- **File**: `src/store/PCContext.tsx:461-474`; `src/pages/ComponentDetailPage.tsx:337-344`; `src/components/components/ReceiptVaultModal.tsx:41-44`
- **Fix**: estrarre `validateReceiptPayload()` e `downloadReceiptSafe()` in un modulo condiviso e usarli in:
  - creazione componente con `initialReceipt`,
  - `uploadReceipt`,
  - `backupService`,
  - link di download in `ComponentDetailPage`.
  (Verificare `MAX_RECEIPT_FILE_SIZE_BYTES`, `ALLOWED_RECEIPT_MIME_TYPES`, prefisso `data:...;base64,` e `sanitizeDownloadFileName`).

#### 2.6 `FE-HIGH-3` & `FE-LOW-2` — Rimuovere Path Personali, Anonimizzare Fixture e Blindare `privacy-audit.cjs`
- **File**: `scripts/tauri.cjs:9, 58-66`; `scripts/privacy-audit.cjs:66`; `src/domain/__tests__/fixtures/userRigSeed.json` (+ 4 test che lo importano); `vite.config.ts:9`
- **Fix**:
  1. In `scripts/tauri.cjs`: sostituire il path hardcoded `<personal-user-path>\AppData\Local\...` con ricerca dinamica via `process.env.LOCALAPPDATA` / `PATH`, scegliere una lettera libera per `subst` e rimuovere la mappatura (`subst X: /D`) all'uscita.
  2. In `src/domain/__tests__/fixtures/userRigSeed.json`: sostituire i dati reali di acquisto e il nome reale dell'acquirente con una fixture sintetica anonimizzata (aggiornando di conseguenza le asserzioni nei 4 test che la importano: `userRigSeed.test.ts`, `powerBudgetEngine.test.ts`, `statsEngine.test.ts`, `powerBudgetUI.test.ts`).
  3. In `scripts/privacy-audit.cjs`: fallire con exit code ≠ 0 se `dist/` manca quando invocato in audit produzione (o supportare flag esplicito `--allow-missing-dist` se serve pre-build), e scansionare `scripts/` e `src/` contro percorsi `C:\Users\<nome>\` hardcoded (evitando falsi positivi sui placeholder generici come `<username>`).
  4. In `vite.config.ts`: impostare `host: '127.0.0.1'` al posto di `'0.0.0.0'`.

#### 2.7 `FE-MED-2` — Accessibilità e Stack di Modali Annidate (`Modal.tsx`)
- **File**: `src/components/common/Modal.tsx:45, 68-74, 106, 110, 159, 183`
- **Fix**: usare `React.useId()` per `id` del titolo (zero ID duplicati con 2 modali aperte), introdurre un contatore globale per il blocco `document.body.style.overflow` e uno stack globale affinché il tasto `Escape` chiuda **solo la modale più in alto**.

#### 2.8 `FE-LOW-3` — Validazione Schema URL `PurchaseEvent.link`
- **File**: `src/domain/aiPatchEngine.ts:449`
- **Fix**: accettare solo URL con schema `http:` o `https:` (o rifiutare schemi come `javascript:`/`data:`).

### Commit Locale Blocco 2
```powershell
git commit -m "fix(privacy-ui): enforce CSP, self-host fonts, scope FS access and harden receipts/modals"
```

---

## Blocco 3 — Invarianti Matematici e Logica di Dominio (`src/domain/`)

**Obiettivo**: chiudere tutti gli 8 bug logici/algoritmici evidenziati anche dalle prove formali in Lean 4, ripristinare la purezza architetturale di `src/domain/` e aggiungere test di regressione mirati.

### Interventi Obbligatori

#### 3.1 `DOM-HIGH-1` — Coerenza `lifecycleEngine` vs `historyEngine` (AUD-006)
- **File**: `src/domain/historyEngine.ts:96-99`
- **Fix**: rimuovere il gate `if (!hasPurchase) return 'NOT_YET_PURCHASED'` quando il prefisso di eventi per il componente non è vuoto, così un componente installato/usato senza evento `PURCHASE` ha lo stesso stato in Dashboard e in Time Travel.

#### 3.2 `DOM-HIGH-2` — Ordine Naturale `EVENT_TYPE_ORDER` nello Stesso Giorno
- **File**: `src/domain/lifecycleEngine.ts:3-11`; `src/domain/aiPatchEngine.ts:434, 1216`
- **Fix**: impostare `INSTALL: 2` e `UNINSTALL: 3` (ordine fisico: `PURCHASE → INSTALL → UNINSTALL → EXTRA_EXPENSE → SALE → GIFT → DISPOSAL`). In `aiPatchEngine.ts`, assegnare timestamp `createdAt` progressivi (es. `+1ms`) per preservare l'ordine logico degli eventi della stessa patch.

#### 3.3 `DOM-HIGH-3` — Arresto `computeDaysInUse` sugli Eventi Terminali
- **File**: `src/domain/lifecycleEngine.ts:126-148`
- **Fix**: interrompere definitivamente l'accumulo dei giorni d'uso al primo evento terminale (`SALE`, `GIFT`, `DISPOSAL`) e rifiutare in `validateLifecycleSequence` un `INSTALL` nello stesso giorno con `createdAt` successivo a un evento terminale.

#### 3.4 `DOM-HIGH-4` — Ordinamento Totale Transitivo in `sortCheckpointsChronologically`
- **File**: `src/domain/checkpointEngine.ts:284-306`
- **Fix**: sostituire il comparatore non transitivo con una tupla lessicografica totale `(referenceDate, hasAnchor, anchorIdx, createdAt, id)` che rispetti iriflessività, asimmetria e transitività.

#### 3.5 `DOM-HIGH-5` — Azzerare le False Discrepanze in `createCheckpointFromCurrentRig`
- **File**: `src/domain/checkpointEngine.ts:413-420`
- **Fix**: calcolare `anchorEventId` cercando l'evento più recente alla `refDate` su **tutti** gli eventi della timeline, non filtrando solo su `installedIds` (altrimenti un `UNINSTALL` dello stesso giorno del componente rimosso viene ignorato e genera una discrepanza fantasma).

#### 3.6 `DOM-MED-1` — Coerenza Costi tra Checkpoint e `financialEngine`
- **File**: `src/domain/checkpointEngine.ts:213-227, 364-372`
- **Fix**: sommare **tutti** gli eventi `PURCHASE` e tutte le `EXTRA_EXPENSE` (anche senza `PURCHASE`), esattamente come `financialEngine.ts`. Includere `Math.abs(costDifference) > 0.009` in `hasDiscrepancies`.

#### 3.7 `DOM-HIGH-6` — Sostituire `isNaN(...)` con `!Number.isFinite(...)`
- **File**: `src/domain/validators.ts:120, 245, 252, 257, 291, 626, 643, 646, 649`; `src/domain/checkpointEngine.ts:145, 155, 158`; `src/domain/maintenanceEngine.ts:109`; `src/domain/tuningEngine.ts:95, 109, 112`
- **Fix**: impedire che `Infinity` / `-Infinity` (`1e309`) passino i validatori numerici.

#### 3.8 `DOM-HIGH-7` — Prefissi Corretti in `healthEngine.getFindingSemanticRank`
- **File**: `src/domain/healthEngine.ts:2298-2326`
- **Fix**: allineare i prefissi cercati agli ID effettivamente emessi dal motore (`storage-`, `ram-`, `gpu-hotspot-`, `gpu-vram-saturation-`, `maint-`, `system-sfc-`, `sec-`) così i finding hardware non degradano più a Rank 99.

#### 3.9 `DOM-MED-2` — Date Timezone, Routine, `optimizationEngine`, i18n Correlazioni & Markdown Escape
- **File**: `src/domain/maintenanceSchedulerEngine.ts:191-200, 432, 454, 470-473, 523, 545`; `src/domain/healthEngine.ts:83-91, 2332-2344`; `src/domain/maintenanceEngine.ts:68`; `src/domain/optimizationEngine.ts:94, 138-141, 166, 1477-1519`; `src/domain/rigExportEngine.ts:340-345`; `src/domain/careReportExportEngine.ts:133-200`
- **Fix**:
  1. Usare sempre helper data locale (`getLocalDateISO()`) invece di `.toISOString().split('T')[0]` / `split('T')[0]` UTC.
  2. In `maintenanceSchedulerEngine.ts`, non considerare completata una routine legata a componenti specifici se `entry.componentIds` è vuoto, e rispettare `settings.dateFormat`.
  3. In `optimizationEngine.ts`, rendere precisa la match di `resolveDriveLetter` (evitare `.includes("C")` su stringhe generiche), passare `currentTimestamp` a `evaluateStorageRecommendations`, aggiungere i pesi `priorityWeight` mancanti delle raccomandazioni Tranche 10–12 (`opt-display-refresh-rate-*`, `opt-audio-format-review`, `opt-network-*`).
  4. Generalizzare `sanitizeCorrelationWording` rispetto alle 6 lingue (non solo regex italiane).
  5. Fare escape di `|`, `\n` e backtick nell'export Markdown di `rigExportEngine.ts` e `careReportExportEngine.ts`.

#### 3.10 `DOM-MED-3` — Ripristinare Purezza di `src/domain/`
- **File**: `src/domain/careReportExportEngine.ts:15, 279-289`; `src/domain/rigExportEngine.ts:3`; `src/domain/healthEngine.ts:25`; `src/domain/optimizationEngine.ts:21`; `src/domain/optimizationLifecycleEngine.ts:19`; `src/domain/aiContextEngine.ts:15`; `src/domain/aiWorkspaceEngine.ts:11`
- **Fix**: rimuovere ogni import verso `src/storage/`, `src/store/` e `src/services/` da `src/domain/` (spostando il download DOM fuori dal dominio e spostando tipi/helper puri condivisi in `src/types/` o `src/domain/`). *Nota: lo spezzettamento strutturale dei file grandi (`healthEngine.ts`, `optimizationEngine.ts`) è opzionale in questa release: farlo solo se non crea rischi di regressione.*

#### 3.11 Test di Regressione Dominio
- Aggiungere una suite dedicata (es. `src/domain/__tests__/formalInvariantsRegression.test.ts`) che copra esplicitamente tutti i controesempi individuati dalle prove Lean 4 e dalla probe dinamica (`DOM-HIGH-1..7`, `DOM-MED-1`).

### Commit Locale Blocco 3
```powershell
git commit -m "fix(domain): enforce lifecycle, checkpoint, validator and health ranking invariants"
```

---

## Blocco 4 — Integrità IndexedDB, Backup, Concorrenza `PCContext` & `aiPatchEngine`

**Obiettivo**: impedire che `replace_rig_data` o cancellazioni rendano irripristinabili i backup JSON, blindare `validateImportJSON`, correggere i leak di listener MCP in `AppShell`/`PCContext` e chiudere i gap di durabilità IndexedDB.

### Interventi Obbligatori

#### 4.1 `ST-CRIT-2` & `ST-LOW-3` — Integrità Referenziale Cross-Store (`CHECKPOINTS`, `RECEIPTS`, `MAINTENANCE`, `TUNING`)
- **File**: `src/storage/indexedDB.ts:251-311, 908-975`; `src/storage/backupService.ts:432-457, 507-515`; `src/store/PCContext.tsx:722-734, 1485-1487`
- **Fix**:
  1. In `applyAiPatchAtomic` (`replace_rig_data`), `deleteComponentCascade` e `handleDeleteComponentEvent`, includere `STORES.CHECKPOINTS` nella **stessa transazione atomica** e impostare a `null`/`undefined` i soli riferimenti deboli (`anchorEventId`, `relatedUpgradeId`) caduti — **mantenendo intatto** lo snapshot storico immutabile (`componentsSnapshot` + `summary`).
  2. Pulire anche i `componentIds` orfani in `MAINTENANCE`, `TUNING` e `maintenanceRoutines`.
  3. Per `RECEIPTS` in `replace_rig_data`: rimuovere o gestire esplicitamente le ricevute collegate ai componenti sostituiti (con warning chiaro nel diff preview) e in `validateImportJSON` evitare il blocco totale irrimediabile di un backup se una ricevuta risulta orfana (emettendo warning o cleanup opzionale).

#### 4.2 `ST-HIGH-1` — Bloccare `replace_rig_data` con 0 Componenti Selezionati
- **File**: `src/domain/aiPatchEngine.ts:589, 1237-1264, 1399-1419`
- **Fix**: in `compileSelectedAiPatch`, quando `mode === 'replace_rig_data'`, controllare il numero dei **componenti selezionati** (`componentsToPut.length === 0`) e non solo la lunghezza grezza proposta.

#### 4.3 `ST-HIGH-3` — Validazione Completa in `validateImportJSON`
- **File**: `src/storage/backupService.ts:327-662`; `src/storage/storageService.ts:183`
- **Fix**: validare rigorosamente:
  - ogni `component` (oggetto non-null, `name`, `category` in `VALID_CATEGORIES`),
  - ogni `event` (`ev.type` valido, `price`/`amount`/`shippingCost`/`fees` numerici finiti e non negativi, mai stringhe né `Infinity`),
  - `upgrades` (niente self-upgrade `oldComponentId === newComponentId`, categorie valide),
  - `receipts` (`typeof uploadedAt === 'string'`, coerenza `fileType` ↔ prefisso `dataUrl` `;base64,`),
  - `maintenance`, `tuningProfiles` e `customCategories` (invocando i validatori esistenti).

#### 4.4 `ST-HIGH-4` — Includere `STORES.OPTIMIZATION_HISTORY` in `resetDatabaseAtomic`
- **File**: `src/storage/indexedDB.ts:519-576`
- **Fix**: aggiungere `STORES.OPTIMIZATION_HISTORY` alla lista degli store svuotati durante il reset completo.

#### 4.5 `ST-HIGH-5` & `ST-MED-3` — Race Condition `PCContext` & Leak Listener MCP in `AppShell`
- **File**: `src/store/PCContext.tsx:375-396, 550-1214, 1807-1907`; `src/components/layout/AppShell.tsx:146-172, 289-346`
- **Fix**:
  1. Separare `isInitialLoading` dai refresh silenziosi post-mutazione (evita che ogni salvataggio riattivi `isLoading`, riesegua `checkForAppUpdates()` e `setMcpBridgeEnabled()`).
  2. In `AppShell.tsx`, aggiungere flag `cancelled` + cleanup asincrono corretto nella registrazione di `listenToMcpBridgeEvents` per impedire l'accumulo di listener duplicati.
  3. Evitare di sovrascrivere `aiPendingImport` se l'utente ha già un Diff Preview aperto (`ST-MED-3`).
  4. Introdurre un `loadSeqRef` in `reloadFromDB()` per scartare risposte obsolete out-of-order e serializzare le mutazioni `settings`/scheduler/lifecycle con una coda di promesse per eliminare i *lost update*.

#### 4.6 `ST-MED-1` — Durabilità e Snapshot Consistenti in `indexedDB.ts` / `storageService.ts`
- **File**: `src/storage/indexedDB.ts:143-145, 191, 225, 240, 885`; `src/storage/storageService.ts:280-291`; `src/store/PCContext.tsx:456-476`
- **Fix**:
  1. Risolvere `putItem`, `deleteItemFromStore`, `clearStore`, `clearOptimizationHistoryAtomic` su `tx.oncomplete` (non `request.onsuccess`) e agganciare sempre `tx.onabort`.
  2. In `openDatabase`, rigettare la Promise su `request.onblocked`.
  3. Rendere `saveEvent` una singola transazione atomica (no TOCTOU).
  4. Usare una singola transazione `readonly` multi-store in `loadFullDatabase` ed `exportDatabaseToJSON`.
  5. Salvare `initialReceipt` nella stessa transazione atomica di creazione componente (o gestire rollback/reload pulito se fallisce).

#### 4.7 `ST-MED-2` & `ST-LOW-1..3` — Robustezza `aiPatchEngine`, CSV Injection & Cleanup UI
- **File**: `src/domain/aiPatchEngine.ts:190-249, 440, 491, 645, 766, 832, 859, 980, 1051, 1122`; `src/storage/backupService.ts:773-788, 862`; `src/components/ai/AiAssistantModal.tsx:214, 273, 293-299`; `src/components/ai/LiveMcpBridgeTab.tsx:100`; `src/components/ai/CodingAgentConnectTab.tsx:167`
- **Fix**:
  1. Aggiungere guard `isPlainObject(item)` sugli elementi degli array in `aiPatchEngine.ts` (risolve crash `TypeError` su `[null]`).
  2. Migliorare `parseFiniteNumber` per gestire separatori migliaia/valute (`"$1,299.99"`) e restituire errore di validazione invece di coercere silenziosamente a `0` (`?? 0`).
  3. In `extractJsonFromAiOutput`, continuare a provare i blocchi JSON successivi se il primo non è una patch valida.
  4. Validare `powerRatingSource`, `benchmarks` (niente `[null]`) e segnalare `componentRefs` ignoti.
  5. In `backupService.ts`, intercettare `\n=` e spazi iniziali in `escapeCSVCell` senza prefissare `'` ai numeri negativi già formattati numericamente.
  6. In `AiAssistantModal.tsx`, mostrare inline eventuali errori di conflitto lifecycle durante la selezione parziale senza far perdere le spunte; ripulire i timer di 2s all'unmount e ritardare `URL.revokeObjectURL(..., 1000)` dopo `a.click()`.

### Commit Locale Blocco 4
```powershell
git commit -m "fix(storage-state): preserve backup referential integrity, IDB durability and PCContext concurrency"
```

---

## Blocco 5 — CI/CD Supply-Chain, Qualità Test & Release Consolidata `v1.1.0`

**Obiettivo**: rafforzare le workflow GitHub Actions, correggere i test critici di storage/sicurezza, allineare la documentazione e pubblicare **`v1.1.0`**.

### Interventi Obbligatori

#### 5.1 `FE-HIGH-4` — Sicurezza & Efficienza GitHub Actions
- **File**: `.github/workflows/ci.yml`, `.github/workflows/release.yml`
- **Fix**:
  1. Pinnare tutte le GitHub Action a **SHA a 40 caratteri** (con commento versione leggibile).
  2. Aggiungere `permissions: contents: read` in `ci.yml`.
  3. Spostare la CI JS (`build`, `test`, `audit:privacy`) su `ubuntu-latest` (risparmia minuti Windows 2x) e aggiungere un job `cargo test --manifest-path src-tauri/Cargo.toml` su `windows-latest` (o nella release pipeline).
  4. In `release.yml`, passare `${{ steps.version_meta.outputs.versionTag }}` e `rawVersion` via `env:` anziché interpolarli direttamente in `run:`.
  5. Estendere la verifica versioni di `release.yml` a tutti e 4 i file sorgente (`package.json`, `src-tauri/tauri.conf.json`, `src-tauri/Cargo.toml`, `src/constants/version.ts`).

#### 5.2 `FE-MED-1` — Correggere Test Sicurezza & Copertura Reale `indexedDB.ts`
- **File**: `src/storage/__tests__/securityVulnerabilitiesFix.test.ts:27-33`, nuovo test con `fake-indexeddb`
- **Fix**:
  1. Correggere il test di Prototype Pollution usando una stringa JSON raw `'{"schemaVersion":1,...,"__proto__":{"polluted":"true"}}'` (così `"__proto__"` viene realmente passato a `validateImportJSON`).
  2. Aggiungere `fake-indexeddb` come `devDependency` e scrivere test di integrazione reali su `src/storage/indexedDB.ts` (migrazioni, `deleteComponentCascade`, `replace_rig_data` con checkpoint/ricevute, `resetDatabaseAtomic` con `OPTIMIZATION_HISTORY`, rollback su errore).

#### 5.3 `FE-LOW-1` — Allineamento Documentazione & Igiene Repository
- Aggiornare badge e conteggi reali in `README.md` (versione `v1.1.0`, conteggio effettivo Vitest + **`67` test Rust su Windows**).
- Verificare con Giuseppe prima di rimuovere eventuali vecchi file di appunti/prompt nella root (`PROMPT_*.md`, `implementation_plan.md`, `ROADMAP_5_TASKS.md`, `PC_CARE_MONITORING_ARCHITECTURE.md`, `avvia-pc-tracker.bat`).

#### 5.4 Release Consolidata `v1.1.0`
1. Bump coordinato della versione a **`1.1.0`** in tutti e 6 i file:
   - `package.json`
   - `package-lock.json` (righe 3 e 9)
   - `src-tauri/tauri.conf.json`
   - `src-tauri/Cargo.toml`
   - `src-tauri/Cargo.lock` (`name = "pc-tracker"`)
   - `src/constants/version.ts` (`APP_VERSION = '1.1.0'`, `APP_VERSION_LABEL = 'v1.1.0'`)
2. Aggiungere la voce **`1.1.0`** in testa a tutti e 6 i changelog (`src/constants/changelog.ts` + `src/constants/changelogs/{en,es,fr,de,zh}.ts`) con traduzioni reali e aggiornare `src/components/common/__tests__/whatsNewAndUpdaterUI.test.ts`.
3. Eseguire tutti i gate finali:
   - `npm run build`
   - `npm test`
   - `npm run audit:privacy`
   - `cargo test --manifest-path src-tauri/Cargo.toml`
4. Commit locale, tag annotato `v1.1.0` e push unico aggregato:
   ```powershell
   git commit -m "release(v1.1.0): security hardening, zero-telemetry fonts, domain invariants and backup integrity"
   git tag -a v1.1.0 -m "PC Tracker v1.1.0 - Full code review hardening release"
   git push origin main --tags
   ```
5. Commentare e chiudere [GitHub Issue #1](https://github.com/collabwithglab-rgb/pc-tracker/issues/1) ringraziando `iz0eyj` con il riepilogo del rilascio `v1.1.0`.

---

## Prompt Pronto all'Uso per Avviare la Prossima Sessione

Copia e incolla questo messaggio nella nuova sessione con l'Orchestratore:

```text
Esegui il piano completo salvato in `docs/CODE_REVIEW_REMEDIATION_PLAN.md` (Blocchi 1 -> 5).
Fai un commit locale al termine di ogni blocco dopo aver verificato che build, test Vitest, audit:privacy e cargo test (quando tocchi src-tauri/) siano tutti verdi, e poi pubblica un'unica release consolidata `v1.1.0` su GitHub e aggiorna l'Issue #1.
```
