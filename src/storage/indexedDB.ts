import { Component, ComponentEvent, Upgrade, Checkpoint, AppSettings, ComponentReceipt, MaintenanceEntry, TuningProfile, OptimizationExecutionRecord, SupportedLocale } from '../types';
import { validateCheckpoint } from '../domain/checkpointEngine';
import { translate } from '../locales/translator';

const DB_NAME = 'pc_tracker_db';
const DB_VERSION = 6;

export const STORES = {
  COMPONENTS: 'components',
  EVENTS: 'events',
  UPGRADES: 'upgrades',
  METADATA: 'metadata',
  CHECKPOINTS: 'checkpoints',
  RECEIPTS: 'receipts',
  MAINTENANCE: 'maintenance',
  TUNING: 'tuningProfiles',
  OPTIMIZATION_HISTORY: 'optimizationHistory',
} as const;

export type StoreName = (typeof STORES)[keyof typeof STORES];

// Riferimento cache alla connessione aperta (Singleton Pattern per abbattere l'overhead I/O)
let cachedDbPromise: Promise<IDBDatabase> | null = null;

/**
 * Chiude la connessione singleton al database IndexedDB locale e resetta la cache.
 * Utile per test, pulizie e ripristini a caldo.
 */
export function closeDatabase(): void {
  if (cachedDbPromise) {
    cachedDbPromise
      .then((db) => {
        try {
          db.close();
        } catch (_) {}
      })
      .catch(() => {});
    cachedDbPromise = null;
  }
}

/**
 * Apre o restituisce la connessione singleton al database IndexedDB locale,
 * inizializzando gli Object Store se il database viene creato o la versione incrementata.
 */
export function openDatabase(locale: SupportedLocale = 'it'): Promise<IDBDatabase> {
  if (cachedDbPromise) {
    return cachedDbPromise;
  }

  cachedDbPromise = new Promise((resolve, reject) => {
    if (typeof indexedDB === 'undefined') {
      cachedDbPromise = null;
      reject(new Error(translate(locale, 'idb_err_unsupported')));
      return;
    }

    const request = indexedDB.open(DB_NAME, DB_VERSION);

    request.onupgradeneeded = (event) => {
      const db = (event.target as IDBOpenDBRequest).result;

      // Store: components
      if (!db.objectStoreNames.contains(STORES.COMPONENTS)) {
        db.createObjectStore(STORES.COMPONENTS, { keyPath: 'id' });
      }

      // Store: events (con indici per componentId e date)
      if (!db.objectStoreNames.contains(STORES.EVENTS)) {
        const eventStore = db.createObjectStore(STORES.EVENTS, { keyPath: 'id' });
        eventStore.createIndex('componentId', 'componentId', { unique: false });
        eventStore.createIndex('date', 'date', { unique: false });
      }

      // Store: upgrades
      if (!db.objectStoreNames.contains(STORES.UPGRADES)) {
        const upgradeStore = db.createObjectStore(STORES.UPGRADES, { keyPath: 'id' });
        upgradeStore.createIndex('date', 'date', { unique: false });
      }

      // Store: metadata (per impostazioni e versionamento)
      if (!db.objectStoreNames.contains(STORES.METADATA)) {
        db.createObjectStore(STORES.METADATA, { keyPath: 'key' });
      }

      // Store: checkpoints (versione 2)
      if (!db.objectStoreNames.contains(STORES.CHECKPOINTS)) {
        const checkpointStore = db.createObjectStore(STORES.CHECKPOINTS, { keyPath: 'id' });
        checkpointStore.createIndex('referenceDate', 'referenceDate', { unique: false });
      }

      // Store: receipts (versione 3 - Cassaforte Ricevute)
      if (!db.objectStoreNames.contains(STORES.RECEIPTS)) {
        const receiptStore = db.createObjectStore(STORES.RECEIPTS, { keyPath: 'id' });
        receiptStore.createIndex('componentId', 'componentId', { unique: false });
      }

      // Store: maintenance (versione 4 - Registro Manutenzione)
      if (!db.objectStoreNames.contains(STORES.MAINTENANCE)) {
        const maintStore = db.createObjectStore(STORES.MAINTENANCE, { keyPath: 'id' });
        maintStore.createIndex('date', 'date', { unique: false });
      }

      // Store: tuning (versione 4 - Tuning Journal)
      if (!db.objectStoreNames.contains(STORES.TUNING)) {
        const tuningStore = db.createObjectStore(STORES.TUNING, { keyPath: 'id' });
        tuningStore.createIndex('category', 'category', { unique: false });
        tuningStore.createIndex('date', 'date', { unique: false });
      }

      // Store: optimizationHistory (versione 5 - Registro Storico Ottimizzazioni)
      if (!db.objectStoreNames.contains(STORES.OPTIMIZATION_HISTORY)) {
        const optStore = db.createObjectStore(STORES.OPTIMIZATION_HISTORY, { keyPath: 'id' });
        optStore.createIndex('timestampStarted', 'timestampStarted', { unique: false });
        optStore.createIndex('recommendationId', 'recommendationId', { unique: false });
        optStore.createIndex('category', 'category', { unique: false });
        optStore.createIndex('outcome', 'outcome', { unique: false });
      }
    };

    request.onsuccess = () => {
      const db = request.result;

      db.onversionchange = () => {
        try {
          db.close();
        } catch (_) {}
        cachedDbPromise = null;
      };

      db.onclose = () => {
        cachedDbPromise = null;
      };

      resolve(db);
    };

    request.onerror = () => {
      cachedDbPromise = null;
      reject(request.error || new Error(translate(locale, 'idb_err_open')));
    };

    request.onblocked = () => {
      cachedDbPromise = null;
    };
  });

  return cachedDbPromise;
}

