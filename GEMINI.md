# GEMINI.md — Memoria Tecnica Permanente e Regole del Progetto

> **IMPORTANTE PER QUALSIASI AGENTE AI O SVILUPPATORE CHE LAVORA SU QUESTO PROGETTO**:
> Questo file è la fonte primaria di verità per l'architettura, le decisioni tecniche, le regole di design e le convenzioni di codice. Prima di qualsiasi modifica strutturale o aggiunta di funzionalità, consulta questo documento e mantienilo rigorosamente aggiornato.

---

## 1. Obiettivo dell'Applicazione

Sviluppare un'applicazione locale, personale e indipendente per tracciare e gestire la vita completa del proprio PC, di tutti i componenti posseduti nel tempo, degli acquisti, delle vendite, delle dismissioni e di ogni singolo upgrade hardware.

L'applicazione risponde a domande concrete:
- Quali componenti sono attualmente montati nel PC?
- Quali componenti componevano il PC in una determinata data storica passata (es. a metà 2024)?
- Quali componenti ho posseduto in passato e cosa ne ho fatto (magazzino, venduti, regalati, smaltiti)?
- Quanto ho pagato ciascun pezzo, quando l'ho comprato, montato e rimosso?
- Quanto ho recuperato vendendolo e qual è stato il suo costo netto reale?
- Per quanti giorni l'ho usato e qual è stato il suo costo al giorno (€/die)?
- Quanto mi è costato esattamente ogni upgrade (es. passaggio da RTX 3080 a RTX 4090)?
- Quanto ho speso complessivamente negli anni (Totale Acquistato Storico)?
- Quanto ho recuperato complessivamente (Totale Recuperato dalle Vendite)?
- Qual è il bilancio reale a fondo perduto della mia passione per il PC (Costo Netto Storico)?
- Quanto sono costati i pezzi attualmente all'interno del case (Costo Configurazione Attuale)?

---

## 2. Filosofia del Progetto

1. **Local-First & Single Source of Truth**: Nessun server esterno, nessun account, nessun cloud obbligatorio, nessun login. Tutti i dati dell'applicazione risiedono **esclusivamente su IndexedDB** come unica fonte di verità. È vietato duplicare o specchiare i dati principali su LocalStorage.
2. **Event-Driven Lifecycle (Identità + Cronologia)**: Non esistono liste statiche e separate di componenti "attuali", "vecchi" o "venduti". **Ogni componente ha un'identità stabile e una sequenza ordinata di eventi nel tempo** (`PURCHASE`, `INSTALL`, `UNINSTALL`, `SALE`, `EXTRA_EXPENSE`, `GIFT`, `DISPOSAL`). Lo stato attuale, la configurazione passata e tutte le metriche finanziarie sono calcolati deterministicamente tramite funzioni pure.
3. **Semplicità ed Eleganza**: Pochi elementi ben progettati, interfaccia scattante con estetica "Dark Hardware Enthusiast". Non deve sembrare un gestionale aziendale grigio, ma una dashboard personale di alto livello.
4. **Resilienza Totale dei Dati**: Backup esportabili in un click in formato JSON standard versionato (`schemaVersion: 1`), con validazione automatica prima del ripristino per azzerare il rischio di perdita dati.

### 2.1 Tassonomia dei Dataset e Natura General-Purpose dell'App
L'applicazione è progettata come software **general-purpose** per qualsiasi appassionato di hardware. Non impone né presume una configurazione fissa o universale:
- **Dataset Utente**: I dati reali memorizzati nell'installazione locale dell'utente finale. Può contenere 0, 5, 29, 50 o più componenti, con o senza eventi di upgrade.
- **Dataset di Sviluppo/Verifica**: Il dataset reale del PC di riferimento usato durante lo sviluppo (29 componenti, 62 eventi, 5 upgrade) utilizzato per validare la precisione dei motori di calcolo finanziari e di ciclo di vita. **NON è un "dataset canonico" dell'app** e non deve essere hardcodato come aspettativa universale.
- **Seed/Demo Dataset**: Eventuale dataset dimostrativo iniziale opzionale per installazioni vergini o presentazioni.


---

## 3. Stack Tecnologico e Regola di Flessibilità

