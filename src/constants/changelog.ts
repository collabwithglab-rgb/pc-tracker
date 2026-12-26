/**
 * Registro Ufficiale dei Changelog e Note di Rilascio di PC Tracker.
 * 
 * Ogni release documenta in modo chiaro e categorizzato:
 * - added: nuove funzionalità aggiunte
 * - improved: ottimizzazioni e miglioramenti all'esperienza utente
 * - fixed: correzioni di bug e anomalie
 * - wikiUrl: predisposizione per collegare la Mini-Wiki e le guide della release
 */

import type { SupportedLocale } from '../types';
import { APP_CHANGELOG_EN } from './changelogs/en';
import { APP_CHANGELOG_ES } from './changelogs/es';
import { APP_CHANGELOG_FR } from './changelogs/fr';
import { APP_CHANGELOG_DE } from './changelogs/de';
import { APP_CHANGELOG_ZH } from './changelogs/zh';

export interface ChangelogItem {
  title: string;
  description: string;
  tag?: string;
}

export interface ReleaseChangelog {
  version: string;
  date: string;
  title: string;
  summary: string;
  added: ChangelogItem[];
  improved: ChangelogItem[];
  fixed: ChangelogItem[];
  wikiUrl?: string; // Predisposizione per la Mini-Wiki ufficiale
  wikiArticleId?: string; // ID dell'articolo di guida nella Mini-Wiki
}