/**
 * Recupera tutti gli elementi da uno specifico Object Store.
 */
export async function getAllFromStore<T>(storeName: StoreName): Promise<T[]> {
  const db = await openDatabase();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(storeName, 'readonly');
    const store = tx.objectStore(storeName);
    const request = store.getAll();

    request.onsuccess = () => resolve(request.result as T[]);
    request.onerror = () => reject(request.error);
  });
}

/**
 * Recupera un singolo elemento per ID da uno specifico Object Store.
 */
export async function getByIdFromStore<T>(storeName: StoreName, id: string): Promise<T | undefined> {
  const db = await openDatabase();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(storeName, 'readonly');
    const store = tx.objectStore(storeName);
    const request = store.get(id);

    request.onsuccess = () => resolve(request.result as T | undefined);
    request.onerror = () => reject(request.error);
  });
}

/**
 * Salva o aggiorna un elemento in uno specifico Object Store.
 */
export async function putItem<T>(storeName: StoreName, item: T): Promise<void> {
  const db = await openDatabase();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(storeName, 'readwrite');
    const store = tx.objectStore(storeName);
    const request = store.put(item);

    request.onsuccess = () => resolve();
    request.onerror = () => reject(request.error);
  });
}

/**
 * Inserisce o aggiorna una lista di elementi in una singola transazione atomica.
 */
export async function putItems<T>(storeName: StoreName, items: T[]): Promise<void> {
  if (items.length === 0) return;
  const db = await openDatabase();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(storeName, 'readwrite');
    const store = tx.objectStore(storeName);

    for (const item of items) {
      store.put(item);
    }

    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
}

/**
 * Elimina un elemento per ID da uno specifico Object Store.
 */
export async function deleteItemFromStore(storeName: StoreName, id: string): Promise<void> {
  const db = await openDatabase();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(storeName, 'readwrite');
    const store = tx.objectStore(storeName);
    const request = store.delete(id);

    request.onsuccess = () => resolve();
    request.onerror = () => reject(request.error);
  });
}

/**
 * Svuota completamente uno specifico Object Store.
 */
export async function clearStore(storeName: StoreName): Promise<void> {
  const db = await openDatabase();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(storeName, 'readwrite');
    const store = tx.objectStore(storeName);
    const request = store.clear();

    request.onsuccess = () => resolve();
    request.onerror = () => reject(request.error);
  });
}

/**
 * Elimina un componente, tutti i suoi eventi correlati e tutti gli Upgrade
 * in cui il componente compare come oldComponentId o newComponentId,
 * in una singola transazione atomica multi-store.
 * Garanzia: se il browser crasha a metà, nessuna modifica viene applicata (rollback atomico IDB).
 */
