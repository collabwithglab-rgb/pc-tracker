import type { ReleaseChangelog } from '../changelog';

export const APP_CHANGELOG_DE: ReleaseChangelog[] = [
  {
    version: '1.1.2',
    date: '2026-12-26',
    title: 'PC Tracker 1.1.2 — Neues Logo, Kernel-Power-41-Fix & AMD-GPU-Leistung',
    summary:
      'Wartungs-Patch mit dem neuen offiziellen PC Tracker-Logo in App und Windows-Installer, Behebung des Absturzes auf der Wartungsseite bei Kernel-Power-41-Ereignissen sowie korrigierter Leistungsskalierung für AMD Radeon GPUs (ADL Overdrive6).',
    wikiArticleId: 'release-v1.1.2',
    wikiUrl: 'https://github.com/collabwithglab-rgb/pc-tracker/wiki',
    added: [],
    improved: [
      {
        title: 'Neues offizielles PC Tracker-Logo',
        description:
          'Das Logo oben links in der Seitenleiste, das Favicon, die Tauri-Desktop-Icons und die Grafiken des Windows-NSIS-Installers wurden auf die neue 3-Kachel-Identität aktualisiert.',
        tag: 'UI & Marke',
      },
    ],
    fixed: [
      {
        title: 'Absturzbehebung auf der Wartungsseite (Kernel-Power 41)',
        description:
          'EventPayload-Felder in Rust werden nun als camelCase serialisiert (rename_all_fields), ergänzt um defensive bugcheckCode-Prüfungen in healthEngine und diagnosticCorrelationEngine.',
        tag: 'Diagnose',
      },
      {
        title: 'AMD-GPU-Leistungsskalierung korrigiert (ADL Overdrive6 Q24.8)',
        description:
          'Korrekte Umrechnung der Rohwerte von ADL_Overdrive6_CurrentPower_Get vom Festkommaformat Q24.8 (1/256 W) in Watt auf eine Nachkommastelle gerundet.',
        tag: 'Telemetrie',
      },
    ],
  },
  {
    version: '1.1.1',
    date: '2026-12-21',
    title: 'PC Tracker 1.1.1 — Website-Link in den Credits & Fuchsia-Instagram-Icon',
    summary:
      'Kleines Update, das die offizielle Website giuseppz.vercel.app zu den Creator-Kanälen hinzufügt und Instagram in Fuchsia deutlich vom YouTube-Rot abhebt.',
    wikiArticleId: 'release-v1.1.1',
    wikiUrl: 'https://github.com/collabwithglab-rgb/pc-tracker/wiki',
    added: [
      {
        title: 'Website-Link in den Credits',
        description:
          'Das @giuseppz-Credits-Popover enthält nun einen Schnelllink zur offiziellen Website giuseppz.vercel.app, lokalisiert in allen 6 Sprachen.',
        tag: 'Credits & UI',
      },
    ],
    improved: [
      {
        title: 'Fuchsia-Instagram-Icon',
        description:
          'Die Akzentfarbe des Instagram-Icons wurde von Rot auf Fuchsia (#e879f9) umgestellt, um es klar von YouTube zu unterscheiden.',
        tag: 'UI',
      },
    ],
    fixed: [],
  },
  {
    version: '1.1.0',
    date: '2026-12-21',
    title: 'PC Tracker 1.1.0 — Sicherheits-Hardening, Lokale Schriften & Datenintegrität',
    summary:
      'Konsolidiertes Qualitäts-Release mit vollständiger Umsetzung des Code Reviews: Win32/MCP-Absicherung, selbst gehostete Schriften mit strikter CSP, Domänen-Invarianten sowie vollständige Backup- und IndexedDB-Integrität.',
    wikiArticleId: 'release-v1.1.0',
    wikiUrl: 'https://github.com/collabwithglab-rgb/pc-tracker/wiki',
    added: [
      {
        title: 'Selbst Gehostete Lokale Schriften & Strikte CSP',
        description:
          'Inter, Outfit und JetBrains Mono werden nun lokal über @fontsource ohne externe Google-Fonts-Anfragen gebündelt und durch eine restriktive Content Security Policy abgesichert.',
        tag: 'Datenschutz',
      },
      {
        title: 'Echte IndexedDB-Integrationstests & Dual-OS-CI',
        description:
          'Neue Integrations-Suite mit echtem IndexedDB (fake-indexeddb), automatisierte native Rust-Tests unter Windows in der CI und auf verifizierte SHA-Hashes gepinnte GitHub Actions.',
        tag: 'Qualität',
      },
    ],
    improved: [
      {
        title: 'Eingegrenzter Dateisystemzugriff für AI Workspace',
        description:
          'Globaler Wildcard-Scope fs:scope entfernt; AI-Workspace-Operationen laufen nun über dedizierte Rust-Befehle mit kanonischer Stammverzeichnisprüfung und Traversal-Schutz.',
        tag: 'Sicherheit',
      },
      {
        title: 'Nebenläufigkeit & Beständigkeit des Lokalen Stores',
        description:
          'Serialisierte Einstellungs- und Erinnerungs-Updates in PCContext, flackerfreies Neuladen nach Mutationen und atomares Speichern von Komponente, Ereignissen und Erstbeleg.',
        tag: 'Zuverlässigkeit',
      },
    ],
    fixed: [
      {
        title: 'Hardening von Win32 FFI, PowerShell UAC, NVML/ADL & MCP Pipe',
        description:
          'DLL-Laden ausschließlich aus System32, UAC-Aufrufe per UTF-16LE -EncodedCommand und CSPRNG-Tempdateien, SID-basierte SDDL auf der MCP Named Pipe und striktes Entfernen ausgeblendeter Preise.',
        tag: 'Sicherheit',
      },
      {
        title: 'Lebenszyklus-, Checkpoint- & Validator-Invarianten',
        description:
          'Reihenfolge taggleicher Ereignisse korrigiert, Kostenabweichungserkennung bei Checkpoints geschärft, sichere http/https-URL-Validierung ergänzt und Aufwärts-Imports aus src/domain/ entfernt.',
        tag: 'Domäne',
      },
      {
        title: 'Referenzielle Backup-Integrität & CSV-Formelschutz',
        description:
          'Tiefenprüfung aller Backup-Sektionen, Kaskadenbereinigung schwacher Referenzen bei Löschungen und replace_rig_data, verifizierter Prototype-Pollution-Schutz und sicheres CSV-Escaping.',
        tag: 'Backup',
      },
      {
        title: 'Belege, Modals & KI-Patch-Parser Abgesichert',
        description:
          'PDF-Belegvorschau im Sandbox-Iframe ohne Skripte, gestapelte Modal-z-Index- und Scroll-Lock-Verwaltung, striktes EU/US-Zahlenparsing und Auswahl mehrerer JSON-Blöcke.',
        tag: 'UI & KI',
      },
    ],
  },
  {
    version: '1.0.2',
    date: '2026-12-20',
    title: 'PC Tracker 1.0.2 — X- & GitHub-Links in den Credits',
    summary:
      'Kleines Update, das die offiziellen X- (@giuseppz_) und GitHub-Links (collabwithglab-rgb) im Credits-Popover neben YouTube und Instagram ergänzt.',
    wikiArticleId: 'release-v1.0.2',
    wikiUrl: 'https://github.com/collabwithglab-rgb/pc-tracker/wiki',
    added: [
      {
        title: 'X- & GitHub-Links in den Credits',
        description:
          'Das @giuseppz-Credits-Badge in der Seitenleiste und in den Einstellungen enthält nun auch Direktlinks zu den offiziellen X- (@giuseppz_) und GitHub-Profilen (collabwithglab-rgb) in allen 6 Sprachen.',
        tag: 'Credits & UI',
      },
    ],
    improved: [],
    fixed: [],
  },
  {
    version: '1.0.1',
    date: '2026-12-15',
    title: 'PC Tracker 1.0.1 — Layout-Zoom mit Strg + / Strg −',
    summary:
      'Wartungsupdate mit Tastatur-Zoom für die Desktop-App: Strg + vergrößert, Strg − verkleinert und Strg 0 setzt auf 100 % zurück. Die gewählte Stufe bleibt über Neustarts hinweg erhalten.',
    wikiArticleId: 'release-v1.0.1',
    wikiUrl: 'https://github.com/collabwithglab-rgb/pc-tracker/wiki',
    added: [
      {
        title: 'Layout-Zoom per Tastatur',
        description:
          'Strg + und Strg − (auch über den Ziffernblock) skalieren die gesamte Oberfläche stufenweise von 50 % bis 200 %; Strg 0 kehrt zu 100 % zurück. Der Zoomfaktor wird gespeichert und beim Start automatisch wiederhergestellt.',
        tag: 'Fenster & Barrierefreiheit',
      },
    ],
    improved: [],
    fixed: [],
  },
  {
    version: '1.0.0',
    date: '2026-12-15',
    title: 'PC Tracker 1.0 — Einheitliche Calm-Einstellungen, Master-Detail-Changelog & Stabile Release',
    summary:
      'Erstes offizielles 1.0.0-Release von PC Tracker (mit sauberer Konsolidierung der Vorab-Historie bis v0.9.0). Vereint die Einstellungen im Übersichts- und Detailmodus unter demselben ruhigen Seitenleisten- und Suchlayout, gestaltet das „Neuigkeiten“-Fenster als zweispaltiges Master-Detail-Layout neu und bündelt das vollständige KI-Ökosystem (Hub + Workspace + Live Local MCP Bridge), reine SVG-Charts, 100 % 6-Sprachen-Lokalisierung und nativen F11-Vollbildmodus.',
    wikiArticleId: 'release-v1.0.0',
    wikiUrl: 'https://github.com/collabwithglab-rgb/pc-tracker/wiki',
    added: [
      {
        title: 'Einheitliches Calm-Einstellungserlebnis (Übersicht & Detailliert)',
        description:
          'Übersicht und Detailliert teilen sich nun exakt dieselbe linke Navigationsleiste, Live-Suche und klaren Zeilenkarten. Im Detailmodus kommen eigene Bereiche für Ansichten und Erinnerungen sowie erweiterte Optionen unter Design, Backup und Daten hinzu.',
        tag: 'Einstellungen & UX',
      },
      {
        title: 'Neu Gestalteter Master-Detail-Dialog „Neuigkeiten“',
        description:
          'Neues zweispaltiges Layout mit scrollbarer Versionsleiste links, kompakter Auswahl auf schmalen Bildschirmen, ruhigem Editorial-Header und gruppierten Kategoriekarten ohne doppelte Rahmen.',
        tag: 'Changelog',
      },
    ],
    improved: [
      {
        title: 'Offizielles v1.0.0-Release & Vorab-Neuausrichtung (v0.6.0–v0.9.0)',
        description:
          'Die bisherigen Zwischenstände v1.0.0–v1.0.3 wurden sauber als v0.6.0–v0.9.0 archiviert; dieser Build erscheint als stabiles PC Tracker v1.0.0 mit AI Assistant Hub, Live Local MCP Bridge, SVG-Charts, 6 Sprachen, F11-Vollbild und dunklem NSIS-Installer.',
        tag: 'Release',
      },
      {
        title: 'Bereichsübergreifende Einstellungssuche & Durchgängige Glas-Ästhetik',
        description:
          'Das Suchfeld filtert nun in Echtzeit über alle aktiven Bereiche inklusive Trefferzähler und bewahrt klare Hierarchie sowie Lesbarkeit in beiden Modi.',
        tag: 'UI & UX',
      },
    ],
    fixed: [
      {
        title: 'Layout-Bruch zwischen Übersichts- und Detail-Einstellungen Beseitigt',
        description:
          'Die fragmentierten Grid-Karten der alten Detailansicht wurden entfernt, sodass der Wechsel zwischen kompakter und vollständiger Ansicht nahtlos bleibt.',
        tag: 'UI-Konsistenz',
      },
    ],
  },
  {
    version: '0.9.0',
    date: '2026-12-15',
    title: 'Nativer F11-Vollbildmodus & Command-Palette-Aktion',
    summary:
      'Führt native randlose Vollbildunterstützung per F11 unter Windows Desktop (Tauri 2) mit automatischem Web-Fullscreen-Fallback im Browser ein, ergänzt durch eine lokalisierte Schnellaktion in der Command Palette (Ctrl+K) in allen 6 Sprachen.',
    wikiArticleId: 'release-v0.9.0',
    wikiUrl: 'https://github.com/collabwithglab-rgb/pc-tracker/wiki',
    added: [
      {
        title: 'Nativer Vollbildmodus per F11',
        description:
          'Ein Druck auf F11 schaltet unter Tauri 2 Windows sofort in den randlosen Vollbildmodus um (mit DOM-Fullscreen-Fallback im Browser) und schützt vor versehentlicher Tastenwiederholung.',
        tag: 'Desktop & UX',
      },
      {
        title: 'Vollbild-Schnellaktion in der Command Palette (Ctrl+K)',
        description:
          'Neue Aktion „Vollbild umschalten“ mit F11-Hinweis und lokalisierten Suchbegriffen in allen 6 unterstützten Sprachen.',
        tag: 'Command Palette',
      },
    ],
    improved: [
      {
        title: 'Tauri-2-Fensterberechtigungen & Capture-Phase-Listener',
        description:
          'Dedizierte Fensterberechtigungen (core:window:allow-is-fullscreen und core:window:allow-set-fullscreen) aktiviert sowie F11-Erfassung in der Capture-Phase für zuverlässige Nutzung auch bei geöffneten Dialogen.',
        tag: 'Tauri 2',
      },
    ],
    fixed: [],
  },
  {
    version: '0.8.0',
    date: '2026-12-14',
    title: 'Phase 3: Live Local MCP Bridge, Reine SVG-Dashboard-Charts & Komplettes UI/UX-Polishing',
    summary:
      'Schließt Phase 3 des KI-Ökosystems von PC Tracker mit der nativen Live Local MCP Bridge ab (in pc-tracker.exe --mcp-server integrierter JSON-RPC-2.0-stdio-Server + benutzerisolierte Windows Named Pipe ohne TCP-Ports und ohne Node.js-Abhängigkeit) für Antigravity, Claude Code und Codex mit strikter 3-Tier-Human-in-the-Loop-Sicherheit. Enthält zudem reine SVG-Analysecharts im Dashboard sowie das umfassende Frosted-Glass-Redesign für Mein PC, Time Travel, PC-Pflege, Archiv, Statistiken, Marktplatz, Wiki und Einstellungen.',
    wikiArticleId: 'release-v0.8.0',
    wikiUrl: 'https://github.com/collabwithglab-rgb/pc-tracker/wiki',
    added: [
      {
        title: 'Live Local MCP Bridge (pc-tracker.exe --mcp-server + Windows Named Pipe)',
        description:
          'Neuer Live-MCP-Tab im KI-Hub mit Live-Status, Aktivierungs-Schalter auch in den Einstellungen, 1-Klick-Snippets für Antigravity, Claude Code und Codex sowie Live-Warteschlange. Benutzer-SID-Isolation ohne offene TCP-Ports.',
        tag: 'KI & MCP',
      },
      {
        title: '7 MCP-Tools über 3 Human-in-the-Loop-Sicherheitsstufen',
        description:
          'Tier 1 Read-Only (get_rig_summary, list_components, run_hardware_detection, get_diagnostics_snapshot, get_monitoring_snapshot), Tier 2 propose_changeset (öffnet Diff-Vorschau & atomares IndexedDB-Commit) und Tier 3 propose_windows_action (explizite Bestätigungswarteschlange, keine stille UAC-Ausführung).',
        tag: 'Sicherheit',
      },
      {
        title: 'Reine SVG-Dashboard-Charts (Kostenverlauf & Rig-Verteilung)',
        description:
          'Interaktive SVG-Diagramme ohne Drittbibliotheken: Kumulierter/Jährlicher Verlauf (Gekauft, Nettokosten, Rig-Wert, Verkaufserlöse) mit Upgrade-Meilensteinen sowie aktuelles Rig-Kosten-Donut-Diagramm.',
        tag: 'Dashboard',
      },
    ],
    improved: [
      {
        title: 'Milchglas-Redesign & Ausgewogene Layouts auf Allen Seiten',
        description:
          'Ausgewogenes 2-Reihen-Layout unter Mein PC (Spotlight + Datenblatt + 2x2-Workbench & kompaktes Power Budget), vereinheitlichte Time-Travel-Konsole, integrierte Schweregrad-Matrix in der PC-Pflege mit deduplizierten Erinnerungen und einheitliches Design über Detail, Archiv, Statistiken, Wiki und Einstellungen.',
        tag: 'UI & UX',
      },
      {
        title: 'Nativer AI/MCP-Wiki-Leitfaden & Erweiterte 6-Sprachen-Qualitätsgates',
        description:
          'Neuer 6-sprachiger Wiki-Artikel zum KI-Ökosystem und zur Live MCP Bridge (4.189 1:1-Schlüssel) samt nativen Rust-Named-Pipe-/JSON-RPC-Tests und neuen Vitest-Suites.',
        tag: 'Qualität',
      },
    ],
    fixed: [
      {
        title: 'KPI-Ausrichtung, Header-Umbruch & Visuelle Seitenübergreifende QA',
        description:
          'Dashboard-KPI-Abschnitt behoben, Marktplatz-Header-Umbruch verfeinert, Garantie-/Kategorie-Badges im Archiv ausgerichtet und durchgängige Glasrahmen ohne vertikale Seitenstreifen umgesetzt.',
        tag: 'UI & QA',
      },
    ],
  },
  {
    version: '0.7.0',
    date: '2026-12-14',
    title: '100 % Echte 6-Sprachen-Lokalisierung, Native Mini-Wiki & Browser-QA-Feinschliff',
    summary:
      'Qualitäts-Update für 100 % echte Lokalisierung in allen 6 unterstützten Sprachen (IT, EN, ES, FR, DE, ZH): Alle 535 historischen hartcodierten italienischen Zeilen wurden entfernt (Ratchet-Baseline auf {} genullt), sämtliche Domain-Engines, JSON/CSV-Backups, das „Neuigkeiten“-Changelog sowie die komplette Mini-Wiki (12 Kategorien und 31 Basisartikel + Release-Leitfäden) ohne Englisch-Fallback lokalisiert.',
    wikiArticleId: 'release-v0.7.0',
    wikiUrl: 'https://github.com/collabwithglab-rgb/pc-tracker/wiki',
    added: [
      {
        title: 'Vollständig Native Mini-Wiki in allen 6 Sprachen (Ohne Fallback)',
        description:
          'Die gesamte integrierte Wissensdatenbank (12 Kategorien, 31 Anleitungen/FAQ/Glossar-Artikel und alle automatisch erzeugten Release-Leitfäden) bietet nun native idiomatische Übersetzungen auf Spanisch, Französisch, Deutsch und Vereinfachtem Chinesisch.',
        tag: 'Mini-Wiki',
      },
      {
        title: '„Neuigkeiten“-Changelog & Update-Hinweis in 6 Sprachen',
        description:
          'Sämtliche historischen Versionshinweise (v0.1.0 bis v0.7.0), das Neuigkeiten-Fenster und das Update-Dialogfeld passen sich sofort an die gewählte Sprache an.',
        tag: 'Changelog',
      },
    ],
    improved: [
      {
        title: '100 % i18n-Abdeckung in Engines, Storage, CSV & Modalen (4.090 Schlüssel 1:1)',
        description:
          'Vollständige Lokalisierung von Befehlspalette (Strg+K), Power Budget & PSU-Dimensionierung, Verkaufsanzeigen-Generator, Rig-Export, PC Care Center (Diagnose, Windows-Tools, Tuning, Wartung), JSON-Validierungen, CSV-Spaltenköpfen, Checkpoints, Upgrades und Kern-Dialogen.',
        tag: 'i18n',
      },
      {
        title: 'Anti-Hardcoding-Baseline auf Null ({}) & Erweiterte Paritätstests',
        description:
          'Die Guard-Datei hardcodedStringsBaseline.json liegt nun bei 0 Dateien / 0 Zeilen, abgesichert durch automatisierte 6-Sprachen-Paritätstests für alle 4.090 Schlüssel, Changelogs und Mini-Wiki-Inhalte.',
        tag: 'Qualität',
      },
    ],
    fixed: [
      {
        title: 'Korrekturen aus realer 6-Sprachen-Browser-QA & Responsive-Feinschliff',
        description:
          'Verbleibende ARIA-Labels und Tooltips auf Dashboard/Seitenleiste sowie Rollback-/Bereichs-Badges im PC Care Center lokalisiert, ES/FR-Übersetzungen bereinigt, Zeilenumbruch der Aktionsleiste unter Mein PC und Abstand der Wiki-Suchleiste verbessert.',
        tag: 'UI & QA',
      },
    ],
  },
  {
    version: '0.6.0',
    date: '2026-12-14',
    title: 'PC Tracker 0.6 — KI-Assistent-Hub, Coding-Agent-Bridge, Dual-Layer-UI & 6 Sprachen',
    summary:
      'Pre-1.0-Meilenstein von PC Tracker (mit sauberer historischer Neunummerierung 0.1 → 0.5.1 → 0.6.0). Führt das zu 100 % Local-First-KI-Ökosystem ohne API-Key ein („Frag deine KI“ + AiChangeSet v1 + Local AI Workspace Bridge für Antigravity, Claude Code und Codex), die neue Dual-Layer-Oberfläche (Übersicht / Detailliert), vollständige 6-Sprachen-Unterstützung, wiederkehrende Wartungsroutinen und tiefgreifende Architektur-Härtung. In Arbeit für kommende Releases: Phase 3 — Lokale Live-MCP-Bridge (stdio + Windows Named Pipe) für Live-Interaktion direkt aus Coding-Agents.',
    wikiArticleId: 'release-v0.6.0',
    wikiUrl: 'https://github.com/collabwithglab-rgb/pc-tracker/wiki',
    added: [
      {
        title: 'Reibungsloser KI-Assistent-Hub („Frag deine KI“ ohne API-Key)',
        description:
          'Erzeuge kontextbezogene Prompts für 4 Szenarien (PC-Setup, Upgrades, Diagnose/Pflege, Einstellungen & Routinen) inklusive kompaktem Rig-Status und Live-Hardware-Scan. Füge Antworten von ChatGPT, Gemini oder Claude ein, um eine deterministische Diff-Vorschau (AiChangeSet v1) mit granularer Auswahl, Schema-Autoreparatur und atomarem ACID-Commit in IndexedDB zu prüfen.',
        tag: 'AI Hub',
      },
      {
        title: 'Local AI Workspace Bridge für Antigravity, Claude Code & Codex',
        description:
          '1-Klick-Synchronisierung eines lokalen Arbeitsordners mit AGENTS.md, CLAUDE.md, dynamisch erzeugtem JSON-Schema, context/rig-state.json, system-facts.json, Skills und einem inbox/-Ordner für *.pctracker-patch.json-Dateien samt Human-in-the-Loop-Prüfung, globalem Drag-and-Drop und automatischer Archivierung.',
        tag: 'Coding Agents',
      },
      {
        title: 'Dual-Layer-Oberfläche (Übersicht vs. Detailliert)',
        description:
          'Neuer ruhiger Übersichtsmodus (4 Kernbereiche, minimalistischer Header, aufgeräumtes Dashboard) neben dem vollständigen Detailmodus mit allen 10 Bereichen, einklappbarer Seitenleiste, transluzenten Flächen und null Informationsüberflutung.',
        tag: 'Oberfläche',
      },
      {
        title: 'Vollständige Unterstützung für 6 Sprachen (IT, EN, ES, FR, DE, ZH)',
        description:
          'Komplette Lokalisierung mit 1:1-Schlüsselparität (über 3.000 Schlüssel je Sprache), Echtzeit-Mehrwährungsformatierung und automatischem Schutz gegen hartcodierte Texte.',
        tag: 'i18n',
      },
      {
        title: 'Wiederkehrende Wartungsroutinen & Erweiterter Planer',
        description:
          'Definiere und verwalte eigene Wartungsroutinen (z. B. Filterreinigung, S.M.A.R.T.-Prüfungen, Backups) – manuell oder per KI-Patch konfigurierbar und nahtlos in Erinnerungen integriert.',
        tag: 'Wartung',
      },
    ],
    improved: [
      {
        title: 'Chronologische Vorab-Neuausrichtung (0.1 → 0.5.1 → 0.6.0)',
        description:
          'Alle Vorabversionen wurden einheitlich von v0.1.0 bis v0.6.0 (zuvor v3.1.0–v3.2.1) nummeriert und ebnen den Weg für das offizielle v1.0.0-Release, während alle lokalen IndexedDB-Daten vollständig erhalten bleiben.',
        tag: 'Release',
      },
      {
        title: 'Repository-Karten für KI & Technische Playbooks',
        description:
          'AGENTS.md, CLAUDE.md, 3 operative Playbooks unter .agent/skills/ sowie docs/ai-integration.md hinzugefügt, um KI-gestützte Entwicklung und Automatisierung zu erleichtern.',
        tag: 'Doku & KI',
      },
      {
        title: 'Roadmap v1.1+ (In Arbeit): Phase 3 — Live-MCP-Bridge',
        description:
          'Phase 3 der KI-Integration ist bereits in Planung: ein lokaler MCP-Server (stdio + Windows Named Pipe zu Tauri), mit dem autorisierte Coding-Agents Live-Telemetrie und Win32-Diagnosen abfragen und geprüfte Patches direkt vorbereiten können.',
        tag: 'Roadmap',
      },
    ],
    fixed: [
      {
        title: 'Beseitigung von Import-Zyklen zwischen Domain, Locales & Storage',
        description:
          'Latente zirkuläre Barrel-Imports zwischen Domain-Engines, Lokalisierung und backupService entfernt – mit 100 % grünen Vitest- und Rust-Tests.',
        tag: 'Architektur',
      },
      {
        title: 'Härtung von Auto-Updater, Responsive Header & Visual QA',
        description:
          'Timeouts, IPC-Fehlerbehandlung des Tauri-2-Updaters, React-Hook-Reihenfolge, Dropdown-z-Index und Abstände im Quick Setup auf kompakten Bildschirmen stabilisiert.',
        tag: 'Stabilität',
      },
    ],
  },
  {
    version: '0.5.1',
    date: '2026-10-04',
    title: 'Desktop-Hotfix — Startprotokoll & NSIS-Paketierung behoben',
    summary:
      'Korrektur-Update für die Windows-Desktop-App: Behebt ein Startproblem mit möglichen localhost-Verbindungsfehlern, entfernt verbliebene Test-Binärdateien aus dem Installer und festigt custom-protocol für 100 % eigenständigen Offline-Betrieb.',
    wikiArticleId: 'release-v0.5.1',
    wikiUrl: 'https://github.com/collabwithglab-rgb/pc-tracker/wiki',
    added: [],
    improved: [
      {
        title: 'Desktop-Start & Eingebettetes Custom Protocol',
        description:
          'Unerwünschter Fallback auf localhost:3000 in Produktion behoben, indem das Tauri-Feature custom-protocol dauerhaft aktiviert und alle Web-Assets direkt in die native Binary eingebettet wurden.',
        tag: 'Desktop',
      },
      {
        title: 'Installer-Bereinigung & Windows-Verknüpfungen',
        description:
          'Test-Binary verify_facts aus dem Build-Verzeichnis entfernt, sodass Desktop- und Startmenü-Verknüpfungen stets ausschließlich auf pc-tracker.exe verweisen.',
        tag: 'Paketierung',
      },
    ],
    fixed: [
      {
        title: 'Behebung des Localhost-Verbindungsfehlers (ERR_CONNECTION_REFUSED)',
        description:
          'WebView2-Fehlerbildschirm beseitigt, der durch das fehlende custom-protocol-Flag in der kompilierten Binary verursacht wurde.',
        tag: 'Bugfix',
      },
      {
        title: 'PowerShell-Aufblitzen beim Start beseitigt',
        description:
          'Versehentlich mitgeliefertes Test-Konsolenprogramm entfernt, das anstelle der PC-Tracker-Oberfläche gestartet wurde.',
        tag: 'Bugfix',
      },
    ],
  },
  {
    version: '0.5.0',
    date: '2026-10-04',
    title: 'PC Care Center Vollversion — Tiefendiagnose, Hardware-Intelligenz & Wartung',
    summary:
      'Stabile Vollversion nach Abschluss aller 12 Entwicklungsphasen. Das PC Care Center erhält AMD-Radeon-GPU-Telemetrie (ADL FFI), CfgMgr32-Gerätefehlererkennung, Commit-Charge-Speicherschutz, native WHEA- & Kernel-Power-41-Korrelation, SCM-Dienstprüfung, Monitor- und WASAPI-Audiodiagnose, Ethernet-Link-Speed-Check und native WLAN-Signalanalyse.',
    wikiArticleId: 'release-v0.5.0',
    wikiUrl: 'https://github.com/collabwithglab-rgb/pc-tracker/wiki',
    added: [
      {
        title: 'AMD-Radeon-Telemetrie & Hotspot-Überwachung',
        description:
          'Native FFI-Integration mit der AMD Display Library (ADL) zur Überwachung von VRAM-/Core-Takten, GPU-Last, Edge- und Hotspot-Temperaturen (Tjunction) sowie Lüfterdrehzahlen für AMD-Radeon-Karten.',
        tag: 'AMD Radeon',
      },
      {
        title: 'Hardware-Fehler & CfgMgr32-Gerätefehlererkennung',
        description:
          'Win32-Echtzeitscan erkennt fehlerhafte Treiber und Geräte-Fehlercodes (Code 43, Code 10 usw.), bevor sie Systeminstabilitäten auslösen.',
        tag: 'Diagnose',
      },
      {
        title: 'Memory Commit Guard & Energie-Architektur-Erkennung',
        description:
          'Erweiterte PSAPI-Commit-Charge-Überwachung gegen Speichermangel sowie Erkennung der Energiearchitektur (Desktop vs. Laptop) mit intelligenten Schwellenwerten.',
        tag: 'Speicher & Energie',
      },
      {
        title: 'Tiefe Ereignisprotokoll-Korrelation (WHEA, BSOD, Datenträger)',
        description:
          'Prüft Windows-Systemprotokolle auf kritische WHEA-Hardwarefehler (Machine Check/PCIe), Kernel-Power 41 und NTFS-/Datenträgerfehler ohne doppelte Abzüge.',
        tag: 'Event Log',
      },
      {
        title: 'Nativer Windows-Dienste-Katalog (SCM)',
        description:
          'Prüfung von Status und Starttyp zentraler Windows-Dienste (SysMain, WSearch, WinDefend, BITS, wuauserv) für einen reibungslosen Systembetrieb.',
        tag: 'Windows-Dienste',
      },
      {
        title: 'Autostart-Analyse & ICMP-Netzwerkqualität',
        description:
          'Auswertung von Autostart-Programmen (StartupApproved\\Run) nach Auswirkung sowie On-Demand-Tests für Latenz, Jitter und Paketverlust gegen Cloudflare, Google und OpenDNS.',
        tag: 'Autostart & Netz',
      },
      {
        title: 'Monitor-Diagnose & WASAPI-Audiolatenz',
        description:
          'Erkennt Mehrmonitor-Setups und gedrosselte Bildwiederholraten (z. B. 144 Hz auf 60 Hz begrenzt) sowie Abtastrate und Latenz der WASAPI-Audio-Engine.',
        tag: 'Display & Audio',
      },
      {
        title: 'Ethernet-Link-Speed & Native WLAN-Signalanalyse',
        description:
          'Erkennt herabgestufte Ethernet-Verbindungen (Gigabit auf 100 Mbit/s) und misst native WLAN-Funkwerte (802.11ax/ac, 2,4/5/6-GHz-Band, RSSI dBm und Signalqualität).',
        tag: 'Konnektivität',
      },
      {
        title: 'Umfassender Gesundheitsbericht-Export im Care Center',
        description:
          'Ein-Klick-Export des gesamten Diagnosezustands in strukturierte Markdown- (.md) und JSON-Berichte ganz im Sinne der Local-First-Philosophie.',
        tag: 'Berichtsexport',
      },
    ],
    improved: [
      {
        title: 'Offizieller Abschluss der Beta-Phase (v0.5.0 Stable)',
        description:
          'Sämtliche Rechen-Engines, Lebenszyklus-Logik, Time Travel, Checkpoints, Wartungsempfehlungen und Hardware-Diagnosen sind vollständig fertiggestellt und geprüft.',
      },
      {
        title: 'Verfeinertes Design-System & Mikrointeraktionen',
        description:
          'Harmonisiertes visuelles Feedback, reaktive Diagnosebanner mit direkten Lösungsaktionen und konsequente Umsetzung von „Anti AI-Slop“ und „Less, but better“.',
      },
    ],
    fixed: [
      {
        title: 'Vermeidung von Überschreibungen & Doppelabzügen in der Diagnose',
        description:
          'Klare Trennung zwischen nativen Hardwaresensoren und Architektur-Fallbacks – keine Fehlalarme mehr bei der Health-Score-Berechnung.',
      },
    ],
  },
  {
    version: '0.4.0',
    date: '2026-09-24',
    title: 'PC Care Center (Beta) — Live-Telemetrie Win32/NVML, Health & Optimization Engine',
    summary:
      'Ein entscheidender Meilenstein für PC Tracker: Das PC Care Center startet mit nativem Echtzeit-Hardware-Monitoring (CPU, RAM, NVIDIA-GPU via NVML und Laufwerke), deterministischem Health Score (0–100) und proaktiver Optimierungszentrale.',
    wikiArticleId: 'release-v0.4.0',
    wikiUrl: 'https://github.com/collabwithglab-rgb/pc-tracker/wiki',
    added: [
      {
        title: 'Natives Hardware-Monitoring & Live-Telemetrie',
        description:
          'Performante Snapshots per Win32-Abtastung (CPU-Last via GetSystemTimes, physischer & Commit-Speicher via GlobalMemoryStatusEx, Laufwerke) sowie dynamische NVIDIA-NVML-GPU-Telemetrie (VRAM, Temperaturen, Lüfter, Takte).',
        tag: 'Telemetrie',
      },
      {
        title: 'Deterministische Health Engine & Health Score (0–100)',
        description:
          'Kontinuierliche deterministische Systembewertung: S.M.A.R.T.-Laufwerksdaten, RAM-Auslastung, Maximaltemperaturen gegenüber der Personal Baseline, Wärmeleitpaste & Staubfilter, SFC-Integrität und Secure Boot.',
        tag: 'PC-Gesundheit',
      },
      {
        title: 'Optimization Engine & Personal Baseline',
        description:
          'Nachvollziehbare Optimierungsempfehlungen mit Risikostufe (SSD-TRIM, Cleanmgr-Bereinigung, Wiederherstellungspunkte, SFC-Reparatur, DirectX-Shader-Cache und Höchstleistungsplan) abgestimmt auf dein Daily-Referenzprofil.',
        tag: 'Optimierung',
      },
      {
        title: 'Smart Pause & Ressourcenschutz',
        description:
          'Schlanke Architektur, die das Polling im minimierten Zustand oder Hintergrund automatisch pausiert – null CPU-Overhead beim Gaming.',
        tag: 'Leistung',
      },
      {
        title: 'Einheitliche 5-Tab-Navigation im PC Care Center',
        description:
          'Modulare Ansicht aus Übersicht, Live-Monitoring, Wartungsprotokoll, Windows-Tools und Tuning-Journal mit reaktiven Indikatoren und Deep-Links.',
        tag: 'Oberfläche',
      },
    ],
    improved: [
      {
        title: 'Dashboard-Pulssignal („PC-Pflege & Gesundheit“)',
        description:
          'Dynamische Statusanzeige direkt im Haupt-Dashboard mit sofortigem Überblick und 1-Klick-Sprung zur Behebung.',
        tag: 'Dashboard',
      },
      {
        title: 'Deep-Navigation in der Befehlspalette (Strg+K)',
        description:
          'Direktbefehle für den sofortigen Sprung zu „PC-Pflege-Übersicht“ und „Live-Hardware-Monitoring“ ergänzt.',
        tag: 'Produktivität',
      },
    ],
    fixed: [
      {
        title: 'Zero-Mock-Architektur & Saubere Fallbacks',
        description:
          'Strikter Verzicht auf Scheinwerte: Nicht-Desktop-Umgebungen oder Systeme ohne NVIDIA-GPU zeigen transparent „Nicht verfügbar“ statt simulierter Metriken.',
        tag: 'Zuverlässigkeit',
      },
      {
        title: 'Speicherintegrität & Keine Datenbank-Verunreinigung',
        description:
          'Echtzeit-Telemetrie verbleibt ausschließlich in einem flüchtigen 30-Sample-Puffer, sodass IndexedDB als Single Source of Truth sauber und schnell bleibt.',
        tag: 'Stabilität',
      },
    ],
  },
  {
    version: '0.3.0',
    date: '2026-09-19',
    title: 'Globale Befehlspalette (Strg+K), Rig-Vergleich & Tiefe Navigation',
    summary:
      'Ein zentrales Produktivitäts- und Analyse-Release: neue universelle Befehlspalette zum blitzschnellen Suchen und Springen, die Rig-Comparison-Diff-Engine mit Kosten- und Leistungsdeltas sowie eine synchronisierte 3-Stufen-Navigation.',
    wikiArticleId: 'release-v0.3.0',
    wikiUrl: 'https://github.com/collabwithglab-rgb/pc-tracker/wiki',
    added: [
      {
        title: 'Globale Befehlspalette (Strg+K / Cmd+K)',
        description:
          'Spotlight-ähnliche Oberfläche von überall erreichbar für Schnellaktionen, Deep-Links zu Untertabs und sofortige Komponentensuche.',
        tag: 'Produktivität',
      },
      {
        title: 'Rig Comparison (Hardware-Konfigurationsvergleich)',
        description:
          'Punktgenauer Vergleich zwischen aktuellem PC, eingefrorenen Checkpoints oder historischen Daten samt Kostendifferenz (€ und %), Stückzahländerung und Power-Budget-Delta in Watt (W).',
        tag: 'Analyse',
      },
      {
        title: 'Navigation Foundation & Deep-Tab-Navigation',
        description:
          'Reaktive Navigationsbasis mit typisierten NavigationTargets, sofortiger Sub-Tab-Synchronisierung und kontextbezogener Rückkehr.',
        tag: 'Navigation',
      },
    ],
    improved: [
      {
        title: '1-Klick-Tauschen-Schaltfläche (Swap ⇄)',
        description:
          'Kehrt die Vergleichsbasis sofort um und berechnet alle Kosten- und Wattdifferenzen spiegelbildlich neu.',
        tag: 'UX',
      },
      {
        title: 'Direkte Einstiegspunkte zum Rig-Vergleich',
        description:
          'Schaltfläche „Rig vergleichen“ im Header des aktuellen PCs und „Mit aktuellem PC vergleichen“ direkt in Checkpoint-Bannern.',
        tag: 'Oberfläche',
      },
    ],
    fixed: [
      {
        title: 'Robustheit bei Konfigurationen ohne Kaufkosten',
        description:
          'Zuverlässiger Schutz gegen Division durch Null und NaN-Werte bei Builds ohne eingetragene Ausgaben.',
        tag: 'Zuverlässigkeit',
      },
    ],
  },
  {
    version: '0.2.2',
    date: '2026-09-18',
    title: 'Hardware-Intelligenz, Power Budget & Verkaufs-Hub',
    summary:
      'Ein großes Funktions-Update für PC Tracker: vollständige TDP-Verbrauchsschätzung, professioneller Verkaufsanzeigen-Generator und lokaler Beleg-Tresor.',
    wikiArticleId: 'release-v0.2.2',
    wikiUrl: 'https://github.com/collabwithglab-rgb/pc-tracker/wiki',
    added: [
      {
        title: 'Power Budget & TDP-Verbrauchsschätzung',
        description:
          'Automatische Berechnung von Spitzen-, typischer Last- und Idle-Leistungsaufnahme sowie PSU-Prüfung mit Sicherheitsreserve und Hardware-Tipps.',
        tag: 'Hardware',
      },
      {
        title: 'Automatischer Verkaufsanzeigen-Generator',
        description:
          'Erstellt per 1-Klick optimierte Inserate für Subito.it, eBay und Vinted mit zeichenkonformen Titeln, realer Nutzungsdauer und KI-Super-Prompt.',
        tag: 'Marktplatz',
      },
      {
        title: 'Garantieverwaltung & Beleg-Tresor (Receipt Vault)',
        description:
          'Garantie-Countdown in klarer Sprache sowie lokale IndexedDB-Ablage für Kassenbons, Rechnungen und RMA-Unterlagen als PDF oder Bild.',
        tag: 'Sicherheit',
      },
      {
        title: 'Update-Benachrichtigungen & Versionshinweise',
        description:
          'Pulsierender Hinweis bei neuen GitHub-Releases sowie automatisches „Neuigkeiten“-Fenster nach jedem Update.',
        tag: 'System',
      },
    ],
    improved: [
      {
        title: 'Auto-Updater mit kryptografischer Minisign-Ed25519-Signatur',
        description:
          'Sichere Prüfung und Installation neuer Windows-Desktop-Versionen direkt über GitHub Releases mit automatischem Neustart.',
      },
      {
        title: 'Neu gegliederte 4-Bereiche-Navigation',
        description:
          'Überarbeitete Seitenleiste mit dynamischen Badges für verkaufsbereite Lagerteile und kontrastreicher visueller Hierarchie.',
      },
      {
        title: 'Render-Performance & IndexedDB-Stabilität',
        description:
          'Optimiertes Laden der Komponenten durch dedizierte Indizes und isolierte Transaktionen gegen Speicherengpässe.',
      },
    ],
    fixed: [
      {
        title: 'Garantie-Datumsberechnung in Schaltjahren korrigiert',
        description:
          'Kalenderabweichung bei der exakten Berechnung verbleibender Garantiemonate über Schaltjahre behoben.',
      },
      {
        title: 'PDF-Vorschau im Beleg-Tresor',
        description:
          'Verbesserte Browser-Kompatibilität für die eingebettete Darstellung von PDF-Rechnungen.',
      },
    ],
  },
  {
    version: '0.2.0',
    date: '2026-09-17',
    title: 'Time Travel, Checkpoint Engine & Historische Zeitmaschine',
    summary:
      'Einführung der Hardware-Zeitmaschine, um in die Vergangenheit zu reisen und die exakte PC-Zusammensetzung zu jedem beliebigen historischen Datum wiederherzustellen.',
    wikiArticleId: 'release-v0.2.0',
    wikiUrl: 'https://github.com/collabwithglab-rgb/pc-tracker/wiki',
    added: [
      {
        title: 'Time Travel: Punktgenaue Rig-Rekonstruktion',
        description:
          'Wähle jedes beliebige frühere Datum aus, um den exakten Zustand deines PCs an jenem Tag anzuzeigen.',
        tag: 'Zeitachse',
      },
      {
        title: 'Unveränderliche Checkpoints mit eingefrorenen Snapshots',
        description:
          'Speichere freiwillige historische Momentaufnahmen deiner Konfiguration samt transparenter Abweichungserkennung.',
        tag: 'Backup',
      },
    ],
    improved: [
      {
        title: 'Formale Finanz-Engine mit 4 Kennzahlen',
        description:
          'Klare Abgrenzung zwischen historischen Gesamtausgaben, Verkaufserlösen, historischen Nettokosten und Kosten der aktuellen Konfiguration.',
      },
    ],
    fixed: [
      {
        title: 'Chronologische Reihenfolge mehrerer Ereignisse am selben Tag',
        description:
          'Korrekte Erfassung mehrfacher Ein- und Ausbauten innerhalb desselben Kalendertags.',
      },
    ],
  },
  {
    version: '0.1.0',
    date: '2026-09-15',
    title: 'PC Tracker Erstveröffentlichung: Local-First-Fundament',
    summary:
      'Erste offizielle Version von PC Tracker zur lückenlosen Verwaltung von PC-Komponenten, Ausgaben und Hardware-Upgrades.',
    wikiArticleId: 'release-v0.1.0',
    wikiUrl: 'https://github.com/collabwithglab-rgb/pc-tracker/wiki',
    added: [
      {
        title: 'Event-Driven-Architektur auf IndexedDB',
        description:
          'Stabile Komponenten-Identitäten mit geordnetem Ereignisverlauf (Kauf, Einbau, Ausbau, Verkauf, Zusatzkosten).',
        tag: 'Kern',
      },
      {
        title: 'Assistent für Generations-Upgrades',
        description:
          'Geführter Wechsel von alter zu neuer Komponente mit automatischer Nettokostenberechnung.',
        tag: 'Hardware',
      },
    ],
    improved: [
      {
        title: 'Dark-Hardware-Enthusiast-Design',
        description:
          'Funktionale Cyan-, Smaragd- und Rubin-Palette in 100 % Vanilla CSS mit präzisen Mikrointeraktionen ohne externe UI-Frameworks.',
      },
    ],
    fixed: [
      {
        title: 'JSON-Backup-Validierung',
        description:
          'Wiederherstellung mit detaillierter Vorschau und Schema-Versionierung zum Schutz vor versehentlichem Überschreiben.',
      },
    ],
  },
];