- **Runtime & Build Tool**: [Vite](https://vitejs.dev/) (veloce, moderno, compatto, standard per SPA locali).
- **Core Library**: React 18+ con TypeScript.
- **Tipizzazione**: TypeScript rigoroso (`strict: true`), con contratti di tipo forti per eventi, entità e metriche.
- **Styling**: **Vanilla CSS nativo** con Custom Properties (CSS variables) e moduli CSS. Nessun framework CSS esterno (vietato Tailwind, vietato Bootstrap, vietato MUI).
- **Iconografia**: [Lucide React](https://lucide.dev/) (icone pulite, leggere e moderne per hardware e finanza).
- **Persistenza Locale**: **IndexedDB come unica fonte di verità** per l'intero database dell'app. `localStorage` può essere utilizzato solo per memorizzare preferenze non critiche dell'interfaccia (es. stato aperto/chiuso della sidebar), ma mai per i dati di dominio.

> [!IMPORTANT]
> **Regola sulle Decisioni Tecnologiche**: Le scelte dello stack attuale non sono irrevocabili. Tuttavia, **qualsiasi futura variazione dello stack deve essere motivata da un requisito concreto e validato**, e non effettuata arbitrariamente o per moda tecnologica.

---

## 4. Modello Dati, Ciclo di Vita e Finanze

Tutti i tipi risiedono in `src/types/`.

### 4.1 Entità Fondamentali (Identità Stabili)
1. **Component**:
   - `id`: identificativo univoco e stabile (UUID / NanoId).
   - `name`, `brand`, `model`: specifiche testuali.
   - `category`: categoria hardware (`cpu`, `gpu`, `motherboard`, `ram`, `storage`, `psu`, `case`, `cooling`, `monitor`, `peripherals`, `accessories`, `other`).
   - `serialNumber`, `notes`: metadati opzionali.
2. **ComponentEvent**:
   - `id`: identificativo univoco e stabile (UUID).
   - `componentId`: riferimento univoco al componente collegato.
   - `date`: data dell'evento in formato ISO (`YYYY-MM-DD`).
   - `type`: tipo evento supportato:
     - `PURCHASE`: `price`, `store`, `orderNumber`, `link`, `condition`, `warrantyExpiryDate`.
     - `INSTALL`: `slotOrLocation` (es. "Slot M.2 1", "PCIe 1").
     - `UNINSTALL`: `reason` ('upgrade' | 'maintenance' | 'storage' | 'defect').
     - `SALE`: `price`, `platform`, `buyer`, `shippingCost`, `fees`.
     - `EXTRA_EXPENSE`: `amount`, `description` (es. cavi custom, waterblock, pad termici).
     - `GIFT`: `recipient` (persona/ente a cui è stato donato), `notes`.
     - `DISPOSAL`: `disposalMethod` ('recycled' | 'broken_discarded' | 'eco_center'), `notes`.
3. **Upgrade**:
   - `id`: UUID stabile.
   - `date`: YYYY-MM-DD.
   - `category`: categoria hardware.
   - `oldComponentId`: ID del pezzo sostituito.
   - `newComponentId`: ID del nuovo pezzo subentrato.
   - `notes`: note sul cambio generazionale.

---

### 4.2 Stati Derivati del Componente
Lo stato di un componente **non viene mai salvato come campo statico**, ma calcolato analizzando cronologicamente i suoi eventi:
- Se l'ultimo evento è `SALE` $\rightarrow$ **`SOLD`** (Venduto).
- Se l'ultimo evento è `GIFT` $\rightarrow$ **`GIFTED`** (Regalato).
- Se l'ultimo evento è `DISPOSAL` $\rightarrow$ **`DISPOSED`** (Smaltito).
- Se l'ultimo evento tra montaggi e smontaggi è `INSTALL` $\rightarrow$ **`IN_USE`** (Montato nel PC).
- Se l'ultimo evento è `UNINSTALL` o solo `PURCHASE` $\rightarrow$ **`IN_STORAGE`** (Nel cassetto / magazzino).

---

### 4.3 Ricostruzione Storica della Configurazione (Point-in-Time PC Rig)
Il modello permette a una funzione pura in `src/domain/historyEngine.ts` di ricostruire la configurazione del PC a qualsiasi data target $T$ (`YYYY-MM-DD`):
- Per ogni componente $C$, si prendono gli eventi con data $\le T$.
- Se non è mai stato acquistato prima di $T$, non esisteva.
- Se prima di $T$ ha subito `SALE`, `GIFT` o `DISPOSAL`, era già dismesso.
- Se l'ultimo evento rilevante prima o al giorno $T$ è `INSTALL`, il componente **era montato nel PC alla data $T$**.
- Se l'ultimo evento è `UNINSTALL`, il componente **era a magazzino alla data $T$**.

---

### 4.4 Metriche Finanziarie Formalizzate (Distinte e Non Ambigue)
Tutti i calcoli sono isolati in `src/domain/financialEngine.ts` e indipendenti dalla UI:

1. **Totale Acquistato Storico**:
   $$\sum_{\text{eventi } PURCHASE} \text{price} + \sum_{\text{eventi } EXTRA\_EXPENSE} \text{amount}$$
   *Significato*: Tutto il denaro speso per acquistare hardware e accessori PC nel corso degli anni.
2. **Totale Recuperato dalle Vendite**:
   $$\sum_{\text{eventi } SALE} (\text{price} - (\text{shippingCost} \lor 0) - (\text{fees} \lor 0))$$
   *Significato*: Il totale netto incassato dalla vendita di componenti dismessi.
3. **Costo Netto Storico**:
   $$\text{Totale Acquistato Storico} - \text{Totale Recuperato dalle Vendite}$$
   *Significato*: La spesa reale a fondo perduto sostenuta per il proprio PC nel corso degli anni.
4. **Costo Configurazione Attuale**:
   $$\sum_{C \in \text{Componenti con stato } IN\_USE} (\text{PURCHASE.price}(C) + \sum \text{EXTRA\_EXPENSE.amount}(C))$$
   *Significato*: Il costo di acquisto storico dei soli pezzi che compongono la macchina attualmente montata.
5. **Costo Netto di un Singolo Componente**:
   $$\text{Costo Acquisto Totale}(C) - \text{Ricavo Netto Vendita}(C)$$
6. **Costo Netto di un Upgrade**:
   $$\text{Costo Acquisto Nuovo} - \text{Ricavo Netto Vendita Vecchio}$$

> [!WARNING]
> **Valore di Mercato Attuale**: NON implementare calcoli automatici di "valore di mercato corrente" per i componenti, in quanto privi di un feed dati oggettivo ed affidabile. Rimane una possibile estensione futura.

---

### 4.5 Semantica Fondamentale: Checkpoint vs Time Travel
È stabilita una distinzione formale ed inviolabile tra la navigazione temporale (Time Travel) e i punti di controllo (Checkpoint):

1. **Event-driven Time Travel (Verità Ricostruita)**:
   - Quando l'utente naviga nel passato lungo la timeline:
     $$\text{Events} + \text{Components} + \text{historyEngine} \rightarrow \text{Configurazione ricostruita alla data/punto temporale}$$
   - È il comportamento dinamico standard di Time Travel. Se gli eventi storici vengono corretti retroattivamente, la ricostruzione riflette la correzione.

2. **Checkpoint (Memoria Storica Esplicita)**:
   - Quando l'utente apre/seleziona un Checkpoint, il sistema mostra la **fotografia salvata nel Checkpoint** (`componentsSnapshot` + `summary`).
   - Il Checkpoint è un'istantanea storica volontaria, immutabile e congelata al momento della sua creazione.
   - **NON viene ricalcolato automaticamente dagli Events correnti e non è una Source of Truth alternativa.**
   - Include `anchorEventId` per discriminare univocamente stati differenti verificatisi nella stessa data (`referenceDate`).

3. **Gestione Discrepanze Storiche**:
   - Se eventi passati vengono modificati o eliminati e `historyEngine` ricostruisce, per quella stessa data, una configurazione diversa da quella congelata nel Checkpoint:
     - Il Checkpoint **NON cambia**.
     - Lo snapshot **NON viene riscritto né alterato**.
     - Il sistema espone una **discrepanza informativa** (`detectCheckpointDiscrepancy`) per trasparenza.
     - **VIETATO sostituire silenziosamente lo snapshot del Checkpoint con il risultato ricalcolato da `historyEngine`**.

---

## 5. Struttura dei File del Progetto

```
Build Pc (All Components & Updates)- justpeppe_z/
├── docs/                        # Documentazione tecnica di riferimento
│   ├── architecture.md          # Scelte architetturali, livelli e flessibilità
│   ├── data-model.md            # Specifiche dettagliate del modello dati
│   ├── ux.md                    # Linee guida UX, palette colori e flussi
│   └── roadmap.md               # Piano di sviluppo diviso in fasi
├── GEMINI.md                    # Memoria permanente e regole di progetto (questo file)
├── package.json                 # Dipendenze e script Vite/React/TS
├── tsconfig.json                # Configurazione TypeScript rigorosa
├── vite.config.ts               # Configurazione di build Vite
├── index.html                   # Entry point HTML dell'applicazione
└── src/
    ├── domain/                  # MOTORE LOGICO PURO (nessun elemento grafico)
    │   ├── financialEngine.ts   # 4 metriche finanziarie formali e costi netti
    │   ├── lifecycleEngine.ts   # Calcolo stato, permanenza, giorni utilizzo
    │   ├── historyEngine.ts     # Ricostruzione configurazione del PC a data T
    │   └── upgradeEngine.ts     # Logica di calcolo dei salti di upgrade
    ├── types/                   # Definizioni TypeScript e contratti di dominio
    │   ├── component.ts
    │   ├── events.ts
    │   ├── upgrade.ts
    │   └── database.ts
    ├── storage/                 # ADAPTER DI PERSISTENZA E BACKUP
    │   ├── storageService.ts    # Lettura/scrittura su IndexedDB (Single Source of Truth)
    │   ├── backupService.ts     # Esportazione JSON, importazione, validazione
    │   └── migrations.ts        # Migrazioni di schema dati
    ├── store/                   # STATO REATTIVO DELL'APPLICAZIONE
    │   └── pcStore.tsx          # Contesto React con azioni atomiche
    ├── styles/                  # DESIGN SYSTEM VANILLA CSS
    │   ├── variables.css        # Token di design (colori dark enthusiast, spaziature)
    │   ├── global.css           # Reset, stili base, scrollbar, tipografia
    │   └── components.css       # Classi riutilizzabili (card, badge, bottoni)
    ├── components/              # COMPONENTI UI RIUTILIZZABILI
    │   ├── common/              # Button, Modal, Badge, Card, Toast, Input
    │   ├── layout/              # AppShell, Sidebar, Header, PageContainer
    │   ├── timeline/            # Visualizzatore timeline verticale
    │   ├── movementModal/       # Modale "+ Nuovo Movimento" e Wizard Upgrade
    │   └── cards/               # StatCard, ComponentCard, UpgradeCard
    └── pages/                   # VISTE PRINCIPALI DELL'APPLICAZIONE
        ├── DashboardPage.tsx    # Panoramica, 4 metriche KPI, rig attuale, ultimi movimenti
        ├── CurrentRigPage.tsx   # Configurazione attuale raggruppata per categoria
        ├── ArchivePage.tsx      # Archivio storico filtrabile e ricercabile
        ├── ComponentDetailPage.tsx # Scheda pezzo con timeline e metadati
        ├── UpgradesPage.tsx     # Storico generazionale degli upgrade
        ├── StatsPage.tsx        # Grafici e analisi di spesa nel tempo
        └── SettingsBackupPage.tsx # Gestione backup, import JSON/CSV, reset
```

---

## 6. Regole UX/UI

1. **Tema Dark Enthusiast**: Sfondo `#0a0e17`, card `#111827`, bordi `#1e293b`.
2. **Accenti Cromatici Funzionali**:
   - Ciano (`#38bdf8`): Elementi primari, componenti in uso (`IN_USE`).
   - Smeraldo (`#10b981`): Vendite (`SALE`), ricavi, bilancio positivo.
   - Rubino (`#f43f5e`): Spese, acquisti (`PURCHASE`, `EXTRA_EXPENSE`).
   - Ambra (`#f59e0b`): Magazzino (`IN_STORAGE`), garanzie.
   - Viola (`#818cf8`): Componenti regalati (`GIFTED`).
   - Grigio (`#64748b`): Componenti smaltiti (`DISPOSED`).
3. **Gerarchia Visiva e Leggibilità**: Le cifre monetarie usano font a spaziatura fissa (`JetBrains Mono`) per rendere i decimali allineati e leggibili.
4. **Form a Basso Attrito**: Il form "+ Nuovo Movimento" richiede solo data e nome componente; tutto il resto è opzionale o valorizzato con default intelligenti.
5. **Feedback Immediato**: Ogni salvataggio o cancellazione mostra un toast non bloccante.

### 6.1 Anti AI-Slop Rule & Filosofia "Less, but Better"
1. **Vietato l'AI-Slop**: NON produrre UI generiche basate su parole come "modern", "beautiful", "premium" senza una concreta decisione progettuale. Ogni elemento visivo deve avere una ragion d'essere.
2. **Niente Cliché SaaS/Crypto**: Evitare gradienti neon casuali, ombre fosforescenti, icone emoji temporanee e card tutte uguali.
3. **Approccio "Less, but Better"**:
   - Preferire: meno elementi, migliore gerarchia, migliore tipografia, migliore spacing, migliori proporzioni e coerenza sistemica.
   - Evitare: più effetti, più colori, più card, più gradienti, più decorazioni fini a se stesse.
   - Se un elemento grafico o un bordo può essere rimosso senza perdere funzionalità o chiarezza, **rimuoverlo**.
4. **Source-Owned UI Centralizzata**:
   - Vietato duplicare oggetti di stile inline tra componenti diversi.
   - Form, input, label, bottoni e card devono attingere esclusivamente alle classi e variabili centralizzate in `src/styles/`.
5. **Visual Quality Gate**:
   - Prima di considerare completata qualsiasi fase con impatto UI, eseguire una verifica visiva nel browser reale verificando gerarchia, ritmo tipografico, accessibilità da tastiera (`:focus-visible`), micro-interazioni (`:active`) e assenza di elementi visivamente ridondanti.

### 6.2 Modalità Interfaccia Dual-Layer (`Overview` vs `Detailed`)
Per azzerare il sovraccarico cognitivo senza rimuovere alcuna funzionalità avanzata, l'app adotta una doppia modalità di visualizzazione persistita in IndexedDB (`AppSettings.uiMode`, default `'overview'`, sincronizzata su `<html data-ui-mode="...">`):
1. **Modalità `Overview` (Default — Essenziale & Calma)**:
   - **Header minimale**: titolo inline + massimo 4 controlli a pillola (Ricerca `Ctrl+K`, selettore segmentato `[ Overview | Detailed ]`, Backup JSON rapido, `+ Nuovo Movimento`).
   - **Sidebar snella (4 sezioni core)**: *Dashboard*, *Il Mio PC*, *Archivio*, *Impostazioni*, più la pillola riepilogativa del PC e il menu popover `... Altro` (cambio modalità, Quick Setup, Importa JSON, Wiki, Novità).
   - **Pagine alleggerite**: Dashboard con barra di stato, 4 KPI opache senza bagliori, Hardware Principale e Ultimi 5 Movimenti; *Il Mio PC* senza pulsanti ridondanti né slot vuoti invasivi; *Archivio* con barra ricerca + filtri stato su singola riga; *Dettaglio Componente* con azioni primarie + dropdown `... Azioni`; *Impostazioni* con rail laterale, ricerca e righe ordinate con divisori sottili.
2. **Modalità `Detailed` (Completa / Power-User)**:
   - Sblocca istantaneamente tutte le **10 sezioni** (*Time Travel*, *Upgrades*, *Marketplace*, *Statistiche*, *Cura del PC* con i 5 tab diagnostici/Windows/Live/Tuning, *Wiki*), tutti i filtri/viste avanzati e tutte le opzioni granulari nelle Impostazioni.
   - Qualsiasi navigazione esplicita (es. da Command Palette `Ctrl+K` o completamento Upgrade) verso una sezione esclusiva di `Detailed` commuta automaticamente la modalità senza mai lasciare l'utente su pagine orfane.


---

## 7. Regole di Persistenza e Backup

1. **Single Source of Truth**: Tutti i dati dell'applicazione risiedono in IndexedDB. Mai duplicare i dati principali su LocalStorage.
2. **Schema Versioning Obbligatorio**: Ogni dump JSON contiene `schemaVersion: 1`. Se il modello dati cambia, incrementa `schemaVersion` e crea una funzione in `src/storage/migrations.ts`.
3. **Validazione Prima del Ripristino**: Mai sovrascrivere i dati locali con un JSON importato senza prima validare la struttura. Mostrare sempre un'anteprima prima di procedere.
4. **Backup a Portata di Mano**: Il pulsante per scaricare il JSON di backup deve essere presente nell'header con timestamp (`pc-tracker-backup-YYYY-MM-DD.json`).

---

## 8. Principi di Modifica del Codice

1. **Mai calcolare lo stato modificando un campo statico del componente**: Non aggiungere un campo `status` nel database. Lo stato si calcola sempre a partire dalla cronologia eventi tramite `lifecycleEngine.ts`.
2. **Isolare la logica finanziaria**: I calcoli monetari devono risiedere esclusivamente in `financialEngine.ts` con test a corredo.
3. **Nessun framework CSS esterno**: Non installare Tailwind o framework CSS monolitici. Usa solo Vanilla CSS con le variabili di `src/styles/variables.css`.
4. **Preservare l'indipendenza locale**: Non introdurre dipendenze da server remoti obbligatorie.

---

## 9. Cose da Evitare Assolutamente

- ❌ **NON** dividere il database in tabelle statiche di "componenti attuali" e "componenti venduti".
- ❌ **NON** duplicare i dati principali su LocalStorage oltre ad IndexedDB.
- ❌ **NON** confondere tra loro le diverse metriche finanziarie (Acquistato vs Venduto vs Netto vs Attuale).
- ❌ **NON** calcolare stime arbitrarie di valore di mercato corrente senza fonti dati oggettive.
- ❌ **NON** inventare componenti reali del PC dell'utente senza che siano stati forniti.
- ❌ **NON** aggiungere autenticazione, backend remoti o database complessi non necessari.
- ❌ **NON** installare TailwindCSS o librerie UI pesanti.
- ❌ **NON** permettere la modifica diretta di calcoli finanziari senza passare dagli eventi.
- ❌ **NON** sovrascrivere la memoria locale senza un meccanismo di backup/conferma.
- ❌ **NON** considerare il dataset di sviluppo (29/62/5) come un "dataset canonico universale" o hardcodare le sue metriche come aspettative globali dell'applicazione.

---

## 10. Regole di Automazione Git & Release — Modello Ottimizzato a 3 Livelli (Hands-Off per l'Utente)

L'utente finale non deve eseguire comandi Git o preoccuparsi della gestione di repository, commit, tag e pipeline. L'assistente adotta e applica in piena autonomia questo flusso a 3 livelli, calibrato per massima sicurezza, zero perdita dati e rispetto delle quote GitHub Actions:

1. **Livello 1 — Salvataggio Locale a Tranche (Safety Checkpoint & Zero Perdita Dati)**:
   - Al termine di ogni singola tranche completata e approvata (es. Tranche 1/5, Tranche 2/5, ecc.), l'assistente esegue **immediatamente un `git commit` locale** (senza push remoto).
   - *Scopo*: Rete di sicurezza locale istantanea a costo zero. Tutto il lavoro svolto viene congelato stabilmente nella cronologia Git del disco locale. L'utente o l'assistente possono cambiare sessione, riprendere in un secondo momento o applicare modifiche senza mai rischiare di perdere progressi.
   - **Regola Tassativa**: È **tassativamente vietato pushare su GitHub ad ogni singola tranche**. I push continui sporcano il feed remoto, innescano build CI superflue e creano rumore inutile.

2. **Livello 2 — Sincronizzazione Cloud Aggregata a Sezione Conclusa (`git push origin main`)**:
   - Il push remoto su GitHub viene eseguito **in modo aggregato e corposo** solo al termine dell'intera sessione/task (dopo che tutte le tranche sono state chiuse e validate) oppure su richiesta esplicita dell'utente.
   - Prima del push, l'assistente esegue la validazione locale completa (`npm test`, `tsc --noEmit` e `npm run audit:privacy`).
   - Se i test e i controlli sono al 100% verdi, esegue un **unico push corposo e consolidato** (`git push origin main`).
   - *Scopo*: Il repository su GitHub riceve blocchi di lavoro completi, stabili e puliti, attivando la CI standard in modo ordinato e senza sprechi.

3. **Livello 3 — Release Desktop Ufficiale per gli Utenti (`vX.Y.Z` con push del Tag)**:
   - La Release ufficiale con compilazione dell'installer Windows e generazione degli artefatti dell'auto-updater NON viene creata per ogni minima modifica (evita l'affaticamento da aggiornamenti continui per gli utenti e preserva la quota mensile 2x dei runner Windows su GitHub Actions).
   - Viene generata **in autonomia al compimento di milestone consistenti e pronte per l'utente finale**, oppure **su richiesta esplicita dell'utente** (es. *"Prepara una nuova versione"* o *"Rilascia l'aggiornamento"*):
     1. Incremento coordinato della versione semver su tutti i file (`package.json`, `src-tauri/tauri.conf.json`, `src-tauri/Cargo.toml`, `src/services/updaterService.ts`).
     2. Validazione rigorosa locale (`test`, `tsc`, `audit:privacy`).
     3. Creazione del commit di release, generazione del tag Git (`vX.Y.Z`) e push congiunto (`git push origin main --tags`).
     4. GitHub Actions compila l'installer NSIS x64, applica la firma Minisign Ed25519 e pubblica la release con `latest.json`.
     5. Tutte le installazioni attive di PC Tracker su Windows rilevano e applicano l'aggiornamento in totale trasparenza e sicurezza dei dati.

---

## 11. Architettura di Internazionalizzazione (i18n) e Multilingua Scalabile

Il sistema multilingua di PC Tracker è progettato con rigore architetturale, zero regressioni e scalabilità trasparente per $N$ lingue senza alcuna frammentazione logica.

### 11.1 Registro Unificato come Single Source of Truth (`src/locales/registry.ts`)
1. **`LOCALE_REGISTRY`**: Mappa centralizzata dei metadati di ciascuna lingua (`code`, `nativeName`, `flag`, `bcp47`, `fallback`). È l'unica fonte di verità per le lingue supportate.
2. **Lingua Master e Fallback Internazionale**:
   - `MASTER_LOCALE = 'it'` (lingua primaria di sviluppo).
   - `INTERNATIONAL_FALLBACK_LOCALE = 'en'` (lingua di fallback internazionale per utenti con locale di sistema non supportato).
3. **Catena di Risoluzione Deterministica (`resolveFallbackChain`)**:
   - Per una lingua richiesta $L$, la catena è: $[L] \rightarrow [\text{fallback dichiarati}] \rightarrow [\text{MASTER\_LOCALE}]$, deduplicata in modo immutabile.
   - Nessuna chiave mancante causa crash o chiavi grezze finché esiste una traduzione in un antenato della catena.
4. **Zero Liste Duplicate**: `SUPPORTED_LOCALES` e `AVAILABLE_LOCALES` sono derivati per proiezione dal registro. Vietato dichiarare array hardcoded alternativi di codici lingua.

### 11.2 Regole per Aggiungere una Nuova Lingua (Scalabilità $N$ Lingue)
Aggiungere una nuova lingua (es. Francese `fr` o Tedesco `de`) richiede esclusivamente:
1. Registrare la lingua in `LOCALE_REGISTRY` (`src/locales/registry.ts`) con codice, nome nativo, flag, tag BCP-47 e catena fallback (es. `['en']`).
2. Creare il file dizionario `src/locales/xx.json`.
3. Aggiungere l'import del dizionario in `src/locales/translator.ts` in `DICTIONARIES`.
Nessun'altra modifica al codice React o alle viste è necessaria: la UI, i selettori, i formati e i test di parità recepiscono la lingua automaticamente.

### 11.3 Pluralizzazione Deterministica CLDR (`Intl.PluralRules`)
1. **Convenzione delle Chiavi**:
   - Chiave base (categoria `other`, es. `count_components`): utilizzata per la forma plurale/generale.
   - Chiave `_one` (categoria `one`, es. `count_components_one`): utilizzata per il singolare.
2. **Segnaposto Obbligatorio**: Sia la chiave base che la chiave `_one` **devono contenere il segnaposto `{count}`**.
3. **Vietate Coppie Arbitrarie**: Vietato introdurre suffissi come `_singular` / `_plural`. La selezione avviene automaticamente tramite `Intl.PluralRules(locale).select(count)`.

### 11.4 Date e Valuta Indipendenti dal Fuso Orario
1. **Date Pure (`YYYY-MM-DD`)**:
   - Le date storiche senza orario (acquisti, installazioni, scadenze garanzia) sono formattate **in UTC a partire dai componenti numerici anno/mese/giorno**.
   - Questa regola azzera il bug di "scivolamento di un giorno" (off-by-one) per gli utenti situati a fusi orari a ovest di UTC (es. Americhe).
2. **Timestamp Completi e Valute**:
   - I timestamp completi (es. data di esportazione backup, log interventi) usano il tag BCP-47 della lingua attiva (`getBcp47(currentLocale)`).
   - Le valute usano `formatCurrency(amount, locale)` con istanze `Intl.NumberFormat` memorizzate in cache per massime prestazioni.

### 11.5 Resilienza Primitivi e ErrorBoundary
1. **`ErrorBoundary` Non Bloccante**: L'ErrorBoundary di sistema intercetta crash dell'albero React prima o al di fuori del contesto `I18nProvider`. Legge la lingua dall'attributo `<html lang>` (sincronizzato dinamicamente) con fallback a `detectSystemLocale()`.
2. **`useOptionalTranslation()`**: Fornisce la funzione di traduzione anche a componenti primitivi riutilizzabili (es. `Modal`, `Toast`) quando renderizzati in test isolati senza provider avvolgente.

### 11.6 Guardia Anti-Regressione (Ratchet Guard Test)
1. **Test `hardcodedStringsRatchet.test.ts`**:
   - Scansiona deterministicamente l'albero `src/` e confronta le righe con stringhe italiane hardcoded contro la baseline congelata `hardcodedStringsBaseline.json`.
   - **Regola Tassativa**: Nessun nuovo file può introdurre stringhe hardcoded e nessun file esistente può aumentarne il conteggio.
   - La baseline funziona a "cricchetto" (ratchet): può solo ridursi man mano che il codice viene progressivamente ripulito.

### 11.7 Backlog Motori di Dominio (Localizzazione Pulita per il Futuro)
I motori di calcolo puri (`src/domain/`) contengono messaggi di diagnostica e raccomandazione (Health, Optimization, Diagnostics, Listing, PowerBudget). Per preservarne la purezza architetturale (GEMINI.md §5: zero dipendenza da stato grafico globale):
- **Pattern Raccomandato**: I motori restituiscono descrittori immutabili `{ key: TranslationKey, params?: TranslationParams }` che la UI o i componenti renderizzano tramite `t(desc.key, desc.params)`.
- **Pattern Alternativo**: Accettare un parametro trailing esplicito `locale: SupportedLocale = 'it'` come già implementato con successo in `src/domain/validators.ts`.

---

## 12. Integrazione AI & Coding Agent (Local-First & Human-in-the-Loop)

PC Tracker integra AI conversazionali (ChatGPT, Gemini, Claude) e Coding Agent (**Antigravity**, **Claude Code**, **Codex**) senza API key obbligatorie e senza compromettere la sovranità locale dei dati (`docs/ai-integration.md`):

1. **Contratto Unificato `AiChangeSet v1` (`src/types/aiIntegration.ts`, `src/domain/aiPatchEngine.ts`)**:
   - Tutte le modifiche generate da AI o Coding Agent passano per un payload JSON strutturato (`patchVersion: 1`, default `mode: 'merge'`), con chiavi simboliche `ref` per i nuovi pezzi e `componentId` esatti per l'esistente.
   - Validazione 100% deterministica con protezione anti prototype-pollution (CWE-1321), normalizzazione alias categoria, sintesi eventi upgrade (`UNINSTALL`/`INSTALL`/`SALE`) e controllo completo `validateLifecycleSequence`.
   - **Anteprima Diff & Commit Atomico (`applyAiPatchAtomic`)**: l'utente seleziona cosa confermare prima della singola transazione ACID su IndexedDB. Ricevute (`receipts`), `checkpoints` e `optimizationHistory` non vengono mai eliminati dalle patch AI.
2. **Routine Ricorrenti di Manutenzione (`AppSettings.maintenanceRoutines`)**:
   - Estensione retrocompatibile (`schemaVersion: 1`) normalizzata in `normalizeMaintenanceRoutines` e valutata deterministicamente da `evaluateMaintenanceReminders` in `src/domain/maintenanceSchedulerEngine.ts`.
3. **AI Workspace Bridge per Coding Agent (`src/domain/aiWorkspaceEngine.ts`, `src/services/aiWorkspaceService.ts`)**:
   - L'app genera in una cartella locale autorizzata `AGENTS.md`, `CLAUDE.md`, `schema/ai-changeset.schema.json` (generato in codice, zero `.json` in `public/` o `dist/`), `context/rig-state.json` (senza blob ricevute), `context/system-facts.json`, `skills/` e `inbox/`.
   - **Regola di Sicurezza Inviolabile**: nessun agente tocca i file binari WebView2 IndexedDB né esegue tool UAC/Windows (`windows_tools.rs`) in modo silenzioso; ogni proposta in `inbox/*.pctracker-patch.json` passa sempre da Anteprima & Conferma nell'app.
4. **Live Local MCP Bridge — Fase 3 (`src-tauri/src/mcp_bridge.rs`, `mcp_server.rs`, `src/domain/mcpBridgeEngine.ts`, `src/services/mcpBridgeService.ts`)**:
   - Server MCP JSON-RPC 2.0 `stdio` integrato nel binario desktop (`pc-tracker.exe --mcp-server`, zero dipendenza Node.js per l'utente finale), collegato all'istanza Tauri via Windows Named Pipe per-user (`\\.\pipe\pc-tracker-mcp-<user>`) protetta da SDDL SID utente corrente + `PIPE_REJECT_REMOTE_CLIENTS` (zero porte TCP).
   - 7 tool su 3 tier: Tier 1 read-only (`get_rig_summary`, `list_components`, `run_hardware_detection`, `get_diagnostics_snapshot`, `get_monitoring_snapshot`), Tier 2 staged write (`propose_changeset` -> apre Anteprima Diff & `applyAiPatchAtomic`), Tier 3 system (`propose_windows_action` -> accoda azione allowlisted per conferma esplicita utente, mai esecuzione UAC silenziosa). Controllabile via `AppSettings.mcpBridgeEnabled`.
5. **Mappa AI del Repository**:
   - `AGENTS.md`, `CLAUDE.md` e `.agent/skills/` guidano gli agenti di sviluppo sul codebase in piena coerenza con `GEMINI.md`.