export async function deleteComponentCascade(componentId: string): Promise<void> {
  const db = await openDatabase();
  return new Promise((resolve, reject) => {
    const storeNames: StoreName[] = [STORES.COMPONENTS, STORES.EVENTS, STORES.UPGRADES];
    const hasReceiptsStore = db.objectStoreNames.contains(STORES.RECEIPTS);
    if (hasReceiptsStore) {
      storeNames.push(STORES.RECEIPTS);
    }
    const tx = db.transaction(storeNames, 'readwrite');
    const componentStore = tx.objectStore(STORES.COMPONENTS);
    const eventStore = tx.objectStore(STORES.EVENTS);
    const upgradeStore = tx.objectStore(STORES.UPGRADES);

    // Elimina il componente
    componentStore.delete(componentId);

    // Elimina a cascata tutte le ricevute associate
    if (hasReceiptsStore) {
      const receiptStore = tx.objectStore(STORES.RECEIPTS);
      const receiptIndex = receiptStore.index('componentId');
      const receiptCursorRequest = receiptIndex.openCursor(IDBKeyRange.only(componentId));
      receiptCursorRequest.onsuccess = () => {
        const cursor = receiptCursorRequest.result;
        if (cursor) {
          cursor.delete();
          cursor.continue();
        }
      };
    }

    // Elimina a cascata tutti gli eventi associati tramite indice 'componentId'
    const eventIndex = eventStore.index('componentId');
    const eventCursorRequest = eventIndex.openCursor(IDBKeyRange.only(componentId));

    eventCursorRequest.onsuccess = () => {
      const cursor = eventCursorRequest.result;
      if (cursor) {
        cursor.delete();
        cursor.continue();
      }
    };

    // Elimina a cascata tutti gli Upgrade dove il componente compare come oldComponentId o newComponentId.
    // Lo store upgrades non ha indici su questi campi, quindi usiamo un full-store cursor scan.
    const upgradeCursorRequest = upgradeStore.openCursor();

    upgradeCursorRequest.onsuccess = () => {
      const cursor = upgradeCursorRequest.result;
      if (cursor) {
        const upgrade = cursor.value as Upgrade;
        if (upgrade.oldComponentId === componentId || upgrade.newComponentId === componentId) {
          cursor.delete();
        }
        cursor.continue();
      }
    };

    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
}

export interface SaveUpgradeAtomicParams {
  newComponent?: Component;
  eventsToSave: ComponentEvent[];
  upgrade: Upgrade;
}

/**
 * Esegue il salvataggio atomico di un intero upgrade hardware su IndexedDB.
 * Utilizza una singola transazione readwrite multi-store su [COMPONENTS, EVENTS, UPGRADES].
 * Garanzia ACID: se un qualsiasi step fallisce o genera eccezione, IndexedDB esegue
 * il rollback completo: nessun componente orfano, nessun evento parziale, nessun upgrade residuo.
 */
export async function saveUpgradeAtomic(
  params: SaveUpgradeAtomicParams,
  locale: SupportedLocale = 'it'
): Promise<void> {
  const db = await openDatabase(locale);
  return new Promise((resolve, reject) => {
    const tx = db.transaction([STORES.COMPONENTS, STORES.EVENTS, STORES.UPGRADES], 'readwrite');
    const compStore = tx.objectStore(STORES.COMPONENTS);
    const eventStore = tx.objectStore(STORES.EVENTS);
    const upgradeStore = tx.objectStore(STORES.UPGRADES);

    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
    tx.onabort = () => reject(new Error(translate(locale, 'idb_err_abort_upgrade')));

    try {
      if (params.newComponent) {
        compStore.put(params.newComponent);
      }
      for (const ev of params.eventsToSave) {
        eventStore.put(ev);
      }
      upgradeStore.put(params.upgrade);
    } catch (err) {
      tx.abort();
      reject(err);
    }
  });
}

/**
 * Salva una lista di eventi in una singola transazione atomica sullo store EVENTS.
 * Se un qualsiasi put fallisce, IndexedDB esegue il rollback automatico e nessun evento viene persistito.
 * Usato da replaceComponent per garantire che UNINSTALL + INSTALL siano sempre entrambi presenti o assenti.
 */
export async function saveEventsAtomic(
  events: ComponentEvent[],
  locale: SupportedLocale = 'it'
): Promise<void> {
  if (events.length === 0) return;
  const db = await openDatabase(locale);
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORES.EVENTS, 'readwrite');
    const store = tx.objectStore(STORES.EVENTS);

    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
    tx.onabort = () => reject(new Error(translate(locale, 'idb_err_abort_events')));

    try {
      for (const ev of events) {
        store.put(ev);
      }
    } catch (err) {
      tx.abort();
      reject(err);
    }
  });
}