export const APP_CHANGELOG: ReleaseChangelog[] = [
  {
    version: '1.1.2',
    date: '2026-12-26',
    title: 'PC Tracker 1.1.2 — Nuovo Logo, Fix Crash Kernel-Power 41 & Potenza GPU AMD',
    summary:
      'Patch di manutenzione che introduce il nuovo logo ufficiale PC Tracker in tutta l’app e nell’installer Windows, risolve il crash della pagina Manutenzione su sistemi con eventi Kernel-Power 41 e corregge la scala dei Watt per le GPU AMD Radeon (ADL Overdrive6).',
    wikiArticleId: 'release-v1.1.2',
    wikiUrl: 'https://github.com/collabwithglab-rgb/pc-tracker/wiki',
    added: [],
    improved: [
      {
        title: 'Nuovo Logo Ufficiale PC Tracker',
        description:
          'Aggiornato il logo in alto a sinistra nella sidebar, la favicon, le icone desktop Tauri e le immagini dell’installer Windows NSIS con la nuova identità visiva a 3 tile.',
        tag: 'UI & Brand',
      },
    ],
    fixed: [
      {
        title: 'Fix Crash Manutenzione su Eventi Kernel-Power 41',
        description:
          'Serializzati in camelCase i campi di EventPayload in Rust (rename_all_fields) e aggiunte guardie difensive su bugcheckCode in healthEngine e diagnosticCorrelationEngine per eliminare il TypeError all’apertura di Manutenzione.',
        tag: 'Diagnostica',
      },
      {
        title: 'Fix Scala Potenza GPU AMD (ADL Overdrive6 Q24.8)',
        description:
          'Convertito correttamente il valore grezzo di ADL_Overdrive6_CurrentPower_Get da virgola fissa Q24.8 (1/256 W) a Watt reali arrotondati a un decimale.',
        tag: 'Telemetria',
      },
    ],
  },
  {
    version: '1.1.1',
    date: '2026-12-21',
    title: 'PC Tracker 1.1.1 — Sito Web nei Crediti & Badge Instagram Fucsia',
    summary:
      'Piccolo aggiornamento che aggiunge il sito ufficiale giuseppz.vercel.app tra i canali del creatore e distingue visivamente Instagram in fucsia rispetto al rosso di YouTube.',
    wikiArticleId: 'release-v1.1.1',
    wikiUrl: 'https://github.com/collabwithglab-rgb/pc-tracker/wiki',
    added: [
      {
        title: 'Sito Web nei Crediti',
        description:
          'Il pannello crediti @giuseppz ora include il collegamento rapido al sito ufficiale giuseppz.vercel.app, localizzato in tutte e 6 le lingue.',
        tag: 'Crediti & UI',
      },
    ],
    improved: [
      {
        title: 'Icona Instagram Fucsia',
        description:
          'Aggiornato il colore dell’icona Instagram da rosso a fucsia (#e879f9) per distinguerla subito dal canale YouTube.',
        tag: 'UI',
      },
    ],
    fixed: [],
  },
  {
    version: '1.1.0',
    date: '2026-12-21',
    title: 'PC Tracker 1.1.0 — Hardening Sicurezza, Privacy Zero-Telemetry & Integrità Dati',
    summary:
      'Release consolidata di qualità che recepisce integralmente la code review: hardening Win32/MCP, font locali con CSP rigorosa, invarianti di dominio e integrità referenziale completa di backup e IndexedDB.',
    wikiArticleId: 'release-v1.1.0',
    wikiUrl: 'https://github.com/collabwithglab-rgb/pc-tracker/wiki',
    added: [
      {
        title: 'Font Locali Self-Hosted & CSP Rigorosa',
        description:
          'Inter, Outfit e JetBrains Mono sono ora inclusi nel bundle locale tramite @fontsource senza chiamate esterne a Google Fonts, protetti da una Content Security Policy restrittiva.',
        tag: 'Privacy',
      },
      {
        title: 'Test di Integrazione Reali su IndexedDB & CI Dual-OS',
        description:
          'Nuova suite di integrazione su IndexedDB reale (fake-indexeddb), test Rust nativi eseguiti automaticamente su Windows in CI e GitHub Actions bloccate su SHA verificati.',
        tag: 'Qualità',
      },
    ],
    improved: [
      {
        title: 'Isolamento Accesso Filesystem AI Workspace',
        description:
          'Rimosso lo scope wildcard fs:scope globale; le operazioni su AI Workspace passano ora attraverso comandi Rust dedicati con verifica canonica della cartella radice e blocco traversal.',
        tag: 'Sicurezza',
      },
      {
        title: 'Concorrenza & Durabilità dello Store Locale',
        description:
          'Coda atomica delle mutazioni impostazioni/promemoria in PCContext, reload silenziosi senza flicker e salvataggio in un’unica transazione di componente, eventi e ricevuta iniziale.',
        tag: 'Affidabilità',
      },
    ],
    fixed: [
      {
        title: 'Hardening Win32 FFI, PowerShell UAC, NVML/ADL & MCP Pipe',
        description:
          'Caricamento librerie solo da System32, comandi elevati via -EncodedCommand UTF-16LE e file temporanei CSPRNG, SDDL per singolo SID sulla Named Pipe MCP e rimozione prezzi quando disattivati.',
        tag: 'Sicurezza',
      },
      {
        title: 'Invarianti Ciclo di Vita, Checkpoint & Validatori',
        description:
          'Risolto l’ordinamento degli eventi nello stesso giorno, rilevamento discrepanze sui costi nei Checkpoint, validazione URL http/https sicuri e rimozione di tutti gli import circolari da src/domain/.',
        tag: 'Dominio',
      },
      {
        title: 'Integrità Referenziale Backup JSON & CSV Formula Safe',
        description:
          'Validazione profonda di ogni sezione dei backup, pulizia a cascata dei riferimenti deboli in eliminazioni e replace_rig_data, difesa prototype pollution verificata e CSV sicuro per Excel.',
        tag: 'Backup',
      },
      {
        title: 'Hardening Ricevute, Modali & Parser Patch AI',
        description:
          'Anteprima PDF in iframe sandbox senza script, gestione z-index e scroll-lock per modali annidate, parsing numerico EU/US rigoroso e selezione sicura di più blocchi JSON.',
        tag: 'UI & AI',
      },
    ],
  },
  {
    version: '1.0.2',
    date: '2026-12-20',
    title: 'PC Tracker 1.0.2 — Link X e GitHub nei Crediti',
    summary:
      'Piccolo aggiornamento che aggiunge i collegamenti ufficiali X (@giuseppz_) e GitHub (collabwithglab-rgb) nel pannello crediti dell’app accanto a YouTube e Instagram.',
    wikiArticleId: 'release-v1.0.2',
    wikiUrl: 'https://github.com/collabwithglab-rgb/pc-tracker/wiki',
    added: [
      {
        title: 'Collegamenti X e GitHub nei Crediti',
        description:
          'Il badge crediti @giuseppz nella barra laterale e nelle Impostazioni ora include anche i link rapidi ai profili ufficiali X (@giuseppz_) e GitHub (collabwithglab-rgb), localizzati in tutte e 6 le lingue.',
        tag: 'Crediti & UI',
      },
    ],
    improved: [],
    fixed: [],
  },
  {
    version: '1.0.1',
    date: '2026-12-15',
    title: 'PC Tracker 1.0.1 — Zoom del Layout con Ctrl + / Ctrl −',
    summary:
      'Aggiornamento di manutenzione che aggiunge lo zoom dell’interfaccia da tastiera nell’app desktop: Ctrl + ingrandisce, Ctrl − rimpicciolisce e Ctrl 0 ripristina il 100%. Il livello scelto viene ricordato tra un avvio e l’altro.',
    wikiArticleId: 'release-v1.0.1',
    wikiUrl: 'https://github.com/collabwithglab-rgb/pc-tracker/wiki',
    added: [
      {
        title: 'Zoom del Layout da Tastiera',
        description:
          'Ctrl + e Ctrl − (anche da tastierino numerico) ingrandiscono e rimpiccioliscono l’intera interfaccia a scatti dal 50% al 200%; Ctrl 0 torna al 100%. Il fattore di zoom viene salvato e ripristinato automaticamente all’avvio.',
        tag: 'Finestra & Accessibilità',
      },
    ],
    improved: [],
    fixed: [],
  },
  {
    version: '1.0.0',
    date: '2026-12-15',
    title: 'PC Tracker 1.0 — Impostazioni Unificate Calm, Nuovo Changelog Master-Detail & Release Stabile',
    summary:
      'Prima release ufficiale 1.0.0 di PC Tracker (con consolidamento della cronologia pre-1.0 fino alla v0.9.0). Unifica le Impostazioni in modalità Overview e Detailed sotto lo stesso layout pulito con barra laterale e ricerca trasversale, ridisegna la modale "Novità di PC Tracker" in formato Master-Detail a due colonne e riunisce l’ecosistema AI (Hub + Workspace + Live Local MCP Bridge), i grafici SVG, la localizzazione 100% in 6 lingue e il supporto F11.',
    wikiArticleId: 'release-v1.0.0',
    wikiUrl: 'https://github.com/collabwithglab-rgb/pc-tracker/wiki',
    added: [
      {
        title: 'Esperienza Impostazioni Unificata (Overview & Detailed con Layout Calm)',
        description:
          'Overview e Detailed ora condividono la stessa architettura pulita a barra laterale sinistra, ricerca istantanea e righe traslucide. In Detailed si aggiungono le sezioni dedicate Viste e Promemoria e le opzioni avanzate in Aspetto, Backup e Dati.',
        tag: 'Impostazioni & UX',
      },
      {
        title: 'Modale "Novità di PC Tracker" Ridisegnata (Master-Detail)',
        description:
          'Nuovo layout a due colonne con indice versioni scorrevole a sinistra, selettore compatto su schermi piccoli, header editoriale pulito e card raggruppate per categoria senza bordi ridondanti.',
        tag: 'Changelog',
      },
    ],
    improved: [
      {
        title: 'Release Ufficiale v1.0.0 & Riallineamento Storico Pre-1.0 (v0.6.0–v0.9.0)',
        description:
          'Le precedenti iterazioni v1.0.0–v1.0.3 sono state riordinate in modo pulito come v0.6.0–v0.9.0, consacrando questa build come PC Tracker v1.0.0 stabile con AI Assistant Hub, Live Local MCP Bridge, grafici SVG, 6 lingue, F11 e installer NSIS dark.',
        tag: 'Release',
      },
      {
        title: 'Ricerca Trasversale nelle Impostazioni & Coerenza Glass',
        description:
          'La barra di ricerca delle Impostazioni ora filtra in tempo reale tra tutte le sezioni attive mostrando il conteggio dei risultati e garantendo la massima leggibilità in entrambe le modalità.',
        tag: 'UI & UX',
      },
    ],
    fixed: [
      {
        title: 'Eliminata la Discontinuità Visiva tra Overview e Detailed nelle Impostazioni',
        description:
          'Rimosse le schede a griglia frammentate della vecchia vista Detailed, azzerando lo scarto visivo quando si passa tra modalità essenziale e completa.',
        tag: 'Coerenza UI',
      },
    ],
  },
  {
    version: '0.9.0',
    date: '2026-12-15',
    title: 'Supporto Schermo Intero Nativo con F11 & Azione Command Palette',
    summary:
      'Introduce il supporto nativo per la modalità a schermo intero tramite il tasto F11 su Windows Desktop (Tauri 2) con fallback automatico Fullscreen API su browser web, insieme all’azione dedicata nella Command Palette (Ctrl+K) in tutte e 6 le lingue.',
    wikiArticleId: 'release-v0.9.0',
    wikiUrl: 'https://github.com/collabwithglab-rgb/pc-tracker/wiki',
    added: [
      {
        title: 'Supporto Schermo Intero Nativo con F11',
        description:
          'Premendo F11 si attiva o disattiva istantaneamente il fullscreen nativo senza bordi su desktop Windows Tauri 2 (con fallback DOM Fullscreen su browser) e protezione anti-ripetizione alla pressione prolungata.',
        tag: 'Desktop & UX',
      },
      {
        title: 'Azione Rapida Schermo Intero nella Command Palette (Ctrl+K)',
        description:
          'Nuova azione "Attiva/Disattiva Schermo Intero" con scorciatoia F11 visibile e ricerca localizzata in tutte e 6 le lingue supportate.',
        tag: 'Command Palette',
      },
    ],
    improved: [
      {
        title: 'Permessi Finestra Tauri 2 & Listener Globale in Fase di Cattura',
        description:
          'Abilitate le capability desktop dedicate (core:window:allow-is-fullscreen e core:window:allow-set-fullscreen) con intercettazione F11 in capture phase per funzionare anche con modali o campi di ricerca attivi.',
        tag: 'Tauri 2',
      },
    ],
    fixed: [],
  },
  {
    version: '0.8.0',
    date: '2026-12-14',
    title: 'Fase 3: Live Local MCP Bridge, Grafici SVG Dashboard & Restyling Completo UI/UX',
    summary:
      'Completa la Fase 3 dell’ecosistema AI di PC Tracker introducendo il Bridge MCP Locale nativo (server JSON-RPC 2.0 stdio integrato in pc-tracker.exe --mcp-server + Windows Named Pipe per-user senza porte TCP e senza Node.js richiesto) per Antigravity, Claude Code e Codex con sicurezza Human-in-the-Loop su 3 tier. Include inoltre i nuovi grafici SVG puri della Dashboard e l’intera rifinitura grafica e responsive di Il Mio PC, Time Travel, Cura del PC, Archivio, Statistiche, Marketplace, Wiki e Impostazioni.',
    wikiArticleId: 'release-v0.8.0',
    wikiUrl: 'https://github.com/collabwithglab-rgb/pc-tracker/wiki',
    added: [
      {
        title: 'Live Local MCP Bridge (pc-tracker.exe --mcp-server + Named Pipe Windows)',
        description:
          'Nuova scheda Live MCP nell’Hub AI con stato in tempo reale, switch di attivazione anche nelle Impostazioni, snippet 1-click per Antigravity, Claude Code e Codex e coda live per le proposte in arrivo. Isolamento per-user SID senza porte TCP e zero dipendenze esterne.',
        tag: 'AI & MCP',
      },
      {
        title: '7 Tool MCP a 3 Tier con Sicurezza Human-in-the-Loop Inviolabile',
        description:
          'Tier 1 read-only (get_rig_summary, list_components, run_hardware_detection, get_diagnostics_snapshot, get_monitoring_snapshot), Tier 2 propose_changeset (apre l’Anteprima Diff & Conferma atomica su IndexedDB) e Tier 3 propose_windows_action (coda di conferma esplicita, zero esecuzioni UAC silenziose).',
        tag: 'Sicurezza',
      },
      {
        title: 'Grafici SVG Puri in Dashboard (Storia Economica & Ripartizione Rig)',
        description:
          'Nuovi grafici interattivi in Vanilla SVG senza librerie pesanti: andamento Cumulato/Annuale (Acquistato, Costo Netto, Valore Rig, Recupero Vendite) con milestone upgrade e grafico Donut di ripartizione economica del rig attuale.',
        tag: 'Dashboard',
      },
    ],
    improved: [
      {
        title: 'Restyling Traslucido & Layout Bilanciato su Tutte le Pagine',
        description:
          'Nuovo deck a 2 righe su Il Mio PC (spotlight + scheda tecnica + workbench 2x2 e Power Budget compatto), barra di trasporto Time Travel unificata in vetro satinato, matrice di severità integrata nell’hero card di Cura del PC con promemoria deduplicati e coerenza visiva su Dettaglio, Archivio, Statistiche, Wiki e Impostazioni.',
        tag: 'UI & UX',
      },
      {
        title: 'Wiki AI/MCP Nativa & Suite di Verifica Estesa su 6 Lingue',
        description:
          'Nuova guida dedicata all’ecosistema AI & Live MCP Bridge in tutte e 6 le lingue (4.189 chiavi 1:1) insieme a nuovi test nativi Rust per Named Pipe / JSON-RPC MCP e nuovi test Vitest.',
        tag: 'Qualità',
      },
    ],
    fixed: [
      {
        title: 'Allineamento KPI, Wrapping Intestazioni & Rifiniture QA Cross-Page',
        description:
          'Risolto il clipping delle schede KPI su Dashboard, migliorato il wrapping dell’intestazione Marketplace, allineati i badge garanzia/categoria in Archivio e rimosso ogni bordo verticale colorato laterale a favore di superfici traslucide pulite.',
        tag: 'UI & QA',
      },
    ],
  },
  {
    version: '0.7.0',
    date: '2026-12-14',
    title: 'Localizzazione 100% Reale su 6 Lingue, Mini-Wiki Nativa & Rifinitura QA Browser',
    summary:
      'Aggiornamento qualitativo dedicato alla localizzazione integrale di PC Tracker su tutte e 6 le lingue supportate (IT, EN, ES, FR, DE, ZH): eliminate tutte le 535 righe storiche di italiano hardcoded (baseline ratchet azzerata a {}), localizzati tutti gli engine puri, il backup/CSV, il Changelog "Novità" e l\'intera Mini-Wiki (12 categorie e 31 articoli base + guide release) con zero fallback all\'inglese.',
    wikiArticleId: 'release-v0.7.0',
    wikiUrl: 'https://github.com/collabwithglab-rgb/pc-tracker/wiki',
    added: [
      {
        title: 'Mini-Wiki Nativa Completa su Tutte e 6 le Lingue (Zero Fallback)',
        description:
          'Estesa l\'intera base di conoscenza (12 categorie, 31 articoli di guida/FAQ/glossario e tutte le guide release auto-generate) con traduzioni native idiomatiche in Spagnolo, Francese, Tedesco e Cinese Semplificato, eliminando il precedente fallback all\'inglese.',
        tag: 'Mini-Wiki',
      },
      {
        title: 'Changelog "Novità" & Prompt Aggiornamento Localizzati in 6 Lingue',
        description:
          'Tutte le note di rilascio storiche (dalla v0.1.0 alla v0.7.0), la modale Novità e il banner di aggiornamento seguono istantaneamente la lingua attiva dell\'utente.',
        tag: 'Changelog',
      },
    ],
    improved: [
      {
        title: 'Copertura i18n al 100% su Engine, Storage, CSV e Modali (4.090 Chiavi 1:1)',
        description:
          'Localizzati integralmente Command Palette (Ctrl+K), Power Budget & PSU Sizing, Generatore Annunci Marketplace, Rig Export, PC Care Center (Diagnostica, Strumenti Windows, Tuning, Manutenzione), validazioni di backup JSON, intestazioni CSV, Checkpoint, Upgrade e tutte le modali core.',
        tag: 'i18n',
      },
      {
        title: 'Azzeramento Baseline Anti-Hardcoding ({}) & Test di Parità Estesi',
        description:
          'La guardia anti-regressione hardcodedStringsBaseline.json è ora a 0 file / 0 righe, affiancata da test di parità automatici su 6 lingue per dizionari (4.090 chiavi), changelog e Mini-Wiki.',
        tag: 'Qualità',
      },
    ],
    fixed: [
      {
        title: 'Rifiniture Emerse da QA Reale nel Browser su Tutte e 6 le Lingue',
        description:
          'Localizzati gli ultimi attributi ARIA e tooltip su Dashboard e Sidebar, gli enum di rollback/area/disponibilità in PC Care Center, corrette traduzioni semantiche in ES/FR e migliorati il wrapping della barra azioni su Il Mio PC e il padding della barra di ricerca Wiki.',
        tag: 'UI & QA',
      },
    ],
  },
  {
    version: '0.6.0',
    date: '2026-12-14',
    title: 'PC Tracker 0.6 — AI Assistant Hub, Coding Agent Bridge, UI Dual-Layer & 6 Lingue',
    summary:
      'Milestone pre-1.0 di PC Tracker (con riallineamento pulito della numerazione storica 0.1 → 0.5.1 → 0.6.0). Introduce l\'ecosistema AI 100% local-first senza API key ("Chiedi alla tua AI" + AiChangeSet v1 + Local AI Workspace Bridge per Antigravity, Claude Code e Codex), la nuova interfaccia dual-layer (Overview / Detailed), il supporto completo a 6 lingue, le routine di manutenzione ricorrenti e un profondo hardening architetturale. In lavorazione per le prossime release: Fase 3 — Live MCP Bridge locale (stdio + Named Pipe Windows) per interazione live diretta dai coding agent.',
    wikiArticleId: 'release-v0.6.0',
    wikiUrl: 'https://github.com/collabwithglab-rgb/pc-tracker/wiki',
    added: [
      {
        title: 'AI Assistant Hub Zero-Friction ("Chiedi alla tua AI" senza API Key)',
        description:
          'Genera prompt contestualizzati per 4 scenari (setup PC, upgrade, diagnostica/cura, preferenze e routine) includendo lo stato compatto del rig e la scansione hardware live. Incolla la risposta di ChatGPT, Gemini o Claude per vedere un Diff Preview deterministico (AiChangeSet v1) con selezione granulare, auto-riparazione schema e applicazione atomica ACID su IndexedDB.',
        tag: 'AI Hub',
      },
      {
        title: 'Local AI Workspace Bridge per Antigravity, Claude Code & Codex',
        description:
          'Sincronizzazione 1-click di una cartella locale di lavoro completa di AGENTS.md, CLAUDE.md, JSON Schema generato dinamicamente, context/rig-state.json, system-facts.json, skill e cartella inbox/ per file *.pctracker-patch.json con revisione Human-in-the-Loop, drag-and-drop globale e archiviazione automatica.',
        tag: 'Coding Agents',
      },
      {
        title: 'Interfaccia Dual-Layer (Overview vs Detailed)',
        description:
          'Nuova modalità Overview essenziale (4 sezioni core, header minimale, dashboard pulita) affiancata dalla modalità Detailed completa con tutte le 10 sezioni, sidebar collassabile, superfici traslucide e zero sovraccarico cognitivo.',
        tag: 'Interfaccia',
      },
      {
        title: 'Supporto Completo a 6 Lingue (IT, EN, ES, FR, DE, ZH)',
        description:
          'Localizzazione completa con parità 1:1 (oltre 3.000 chiavi per lingua), formattazione multi-valuta in tempo reale e guardrail automatico anti-stringhe hardcoded.',
        tag: 'i18n',
      },
      {
        title: 'Routine di Manutenzione Ricorrenti & Scheduler Esteso',
        description:
          'Definizione e gestione di routine ricorrenti personalizzate (es. pulizia filtri, check S.M.A.R.T., backup) configurabili sia a mano sia tramite patch AI e integrate nei promemoria dello scheduler.',
        tag: 'Manutenzione',
      },
    ],
    improved: [
      {
        title: 'Riallineamento Cronologico Pre-1.0 (0.1 → 0.5.1 → 0.6.0)',
        description:
          'Le release pre-1.0 sono state rinumerate in modo coerente da v0.1.0 fino a v0.6.0 (in precedenza v3.1.0–v3.2.1), preparando il terreno per la release stabile v1.0.0; tutti i dati locali in IndexedDB restano intatti.',
        tag: 'Release',
      },
      {
        title: 'Mappe Repository per AI & Skill Tecniche',
        description:
          'Aggiunti AGENTS.md, CLAUDE.md, 3 playbook operativi in .agent/skills/ e la documentazione architetturale docs/ai-integration.md per contribuire e automatizzare il progetto con agenti AI.',
        tag: 'Docs & AI',
      },
      {
        title: 'Roadmap v1.1+ (In Lavorazione): Fase 3 — Live MCP Bridge',
        description:
          'È già in progettazione la Fase 3 dell\'integrazione AI: un server MCP locale (stdio + Named Pipe Windows verso Tauri) per permettere a coding agent autorizzati di interrogare telemetria live, diagnostica Win32 e preparare patch verificate direttamente in tempo reale.',
        tag: 'Roadmap',
      },
    ],
    fixed: [
      {
        title: 'Eliminazione Cicli di Import tra Domain, Locales e Storage',
        description:
          'Rimossi i cicli latenti sui barrel file tra motori puri di dominio, localizzazione e backupService, portando la suite di verifica a 1.192 test Vitest e 56 test Rust verdi al 100%.',
        tag: 'Architettura',
      },
      {
        title: 'Hardening Auto-Updater, Responsive Header & Visual QA',
        description:
          'Consolidati timeout, gestione errori IPC dell\'updater Tauri 2, ordine degli hook React, z-index dei dropdown e spaziature del Quick Setup su viewport compatti.',
        tag: 'Stabilità',
      },
    ],
  },
  {
    version: '0.5.1',
    date: '2026-10-04',
    title: 'Hotfix Desktop Release — Startup Protocol & NSIS Packaging Resolution',
    summary:
      'Aggiornamento correttivo per l\'eseguibile desktop Windows: risolto il problema di avvio che poteva causare schermate di errore di connessione localhost, eliminati i binari di test residui dal pacchetto installer e consolidata la feature custom-protocol per l\'esecuzione autonoma offline al 100%.',
    wikiArticleId: 'release-v0.5.1',
    wikiUrl: 'https://github.com/collabwithglab-rgb/pc-tracker/wiki',
    added: [],
    improved: [
      {
        title: 'Avvio Desktop & Custom Protocol Embedded',
        description:
          'Risolto il fallback anomalo su localhost:3000 in produzione abilitando permanentemente la feature custom-protocol in Tauri e integrando gli asset grafici direttamente nel binario nativo.',
        tag: 'Desktop',
      },
      {
        title: 'Pulizia Installer & Collegamenti Windows',
        description:
          'Rimosso il binario di test verify_facts dalla cartella di compilazione per assicurare che il collegamento su Desktop e menu Start punti sempre esclusivamente all\'applicazione principale pc-tracker.exe.',
        tag: 'Packaging',
      },
    ],
    fixed: [
      {
        title: 'Risoluzione Errore Connessione Localhost (ERR_CONNECTION_REFUSED)',
        description:
          'Eliminata l\'anomalia che provocava la schermata di errore WebView2 dovuta all\'assenza del flag custom-protocol nel binario.',
        tag: 'Bugfix',
      },
      {
        title: 'Eliminazione Flash PowerShell all\'Avvio',
        description:
          'Rimosso il binario di console di test che veniva eseguito erroneamente al posto della GUI di PC Tracker.',
        tag: 'Bugfix',
      },
    ],
  },
  {
    version: '0.5.0',
    date: '2026-10-04',
    title: 'PC Care Center Full Release — Deep Diagnostics, Hardware Intelligence & Smart Maintenance Complete',
    summary:
      'Rilascio ufficiale e stabile di PC Tracker al compimento di tutte le 12 Fasi di sviluppo. PC Care Center si arricchisce di telemetria GPU AMD Radeon (ADL FFI), diagnostica errori hardware CfgMgr32, commit charge memory guard, correlazione nativa eventi WHEA e Kernel-Power 41, ispezione servizi SCM, diagnostica monitor, frequenze audio WASAPI, link speed Ethernet e segnale Wi-Fi nativo.',
    wikiArticleId: 'release-v0.5.0',
    wikiUrl: 'https://github.com/collabwithglab-rgb/pc-tracker/wiki',
    added: [
      {
        title: 'Telemetria AMD Radeon & Hotspot Monitoring',
        description:
          'Integrazione nativa FFI con le librerie AMD Display Library (ADL) per monitorare clock VRAM/Core, carico GPU, temperature Edge e Hotspot (Tjunction) e regime ventole per tutte le schede grafiche AMD Radeon.',
        tag: 'AMD Radeon',
      },
      {
        title: 'Core Hardware Faults & CfgMgr32 Device Error Detection',
        description:
          'Scansione Win32 in tempo reale per intercettare driver difettosi e codici di errore di periferica (Code 43, Code 10, ecc.) prima che causino instabilità di sistema.',
        tag: 'Diagnostica',
      },
      {
        title: 'Memory Commit Guard & Architecture Power Intelligence',
        description:
          'Monitoraggio avanzato del commit charge tramite PSAPI per prevenire out-of-memory e rilevamento dell\'architettura di alimentazione (Desktop vs Laptop) con soglie di risparmio energetico intelligenti.',
        tag: 'Memoria & Power',
      },
      {
        title: 'Deep Event Log Correlation (WHEA, BSOD, Disk)',
        description:
          'Ispezione degli eventi di sistema Windows per errori hardware critici WHEA (Machine Check/PCIe), Kernel-Power 41 (arresti anomali improvvisi) e corruzioni NTFS/Disk con prevenzione intelligente del doppio conteggio di penalità.',
        tag: 'Event Log',
      },
      {
        title: 'Native Windows Services SCM Catalog',
        description:
          'Controllo dello stato e del tipo di avvio dei servizi essenziali di sistema (SysMain, WSearch, WinDefend, BITS, wuauserv) per garantire un funzionamento fluido e senza intoppi.',
        tag: 'Servizi Windows',
      },
      {
        title: 'Startup Apps Intelligence & Network ICMP Quality',
        description:
          'Analisi delle applicazioni ad avvio automatico (StartupApproved\\Run) con impatto prestazionale e test on-demand di latenza, jitter e packet loss verso Cloudflare, Google e OpenDNS.',
        tag: 'Startup & Rete',
      },
      {
        title: 'Display Diagnostics & Audio Latency Intelligence',
        description:
          'Rilevamento di monitor multipli e refresh rate limitati (es. 144Hz limitato a 60Hz), unito all\'analisi del sample rate e latenza del motore audio WASAPI.',
        tag: 'Display & Audio',
      },
      {
        title: 'Network Adapter Link Speed & Wi-Fi Signal Intelligence',
        description:
          'Rilevamento del declassamento del cavo Ethernet (Gigabit declassato a 100 Mbps) e scansione radio Wi-Fi nativa (standard 802.11ax/ac, banda 2.4/5/6 GHz, RSSI dBm e qualità segnale).',
        tag: 'Connettività',
      },
      {
        title: 'System Care Center Comprehensive Health Report Export',
        description:
          'Esportazione istantanea con un click dell\'intero stato diagnostico del computer in report formattati Markdown (.md) e JSON conformi alla filosofia Local-First.',
        tag: 'Report Export',
      },
    ],
    improved: [
      {
        title: 'Uscita Ufficiale dalla Fase Beta (v0.5.0 Stable)',
        description:
          'Tutti i motori di calcolo, la gestione del ciclo di vita eventi, il time travel, i checkpoint, le raccomandazioni di manutenzione e i diagnostici hardware sono completati e collaudati al 100%.',
      },
      {
        title: 'Design System & Micro-Interazioni Raffinate',
        description:
          'Feedback visivo armonizzato, banner diagnostici reattivi con azioni risolutive dirette e rispetto rigoroso dei principi "Anti AI-Slop" e "Less, but better".',
      },
    ],
    fixed: [
      {
        title: 'Prevenzione Sovrascrittura e Doppia Penalità Diagnostica',
        description:
          'Isolamento completo delle metriche tra sensori hardware nativi e fallback architetturali, azzerando falsi positivi nel calcolo dell\'Health Score.',
      },
    ],
  },
  {
    version: '0.4.0',
    date: '2026-09-24',
    title: 'PC Care Center (Beta) — Telemetria Live Win32/NVML, Health & Optimization Engine',
    summary:
      'Una svolta fondamentale per PC Tracker: nasce il PC Care Center con monitoraggio hardware nativo in tempo reale (CPU, RAM, GPU NVIDIA via NVML e Dischi), motore di salute diagnostico basato su regole (Health Score 0-100) e centro di ottimizzazione proattiva con azioni motivate.',
    wikiArticleId: 'release-v0.4.0',
    wikiUrl: 'https://github.com/collabwithglab-rgb/pc-tracker/wiki',
    added: [
      {
        title: 'Monitoraggio Hardware Nativo & Telemetria Live',
        description:
          'Snapshot ad alte prestazioni con campionamento Win32 (carico CPU con GetSystemTimes, memoria fisica e commit con GlobalMemoryStatusEx, dischi) e telemetria dinamica GPU NVIDIA NVML (carico VRAM, temperature, ventole, clock).',
        tag: 'Telemetria',
      },
      {
        title: 'Health Engine Deterministico & Health Score (0-100)',
        description:
          'Valutazione deterministica e continua dell\'integrità del sistema: telemetria S.M.A.R.T. dischi, saturazione RAM, temperature massime rispetto alla Personal Baseline, usura pasta termica e filtri antipolvere, integrità SFC e Secure Boot.',
        tag: 'Salute PC',
      },
      {
        title: 'Optimization Engine & Personal Baseline',
        description:
          'Suggerimenti di ottimizzazione intelligenti e motivati con badge di rischio (TRIM SSD, pulizia avanzata Cleanmgr, punti di ripristino, riparazione SFC, cache shader DirectX e profilo massime prestazioni) integrati con il Profilo Daily di riferimento.',
        tag: 'Ottimizzazione',
      },
      {
        title: 'Smart Pause & Resource Guard',
        description:
          'Architettura zero-bloat con sospensione automatica del polling quando l\'applicazione è minimizzata o in background, per azzerare qualsiasi impatto su CPU e prestazioni in gioco.',
        tag: 'Prestazioni',
      },
      {
        title: 'Navigazione Unificata PC Care Center a 5 Schede',
        description:
          'Nuova schermata modulare suddivisa in Panoramica, Monitoraggio Live, Registro Manutenzione, Strumenti Windows e Registro Tuning con indicatori reattivi e supporto deep-link.',
        tag: 'Interfaccia',
      },
    ],
    improved: [
      {
        title: 'Dashboard Pulse Signal ("Cura del PC & Salute")',
        description:
          'Pillola dinamica nella dashboard principale che segnala istantaneamente lo stato di salute generale del computer e guida alla risoluzione con 1 click.',
        tag: 'Dashboard',
      },
      {
        title: 'Command Palette Deep Navigation (Ctrl+K)',
        description:
          'Comandi diretti aggiunti per saltare immediatamente a "Panoramica Cura del PC" e "Monitoraggio Hardware Live".',
        tag: 'Produttività',
      },
    ],
    fixed: [
      {
        title: 'Architettura Zero Mock & Fallback Graceful',
        description:
          'Eliminazione rigorosa di qualsiasi valore fittizio: le piattaforme non-desktop o prive di GPU NVIDIA visualizzano chiaramente lo stato "Non disponibile" senza inventare metriche simulate.',
        tag: 'Affidabilità',
      },
      {
        title: 'Integrità Memoria & Zero Inquinamento Database',
        description:
          'La telemetria in tempo reale risiede esclusivamente in un buffer volatile a 30 campioni, mantenendo IndexedDB come Single Source of Truth immacolata e reattiva.',
        tag: 'Stabilità',
      },
    ],
  },
  {
    version: '0.3.0',
    date: '2026-09-19',
    title: 'Command Palette Globale (Ctrl+K), Rig Comparison & Deep Navigation',
    summary:
      'Una release fondamentale per produttività ed analisi hardware: la nuova Command Palette universale per navigare e cercare in un istante, il motore di confronto Rig Comparison con diff costi e consumi, e una Navigation Foundation a 3 livelli sincronizzata.',
    wikiArticleId: 'release-v0.3.0',
    wikiUrl: 'https://github.com/collabwithglab-rgb/pc-tracker/wiki',
    added: [
      {
        title: 'Command Palette Globale (Ctrl+K / Cmd+K)',
        description:
          'Interfaccia Spotlight-style accessibile da qualsiasi pagina per eseguire comandi rapidi, deep link verso sotto-schede e ricerca istantanea dei componenti reali.',
        tag: 'Produttività',
      },
      {
        title: 'Rig Comparison (Confronto Configurazioni Hardware)',
        description:
          'Diff punto a punto tra il PC Attuale, Checkpoint storici congelati o date di timeline con calcolo delta spesa (€ e %), variazione pezzi e delta Power Budget in Watt (W).',
        tag: 'Analisi',
      },
      {
        title: 'Navigation Foundation & Deep Tab Navigation',
        description:
          'Architettura di navigazione reattiva con supporto a NavigationTarget fortemente tipizzati, sincronizzazione immediata dei subTab anche a pagina montata e ritorno contestuale.',
        tag: 'Navigazione',
      },
    ],
    improved: [
      {
        title: 'Pulsante Inverti ⇄ (Swap) a 1 Click',
        description:
          'Inversione istantanea della baseline di confronto con ricalcolo speculare immediato di tutti i differenziali economici e di assorbimento.',
        tag: 'UX',
      },
      {
        title: 'Punti di Ingresso Diretti al Confronto',
        description:
          'Pulsante "Confronta Rig" nell\'header della configurazione operativa e "Confronta con PC Attuale" direttamente nei banner dei checkpoint.',
        tag: 'Interfaccia',
      },
    ],
    fixed: [
      {
        title: 'Resilienza Calcoli su Configurazioni a Costo Zero',
        description:
          'Prevenzione assoluta di divisioni per zero ed emissioni di NaN su configurazioni senza spesa registrata.',
        tag: 'Affidabilità',
      },
    ],
  },
  {
    version: '0.2.2',
    date: '2026-09-18',
    title: 'Hardware Intelligence, Power Budget & Hub Vendite',
    summary:
      'Un aggiornamento monumentale per PC Tracker: arrivano il monitoraggio completo dei consumi TDP, il generatore professionale di annunci di vendita e la cassaforte locale delle ricevute.',
    wikiArticleId: 'release-v0.2.2',
    wikiUrl: 'https://github.com/collabwithglab-rgb/pc-tracker/wiki',
    added: [
      {
        title: 'Power Budget & Stima Consumi TDP',
        description:
          'Calcolo automatico dell\'assorbimento energetico di picco, sotto carico tipico e in idle. Verifica dell\'adeguatezza dell\'alimentatore (PSU) con margine di sicurezza e consigli hardware.',
        tag: 'Hardware',
      },
      {
        title: 'Generatore Automatico Annunci Vendita',
        description:
          'Creazione in un clic di annunci ottimizzati per Subito.it, eBay e Vinted con titoli conformi ai limiti di caratteri, durata reale di utilizzo e super-prompt per IA.',
        tag: 'Marketplace',
      },
      {
        title: 'Gestione Garanzie & Cassaforte Ricevute (Receipt Vault)',
        description:
          'Tracciamento delle scadenze di garanzia con conto alla rovescia in italiano e archiviazione locale su IndexedDB di scontrini, fatture e documenti RMA in formato PDF e immagini.',
        tag: 'Sicurezza',
      },
      {
        title: 'Sistema di Notifica Aggiornamenti & Note di Rilascio',
        description:
          'Bollino rosso lampeggiante quando è disponibile una nuova patch su GitHub e modale automatica con il riassunto di tutte le novità post-aggiornamento.',
        tag: 'Sistema',
      },
    ],
    improved: [
      {
        title: 'Auto-Updater con Firma Crittografica Minisign Ed25519',
        description:
          'Verifica e installazione sicura delle nuove versioni desktop per Windows direttamente da GitHub Releases con riavvio automatico.',
      },
      {
        title: 'Navigazione Riorganizzata a 4 Macro-Aree',
        description:
          'Sidebar ridisegnata con badge dinamici per i componenti a magazzino pronti per la vendita e gerarchia visiva ad alto contrasto.',
      },
      {
        title: 'Performance di rendering e stabilità IndexedDB',
        description:
          'Ottimizzazione del caricamento dei componenti con indici dedicati e transazioni isolate per prevenire blocchi di memoria.',
      },
    ],
    fixed: [
      {
        title: 'Correzione calcolo date di garanzia negli anni bisestili',
        description:
          'Risolto un disallineamento temporale nel computo esatto dei mesi di garanzia residua.',
      },
      {
        title: 'Rendering anteprima PDF nella cassaforte ricevute',
        description:
          'Migliorata la compatibilità cross-browser per la visualizzazione integrata delle fatture in formato PDF.',
      },
    ],
  },
  {
    version: '0.2.0',
    date: '2026-09-17',
    title: 'Time Travel, Checkpoint Engine & Time Machine Storica',
    summary:
      'Introduzione della Time Machine hardware per viaggiare nel passato e ricostruire la composizione esatta del PC in qualsiasi data storica.',
    wikiArticleId: 'release-v0.2.0',
    wikiUrl: 'https://github.com/collabwithglab-rgb/pc-tracker/wiki',
    added: [
      {
        title: 'Time Travel Point-in-Time Rig Reconstruction',
        description:
          'Possibilità di selezionare qualsiasi data nel passato per visualizzare l\'esatto stato del computer.',
        tag: 'Timeline',
      },
      {
        title: 'Checkpoint Immutabili con Snapshot Congelati',
        description:
          'Salvataggio di fotografie storiche volontarie della configurazione con rilevamento discrepanze informative.',
        tag: 'Backup',
      },
    ],
    improved: [
      {
        title: 'Motore Finanziario a 4 Metriche Rigorose',
        description:
          'Distinzione netta tra Speso Storico, Recuperato da Vendite, Costo Netto Storico e Costo Configurazione Attuale.',
      },
    ],
    fixed: [
      {
        title: 'Ordinamento cronologico micro-eventi nella stessa giornata',
        description:
          'Risolto il tracciamento corretto di montaggi e smontaggi multipli eseguiti nella medesima data.',
      },
    ],
  },
  {
    version: '0.1.0',
    date: '2026-09-15',
    title: 'PC Tracker First Release: Fondamenta Local-First',
    summary:
      'Prima versione ufficiale dell\'applicazione per tracciare la vita completa del proprio computer, componenti, spese e upgrade.',
    wikiArticleId: 'release-v0.1.0',
    wikiUrl: 'https://github.com/collabwithglab-rgb/pc-tracker/wiki',
    added: [
      {
        title: 'Architettura Event-Driven su IndexedDB',
        description:
          'Identità stabili dei componenti con cronologia eventi (Acquisto, Montaggio, Smontaggio, Vendita, Extra).',
        tag: 'Core',
      },
      {
        title: 'Wizard Upgrade Generazionali',
        description:
          'Passaggio fluido da vecchio a nuovo componente con calcolo del costo netto di sostituzione.',
        tag: 'Hardware',
      },
    ],
    improved: [
      {
        title: 'Design Dark Hardware Enthusiast',
        description:
          'Palette ciano, smeraldo e rubino senza framework esterni, 100% Vanilla CSS con micro-interazioni Apple-like.',
      },
    ],
    fixed: [
      {
        title: 'Validazione JSON di backup',
        description:
          'Ripristino con anteprima dettagliata e schema versioning per prevenire la sovrascrittura accidentale dei dati.',
      },
    ],
  },
];

const CHANGELOG_BY_LOCALE: Record<SupportedLocale, ReleaseChangelog[]> = {
  it: APP_CHANGELOG,
  en: APP_CHANGELOG_EN,
  es: APP_CHANGELOG_ES,
  fr: APP_CHANGELOG_FR,
  de: APP_CHANGELOG_DE,
  zh: APP_CHANGELOG_ZH,
};

/**
 * Restituisce l'elenco completo dei changelog nella lingua richiesta (default: 'it').
 */
export function getAppChangelog(locale: SupportedLocale = 'it'): ReleaseChangelog[] {
  return CHANGELOG_BY_LOCALE[locale] || APP_CHANGELOG;
}

/**
 * Restituisce le note di rilascio per la versione specificata nella lingua richiesta,
 * o l'ultima disponibile come fallback.
 */
export function getChangelogForVersion(
  version: string,
  locale: SupportedLocale = 'it'
): ReleaseChangelog {
  const list = getAppChangelog(locale);
  const cleanVersion = version.startsWith('v') ? version.substring(1) : version;
  const found = list.find((c) => c.version === cleanVersion);
  return found || list[0];
}
