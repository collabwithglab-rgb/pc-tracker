# Backlog Audit, Bug & Migliorie — PC Tracker

> **Origine:** Audit completo di tutte le 11 pagine (`src/pages/`), 3 file di layout (`src/components/layout/`) e 2 tab Care Center eseguito durante il riordino UX *Strata Calm* (`Overview | Detailed`).  
> **Obiettivo:** Raccogliere in modo ordinato e azionabile tutti i bug, le sbavature i18n/UX e i refactor strutturali emersi senza mescolarli alla semplificazione dell'interfaccia.  
> **Stato:** Pronto per essere preso in carico da una sessione dedicata (orchestrata con Gemini 4 Neon Extra High).

---

## P0 — Bug Funzionali & Comportamenti Errati

| ID | File & Posizione | Descrizione del Bug | Fix Proposto |
| :--- | :--- | :--- | :--- |
| **BUG-01** | `src/pages/MaintenancePage.tsx` (Area 3, ~L2546–2555) | Il pulsante in fondo alla card *"Scheda di Rete & Connettività"* chiama `handleRunNetworkDiagnostics` (test ping ICMP), i cui risultati vengono renderizzati in una card diversa in Area 4 invece di aggiornare i dati dell'adattatore di rete/Wi-Fi. | Collegare il pulsante a un handler dedicato di refresh per `queryNetworkAdapterDetails` + `queryWifiSignalMetrics` (o spostare chiaramente il pulsante ping nella card Area 4). |
| **BUG-02** | `src/pages/StatsPage.tsx` (~L533–537) | Nella tabella Longevità, qualsiasi stato diverso da `IN_USE` e `SOLD` (quindi `GIFTED` e `DISPOSED`) finisce nel ramo `else` e viene etichettato erroneamente come **"In Magazzino"** (`stats_status_storage`) con colore ambra. | Gestire esplicitamente tutti i 5 stati derivati (`IN_USE`, `IN_STORAGE`, `SOLD`, `GIFTED`, `DISPOSED`) con etichetta i18n e badge semantico corretto. |
| **BUG-03** | `src/pages/WikiPage.tsx` (~L299–303) | `renderHighlighted` crea `new RegExp(..., 'gi')` e invoca `regex.test(part)` dentro `.map()`. Il flag `g` muta `regex.lastIndex`, facendo fallire l'evidenziazione su occorrenze consecutive. | Usare un `RegExp` senza flag `g` per il `.test()` (o `part.toLowerCase() === query.toLowerCase()`). |
| **BUG-04** | `src/pages/WikiPage.tsx` (~L533–579) | I pulsanti Copy e Bookmark (`<button>`) sono annidati dentro il `<button className="wiki-article-header">` dell'accordion — HTML non valido che rompe accessibilità e propagazione eventi. | Sostituire il wrapper esterno con un `<div>` contenente un `<button>` di espansione separato dai bottoni di azione laterali. |
| **BUG-05** | `src/pages/DashboardPage.tsx` (~L256) & `src/locales/*.json` (`pulse_storage_sub`) | `pulse_storage_sub` hardcoda il simbolo `€` (`"€{amount}..."`) e riceve `inStorageTotalPurchase.toFixed(0)` invece di `formatCurrency(...)`, risultando errato per utenti USD/GBP/CHF/JPY. | Passare `formatCurrency(inStorageTotalPurchase)` come parametro `{amount}` e rimuovere il simbolo `€` hardcoded dalla chiave in tutti e 6 i dizionari. |
| **BUG-06** | `src/pages/MarketplacePage.tsx` (~L261) | `usageText === 'Mai montato'` confronta il risultato localizzabile di `formatUsageDuration` con una stringa italiana fissa. | Basare la condizione su dati numerici puri (`computed.daysInUse === 0` o `computed.installCount === 0`) invece che sulla stringa formattata. |
| **BUG-07** | `src/pages/TimeTravelPage.tsx` (~L20, L437, L442, L514, L611, L668, L758, L811) | Chiama `formatDate(...)` da `../utils` senza passare `settings.dateFormat`, ignorando la preferenza ISO (`YYYY-MM-DD`) dell'utente. | Passare `settings.dateFormat` in tutte le chiamate (o usare `formatDate` da `useI18n()`). |
| **BUG-08** | `src/pages/SettingsPage.tsx` (~L421 vs L807) | L'input HTML dell'anno di build in Detailed accetta `max={currentYear + 1}`, ma `handleSaveIdentity` rigetta `buildYearValue > currentYear`. | Allineare entrambi i limiti a `currentYear` (come già fatto nella vista Overview). |
| **BUG-09** | `src/components/layout/AppShell.tsx` (~L764–775) | Il ramo `default:` del `switch (currentSection)` renderizza `<CurrentRigPage>` senza passare `onOpenComparison`. | Passare anche `onOpenComparison={handleOpenComparison}` nel fallback. |
| **BUG-10** | `src/components/components/MovementSelectorModal.tsx` | Nella scelta *"Nuovo Acquisto / Componente"*, selezionando la categoria può verificarsi una chiusura inattesa del modale durante la compilazione se il selettore subisce re-render. | Stabilizzare lo stato interno / memoizzare i callback tra `MovementSelectorModal` e il form di acquisto inline. |