export interface ReplaceAllDataAtomicParams {
  components: Component[];
  events: ComponentEvent[];
  upgrades: Upgrade[];
  metadataItems: { key: string; value: unknown }[];
  checkpoints?: Checkpoint[];
  receipts?: ComponentReceipt[];
  maintenance?: MaintenanceEntry[];
  tuningProfiles?: TuningProfile[];
  optimizationHistory?: OptimizationExecutionRecord[];
}

/**
 * Esegue la sostituzione atomica di tutti i dati del database in una singola transazione IDB multi-store.
 * Coinvolge: COMPONENTS, EVENTS, UPGRADES, METADATA, CHECKPOINTS, RECEIPTS, MAINTENANCE, TUNING, OPTIMIZATION_HISTORY.
 * Se una qualsiasi scrittura o operazione fallisce, IndexedDB esegue il rollback automatico:
 * nessun dato nuovo viene persistito e il database precedente rimane intatto.
 */
export async function replaceAllDataAtomic(
  params: ReplaceAllDataAtomicParams,
  locale: SupportedLocale = 'it'
): Promise<void> {
  const db = await openDatabase(locale);
  return new Promise((resolve, reject) => {
    const storeNames: StoreName[] = [
      STORES.COMPONENTS,
      STORES.EVENTS,
      STORES.UPGRADES,
      STORES.METADATA,
      STORES.CHECKPOINTS,
    ];
    const hasReceiptsStore = db.objectStoreNames.contains(STORES.RECEIPTS);
    if (hasReceiptsStore) {
      storeNames.push(STORES.RECEIPTS);
    }
    const hasMaintenanceStore = db.objectStoreNames.contains(STORES.MAINTENANCE);
    if (hasMaintenanceStore) {
      storeNames.push(STORES.MAINTENANCE);
    }
    const hasTuningStore = db.objectStoreNames.contains(STORES.TUNING);
    if (hasTuningStore) {
      storeNames.push(STORES.TUNING);
    }
    const hasOptHistoryStore = db.objectStoreNames.contains(STORES.OPTIMIZATION_HISTORY);
    if (hasOptHistoryStore) {
      storeNames.push(STORES.OPTIMIZATION_HISTORY);
    }

    const tx = db.transaction(storeNames, 'readwrite');
    const compStore = tx.objectStore(STORES.COMPONENTS);
    const eventStore = tx.objectStore(STORES.EVENTS);
    const upgradeStore = tx.objectStore(STORES.UPGRADES);
    const metaStore = tx.objectStore(STORES.METADATA);
    const checkpointStore = tx.objectStore(STORES.CHECKPOINTS);

    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
    tx.onabort = () => reject(new Error(translate(locale, 'idb_err_abort_import')));

    try {
      compStore.clear();
      eventStore.clear();
      upgradeStore.clear();
      metaStore.clear();
      checkpointStore.clear();

      if (hasReceiptsStore) {
        const receiptStore = tx.objectStore(STORES.RECEIPTS);
        receiptStore.clear();
        if (params.receipts && params.receipts.length > 0) {
          for (const r of params.receipts) {
            receiptStore.put(r);
          }
        }
      }

      if (hasMaintenanceStore) {
        const maintStore = tx.objectStore(STORES.MAINTENANCE);
        maintStore.clear();
        if (params.maintenance && params.maintenance.length > 0) {
          for (const m of params.maintenance) {
            maintStore.put(m);
          }
        }
      }

      if (hasTuningStore) {
        const tuningStore = tx.objectStore(STORES.TUNING);
        tuningStore.clear();
        if (params.tuningProfiles && params.tuningProfiles.length > 0) {
          for (const t of params.tuningProfiles) {
            tuningStore.put(t);
          }
        }
      }

      if (hasOptHistoryStore) {
        const optStore = tx.objectStore(STORES.OPTIMIZATION_HISTORY);
        optStore.clear();
        if (params.optimizationHistory && params.optimizationHistory.length > 0) {
          for (const o of params.optimizationHistory) {
            optStore.put(o);
          }
        }
      }

      for (const comp of params.components) {
        compStore.put(comp);
      }
      for (const ev of params.events) {
        eventStore.put(ev);
      }
      for (const up of params.upgrades) {
        upgradeStore.put(up);
      }
      for (const meta of params.metadataItems) {
        metaStore.put(meta);
      }
      if (params.checkpoints && params.checkpoints.length > 0) {
        for (const cp of params.checkpoints) {
          checkpointStore.put(cp);
        }
      }
    } catch (err) {
      tx.abort();
      reject(err);
    }
  });
}

