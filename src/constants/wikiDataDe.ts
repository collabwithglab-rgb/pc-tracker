import { WikiArticle, WikiCategoryMeta } from '../types/wiki';

export const WIKI_CATEGORIES_DE: WikiCategoryMeta[] = [
  {
    id: 'all',
    label: 'Alle Themen',
    description: 'Die gesamte Wissensdatenbank von PC Tracker durchstöbern',
  },
  {
    id: 'releases',
    label: '🚀 Releases & Changelog',
    description: 'Versionshinweise, Hardware-Highlights und Praxisanleitungen zu jedem Update',
  },
  {
    id: 'getting-started',
    label: 'Erste Schritte & Einrichtung',
    description: 'Schnellstart-Anleitung und Erfassen deines ersten PCs',
  },
  {
    id: 'event-lifecycle',
    label: 'Lebenszyklus & Ereignisse',
    description: 'Die chronologische Ereignislogik hinter dem Hardware-Tracking',
  },
  {
    id: 'finances',
    label: 'Finanzen & Kennzahlen',
    description: 'Formale Erklärung von Kosten, Verkaufserlösen und Abschreibung',
  },
  {
    id: 'time-travel',
    label: 'Zeitreise & Checkpoints',
    description: 'Historische Navigation und eingefrorene PC-Meilensteine',
  },
  {
    id: 'upgrades',
    label: 'Upgrades & Austausche',
    description: 'Komponentenwechsel und Berechnung der Generationskosten',
  },
  {
    id: 'marketplace',
    label: 'Verkäufe & Anzeigen',
    description: 'Lagerbestand, Marktplatz-Inserate und Kapitalrückgewinnung',
  },
  {
    id: 'maintenance',
    label: 'Windows-Pflege & Gesundheit',
    description: 'Shader-Cache-Optimierung, DNS-Tuning und Temperaturprotokolle',
  },
  {
    id: 'backup-privacy',
    label: 'Backup & Lokale Privatsphäre',
    description: '100 % lokale Architektur auf IndexedDB mit JSON-Exporten',
  },
  {
    id: 'glossary',
    label: '📖 Hardware-Glossar',
    description: 'Fachbegriffe und Enthusiast-Akronyme verständlich erklärt',
  },
  {
    id: 'faq',
    label: 'Häufig gestellte Fragen (FAQ)',
    description: 'Schnelle Antworten auf typische Hardware- und Software-Fragen',
  },
];