---

## P1 — UX, Performance & Qualità Interattiva

| ID | File & Posizione | Problema Rilevato | Miglioria Proposta |
| :--- | :--- | :--- | :--- |
| **UX-01** | `src/pages/MaintenancePage.tsx` (~L168–170) | Il tab predefinito di *Cura del PC* salta al 3° tab (`registro`) invece del 1° (`panoramica`), disorientando l'utente. Inoltre il 3° tab ripete il titolo della sezione sidebar e il 5° tab (`Tuning Journal`) è hardcoded. | Impostare `'panoramica'` come default (aggiornando i test che assumono `'registro'` se appropriato) e localizzare tutte le etichette dei tab. |
| **UX-02** | `src/pages/MaintenancePage.tsx` (~L257–303) | `useEffect` lancia `loadWindowsToolsData()` (14 chiamate Win32/native in `Promise.all`) **ogni volta** che l'utente cambia tra `panoramica` e `windows`, senza cache di sessione. | Memorizzare in stato/ref lo snapshot dell'ultima scansione con pulsante esplicito *"Aggiorna"* per evitare 14 chiamate ripetute a ogni cambio tab. |
| **UX-03** | `src/components/layout/AppShell.tsx` (~L420–427, L458–463, L643) | Aprire il dettaglio di un componente forza `currentSection = 'archive'`, evidenziando *Archivio* nella Sidebar anche se l'utente proveniva da *Dashboard*, *Il Mio PC* o *Statistiche*. Inoltre `ComponentDetailPage.getBackLabel` manca i case per `time-travel`, `maintenance`, `wiki`, `settings`. | Rendere `selectedComponentId` ortogonale a `currentSection` (preservando la voce attiva in Sidebar) e completare `getBackLabel`. |
| **UX-04** | `src/pages/MarketplacePage.tsx`, `StatsPage.tsx`, `TimeTravelPage.tsx`, `WikiPage.tsx` | Queste 4 pagine renderizzano un **secondo titolo H1 + sottotitolo** sotto quello già presente nell'Header globale, creando doppia intestazione in modalità `Detailed`. | Rimuovere il titolo duplicato nelle 4 pagine lasciando solo la barra controlli contestuale. |
| **UX-05** | `src/pages/SettingsPage.tsx` (~L354, L631–651) | Convivono 4 sistemi di feedback concorrenti (`statusMessage` non chiudibile, `Toast` globale, `isIdentitySaved`, `schedulerFeedback`). | Unificare tutti i feedback su `showNotification` (`Toast` globale) e rimuovere il banner locale persistente. |
| **UX-06** | `src/pages/ComponentDetailPage.tsx`, `MaintenancePage.tsx`, `TimeTravelPage.tsx` | Utilizzano ancora dialoghi nativi `window.confirm` e `alert` al posto dei componenti `Modal` e `Toast` dell'app. | Sostituire tutti i `window.confirm` / `alert` con modali di conferma e toast coerenti col design system. |
| **UX-07** | `src/pages/MaintenancePage.tsx` (~L633–638, L2809–2854) | I 5 pulsanti degli applet Windows copiano solo il comando negli appunti chiedendo di premere `Win+R`, ma il label fa pensare che aprano l'applet direttamente. | Chiarire il micro-copy (es. *"Copia comando Win+R"*) oppure lanciare realmente l'applet tramite comando Tauri sicuro su desktop. |
| **UX-08** | *Centro Notifiche (ex campanella Header)* | La vecchia campanella nell'Header era uno stub statico che mostrava sempre `"Tutti i sistemi hardware sono ottimali"`. È stata rimossa dal chrome dell'Header durante il riordino Strata Calm. | Se in futuro si desidera un centro notifiche reale, collegarlo ai dati effettivi di `usePCStore` (manutenzioni scadute, garanzie in scadenza, aggiornamenti app disponibili) senza mai mostrare stato finto. |
| **UX-09** | `src/pages/StatsPage.tsx` (Sec. 3) | La tabella longevità renderizza l'elenco completo non paginato di tutti i componenti posseduti. | Aggiungere un toggle *"Mostra tutti"* / limite iniziale a 10 righe per evitare scroll infiniti su database corposi. |