/**
 * Svuota in modo atomico tutti gli Object Store e imposta il flag 'initialized' a true.
 * Se la transazione fallisce, il database precedente rimane integro (rollback IDB).
 */
export async function resetDatabaseAtomic(locale: SupportedLocale = 'it'): Promise<void> {
  const db = await openDatabase(locale);
  return new Promise((resolve, reject) => {
    const storeNames: StoreName[] = [
      STORES.COMPONENTS,
      STORES.EVENTS,
      STORES.UPGRADES,
      STORES.METADATA,
      STORES.CHECKPOINTS,
    ];
    const hasReceiptsStore = db.objectStoreNames.contains(STORES.RECEIPTS);
    if (hasReceiptsStore) {
      storeNames.push(STORES.RECEIPTS);
    }
    const hasMaintenanceStore = db.objectStoreNames.contains(STORES.MAINTENANCE);
    if (hasMaintenanceStore) {
      storeNames.push(STORES.MAINTENANCE);
    }
    const hasTuningStore = db.objectStoreNames.contains(STORES.TUNING);
    if (hasTuningStore) {
      storeNames.push(STORES.TUNING);
    }

    const tx = db.transaction(storeNames, 'readwrite');
    const compStore = tx.objectStore(STORES.COMPONENTS);
    const eventStore = tx.objectStore(STORES.EVENTS);
    const upgradeStore = tx.objectStore(STORES.UPGRADES);
    const metaStore = tx.objectStore(STORES.METADATA);
    const checkpointStore = tx.objectStore(STORES.CHECKPOINTS);

    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
    tx.onabort = () => reject(new Error(translate(locale, 'idb_err_abort_reset')));

    try {
      compStore.clear();
      eventStore.clear();
      upgradeStore.clear();
      metaStore.clear();
      checkpointStore.clear();

      if (hasReceiptsStore) {
        tx.objectStore(STORES.RECEIPTS).clear();
      }
      if (hasMaintenanceStore) {
        tx.objectStore(STORES.MAINTENANCE).clear();
      }
      if (hasTuningStore) {
        tx.objectStore(STORES.TUNING).clear();
      }

      metaStore.put({ key: 'initialized', value: true });
    } catch (err) {
      tx.abort();
      reject(err);
    }
  });
}

/**
 * Recupera tutti i Checkpoint memorizzati in IndexedDB.
 */
export async function getAllCheckpoints(): Promise<Checkpoint[]> {
  return getAllFromStore<Checkpoint>(STORES.CHECKPOINTS);
}

/**
 * Recupera un singolo Checkpoint per ID da IndexedDB.
 */
export async function getCheckpointById(id: string): Promise<Checkpoint | undefined> {
  return getByIdFromStore<Checkpoint>(STORES.CHECKPOINTS, id);
}

/**
 * Salva un Checkpoint su IndexedDB in una transazione atomica.
 * Valida la struttura formale tramite checkpointEngine prima di procedere alla scrittura.
 */
export async function saveCheckpointAtomic(
  checkpoint: Checkpoint,
  locale: SupportedLocale = 'it'
): Promise<void> {
  const validation = validateCheckpoint(checkpoint, locale);
  if (!validation.isValid) {
    const errorDetails = Object.values(validation.errors).join('; ');
    throw new Error(translate(locale, 'idb_err_save_checkpoint', { details: errorDetails }));
  }
  await putItem(STORES.CHECKPOINTS, checkpoint);
}

/**
 * Elimina un Checkpoint per ID da IndexedDB.
 * Non tocca in alcun modo Components, Events, Upgrades o Settings.
 */
export async function deleteCheckpointAtomic(id: string): Promise<void> {
  await deleteItemFromStore(STORES.CHECKPOINTS, id);
}

export interface SaveComponentWithEventsAtomicParams {
  component: Component;
  events?: ComponentEvent[];
}

