# Backlog Audit, Bug & Migliorie — PC Tracker

> **Origine:** Audit completo di tutte le 11 pagine (`src/pages/`), 3 file di layout (`src/components/layout/`) e 2 tab Care Center eseguito durante il riordino UX *Strata Calm* (`Overview | Detailed`).  
> **Obiettivo:** Raccogliere in modo ordinato e azionabile tutti i bug, le sbavature i18n/UX e i refactor strutturali emersi senza mescolarli alla semplificazione dell'interfaccia.  
> **Stato:** ✅ **Completato al 100%** (Tranche P0, P1, P2, P3 e Visual Quality Gate in browser reale su `Overview`, `Detailed` e cambio lingua `en`; **91 file di test / 1.172 test verdi**, `tsc --noEmit` OK, `npm run build` OK con code-splitting lazy, `npm run audit:privacy` OK, baseline ratchet ridotta da **1.051 → 538**).

---

## Riepilogo Avanzamento per Tranche

| Tranche | Ambito | Stato | Verifica & Risultati Principali |
| :--- | :--- | :--- | :--- |
| **P0** | `BUG-01` → `BUG-10` | ✅ Completata | Risolti tutti i 10 bug funzionali + suite di regressione dedicata (`p0BacklogRegressions.test.ts`). |
| **P1** | `UX-01` → `UX-09` | ✅ Completata | Cache di sessione Win32, default tab `panoramica`, rimozione doppie intestazioni Detailed, sidebar attiva su Detail, Toast unificato, eliminazione `window.confirm`/`alert`, paginazione Stats (`p1UxImprovements.test.ts`). |
| **P2** | `I18N-01` → `I18N-06` | ✅ Completata | 0 stringhe italiane hardcoded in `src/pages/` e nei modali target, 0 indicizzazioni dirette delle mappe `*_LABELS[...]` in pagine/componenti, parità 100% sulle 6 lingue (`it`/`en`/`es`/`fr`/`de`/`zh`), baseline ratchet ridotta (`p2I18nCleanup.test.ts`). |
| **P3** | `ARCH-01` → `ARCH-06` | ✅ Completata | Scomposti `MaintenancePage`, `CareOverviewTab`, `SettingsPage`, `AppShell`, `ComponentDetailPage`; eliminati doppi mount modali e duplicato `ImportBackupModal`; descrittori i18n puri sui motori di dominio (`health`, `optimization`, `correlation`, `lifecycle`, `scheduler`); route `Detailed` lazy con chunk principale ridotto da ~2,1 MB a **634,8 kB** (`p3ArchitectureRefactor.test.ts`). |
| **QA** | Visual Quality Gate | ✅ Completata | Verificato in browser reale (`1440×900`) in modalità `Overview`, `Detailed` e lingua `en`: 0 errori console/network/chunk; risolti overflow tab bar Care Center, doppio `+` nei bottoni Log/Tuning, allineamento filtri Tuning, stile bottone `JSON`, campo Brand opzionale e localizzazione `optimizationLifecycleEngine`/`maintenanceSchedulerEngine`. |

---

## P0 — Bug Funzionali & Comportamenti Errati

| ID | Stato | File & Posizione | Descrizione del Bug | Risoluzione Applicata |
| :--- | :---: | :--- | :--- | :--- |
| **BUG-01** | ✅ | `src/pages/MaintenancePage.tsx` → `CareWindowsToolsTab.tsx` | Il pulsante nella card *"Scheda di Rete & Connettività"* chiamava `handleRunNetworkDiagnostics` (test ping ICMP) invece di aggiornare adattatore/Wi-Fi. | Collegato a `handleRefreshNetworkAdapter` (`queryNetworkAdapterDetails` + `queryWifiSignalMetrics`) con stato di caricamento dedicato. |
| **BUG-02** | ✅ | `src/pages/StatsPage.tsx` | Nella tabella Longevità, `GIFTED` e `DISPOSED` ricadevano nel ramo `else` risultando erroneamente *"In Magazzino"*. | Estratto helper `getLongevityStatusMeta` che mappa esplicitamente tutti e 5 gli stati (`IN_USE`, `IN_STORAGE`, `SOLD`, `GIFTED`, `DISPOSED`) con badge e chiavi i18n dedicate. |
| **BUG-03** | ✅ | `src/pages/WikiPage.tsx` | `renderHighlighted` usava `RegExp(..., 'gi')` + `.test()` dentro `.map()`, fallendo su occorrenze consecutive per mutazione di `lastIndex`. | Sostituito con helper puro `splitHighlightSegments` che confronta senza flag `g` stateful (coperto da test unitari su occorrenze consecutive e regex speciali). |
| **BUG-04** | ✅ | `src/pages/WikiPage.tsx` | Pulsanti Copy e Bookmark annidati dentro `<button className="wiki-article-header">` (HTML non valido). | Rifattorizzato con contenitore `<div className="wiki-article-header">`, pulsante trigger separato (`.wiki-article-header-trigger`) e azioni sorelle. |
| **BUG-05** | ✅ | `src/pages/DashboardPage.tsx` & `src/locales/*.json` | `pulse_storage_sub` hardcodava `€` e riceveva `.toFixed(0)` ignorando la valuta selezionata. | Passato `formatCurrency(inStorageTotalPurchase)` come `{amount}` e rimosso `€` hardcoded da tutte e 6 le lingue. |
| **BUG-06** | ✅ | `src/pages/MarketplacePage.tsx` | `usageText === 'Mai montato'` confrontava testo formattato italiano invece dei dati numerici. | Sostituito con controllo numerico puro `(computed?.daysInUse ?? 0) <= 0`. |
| **BUG-07** | ✅ | `src/pages/TimeTravelPage.tsx` | Chiamava `formatDate(...)` senza `settings.dateFormat`, ignorando la preferenza `YYYY-MM-DD`. | Propagato `settings.dateFormat` in tutte le formattazioni data della pagina. |
| **BUG-08** | ✅ | `src/pages/SettingsPage.tsx` → `SettingsOverviewView.tsx` / `SettingsDetailedPreferencesTab.tsx` | Input `buildYear` accettava `max={currentYear + 1}` in Detailed ma la validazione rigettava `> currentYear`. | Allineato `max={currentYear}` in entrambe le viste Overview e Detailed. |
| **BUG-09** | ✅ | `src/components/layout/AppShell.tsx` | Ramo `default:` dello switch sezioni ometteva `onOpenComparison` su `<CurrentRigPage>`. | Passato `onOpenComparison={handleOpenComparison}` anche nel branch di fallback. |
| **BUG-10** | ✅ | `src/components/common/Modal.tsx` & `MovementSelectorModal.tsx` | Chiusura inattesa del modale durante l'interazione con `<select>` categoria o re-render callback. | Stabilizzato `onCloseRef`, protetto il click overlay con `mouseDownOnOverlayRef` e memoizzati i callback in `MovementSelectorModal`. |