---

## P2 — Debito i18n (Stringhe Hardcoded & Costanti Italiane Dirette)

| ID | Area / File | Dettaglio |
| :--- | :--- | :--- |
| **I18N-01** | `src/components/layout/AppShell.tsx` (L510, L789–790, L944, L954, L1061) | Stringhe italiane hardcoded per skip update, titolo/sottotitolo Dettaglio Componente e nomi predefiniti Checkpoint. |
| **I18N-02** | `src/pages/MaintenancePage.tsx`, `CareOverviewTab.tsx`, `CareLiveTab.tsx` | Circa l'80–90% delle etichette UI (tab, 4 tile condizioni, 21 card Area 1–4, telemetria live, modali UEFI/RestorePoint, helper `getDaysAgo`) è ancora hardcoded in italiano. |
| **I18N-03** | `src/pages/SettingsPage.tsx` (L305–341, L424, L615, L624), `TimeTravelPage.tsx` (L241–260, L305, L496, L561), `WikiPage.tsx` (L372–414, L630–646) | Messaggi di feedback scheduler/reset, etichette evento Time Travel e alcuni testi/emoji (`💡`) Wiki ancora hardcoded. |
| **I18N-04** | `StatsPage.tsx`, `MarketplacePage.tsx`, `TimeTravelPage.tsx`, `ComponentDetailPage.tsx`, `MaintenancePage.tsx` | Uso diretto delle mappe costanti italiane (`COMPONENT_CATEGORY_LABELS`, `MAINTENANCE_TYPE_LABELS`, `TUNING_TYPE_LABELS`, `TUNING_STABILITY_LABELS`) invece di risolvere via `t(...)`. |
| **I18N-05** | `MovementSelectorModal.tsx`, `InstallModal.tsx`, `ComponentFormModal.tsx`, `warrantyEngine.ts` | Etichette residue in italiano quando l'app è in lingua `en` (*"Dubbi su quale movimento registrare?"*, *"Indietro"*, placeholder slot, *"Nessuna garanzia impostata"*, etichette categorie nel form). |
| **I18N-06** | `src/locales/__tests__/hardcodedStringsBaseline.json` | Dopo la pulizia I18N-01..05, abbassare progressivamente i limiti nella baseline ratchet per blindare la copertura multilingua al 100%. |

---

## P3 — Refactoring Architetturale & Pulizia Codice