/**
 * Salva un componente e i suoi eventi correlati (es. PURCHASE iniziale) in una singola transazione IDB multi-store.
 * Garantisce che componente ed evento siano persistiti insieme in modo atomico o entrambi assenti in caso di errore.
 */
export async function saveComponentWithEventsAtomic(
  params: SaveComponentWithEventsAtomicParams,
  locale: SupportedLocale = 'it'
): Promise<void> {
  const db = await openDatabase(locale);
  return new Promise((resolve, reject) => {
    const tx = db.transaction([STORES.COMPONENTS, STORES.EVENTS], 'readwrite');
    const compStore = tx.objectStore(STORES.COMPONENTS);
    const eventStore = tx.objectStore(STORES.EVENTS);

    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
    tx.onabort = () => reject(new Error(translate(locale, 'idb_err_abort_comp_events')));

    try {
      compStore.put(params.component);
      if (params.events && params.events.length > 0) {
        for (const ev of params.events) {
          eventStore.put(ev);
        }
      }
    } catch (err) {
      tx.abort();
      reject(err);
    }
  });
}

export interface BatchComponentWithEventsItem {
  component: Component;
  events: ComponentEvent[];
}

/**
 * Salva in una singola transazione atomica ACID multipli componenti con i rispettivi eventi
 * e opzionalmente aggiorna le impostazioni dell'applicazione (es. durante Quick Setup).
 */
export async function saveBatchComponentsWithEventsAtomic(
  items: BatchComponentWithEventsItem[],
  settingsToUpdate?: AppSettings,
  locale: SupportedLocale = 'it'
): Promise<void> {
  const db = await openDatabase(locale);
  return new Promise((resolve, reject) => {
    const storeNames = settingsToUpdate
      ? [STORES.COMPONENTS, STORES.EVENTS, STORES.METADATA]
      : [STORES.COMPONENTS, STORES.EVENTS];
    const tx = db.transaction(storeNames, 'readwrite');
    const compStore = tx.objectStore(STORES.COMPONENTS);
    const eventStore = tx.objectStore(STORES.EVENTS);

    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
    tx.onabort = () => reject(new Error(translate(locale, 'idb_err_abort_batch')));

    try {
      if (settingsToUpdate) {
        const metaStore = tx.objectStore(STORES.METADATA);
        metaStore.put({ key: 'settings', value: settingsToUpdate });
      }
      for (const item of items) {
        compStore.put(item.component);
        for (const ev of item.events) {
          eventStore.put(ev);
        }
      }
    } catch (err) {
      tx.abort();
      reject(err);
    }
  });
}

/**
 * Recupera tutte le ricevute memorizzate in IndexedDB.
 */
export async function getAllReceipts(): Promise<ComponentReceipt[]> {
  const db = await openDatabase();
  if (!db.objectStoreNames.contains(STORES.RECEIPTS)) return [];
  return getAllFromStore<ComponentReceipt>(STORES.RECEIPTS);
}

/**
 * Recupera tutte le ricevute associate a uno specifico componente tramite indice 'componentId'.
 */
export async function getReceiptsByComponentId(componentId: string): Promise<ComponentReceipt[]> {
  const db = await openDatabase();
  if (!db.objectStoreNames.contains(STORES.RECEIPTS)) return [];
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORES.RECEIPTS, 'readonly');
    const store = tx.objectStore(STORES.RECEIPTS);
    const index = store.index('componentId');
    const request = index.getAll(IDBKeyRange.only(componentId));

    request.onsuccess = () => resolve(request.result as ComponentReceipt[]);
    request.onerror = () => reject(request.error);
  });
}

/**
 * Recupera una singola ricevuta per ID da IndexedDB.
 */
export async function getReceiptById(id: string): Promise<ComponentReceipt | undefined> {
  const db = await openDatabase();
  if (!db.objectStoreNames.contains(STORES.RECEIPTS)) return undefined;
  return getByIdFromStore<ComponentReceipt>(STORES.RECEIPTS, id);
}

/**
 * Salva o aggiorna una ricevuta su IndexedDB in una transazione atomica.
 */
export async function saveReceiptAtomic(receipt: ComponentReceipt): Promise<void> {
  await putItem(STORES.RECEIPTS, receipt);
}

/**
 * Elimina una ricevuta per ID da IndexedDB.
 */