---

## P1 — UX, Performance & Qualità Interattiva

| ID | Stato | File & Posizione | Problema Rilevato | Miglioria Applicata |
| :--- | :---: | :--- | :--- | :--- |
| **UX-01** | ✅ | `src/pages/MaintenancePage.tsx` & `src/types/navigation.ts` | Tab predefinito saltava al 3° tab (`registro`) e `Tuning Journal` era hardcoded. | Impostato `'panoramica'` come default in `normalizeMaintenanceTab` e `MaintenancePage`; localizzate tutte le etichette dei 5 tab. |
| **UX-02** | ✅ | `src/pages/MaintenancePage.tsx` & `CareWindowsToolsTab.tsx` | 14 query Win32 rilanciate a ogni cambio tab tra `panoramica` e `windows`. | Introdotta cache di sessione (`windowsToolsSessionCache`) con pulsante esplicito *"Aggiorna Dati Sistema"* (`loadWindowsToolsData(true)`). |
| **UX-03** | ✅ | `src/components/layout/AppShell.tsx` & `ComponentDetailPage.tsx` | Aprire il dettaglio forzava `currentSection = 'archive'` e `getBackLabel` mancava 4 sezioni. | Reso `selectedComponentId` ortogonale a `currentSection` (voce Sidebar preservata) e completato `getComponentDetailBackLabelKey` per tutte le 10 sezioni. |
| **UX-04** | ✅ | `MarketplacePage`, `StatsPage`, `TimeTravelPage`, `WikiPage` | Secondo titolo H1 + sottotitolo duplicati sotto l'Header globale in modalità `Detailed`. | Rimossi i titoli duplicati nelle 4 pagine mantenendo solo le barre controlli contestuali. |
| **UX-05** | ✅ | `src/pages/SettingsPage.tsx` | Convivevano 4 sistemi di feedback concorrenti (`statusMessage`, `Toast`, `isIdentitySaved`, `schedulerFeedback`). | Unificati tutti i feedback sul `Toast` globale (`showNotification`). |
| **UX-06** | ✅ | `ComponentDetailPage`, `MaintenancePage`, `TimeTravelPage` | Uso di `window.confirm` e `alert` nativi. | Sostituiti tutti i dialoghi nativi con `ConfirmModal` e `Toast` (0 occorrenze residue in `src/`). |
| **UX-07** | ✅ | `MaintenancePage.tsx` & `CareWindowsToolsTab.tsx` | I 5 pulsanti applet Windows sembravano lanciare l'applet anziché copiare il comando `Win+R`. | Chiarito il micro-copy localizzato (*"clicca per copiare il comando Win+R"*) e toast di conferma con comando copiato. |
| **UX-08** | ✅ | `src/components/layout/Header.tsx` | Vecchia campanella statica rimossa nel riordino Strata Calm. | Verificata l'assenza definitiva di stub di notifica statici nell'Header. |
| **UX-09** | ✅ | `src/pages/StatsPage.tsx` | Tabella longevità non paginata su database corposi. | Introdotto limite iniziale `LONGEVITY_INITIAL_LIMIT = 10` con toggle espandi/comprimi localizzato. |

---

## P2 — Debito i18n (Stringhe Hardcoded & Costanti Italiane Dirette)