| ID | File & Dimensione | Problema | Azione Consigliata |
| :--- | :--- | :--- | :--- |
| **ARCH-01** | `src/pages/MaintenancePage.tsx` (3.355 righe) + `CareOverviewTab.tsx` (1.891 righe) | Monolite da ~5.800 righe complessive; modali EventLog e SCM montati due volte; barre storage duplicate in 3 tab. | Estrarre i 5 tab in moduli dedicati (`CareLogTab`, `CareWindowsToolsTab`, `CareTuningTab`), condividere un solo layer per i modali diagnostici e un componente unico `StorageVolumesList`. |
| **ARCH-02** | `src/pages/SettingsPage.tsx` (2.376+ righe) | Duplica l'intero flusso di anteprima/import JSON già gestito da `ImportBackupModal` in `AppShell.tsx` (e la sua copia dimentica il conteggio `checkpoints`). | Riusare `ImportBackupModal` condiviso e scomporre i 4 tab di Settings (Overview & Detailed) in componenti dedicati sotto `src/components/settings/`. |
| **ARCH-03** | `src/components/layout/AppShell.tsx` (~1.140 righe) | God component con 21+ modali e 30+ `useState` inline; `ListingGeneratorModal` è montato sia qui sia in `ComponentDetailPage.tsx`. | Estrarre un hook/provider `useAppModals` o un componente `<GlobalModalsHost />` e rimuovere il doppio mount di `ListingGeneratorModal`. |
| **ARCH-04** | `src/pages/ComponentDetailPage.tsx` (~1.800 righe) | File molto esteso con inline styles sparsi ed emoji decorative residue (`⭐ DAILY`, `⚠️`, `💡`) in contrasto con `GEMINI.md` §6.1. | Estrarre le sezioni (`SpecsAndTimeline`, `WarrantyAndReceipts`, `ComponentCareAndTuning`) e migrare gli inline styles in `src/styles/components.css`. |
| **ARCH-05** | `src/domain/healthEngine.ts`, `optimizationEngine.ts`, `diagnosticCorrelationEngine.ts` | Messaggi diagnostici di dominio ancora solo in italiano (`GEMINI.md` §11.7). | Adottare il pattern descrittore `{ key: TranslationKey, params?: TranslationParams }` così i motori restano puri e completamente localizzabili. |
| **ARCH-06** | `vite.config.ts` & `src/App.tsx` / `AppShell.tsx` | Il bundle principale `dist/assets/index-*.js` pesa ~2.1 MB in un unico chunk (warning Vite > 500 kB). | Introdurre `React.lazy` + `Suspense` per le pagine `Detailed`-only (`MaintenancePage`, `TimeTravelPage`, `StatsPage`, `WikiPage`) così l'avvio in modalità `Overview` carica solo una frazione del JS. |

---

## Brief Pronto per Sessione Dedicata di Follow-up

Se vuoi lanciare una sessione dedicata (con **Gemini 4 Neon Extra High** come orchestratore) per smaltire questo backlog:

> *"Leggi `GEMINI.md` e `docs/backlog-audit-and-improvements.md`. Agisci come orchestratore e pianifica l'esecuzione a tranche (con commit locale a ogni tranche secondo `GEMINI.md` §10, 0 regressioni sui test, 100% parità i18n sulle 6 lingue e riduzione della baseline `hardcodedStringsBaseline.json`):*
> 1. *Risolvi tutti i bug **P0** (`BUG-01` → `BUG-09`) con relativi test di regressione.*
> 2. *Applica i miglioramenti **P1** (`UX-01` → `UX-09`, incluse cache scan Care Center, rimozione doppie intestazioni Detailed e sostituzione `alert`/`confirm`).*
> 3. *Pulisci il debito **P2** (i18n hardcoded) e stringi la baseline ratchet.*
> 4. *Esegui i refactor modulari **P3** (`ARCH-01` → `ARCH-04`) mantenendo invariate entrambe le modalità `Overview` e `Detailed`."*