export async function deleteReceiptAtomic(id: string): Promise<void> {
  await deleteItemFromStore(STORES.RECEIPTS, id);
}

/**
 * Elimina tutte le ricevute collegate a un componente.
 */
export async function deleteReceiptsByComponentId(componentId: string): Promise<void> {
  const db = await openDatabase();
  if (!db.objectStoreNames.contains(STORES.RECEIPTS)) return;
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORES.RECEIPTS, 'readwrite');
    const store = tx.objectStore(STORES.RECEIPTS);
    const index = store.index('componentId');
    const request = index.openCursor(IDBKeyRange.only(componentId));

    request.onsuccess = () => {
      const cursor = request.result;
      if (cursor) {
        cursor.delete();
        cursor.continue();
      }
    };

    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
}

/**
 * Recupera tutte le voci del registro di manutenzione memorizzate in IndexedDB.
 */
export async function getAllMaintenanceEntries(): Promise<MaintenanceEntry[]> {
  const db = await openDatabase();
  if (!db.objectStoreNames.contains(STORES.MAINTENANCE)) return [];
  return getAllFromStore<MaintenanceEntry>(STORES.MAINTENANCE);
}

/**
 * Recupera una singola voce del registro manutenzione per ID.
 */
export async function getMaintenanceEntryById(id: string): Promise<MaintenanceEntry | undefined> {
  const db = await openDatabase();
  if (!db.objectStoreNames.contains(STORES.MAINTENANCE)) return undefined;
  return getByIdFromStore<MaintenanceEntry>(STORES.MAINTENANCE, id);
}

/**
 * Salva o aggiorna una voce di manutenzione su IndexedDB.
 */
export async function saveMaintenanceEntryAtomic(entry: MaintenanceEntry): Promise<void> {
  await putItem(STORES.MAINTENANCE, entry);
}

/**
 * Elimina una voce di manutenzione per ID da IndexedDB.
 */
export async function deleteMaintenanceEntryAtomic(id: string): Promise<void> {
  await deleteItemFromStore(STORES.MAINTENANCE, id);
}

/**
 * Recupera tutti i profili di tuning memorizzati in IndexedDB.
 */
export async function getAllTuningProfiles(): Promise<TuningProfile[]> {
  const db = await openDatabase();
  if (!db.objectStoreNames.contains(STORES.TUNING)) return [];
  return getAllFromStore<TuningProfile>(STORES.TUNING);
}

/**
 * Recupera un singolo profilo di tuning per ID da IndexedDB.
 */
export async function getTuningProfileById(id: string): Promise<TuningProfile | undefined> {
  const db = await openDatabase();
  if (!db.objectStoreNames.contains(STORES.TUNING)) return undefined;
  return getByIdFromStore<TuningProfile>(STORES.TUNING, id);
}

/**
 * Salva o aggiorna un profilo di tuning su IndexedDB.
 */
export async function saveTuningProfileAtomic(profile: TuningProfile): Promise<void> {
  await putItem(STORES.TUNING, profile);
}

/**
 * Elimina un profilo di tuning per ID da IndexedDB.
 */
export async function deleteTuningProfileAtomic(id: string): Promise<void> {
  await deleteItemFromStore(STORES.TUNING, id);
}

/**
 * Recupera tutti i record dello storico ottimizzazioni memorizzati in IndexedDB.
 */
export async function getAllOptimizationRecords(): Promise<OptimizationExecutionRecord[]> {
  const db = await openDatabase();
  if (!db.objectStoreNames.contains(STORES.OPTIMIZATION_HISTORY)) return [];
  return getAllFromStore<OptimizationExecutionRecord>(STORES.OPTIMIZATION_HISTORY);
}

/**
 * Recupera un singolo record dello storico ottimizzazioni per ID.
 */
export async function getOptimizationRecordById(id: string): Promise<OptimizationExecutionRecord | undefined> {
  const db = await openDatabase();
  if (!db.objectStoreNames.contains(STORES.OPTIMIZATION_HISTORY)) return undefined;
  return getByIdFromStore<OptimizationExecutionRecord>(STORES.OPTIMIZATION_HISTORY, id);
}

/**
 * Salva o aggiorna un record dello storico ottimizzazioni su IndexedDB.
 */