| ID | Stato | Area / File | Risoluzione Applicata |
| :--- | :---: | :--- | :--- |
| **I18N-01** | ✅ | `src/components/layout/AppShell.tsx` | Localizzati skip update, titolo/sottotitolo Dettaglio Componente e nomi predefiniti Checkpoint (0 stringhe hardcoded). |
| **I18N-02** | ✅ | `MaintenancePage`, `CareOverviewTab`, `CareLiveTab`, `CareLogTab`, `CareWindowsToolsTab`, `CareTuningTab` | Localizzate al 100% tutte le etichette UI, tile condizioni, 21 card diagnostiche Area 1–4, telemetria live, modali UEFI/RestorePoint e helper `getDaysAgo`. |
| **I18N-03** | ✅ | `SettingsPage`, `TimeTravelPage`, `WikiPage`, `DashboardPage`, `CurrentRigPage` | Localizzati messaggi scheduler/reset, etichette eventi Time Travel, testi Wiki e rimosse emoji decorative residue (`💡`, `⭐`). |
| **I18N-04** | ✅ | `src/locales/domainLabels.ts` + tutte le pagine/componenti | Creati resolver localizzati (`getCategoryLabel`, `getMaintenanceTypeLabel`, `getTuningTypeLabel`, `getTuningStabilityLabel`, `getComponentStatusLabel`, `getEventTypeLabel`, `getWarrantyPresetLabel`); 0 indicizzazioni dirette `*_LABELS[...]` residue in `src/pages/` e `src/components/`. |
| **I18N-05** | ✅ | `MovementSelectorModal`, `InstallModal`, `ComponentFormModal`, `warrantyEngine.ts` | Eliminate tutte le etichette italiane residue nei modali di movimento e nel motore garanzie con parametro `locale` opzionale. |
| **I18N-06** | ✅ | `src/locales/__tests__/hardcodedStringsBaseline.json` | Baseline ratchet abbassata progressivamente da **1.051 → 935 (P2) → 570 (P3) → 538 (QA polish)** (**-48,8%** complessivo) con parità 100% su tutte e 6 le lingue (`2.863` chiavi ciascuna). |

---

## P3 — Refactoring Architetturale & Pulizia Codice

| ID | Stato | File & Area | Azione Eseguita |
| :--- | :---: | :--- | :--- |
| **ARCH-01** | ✅ | `MaintenancePage.tsx` + `src/components/maintenance/` | Estratti `CareLogTab`, `CareWindowsToolsTab`, `CareTuningTab`, `CareNativeDiagnosticsGrid`, `CareOptimizationHistorySection`, `CareHealthFindingsSection` e componente condiviso `StorageVolumesList`; eliminato il doppio mount di `EventLogInspectionModal` e `WindowsServicesInspectionModal`. |
| **ARCH-02** | ✅ | `SettingsPage.tsx` + `src/components/settings/` | Scomposti Overview e 4 tab Detailed (`SettingsOverviewView`, `SettingsDetailedPreferencesTab`, `SettingsDetailedAppearanceTab`, `SettingsDetailedBackupTab`, `SettingsDetailedDataTab`, `settingsPresets`); riusato il solo `<ImportBackupModal />` condiviso (incluso il conteggio `checkpoints`). |
| **ARCH-03** | ✅ | `AppShell.tsx` + `GlobalModalsHost.tsx` | Estratti i 22 modali globali in `<GlobalModalsHost />` ed eliminato il doppio mount di `ListingGeneratorModal` da `ComponentDetailPage.tsx`. |
| **ARCH-04** | ✅ | `ComponentDetailPage.tsx` + `src/components/components/detail/` + `src/styles/components.css` | Estratte le sezioni `SpecsAndTimelineSection`, `WarrantyAndReceiptsSection`, `ComponentCareAndTuningSection`; rimosse emoji decorative (`⭐ DAILY` → icona Lucide `Sparkles`); migrato l'intero blocco `const styles` inline in classi Vanilla CSS centralizzate. |
| **ARCH-05** | ✅ | `healthEngine`, `optimizationEngine`, `diagnosticCorrelationEngine`, `optimizationLifecycleEngine`, `maintenanceSchedulerEngine` + `src/types/i18n.ts` + `src/locales/descriptor.ts` | Implementato il contratto `LocalizedTextDescriptor` (`GEMINI.md` §11.7) con `makeDescriptor` / `resolveDescriptor` / `resolveDescriptorWithT` e parametro trailing `locale: SupportedLocale = 'it'`, mantenendo pura e retrocompatibile al 100% la logica di dominio e localizzando integralmente Care Center in tutte e 6 le lingue. |
| **ARCH-06** | ✅ | `vite.config.ts` & `src/components/layout/AppShell.tsx` | Introdotto `React.lazy` + `<Suspense>` per tutte le 6 pagine `Detailed`-only (`UpgradesPage`, `StatsPage`, `MaintenancePage`, `TimeTravelPage`, `MarketplacePage`, `WikiPage`) e `manualChunks` (`vendor-react`, `vendor-icons`, `locales-bundle`), riducendo il chunk entry principale da ~2,1 MB a **634,8 kB** (**-70%**). |