export const WIKI_ARTICLES_DE: WikiArticle[] = [
  // --- ERSTE SCHRITTE & EINRICHTUNG ---
  {
    id: 'first-rig-setup',
    title: 'Erste Schritte: So konfigurierst du deinen PC in PC Tracker',
    category: 'getting-started',
    badge: 'TUTORIAL',
    readTime: '2 Min.',
    summary: 'Kurzanleitung zum Hinzufügen deiner PC-Komponenten und zum Start des Build-Trackings.',
    content: [
      'PC Tracker ist auf maximale Flexibilität ausgelegt: Du kannst deinen aktuellen Rechner in unter zwei Minuten über den geführten Schnell-Setup-Assistenten einrichten oder einzelne Teile manuell über die Schaltfläche „+ Neuer Vorgang“ hinzufügen.',
      'Bei der Ersteinrichtung werden für jede erfasste Komponente (CPU, GPU, RAM, Speicher usw.) automatisch sowohl ein Kaufereignis (PURCHASE) als auch ein Einbauereignis (INSTALL) im entsprechenden Steckplatz angelegt.',
    ],
    steps: [
      'Nutze den „Schnell-Setup“-Assistenten, um die Hauptkomponenten deines Computers gesammelt einzutragen.',
      'Klicke alternativ oben rechts auf „+ Neuer Vorgang“, um eine einzelne Komponente mit Kaufdatum und Preis hinzuzufügen.',
      'Prüfe die Ansicht „Mein PC“, um sicherzustellen, dass alle Komponenten den Status IN VERWENDUNG tragen.',
      'Lade ein erstes Sicherheits-Backup herunter, indem du in der Kopfzeile auf „JSON-Backup“ klickst.',
    ],
    tips: [
      'Keine Sorge, falls du den Preis nicht auf den Cent genau oder das exakte Kaufdatum nicht mehr weißt: Du kannst alle Angaben später jederzeit auf der Detailseite der Komponente anpassen oder ergänzen.',
      'Name und Beschreibung deines Computers lassen sich jederzeit im Bereich Einstellungen personalisieren.',
    ],
    keywords: ['erste schritte', 'einrichtung', 'setup', 'onboarding', 'schnell-setup', 'neuer build', 'konfiguration', 'pc anlegen'],
    actionLinks: [
      { label: 'Schnell-Setup starten', actionType: 'quick-setup', iconName: 'Sparkles' },
      { label: 'Mein PC öffnen', targetSection: 'current-rig', iconName: 'Cpu' },
      { label: 'Neuer Vorgang', actionType: 'new-movement', iconName: 'Plus' },
    ],
  },
  {
    id: 'event-driven-philosophy',
    title: 'Die Event-Driven-Philosophie: Warum statische Listen veraltet sind',
    category: 'getting-started',
    badge: 'CONCETTO CHIAVE',
    readTime: '3 Min.',
    summary: 'Erfahre, warum PC Tracker auf chronologische Ereignisse statt auf statische Häkchen setzt.',
    content: [
      'In klassischen Bestands-Tabellen löschst du beim Verkauf eines Teils eine Zeile oder stellst ein Dropdown manuell von „Aktuell“ auf „Verkauft“. Dadurch geht die Historie deines Rechners unwiderruflich verloren und es lässt sich nicht mehr nachvollziehen, was vor 6 Monaten verbaut war.',
      'In PC Tracker besitzt jede Hardware-Komponente eine dauerhafte Identität und eine chronologisch geordnete Abfolge von Ereignissen: PURCHASE, INSTALL, UNINSTALL, SALE, EXTRA_EXPENSE, GIFT und DISPOSAL.',
      'Der aktuelle Zustand, die Nutzungstage und sämtliche Finanzkennzahlen werden sofort und deterministisch durch das Nachvollziehen dieser Ereignishistorie berechnet.',
    ],
    tips: [
      'Du musst eine Komponente niemals manuell in eine andere Liste „verschieben“: Erfasse einfach den passenden Vorgang (z. B. „Ausbau“ oder „Verkauf“) und die App aktualisiert alles automatisch.',
    ],
    keywords: ['philosophie', 'event-driven', 'ereignisse', 'zeitlinie', 'verlauf', 'identität', 'architektur'],
    actionLinks: [
      { label: 'Komponenten-Archiv erkunden', targetSection: 'archive', iconName: 'Archive' },
      { label: 'Zeitreise öffnen', targetSection: 'time-travel', iconName: 'History' },
    ],
  },

  // --- LEBENSZYKLUS & EREIGNISSE ---
  {
    id: 'component-states-explained',
    title: 'Die 5 dynamischen Zustände einer Hardware-Komponente',
    category: 'event-lifecycle',
    badge: 'CONCETTO CHIAVE',
    readTime: '2 Min.',
    summary: 'Wie die Berechnungs-Engine automatisch ermittelt, ob ein Teil in Verwendung, im Lager, verkauft, verschenkt oder entsorgt ist.',
    content: [
      'Anhand des jeweils neuesten chronologischen Ereignisses nimmt jede Komponente genau einen der folgenden 5 Zustände ein:',
      '• IN VERWENDUNG (IN_USE): Das letzte Ereignis ist INSTALL. Die Komponente ist aktiv in deinem aktuellen PC verbaut und fließt in die Kosten des aktuellen PCs ein.',
      '• IM LAGER (IN_STORAGE): Das letzte Ereignis ist UNINSTALL (oder ausschließlich PURCHASE). Das Teil befindet sich physisch in deinem Besitz (in der Schublade oder im Regal) und ist bereit für den Wiedereinbau oder Verkauf.',
      '• VERKAUFT (SOLD): Das letzte Ereignis ist SALE. Das Teil hat deinen Besitz verlassen und der Netto-Verkaufserlös wurde verbucht.',
      '• VERSCHENKT (GIFTED): Das letzte Ereignis ist GIFT. Die Komponente wurde an Freunde, Familie oder für einen guten Zweck weitergegeben.',
      '• ENTSORGT (DISPOSED): Das letzte Ereignis ist DISPOSAL. Das Teil war defekt oder veraltet und wurde recycelt oder fachgerecht entsorgt.',
    ],
    tips: [
      'Wenn du eine Komponente ausbaust und drei Monate später wieder einbaust, zählt PC Tracker präzise nur die tatsächlichen Tage im Gehäuse und klammert die Lagerzeit aus!',
    ],
    keywords: ['status', 'zustände', 'in verwendung', 'im lager', 'lager', 'verkauft', 'verschenkt', 'entsorgt', 'lebenszyklus', 'in_use', 'in_storage'],
    actionLinks: [
      { label: 'Komponenten-Archiv öffnen', targetSection: 'archive', iconName: 'Archive' },
      { label: 'Neuer Vorgang', actionType: 'new-movement', iconName: 'Plus' },
    ],
  },
  {
    id: 'receipts-and-warranties',
    title: 'Beleg-Tresor & Garantieüberwachung',
    category: 'event-lifecycle',
    badge: 'TIP PRO',
    readTime: '2 Min.',
    summary: 'So bewahrst du Quittungen sowie Rechnungen sicher auf und behältst Gewährleistung und Herstellergarantien im Blick.',
    content: [
      'Für jede Komponente kannst du das Ablaufdatum der Garantie hinterlegen und digitale Dokumente anhängen (Fotos von Kaufbelegen, Bestell-Screenshots oder PDF-/PNG-/JPG-Rechnungen).',
      'Belege werden sicher direkt in deiner lokalen IndexedDB-Datenbank gespeichert und bleiben sofort offline verfügbar – selbst wenn ursprüngliche Shop-Links nicht mehr existieren.',
      'Auf jeder Komponenten-Detailkarte siehst du einen aktiven Garantie-Fortschrittsbalken mit verbleibenden Tagen sowie deutlichen gelb-orangen Warnhinweisen, sobald das Ablaufdatum näher rückt.',
    ],
    steps: [
      'Öffne das Komponenten-Archiv und wähle die gewünschte Komponente aus.',
      'Prüfe oder hinterlege im Abschnitt „Garantie & Support“ das Ablaufdatum der Garantie.',
      'Ziehe die Rechnung oder den Beleg per Drag-and-Drop hinein oder wähle die Datei aus: Sie wird im lokalen Tresor abgelegt.',
      'Wenn du das Teil weiterverkaufen oder einen RMA-Fall eröffnen möchtest, kannst du die Originaldatei mit einem Klick ansehen und herunterladen.',
    ],
    tips: [
      'JSON-Backups enthalten die Metadaten deiner Belege; bei sehr großen Dateien empfiehlt sich zusätzlich eine Kopie im persönlichen Dokumentenordner.',
    ],
    keywords: ['beleg', 'rechnung', 'quittung', 'garantie', 'rma', 'tresor', 'dokumente', 'ablaufdatum'],
    actionLinks: [
      { label: 'Komponenten-Archiv öffnen', targetSection: 'archive', iconName: 'Archive' },
    ],
  },

  // --- FINANZEN & KENNZAHLEN ---
  {
    id: 'the-four-financial-metrics',
    title: 'Die 4 formalen Finanzkennzahlen einfach erklärt',
    category: 'finances',
    badge: 'FINANZE',
    readTime: '3 Min.',
    summary: 'Keine Verwechslung mehr zwischen Bruttoausgaben, Verkaufserlösen, historischen Nettokosten und dem Wert der aktuellen Konfiguration.',
    content: [
      'Um Hardware-Finanzen eindeutig und sauber zu erfassen, berechnet PC Tracker 4 isolierte, reine Kennzahlen mit jeweils klar abgegrenzter wirtschaftlicher Bedeutung:',
      '1. Historische Gesamtausgaben: Die Summe aller Kaufpreise und Zusatzausgaben (gesleevte Kabel, Wärmeleitpads, Anschlüsse) über die gesamte Historie.',
      '2. Gesamterlös aus Verkäufen: Die Nettoerlöse aus dem Verkauf ausgemusterter Hardware (nach Abzug von Versandkosten und Plattformgebühren).',
      '3. Historische Nettokosten: Die Differenz zwischen allen Ausgaben und allen Einnahmen. Sie zeigt die tatsächlichen Nettoausgaben deines PC-Hobbys über die Jahre.',
      '4. Kosten des aktuellen PCs: Die historischen Anschaffungskosten ausschließlich jener Komponenten, die aktuell in deinem Rechner verbaut sind.',
    ],
    formula: {
      title: 'Gleichungen der Finanz-Engine',
      equation: 'Historische Gesamtausgaben = Σ(Kaufpreise) + Σ(Zusatzausgaben)\nGesamterlös aus Verkäufen = Σ(Verkaufspreis - Versand - Gebühren)\nHistorische Nettokosten = Historische Gesamtausgaben - Gesamterlös aus Verkäufen\nKosten des aktuellen PCs = Σ(Kaufpreis der IN_USE-Komponenten)',
      explanation: 'Alle Berechnungen sind isoliert in src/domain/financialEngine.ts gekapselt und garantieren exakte mathematische Konsistenz.',
    },
    tips: [
      'Zusatzausgaben (z. B. Rücksendekosten, Wärmeleitpaste, modulare Kabel) erhöhen die historischen Gesamtausgaben und Nettokosten für eine 100 % ehrliche Bilanz.',
    ],
    keywords: ['finanzen', 'kennzahlen', 'gesamtausgaben', 'verkaufserlös', 'nettokosten', 'aktuelle kosten', 'formeln', 'geld'],
    actionLinks: [
      { label: 'Statistiken & Finanzen öffnen', targetSection: 'stats', iconName: 'BarChart3' },
      { label: 'Übersicht öffnen', targetSection: 'dashboard', iconName: 'Cpu' },
    ],
  },
  {
    id: 'daily-cost-and-retention',
    title: 'Tageskosten (€/Tag) und reale Hardware-Abschreibung',
    category: 'finances',
    badge: 'FINANZE',
    readTime: '2 Min.',
    summary: 'Finde heraus, wie viel dich die Nutzung jeder einzelnen Komponente pro Tag wirklich gekostet hat.',
    content: [
      'Hardware-Enthusiasten fragen sich oft, ob sich eine teure Komponente langfristig gelohnt hat. Die Tageskosten messen den realen Gegenwert deiner Investition.',
      'Hast du etwa eine Grafikkarte für 800 € gekauft, 730 Tage (2 Jahre) genutzt und anschließend für 400 € netto weiterverkauft, lagen die realen Nettokosten bei 400 € insgesamt – also gerade einmal 0,55 € pro Tag!',
    ],
    formula: {
      title: 'Formel für die Tageskosten',
      equation: 'Tageskosten = (Kaufpreis - Netto-Verkaufserlös) / Aktive Nutzungstage',
      explanation: 'Die Nutzungstage berücksichtigen streng nur den Zeitraum, in dem die Komponente tatsächlich im PC verbaut war.',
    },
    tips: [
      'Sortiere das Komponenten-Archiv nach Tageskosten, um zu entdecken, welches Teil in deiner Build-Historie das beste Verhältnis aus Langlebigkeit und Preis geliefert hat.',
    ],
    keywords: ['tageskosten', 'nutzungstage', 'abschreibung', 'wertverlust', 'laufzeit', 'preis-leistung'],
    actionLinks: [
      { label: 'Nutzungsstatistiken ansehen', targetSection: 'stats', iconName: 'BarChart3' },
      { label: 'Komponenten-Archiv öffnen', targetSection: 'archive', iconName: 'Archive' },
    ],
  },

  // --- ZEITREISE & CHECKPOINTS ---
  {
    id: 'time-travel-slider',
    title: 'Zeitreise: Rekonstruiere deinen PC an jedem beliebigen Datum',
    category: 'time-travel',
    badge: 'TUTORIAL',
    readTime: '2 Min.',
    summary: 'Nutze den Zeitregler, um genau zu sehen, aus welchen Komponenten dein Computer an einem bestimmten Tag bestand.',
    content: [
      'Die Zeitreise zählt zu den Highlights von PC Tracker: Angetrieben von der historyEngine rekonstruiert die App deinen Computer zu jedem vergangenen Stichtag T.',
      'Die Engine wertet alle Ereignisse bis einschließlich Datum T aus: War das letzte Ereignis einer Komponente an diesem Tag INSTALL, steckte sie im PC; bei UNINSTALL lag sie im Lager; vor dem Kauf oder nach dem Verkauf gehörte sie nicht zu deinem System.',
    ],
    steps: [
      'Öffne den Bereich „Zeitreise“ über die Seitenleiste.',
      'Ziehe den Zeitregler auf das gewünschte Datum (oder klicke auf einen Meilenstein auf der Zeitlinie).',
      'Sieh dir die deterministisch rekonstruierte Hardware-Konfiguration für genau diesen Tag an.',
      'Prüfe die gesamten Build-Kosten und technischen Daten zu diesem historischen Zeitpunkt.',
    ],
    tips: [
      'Wenn du rückwirkend ein altes Einbaudatum korrigierst, passt sich die Zeitreise automatisch an die korrigierte Historie an.',
    ],
    keywords: ['zeitreise', 'time travel', 'vergangenheit', 'rekonstruktion', 'historisches datum', 'zeitlinie', 'früherer pc'],
    actionLinks: [
      { label: 'Zeitreise öffnen', targetSection: 'time-travel', iconName: 'History' },
    ],
  },
  {
    id: 'checkpoints-immutability',
    title: 'Historische Checkpoints vs. dynamische Zeitreise',
    category: 'time-travel',
    badge: 'CONCETTO CHIAVE',
    readTime: '3 Min.',
    summary: 'Warum Checkpoints eingefrorene Momentaufnahmen sind und wie informative Abweichungen funktionieren.',
    content: [
      'Der konzeptionelle Unterschied zwischen Zeitreise und Checkpoints ist entscheidend:',
      '• Zeitreise (dynamisch): Eine Live-Berechnung. Änderst du historische Ereignisse, spiegelt die Zeitreise sofort die aktualisierte Realität wider.',
      '• Checkpoint (unveränderlicher Snapshot): Eine bewusst gespeicherte Momentaufnahme zu einem bestimmten Zeitpunkt (z. B. „Build Anfang 2024“). Sie enthält einen eingefrorenen Komponenten-Snapshot und eine eindeutige anchorEventId.',
      'Was passiert, wenn frühere Ereignisse später bearbeitet oder gelöscht werden? Gemäß den Designregeln von PC Tracker wird ein Checkpoint NIEMALS stillschweigend verändert oder überschrieben. Stattdessen zeigt das System aus voller Transparenz einen Hinweis „Informative Abweichung“ an, sobald die aktuelle Ereignishistorie vom eingefrorenen Snapshot abweicht.',
    ],
    tips: [
      'Erstelle nach jedem größeren Build-Meilenstein oder wichtigen Upgrade einen Checkpoint, um dauerhafte Etappen deiner PC-Geschichte festzuhalten.',
    ],
    keywords: ['checkpoint', 'snapshot', 'abweichung', 'unveränderlich', 'anchorEventId', 'historisches gedächtnis'],
    actionLinks: [
      { label: 'Checkpoints in der Zeitreise verwalten', targetSection: 'time-travel', iconName: 'History' },
    ],
  },

  // --- UPGRADES & AUSTAUSCHE ---
  {
    id: 'upgrade-wizard-guide',
    title: 'Hardware-Tausch in einem Schritt mit dem Upgrade-Assistenten erfassen',
    category: 'upgrades',
    badge: 'TUTORIAL',
    readTime: '2 Min.',
    summary: 'Geführter Ablauf, um eine Komponente (z. B. RTX 3080 auf RTX 4090) atomar in einem Zug auszutauschen.',
    content: [
      'Beim Hardware-Wechsel das neue Teil zu kaufen, das alte auszubauen und das neue einzubauen, erfordert manuell mehrere Einzelschritte. Der Upgrade-Assistent erledigt alles in einem Durchgang.',
      'In einer einzigen Operation:',
      '1. Baut er die bisherige Komponente aus und legt sie ins Lager.',
      '2. Erfasst er Kaufdaten und Metadaten der neuen Komponente.',
      '3. Baut er das neue Teil im passenden Steckplatz deines PCs ein.',
      '4. Verknüpft er beide Teile als formales Generations-Upgrade inklusive Netto-Kostendifferenz.',
    ],
    steps: [
      'Öffne „Upgrades“ und klicke auf „+ Neues Upgrade“ (oder klicke auf einer aktiven Komponentenkarte auf „Ersetzen / Upgrade“).',
      'Wähle die bisherige Komponente aus, die du ausbaust.',
      'Trage Modell, Hersteller, Preis und Kaufdatum des neuen Teils ein.',
      'Bestätige den Vorgang: Das Altteil wandert ins Lager und das neue Teil erscheint sofort in deinem aktiven PC.',
    ],
    tips: [
      'Möchtest du das ausgebaute Teil direkt verkaufen, findest du es sofort unter „Verkäufe & Anzeigen“ bereit für den Anzeigengenerator.',
    ],
    keywords: ['upgrade', 'austausch', 'wechsel', 'assistent', 'wizard', 'neue komponente', 'rtx', 'generation'],
    actionLinks: [
      { label: 'Upgrade-Verlauf öffnen', targetSection: 'upgrades', iconName: 'ArrowUpRight' },
      { label: 'Neuer Vorgang', actionType: 'new-movement', iconName: 'Plus' },
    ],
  },
  {
    id: 'upgrade-net-cost',
    title: 'Formel für die Netto-Upgrade-Kosten',
    category: 'upgrades',
    badge: 'FINANZE',
    readTime: '2 Min.',
    summary: 'So berechnest du die tatsächliche Nettobelastung bei Hardware-Generationswechseln.',
    content: [
      'Wenn du eine neue Grafikkarte für 1.200 € kaufst und deine alte Karte für 600 € netto verkaufst, hat dich das Upgrade nicht 1.200 € gekostet, sondern exakt die Differenz von 600 €.',
      'PC Tracker ermittelt die Netto-Upgrade-Kosten, indem der Kaufpreis des neuen Teils dem Nettoerlös aus dem Verkauf des Vorgängers gegenübergestellt wird.',
    ],
    formula: {
      title: 'Formel für Netto-Upgrade-Kosten',
      equation: 'Netto-Upgrade-Kosten = Kaufpreis Neuteil - Netto-Verkaufserlös Altteil',
      explanation: 'Solange der Vorgänger noch nicht verkauft wurde (im Lager liegt), entsprechen die Kosten vorläufig dem vollen Kaufpreis der neuen Komponente.',
    },
    tips: [
      'Im Bereich „Upgrades“ siehst du sämtliche Generationswechsel über die Jahre hinweg sowie die gesamte Netto-Investition.',
    ],
    keywords: ['netto-upgrade-kosten', 'upgrade-kosten', 'differenz', 'generationswechsel', 'berechnung'],
    actionLinks: [
      { label: 'Upgrade-Verlauf ansehen', targetSection: 'upgrades', iconName: 'ArrowUpRight' },
    ],
  },

  // --- VERKÄUFE & ANZEIGEN ---
  {
    id: 'listing-generator-guide',
    title: 'Anzeigengenerator mit KI-Prompt-Builder für Kleinanzeigen, eBay und Vinted',
    category: 'marketplace',
    badge: 'TUTORIAL',
    readTime: '2 Min.',
    summary: 'Erstelle ansprechende, überzeugende Verkaufsanzeigen für Online-Hardware-Marktplätze.',
    content: [
      'Sobald Hardware im Lager liegt, ist sie mit dem integrierten Anzeigengenerator im Handumdrehen inseriert.',
      'Wähle die Zielplattform (Kleinanzeigen, eBay, Vinted, Facebook Marketplace), gib den Zustand an (Wie neu, Sehr gut, Mit OVP, Mit Garantie) und erhalte eine fertig formatierte Artikelbeschreibung zum direkten Kopieren.',
      'Zusätzlich bietet der KI-Prompt-Builder einen strukturierten Prompt für ChatGPT oder Claude, um maßgeschneiderte Hardware-Zusammenfassungen zu erstellen.',
    ],
    steps: [
      'Navigiere über die Seitenleiste zu „Verkäufe & Anzeigen“ (Marktplatz).',
      'Wähle das gelagerte Teil aus, das du verkaufen möchtest, und klicke auf „Anzeige erstellen“.',
      'Lege Plattform, Zustand, Wunschpreis und beiliegendes Zubehör fest.',
      'Klicke auf „Anzeigentext kopieren“ und füge ihn direkt auf deiner Verkaufsplattform ein.',
    ],
    tips: [
      'Inserate mit genauem Kaufdatum und Angabe der verbleibenden Garantiedauer verkaufen sich im Schnitt rund 40 % schneller!',
    ],
    keywords: ['anleitung', 'marktplatz', 'verkäufe', 'anzeigen', 'inserat', 'kleinanzeigen', 'subito', 'ebay', 'vinted', 'prompt builder', 'beschreibung'],
    actionLinks: [
      { label: 'Verkäufe & Anzeigen öffnen', targetSection: 'marketplace', iconName: 'Tag' },
    ],
  },
  {
    id: 'fees-and-shipping',
    title: 'Netto-Verkaufsberechnung mit Plattformgebühren und Versand',
    category: 'marketplace',
    badge: 'TIP PRO',
    readTime: '2 Min.',
    summary: 'Erfasse Verkäufe inklusive Gebühren und Versandkosten für eine lückenlose Finanzbilanz.',
    content: [
      'Beim Online-Verkauf von Hardware entspricht der vom Käufer gezahlte Betrag selten dem Geld, das am Ende wirklich auf deinem Konto landet:',
      '• Plattformgebühren (z. B. Käuferschutz, Zahlungsgebühren, Verkaufsprovision).',
      '• Verpackungs- und Versandkosten, die du als Verkäufer übernimmst.',
      'Beim Erfassen eines Verkaufs in PC Tracker kannst du Versand und Gebühren getrennt angeben. Die App berechnet den Nettoerlös automatisch und aktualisiert den Gesamterlös aus Verkäufen.',
    ],
    formula: {
      title: 'Formel für den Netto-Verkaufserlös',
      equation: 'Netto-Verkaufserlös = Brutto-Verkaufspreis - Vom Verkäufer getragener Versand - Plattformgebühren',
      explanation: 'Der Gesamterlös aus Verkäufen summiert ausschließlich die tatsächlich erhaltenen Nettobeträge.',
    },
    tips: [
      'Bei einer persönlichen Abholung gegen Barzahlung lässt du Versandkosten und Gebühren einfach bei 0 €.',
    ],
    keywords: ['gebühren', 'versand', 'nettoerlös', 'nettoverkauf', 'plattformgebühren', 'provision'],
    actionLinks: [
      { label: 'Verkäufe & Anzeigen öffnen', targetSection: 'marketplace', iconName: 'Tag' },
      { label: 'Neuer Vorgang', actionType: 'new-movement', iconName: 'Plus' },
    ],
  },

  // --- WINDOWS-PFLEGE & WARTUNG ---
  {
    id: 'windows-tools-explained',
    title: 'Native Windows-Werkzeuge: Shader-Cache, DNS und Grafiktreiber',
    category: 'maintenance',
    badge: 'WINDOWS',
    readTime: '3 Min.',
    summary: 'Was die nativen Wartungsroutinen in PC Tracker tun, um Windows schnell und reaktionsfreudig zu halten.',
    content: [
      'Die „PC-Pflegezentrale“ bietet sichere, native Befehle zur Optimierung deiner Windows-Performance:',
      '• DirectX Shader-Cache bereinigen: Löscht den Ordner D3DSCache in AppData. Behebt Mikroruckler und Grafikfehler nach Treiber-Updates.',
      '• Nvidia- / AMD-Shader-Cache bereinigen: Leert die Grafiktreiber-Caches (NV_Cache und DxCache). Hilfreich, wenn Spiele nach einem GPU-Wechsel beim Start abstürzen.',
      '• DNS-Cache leeren: Führt `ipconfig /flushdns` aus, um Verbindungsprobleme zu lösen und veraltete Netzwerkeinträge zu entfernen.',
      '• Temp-Ordner bereinigen: Räumt temporäre Benutzerverzeichnisse auf, gibt Speicherplatz frei und entfernt liegengebliebene Installer-Reste.',
      '• Grafiktreiber-Neustart-Kürzel: Erinnert an die native Tastenkombination `Win + Strg + Umschalt + B` (`Win + Ctrl + Shift + B`), mit der sich das Windows-Grafiksubsystem bei eingefrorenem Bild in 1 Sekunde neu starten lässt.',
    ],
    tips: [
      'Alle Bereinigungsroutinen sind zu 100 % sicher: Sie zielen ausschließlich auf neu erstellbare Cache-Dateien ab und rühren niemals persönliche Dateien, Spielstände oder Einstellungen an.',
    ],
    keywords: ['wartung', 'windows', 'shader cache', 'directx', 'nvidia', 'amd', 'dns', 'grafiktreiber', 'temp-bereinigung'],
    actionLinks: [
      { label: 'PC-Pflegezentrale öffnen', targetSection: 'maintenance', iconName: 'Wrench' },
    ],
  },
  {
    id: 'thermal-maintenance-schedule',
    title: 'Temperaturprotokolle, Wärmeleitpaste erneuern und Staubreinigung',
    category: 'maintenance',
    badge: 'TUTORIAL',
    readTime: '2 Min.',
    summary: 'Plane regelmäßige Reinigungen, um Temperaturen niedrig und den Betrieb angenehm leise zu halten.',
    content: [
      'Staubablagerungen in Radiatoren und ausgetrocknete Wärmeleitpaste sind die Hauptursachen für Thermal Throttling und laute Lüfter.',
      'In der PC-Pflegezentrale kannst du:',
      '1. Staubfilter-Reinigungen protokollieren (empfohlen alle 3–6 Monate).',
      '2. Termine für den Wechsel der CPU- und GPU-Wärmeleitpaste festhalten (empfohlen alle 18–24 Monate mit hochwertiger Paste).',
      '3. Stabile Undervolting-Werte und Benchmark-Temperaturen im Tuning-Tagebuch dokumentieren.',
    ],
    tips: [
      'Notiere direkt nach dem Auftragen frischer Wärmeleitpaste deine Referenztemperaturen: So erkennst du später sofort, wann die Kühlleistung nachlässt.',
    ],
    keywords: ['wärmeleitpaste', 'staub', 'temperaturen', 'repaste', 'reinigung', 'staubfilter', 'undervolt', 'tuning'],
    actionLinks: [
      { label: 'Wartungsprotokoll öffnen', targetSection: 'maintenance', iconName: 'Wrench' },
    ],
  },

  // --- BACKUP & LOKALE PRIVATSPHÄRE ---
  {
    id: 'local-first-and-privacy',
    title: '100 % lokal auf IndexedDB: Volle Privatsphäre ohne Cloud',
    category: 'backup-privacy',
    badge: 'CONCETTO CHIAVE',
    readTime: '2 Min.',
    summary: 'Deine Daten bleiben ausschließlich auf deinem Computer. Keine Konten, keine externen Server, kein Tracking.',
    content: [
      'PC Tracker folgt konsequent dem Local-First-Prinzip:',
      '• Sämtliche Komponenten, Ereignisse, Ausgaben und Belege liegen in der IndexedDB-Speicher-Engine direkt in deinem lokalen Browser oder der Desktop-Webview.',
      '• Es gibt keine Cloud-Server, keine entfernten Datenbanken und keinen Login-Zwang. Niemand sonst hat Einblick in deine Hardware, Preise oder Upgrade-Historie.',
      '• Die Anwendung arbeitet vollständig offline: Du kannst sie komplett ohne Internetverbindung nutzen.',
    ],
    tips: [
      'Da kein Cloud-Server deine Daten im Hintergrund synchronisiert, liegt die Sicherung in deiner Hand. Exportiere regelmäßig ein JSON-Backup für maximale Sicherheit!',
    ],
    keywords: ['privatsphäre', 'datenschutz', 'lokal', 'local-first', 'indexeddb', 'offline', 'ohne cloud', 'sicherheit'],
    actionLinks: [
      { label: 'Zu den Einstellungen', targetSection: 'settings', iconName: 'Settings' },
    ],
  },
  {
    id: 'backup-restore-safeguards',
    title: 'Versionierte JSON-Backups & Schutzprüfungen vor dem Import',
    category: 'backup-privacy',
    badge: 'TUTORIAL',
    readTime: '2 Min.',
    summary: 'Wie du deine Datenbank dank automatischer Schema-Validierung sicher exportierst und wiederherstellst.',
    content: [
      'PC Tracker speichert Backups im offenen, menschenlesbaren JSON-Format mit einer Schema-Versionskennung (`schemaVersion: 1`).',
      'Vor jeder Wiederherstellung führt das System eine automatische Strukturprüfung durch: Es validiert ID-Integrität sowie Ereignisbeziehungen und zeigt eine detaillierte Vorschau der enthaltenen Komponenten und Vorgänge.',
      'Ist eine Datei beschädigt oder ungültig, wird der Import blockiert, damit deine bestehende lokale Datenbank geschützt bleibt.',
    ],
    steps: [
      'Klicke für ein sofortiges Backup oben in der Kopfzeile auf „JSON-Backup“.',
      'Die Datei wird mit dem aktuellen Datum gespeichert (z. B. `pc-tracker-backup-2026-10-02.json`).',
      'Zum Wiederherstellen auf einem anderen Rechner oder nach einer Windows-Neuinstallation klickst du in der Kopfzeile oder in den Einstellungen auf „JSON importieren“.',
      'Prüfe die Import-Vorschau und bestätige die Wiederherstellung deiner Daten.',
    ],
    tips: [
      'Bewahre regelmäßige Kopien deiner JSON-Backup-Datei zusätzlich auf einem USB-Stick oder einem sicheren lokalen Datenträger auf.',
    ],
    keywords: ['backup', 'wiederherstellen', 'import', 'export', 'json', 'validierung', 'datensicherheit'],
    actionLinks: [
      { label: 'Einstellungen & Backup öffnen', targetSection: 'settings', iconName: 'Settings' },
    ],
  },
  {
    id: 'ai-hub-and-mcp-bridge',
    title: 'KI-Ökosystem & Live MCP Bridge (Antigravity, Claude Code, Codex)',
    category: 'backup-privacy',
    badge: 'TUTORIAL',
    readTime: '3 Min.',
    summary: 'So nutzt du „Frag deine KI“, den lokalen AI Workspace und die Live MCP Bridge sicher mit Human-in-the-Loop-Freigabe.',
    content: [
      'PC Tracker bietet 3 aufeinander aufbauende Wege zur Zusammenarbeit mit ChatGPT, Gemini, Claude und lokalen Coding-Agenten – ganz ohne API-Keys oder Cloud-Zwang:',
      '• Phase 1 — Frag deine KI: Erzeuge einen kontextbezogenen Prompt samt kompaktem Rig-Status und Hardware-Scan und prüfe die Antwort in der deterministischen Diff-Vorschau (AiChangeSet v1) vor dem atomaren IndexedDB-Commit.',
      '• Phase 2 — Lokaler AI Workspace: Synchronisiere AGENTS.md, CLAUDE.md, JSON-Schema, context/*.json und inbox/ in einen freigegebenen Ordner für *.pctracker-patch.json-Dateien.',
      '• Phase 3 — Live MCP Bridge (pc-tracker.exe --mcp-server): Verbinde Antigravity, Claude Code oder Codex direkt über eine auf deinen Windows-Benutzer beschränkte Named Pipe (KEINE TCP-Ports). Alle 5 Tier-1-Tools sind strikt schreibgeschützt, während propose_changeset (Tier 2) und propose_windows_action (Tier 3) immer deine explizite Bestätigung in PC Tracker erfordern.',
    ],
    steps: [
      'Öffne KI-Assistent & Agenten über die Seitenleiste (oder Strg+K → KI-Assistent) und wähle den Tab „Live MCP“.',
      'Prüfe, ob die lokale Named Pipe aktiv ist, und kopiere das 1-Klick-Snippet für Antigravity, Claude Code oder Codex.',
      'Prüfe bei jedem Vorschlag für ein Patch oder eine Windows-Aktion stets die Diff-Vorschau bzw. Bestätigungsliste vor der Ausführung.',
    ],
    tips: [
      'Belege im Receipt Vault und historische Checkpoints werden durch KI-Patches niemals verändert. Du kannst die Live MCP Bridge jederzeit in den Einstellungen oder im Tab Live MCP deaktivieren.',
    ],
    keywords: ['ki', 'ai', 'mcp', 'bridge', 'named pipe', 'antigravity', 'claude code', 'codex', 'aichangeset', 'human in the loop'],
    actionLinks: [
      { label: 'Einstellungen & Bridge öffnen', targetSection: 'settings', iconName: 'Settings' },
      { label: 'PC-Pflege öffnen', targetSection: 'maintenance', iconName: 'Wrench' },
    ],
  },

  // --- FAQ ---
  {
    id: 'faq-ram-kit',
    title: 'Wie erfasse ich ein RAM-Kit mit mehreren Modulen (2 oder 4 Riegel)?',
    category: 'faq',
    badge: 'FAQ',
    readTime: '1 Min.',
    summary: 'Sollte ein Arbeitsspeicher-Kit als ein Eintrag oder jeder Riegel einzeln angelegt werden?',
    content: [
      'Am sinnvollsten erfasst du das Kit als eine einzige Komponente (z. B. „Corsair Vengeance DDR5 32GB (2x16GB) 6000MHz CL30“) mit dem gezahlten Gesamtpreis.',
      'Das vereinfacht die Garantie- und Rechnungsverwaltung erheblich, da RAM-Kits als aufeinander abgestimmte Sets verkauft, garantiert und im Garantiefall getauscht werden.',
      'Wenn du einzelne Module zu unterschiedlichen Zeitpunkten oder bei verschiedenen Händlern gekauft hast, lege sie als separate Komponenten an, um ihre jeweiligen Steckplätze (z. B. „Slot DDR5 A2“ und „Slot DDR5 B2“) getrennt festzuhalten.',
    ],
    tips: [
      'Im Notizfeld der Komponente kannst du primäre Timings (tCL, tRCD, tRP, tRAS) sowie die Betriebsspannung dokumentieren.',
    ],
    keywords: ['ram', 'ram-kit', 'dual channel', 'riegel', 'arbeitsspeicher', 'ddr4', 'ddr5', 'faq'],
    actionLinks: [
      { label: 'Neuer Vorgang', actionType: 'new-movement', iconName: 'Plus' },
    ],
  },
  {
    id: 'faq-used-and-free',
    title: 'Kann ich gebrauchte Komponenten oder geschenkte Hardware mit 0 € erfassen?',
    category: 'faq',
    badge: 'FAQ',
    readTime: '1 Min.',
    summary: 'Der richtige Umgang mit Second-Hand-Hardware, Geschenken oder Teilen aus älteren PCs.',
    content: [
      'Auf jeden Fall! PC Tracker unterstützt von Haus aus jede Beschaffungsart:',
      '• Gebrauchte Komponenten: Wähle beim Kaufereignis den Zustand „Gebraucht“ und trage den an den Verkäufer gezahlten Preis ein.',
      '• Geschenkte oder kostenlose Hardware: Setze den Kaufpreis einfach auf 0,00 €. Das Teil gehört zu deinem Build, ohne die historischen Gesamtausgaben zu verfälschen.',
      '• Weitergegebene Hardware: Wenn du später ein Teil an Freunde verschenkst, nutze den Vorgang „Verschenken (GIFT)“, um den Empfänger festzuhalten.',
    ],
    tips: [
      'Auch bei Gebrauchtteilen kannst du das ursprüngliche Kaufdatum eintragen (sofern dir der Verkäufer die Rechnung mitgibt), um die verbleibende Herstellergarantie im Blick zu behalten.',
    ],
    keywords: ['gebraucht', 'geschenk', 'null euro', 'second hand', 'kostenlos', 'zustand', 'faq'],
    actionLinks: [
      { label: 'Neuer Vorgang', actionType: 'new-movement', iconName: 'Plus' },
    ],
  },
  {
    id: 'faq-wrong-dates',
    title: 'Was tun, wenn ich in der Vergangenheit ein falsches Datum oder einen falschen Preis eingetragen habe?',
    category: 'faq',
    badge: 'FAQ',
    readTime: '1 Min.',
    summary: 'So korrigierst oder löschst du vergangene Ereignisse sicher, ohne die Datenbankintegrität zu gefährden.',
    content: [
      'Kein Problem: Du kannst jede Angabe jederzeit korrigieren!',
      '1. Öffne das „Komponenten-Archiv“ und klicke auf die betroffene Komponente.',
      '2. Scrolle nach unten zur vertikalen Ereignis-Zeitlinie.',
      '3. Klicke auf das gewünschte Ereignis, um Datum, Preis, Steckplatz oder Notizen anzupassen (oder es bei einem Versehen zu löschen).',
      'Die Lebenszyklus- und Finanz-Engines berechnen Status, Nutzungstage und sämtliche Kennzahlen sofort neu.',
    ],
    tips: [
      'Dank der Event-Driven-Architektur wirken sich nachträgliche Korrekturen sauber und deterministisch auf die gesamte Anwendung aus.',
    ],
    keywords: ['fehler', 'korrigieren', 'ereignis bearbeiten', 'löschen', 'falsches datum', 'falscher preis', 'faq'],
    actionLinks: [
      { label: 'Komponenten-Archiv öffnen', targetSection: 'archive', iconName: 'Archive' },
    ],
  },
  {
    id: 'faq-offline-use',
    title: 'Funktioniert PC Tracker komplett ohne Internetverbindung?',
    category: 'faq',
    badge: 'FAQ',
    readTime: '1 Min.',
    summary: 'Offline-Tauglichkeit und Unabhängigkeit vom Netzwerk.',
    content: [
      'Ja, zu 100 %! PC Tracker ist reine lokale Software. Alle Oberflächen-Elemente, Berechnungs-Engines und die IndexedDB-Datenbank laufen direkt auf deinem Rechner.',
      'Weder zum Durchstöbern, Anlegen, Bearbeiten und Suchen noch für Checkpoints oder Windows-Wartungsroutinen wird eine Internetverbindung benötigt.',
      'Die einzige optionale Funktion mit Netzwerkzugriff ist die Update-Prüfung (sofern aktiviert).',
    ],
    tips: [
      'Du kannst PC Tracker problemlos auf einem mobilen Laptop oder einer isolierten Testbench nutzen, ohne auf irgendeine Funktion zu verzichten.',
    ],
    keywords: ['offline', 'internet', 'verbindung', 'netzwerk', 'standalone', 'faq'],
    actionLinks: [
      { label: 'Einstellungen öffnen', targetSection: 'settings', iconName: 'Settings' },
    ],
  },

  // --- HARDWARE-GLOSSAR ---
  {
    id: 'glossary-tdp-tgp',
    title: 'TDP vs. TGP: Leistungsaufnahme und Wärmeabgabe',
    category: 'glossary',
    badge: 'CONCETTO CHIAVE',
    readTime: '1 Min.',
    summary: 'Was Thermal Design Power bei CPUs und Total Graphics Power bei GPUs bedeuten.',
    content: [
      'TDP (Thermal Design Power) bezeichnet die maximale Abwärme in Watt, die ein CPU-Kühler unter hoher Dauerlast zuverlässig abführen können muss.',
      'TGP (Total Graphics Power) beschreibt die gesamte Leistungsaufnahme einer Grafikkarte: GPU-Chip, VRAM-Bausteine, VRM-Spannungsversorgung, Lüfter und RGB-Beleuchtung.',
    ],
    tips: [
      'Orientiere dich bei der Dimensionierung von Netzteil (PSU) oder CPU-Kühler immer an der realen Spitzenleistung unter Boost-Last (Package Power bzw. Power Limit) – nicht nur an der Basis-TDP.',
    ],
    keywords: ['tdp', 'tgp', 'leistungsaufnahme', 'watt', 'abwärme', 'kühlung', 'psu', 'netzteil', 'glossar'],
    actionLinks: [
      { label: 'Mein PC öffnen', targetSection: 'current-rig', iconName: 'Cpu' },
    ],
  },
  {
    id: 'glossary-undervolt',
    title: 'Undervolting: Niedrigere Temperaturen und weniger Verbrauch bei voller Leistung',
    category: 'glossary',
    badge: 'TIP PRO',
    readTime: '2 Min.',
    summary: 'Die unter Enthusiasten beliebte Optimierung der Spannungs-/Frequenzkurve.',
    content: [
      'Beim Undervolting wird die Betriebsspannung (Vcore bei der CPU, VGPU bei der GPU) abgesenkt, während der Standard- oder Boost-Takt beibehalten wird.',
      'Da die Verlustleistung quadratisch mit der Spannung skaliert, kann schon eine moderate Absenkung um 50–100 mV die Temperaturen um 5–10 °C reduzieren, Thermal Throttling verhindern und die Lüfter deutlich leiser machen.',
    ],
    tips: [
      'Prüfe die Stabilität immer gründlich mit Stresstests und Benchmarks und halte erprobte Werte im Tuning-Tagebuch fest.',
    ],
    keywords: ['undervolt', 'undervolting', 'spannung', 'vcore', 'temperaturen', 'lautstärke', 'effizienz', 'spannungskurve', 'glossar'],
    actionLinks: [
      { label: 'PC-Pflegezentrale öffnen', targetSection: 'maintenance', iconName: 'Wrench' },
    ],
  },
  {
    id: 'glossary-thermal-throttling',
    title: 'Thermal Throttling: Selbstschutz-Mechanismus der Hardware',
    category: 'glossary',
    badge: 'CONCETTO CHIAVE',
    readTime: '1 Min.',
    summary: 'Wie und warum Prozessoren und Grafikkarten bei Überschreiten thermischer Grenzen heruntertakten.',
    content: [
      'Erreicht der Chip seine maximale Sperrschichttemperatur (TjMax, typischerweise 90 °C bis 105 °C), veranlassen interne Sensoren sofort eine Absenkung von Taktrate und Spannung, um bleibende Schäden zu verhindern.',
      'Dieses als „Thermal Throttling“ bekannte Verhalten macht sich durch Ruckler in Spielen und längere Renderzeiten bemerkbar.',
    ],
    tips: [
      'Wenn dein PC unter Thermal Throttling leidet, prüfe Radiatoren und Kühlkörper auf Staub und plane in der PC-Pflegezentrale eine Erneuerung der Wärmeleitpaste ein.',
    ],
    keywords: ['thermal throttling', 'throttling', 'drosselung', 'hohe temperaturen', 'überhitzung', 'ruckler', 'tjmax', 'glossar'],
    actionLinks: [
      { label: 'PC-Pflegezentrale öffnen', targetSection: 'maintenance', iconName: 'Wrench' },
    ],
  },
  {
    id: 'glossary-coil-whine',
    title: 'Coil Whine (Spulenfiepen): Ursache elektrischer Geräusche und Gegenmaßnahmen',
    category: 'glossary',
    badge: 'FAQ',
    readTime: '1 Min.',
    summary: 'Woher hochfrequentes Summen bei GPUs mit hohen Bildraten kommt und wie man es reduziert.',
    content: [
      'Coil Whine (Spulenfiepen) ist eine hochfrequente akustische Schwingung von Induktivitätsspulen auf GPU-VRM-Schaltungen oder im Netzteil, sobald hohe Ströme hindurchfließen.',
      'Es handelt sich um ein völlig normales, harmloses physikalisches Phänomen ohne jegliche Auswirkung auf Lebensdauer oder Leistung der Hardware.',
    ],
    tips: [
      'Das Aktivieren von G-Sync/FreeSync oder ein FPS-Limit (z. B. auf 144 oder 165 FPS) senkt die Stromlast an den Spulen spürbar und lindert oder beseitigt das Fiepen häufig.',
    ],
    keywords: ['coil whine', 'spulenfiepen', 'fiepen', 'spulen', 'vrm', 'gpu', 'elektrisches geräusch', 'glossar'],
    actionLinks: [
      { label: 'PC-Pflegezentrale öffnen', targetSection: 'maintenance', iconName: 'Wrench' },
    ],
  },
  {
    id: 'glossary-xmp-expo',
    title: 'XMP vs. EXPO: Overclocking-Profile für Arbeitsspeicher',
    category: 'glossary',
    badge: 'CONCETTO CHIAVE',
    readTime: '2 Min.',
    summary: 'Der Unterschied zwischen Intel Extreme Memory Profiles und AMD Extended Profiles for Overclocking.',
    content: [
      'Ab Werk starten RAM-Kits mit konservativen JEDEC-Basistakten (z. B. 4800 MHz bei DDR5). Um die beworbenen Geschwindigkeiten (z. B. 6000 MHz) zu erreichen, muss im BIOS das Speicherprofil aktiviert werden.',
      '• XMP: Profilstandard von Intel, entwickelt für Core-Plattformen.',
      '• EXPO: Lizenzfreier Profilstandard von AMD für AM5- / Ryzen-Plattformen mit speziell auf die Zen-Architektur abgestimmten Sub-Timings.',
    ],
    tips: [
      'Moderne Mainboards unterstützen in aller Regel problemlos XMP-Kits auf AMD-Ryzen-Systemen sowie EXPO-Kits auf Intel-Plattformen.',
    ],
    keywords: ['xmp', 'expo', 'ram-übertaktung', 'speichertakt', 'bios', 'speicherprofil', 'jedec', 'glossar'],
    actionLinks: [
      { label: 'Mein PC öffnen', targetSection: 'current-rig', iconName: 'Cpu' },
    ],
  },
  {
    id: 'glossary-cas-latency',
    title: 'CAS Latency (CL) & Speicher-Timings',
    category: 'glossary',
    badge: 'CONCETTO CHIAVE',
    readTime: '2 Min.',
    summary: 'Was Angaben wie CL30, CL36 oder CL40 bedeuten und wie man die reale Latenz in Nanosekunden berechnet.',
    content: [
      'CAS Latency (CL) gibt an, wie viele Taktzyklen der RAM nach einem Lesebefehl benötigt, um Daten an den Prozessor auszuliefern.',
      'Bei identischer Betriebsfrequenz (z. B. 6000 MHz) sorgt ein niedrigerer CL-Wert (z. B. CL30 gegenüber CL36) für eine spürbar geringere reale Zugriffszeit.',
    ],
    formula: {
      title: 'Formel für die reale Speicherlatenz (in Nanosekunden)',
      equation: 'Reale Latenz (ns) = (CL * 2000) / Effektive Frequenz in MHz\nBeispiel DDR5-6000 CL30: (30 * 2000) / 6000 = 10,00 ns\nBeispiel DDR5-6000 CL36: (36 * 2000) / 6000 = 12,00 ns',
      explanation: 'Eine etwas niedrigere Frequenz mit straffen CL-Timings kann eine bessere Zugriffszeit bieten als hoch getaktete Kits mit lockeren Timings.',
    },
    tips: [
      'Für Prozessoren der Reihen AMD Ryzen 7000 und 9000 gilt DDR5-6000 CL30 als idealer Sweet Spot für Sub-Timings und ein 1:1-Verhältnis des Speichercontrollers.',
    ],
    keywords: ['cas latency', 'cl', 'timings', 'cl30', 'cl36', 'ram-latenz', 'nanosekunden', 'glossar'],
    actionLinks: [
      { label: 'Komponenten-Archiv öffnen', targetSection: 'archive', iconName: 'Archive' },
    ],
  },
  {
    id: 'glossary-bottleneck',
    title: 'Hardware-Bottlenecks: Balance zwischen CPU und GPU',
    category: 'glossary',
    badge: 'TIP PRO',
    readTime: '2 Min.',
    summary: 'So erkennst du, welche Komponente die maximale Gesamtleistung deines Systems begrenzt.',
    content: [
      'Ein Bottleneck (Flaschenhals) entsteht, wenn die Systemleistung durch die langsamste Komponente in der Kette begrenzt wird und andere Bauteile nicht voll ausgelastet werden.',
      '• CPU-Bottleneck: Tritt typischerweise in niedrigen Auflösungen (1080p) bei kompetitiven High-FPS-Spielen auf. Die GPU läuft nur bei 60–70 % Auslastung, weil der Prozessor Frames nicht schnell genug vorbereiten kann.',
      '• GPU-Bottleneck: Zeigt sich in hohen Auflösungen (1440p / 4K) oder bei aktiviertem Raytracing. Die Grafikkarte arbeitet bei 99–100 % am Anschlag, während die CPU noch Reserven hat.',
    ],
    tips: [
      'Jeder Gaming-PC hat einen limitierenden Faktor: Ideal ist eine GPU-Auslastung von rund 99 % in der nativen Auflösung deines Monitors.',
    ],
    keywords: ['bottleneck', 'flaschenhals', 'cpu-limit', 'gpu-limit', 'balance', 'framerate', 'glossar'],
    actionLinks: [
      { label: 'Upgrade-Verlauf ansehen', targetSection: 'upgrades', iconName: 'ArrowUpRight' },
    ],
  },
  {
    id: 'glossary-rma',
    title: 'RMA (Return Merchandise Authorization): Garantien und Rücksendungen',
    category: 'glossary',
    badge: 'CONCETTO CHIAVE',
    readTime: '1 Min.',
    summary: 'Was eine Return Merchandise Authorization ist und wie offizielle Herstelleraustausche ablaufen.',
    content: [
      'Eine RMA ist die eindeutige Rücksendegenehmigungsnummer eines Hardware-Herstellers (z. B. Corsair, Seasonic, ASUS, MSI), mit der defekte Hardware zur Reparatur oder zum Austausch eingeschickt werden kann.',
      'Viele Marken gewähren erweiterte Herstellergarantien von 3 bis 10 Jahren (insbesondere auf RAM-Kits, Wasserkühlungen und Netzteile), die auch nach Ablauf der Händlergewährleistung greifen.',
    ],
    tips: [
      'Lege deine Kaufrechnungen stets im Beleg-Tresor von PC Tracker ab: So startest du einen RMA-Fall mit sofort griffbereitem Kaufnachweis per Klick.',
    ],
    keywords: ['rma', 'garantie', 'rücksendung', 'reparatur', 'austausch', 'hersteller', 'support', 'glossar'],
    actionLinks: [
      { label: 'Komponenten-Archiv öffnen', targetSection: 'archive', iconName: 'Archive' },
    ],
  },
  {
    id: 'glossary-pcie-gen',
    title: 'PCI Express: Unterschiede zwischen PCIe 4.0 und PCIe 5.0',
    category: 'glossary',
    badge: 'CONCETTO CHIAVE',
    readTime: '2 Min.',
    summary: 'Verdopplung der Bandbreite pro Lane und Kompatibilität moderner GPUs und NVMe-SSDs.',
    content: [
      'Jede neue PCI Express-Generation verdoppelt den theoretischen Datendurchsatz pro einzelner Leitung (Lane):',
      '• PCIe 4.0: ~2 GB/s pro Lane (~32 GB/s am x16-Steckplatz). Ideal für aktuelle Gaming-Grafikkarten und SSDs bis 7.500 MB/s.',
      '• PCIe 5.0: ~4 GB/s pro Lane (~64 GB/s am x16-Steckplatz). Ermöglicht NVMe-SSDs der neuesten Generation sequenzielle Leseraten von über 14.000 MB/s.',
      'PCIe-Steckplätze sind vollständig abwärts- und aufwärtskompatibel: Eine PCIe 4.0-Karte läuft problemlos in einem PCIe 5.0-Slot und umgekehrt.',
    ],
    tips: [
      'In aktuellen Spielen liegt der reale Leistungsunterschied zwischen PCIe 4.0 x16 und PCIe 5.0 x16 bei GPUs unter 1 %. Allein für PCIe 5.0 bei der GPU lohnt sich kein Mainboard-Wechsel!',
    ],
    keywords: ['pcie', 'pci express', 'pcie 4.0', 'pcie 5.0', 'bandbreite', 'lanes', 'nvme gen5', 'glossar'],
    actionLinks: [
      { label: 'Mein PC öffnen', targetSection: 'current-rig', iconName: 'Cpu' },
    ],
  },
  {
    id: 'glossary-dual-channel',
    title: 'Dual Channel: Warum zwei RAM-Module die Bandbreite verdoppeln',
    category: 'glossary',
    badge: 'TIP PRO',
    readTime: '2 Min.',
    summary: 'Warum es entscheidend ist, Arbeitsspeicher in die richtigen Steckplätze des Mainboards einzusetzen.',
    content: [
      'Dual Channel ermöglicht es dem integrierten Speichercontroller der CPU, gleichzeitig über zwei getrennte 64-Bit-Kanäle zu kommunizieren – das verdoppelt die theoretische Speicherbandbreite gegenüber einem einzelnen Modul.',
      'Auf Mainboards mit 4 Steckplätzen müssen die beiden Riegel in den vom Hersteller empfohlenen Slots stecken (bei nahezu allen modernen Boards: Steckplatz 2 und 4, also A2 und B2).',
    ],
    tips: [
      'Vermeide es unbedingt, einen modernen Gaming-PC mit nur einem einzelnen 16-GB- oder 32-GB-Riegel zu betreiben: Single Channel halbiert die RAM-Bandbreite und sorgt für drastische Einbrüche bei den 1% Low-FPS in Spielen.',
    ],
    keywords: ['dual channel', 'speicherkanäle', 'slot a2 b2', 'single channel', 'ram-bandbreite', 'glossar'],
    actionLinks: [
      { label: 'Neuer Vorgang', actionType: 'new-movement', iconName: 'Plus' },
    ],
  },
  {
    id: 'glossary-80-plus-atx3',
    title: '80 Plus-Zertifizierungen & Netzteilstandards nach ATX 3.0',
    category: 'glossary',
    badge: 'CONCETTO CHIAVE',
    readTime: '2 Min.',
    summary: 'Energieeffizienzklassen (Bronze, Gold, Platinum) und Bewältigung von Lastspitzen mit 12V-2x6-Anschlüssen.',
    content: [
      'Die 80 Plus-Zertifizierung gibt an, wie effizient ein Netzteil Wechselstrom aus der Steckdose in Gleichstrom für die PC-Komponenten umwandelt:',
      '• 80 Plus Gold: Garantiert mindestens 90 % Wirkungsgrad bei 50 % Auslastung und senkt sowohl Abwärme als auch Stromkosten.',
      '• ATX 3.0 / 3.1 Standard: Ausgelegt für kurze, extreme Lastspitzen (bis zu 200 % der Nennleistung) und ausgestattet mit nativen 16-Pin-Kabeln (12V-2x6 / 12VHPWR) für leistungsstarke GPUs.',
    ],
    tips: [
      'Ein hochwertiges Netzteil (PSU) versorgt alle Komponenten mit sauberer Spannung und überdauert oft mehrere PC-Generationen: Es ist die langlebigste Investition in jedem Build.',
    ],
    keywords: ['netzteil', 'psu', '80 plus', 'gold', 'platinum', 'atx 3.0', '12vhpwr', '12v-2x6', 'effizienz', 'lastspitzen', 'glossar'],
    actionLinks: [
      { label: 'Mein PC öffnen', targetSection: 'current-rig', iconName: 'Cpu' },
    ],
  },
];