export async function saveOptimizationRecordAtomic(record: OptimizationExecutionRecord): Promise<void> {
  const db = await openDatabase();
  if (!db.objectStoreNames.contains(STORES.OPTIMIZATION_HISTORY)) {
    console.warn(`[IndexedDB] Store ${STORES.OPTIMIZATION_HISTORY} non presente.`);
    return;
  }
  await putItem(STORES.OPTIMIZATION_HISTORY, record);
}

/**
 * Elimina un record dello storico ottimizzazioni per ID da IndexedDB.
 */
export async function deleteOptimizationRecordAtomic(id: string): Promise<void> {
  const db = await openDatabase();
  if (!db.objectStoreNames.contains(STORES.OPTIMIZATION_HISTORY)) return;
  await deleteItemFromStore(STORES.OPTIMIZATION_HISTORY, id);
}

/**
 * Elimina tutti i record dello storico ottimizzazioni da IndexedDB.
 */
export async function clearOptimizationHistoryAtomic(): Promise<void> {
  const db = await openDatabase();
  if (!db.objectStoreNames.contains(STORES.OPTIMIZATION_HISTORY)) return;
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORES.OPTIMIZATION_HISTORY, 'readwrite');
    const store = tx.objectStore(STORES.OPTIMIZATION_HISTORY);
    const req = store.clear();
    req.onsuccess = () => resolve();
    req.onerror = () => reject(req.error);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
}

export interface ApplyAiPatchAtomicParams {
  mode: 'merge' | 'replace_rig_data';
  componentsToPut: Component[];
  eventsToPut: ComponentEvent[];
  upgradesToPut: Upgrade[];
  maintenanceToPut: MaintenanceEntry[];
  tuningProfilesToPut: TuningProfile[];
  settingsToSave?: AppSettings;
}

/**
 * Applies a validated AI ChangeSet in a single multi-store ACID IndexedDB transaction.
 * - In 'merge' mode: upserts only affected records without clearing any store.
 * - In 'replace_rig_data' mode: replaces components, events and upgrades while strictly
 *   preserving RECEIPTS, CHECKPOINTS and OPTIMIZATION_HISTORY.
 */
export async function applyAiPatchAtomic(
  params: ApplyAiPatchAtomicParams,
  locale: SupportedLocale = 'it'
): Promise<void> {
  const db = await openDatabase(locale);
  return new Promise((resolve, reject) => {
    const storeNames: StoreName[] = [
      STORES.COMPONENTS,
      STORES.EVENTS,
      STORES.UPGRADES,
      STORES.METADATA,
    ];
    const hasMaintenanceStore = db.objectStoreNames.contains(STORES.MAINTENANCE);
    if (hasMaintenanceStore) storeNames.push(STORES.MAINTENANCE);
    const hasTuningStore = db.objectStoreNames.contains(STORES.TUNING);
    if (hasTuningStore) storeNames.push(STORES.TUNING);

    const tx = db.transaction(storeNames, 'readwrite');
    const compStore = tx.objectStore(STORES.COMPONENTS);
    const eventStore = tx.objectStore(STORES.EVENTS);
    const upgradeStore = tx.objectStore(STORES.UPGRADES);
    const metaStore = tx.objectStore(STORES.METADATA);

    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
    tx.onabort = () => reject(new Error(translate(locale, 'idb_err_abort_ai_patch')));

    try {
      if (params.mode === 'replace_rig_data') {
        compStore.clear();
        eventStore.clear();
        upgradeStore.clear();
      }

      for (const comp of params.componentsToPut) {
        compStore.put(comp);
      }
      for (const ev of params.eventsToPut) {
        eventStore.put(ev);
      }
      for (const up of params.upgradesToPut) {
        upgradeStore.put(up);
      }

      if (hasMaintenanceStore && params.maintenanceToPut.length > 0) {
        const maintStore = tx.objectStore(STORES.MAINTENANCE);
        for (const m of params.maintenanceToPut) {
          maintStore.put(m);
        }
      }

      if (hasTuningStore && params.tuningProfilesToPut.length > 0) {
        const tuningStore = tx.objectStore(STORES.TUNING);
        for (const tp of params.tuningProfilesToPut) {
          tuningStore.put(tp);
        }
      }

      if (params.settingsToSave) {
        metaStore.put({ key: 'settings', value: params.settingsToSave });
      }
      metaStore.put({ key: 'initialized', value: true });
    } catch (err) {
      tx.abort();
      reject(err);
    }
  });
}

