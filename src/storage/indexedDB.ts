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
      reject(new Error(translate(locale, 'idb_err_blocked')));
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

    request.onerror = () => reject(request.error);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
    tx.onabort = () => reject(tx.error || new Error('IndexedDB transaction aborted'));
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
    tx.onabort = () => reject(tx.error || new Error('IndexedDB transaction aborted'));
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

    request.onerror = () => reject(request.error);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
    tx.onabort = () => reject(tx.error || new Error('IndexedDB transaction aborted'));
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

    request.onerror = () => reject(request.error);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
    tx.onabort = () => reject(tx.error || new Error('IndexedDB transaction aborted'));
  });
}

/**
 * Reads all object stores inside a single consistent readonly transaction (ST-MED-1).
 */
export interface FullDatabaseSnapshot {
  components: Component[];
  events: ComponentEvent[];
  upgrades: Upgrade[];
  checkpoints: Checkpoint[];
  metadata: Array<{ key: string; value: unknown }>;
  receipts: ComponentReceipt[];
  maintenance: MaintenanceEntry[];
  tuningProfiles: TuningProfile[];
  optimizationHistory: OptimizationExecutionRecord[];
}

export async function readAllStoresSnapshot(): Promise<FullDatabaseSnapshot> {
  const db = await openDatabase();
  const hasReceipts = db.objectStoreNames.contains(STORES.RECEIPTS);
  const hasMaint = db.objectStoreNames.contains(STORES.MAINTENANCE);
  const hasTuning = db.objectStoreNames.contains(STORES.TUNING);
  const hasOpt = db.objectStoreNames.contains(STORES.OPTIMIZATION_HISTORY);

  const storeNames: StoreName[] = [
    STORES.COMPONENTS,
    STORES.EVENTS,
    STORES.UPGRADES,
    STORES.CHECKPOINTS,
    STORES.METADATA,
  ];
  if (hasReceipts) storeNames.push(STORES.RECEIPTS);
  if (hasMaint) storeNames.push(STORES.MAINTENANCE);
  if (hasTuning) storeNames.push(STORES.TUNING);
  if (hasOpt) storeNames.push(STORES.OPTIMIZATION_HISTORY);

  return new Promise((resolve, reject) => {
    const tx = db.transaction(storeNames, 'readonly');
    const snap: FullDatabaseSnapshot = {
      components: [],
      events: [],
      upgrades: [],
      checkpoints: [],
      metadata: [],
      receipts: [],
      maintenance: [],
      tuningProfiles: [],
      optimizationHistory: [],
    };

    const compReq = tx.objectStore(STORES.COMPONENTS).getAll();
    compReq.onsuccess = () => { snap.components = (compReq.result as Component[]) || []; };
    const evReq = tx.objectStore(STORES.EVENTS).getAll();
    evReq.onsuccess = () => { snap.events = (evReq.result as ComponentEvent[]) || []; };
    const upReq = tx.objectStore(STORES.UPGRADES).getAll();
    upReq.onsuccess = () => { snap.upgrades = (upReq.result as Upgrade[]) || []; };
    const cpReq = tx.objectStore(STORES.CHECKPOINTS).getAll();
    cpReq.onsuccess = () => { snap.checkpoints = (cpReq.result as Checkpoint[]) || []; };
    const metaReq = tx.objectStore(STORES.METADATA).getAll();
    metaReq.onsuccess = () => { snap.metadata = (metaReq.result as Array<{ key: string; value: unknown }>) || []; };

    if (hasReceipts) {
      const rReq = tx.objectStore(STORES.RECEIPTS).getAll();
      rReq.onsuccess = () => { snap.receipts = (rReq.result as ComponentReceipt[]) || []; };
    }
    if (hasMaint) {
      const mReq = tx.objectStore(STORES.MAINTENANCE).getAll();
      mReq.onsuccess = () => { snap.maintenance = (mReq.result as MaintenanceEntry[]) || []; };
    }
    if (hasTuning) {
      const tReq = tx.objectStore(STORES.TUNING).getAll();
      tReq.onsuccess = () => { snap.tuningProfiles = (tReq.result as TuningProfile[]) || []; };
    }
    if (hasOpt) {
      const oReq = tx.objectStore(STORES.OPTIMIZATION_HISTORY).getAll();
      oReq.onsuccess = () => { snap.optimizationHistory = (oReq.result as OptimizationExecutionRecord[]) || []; };
    }

    tx.oncomplete = () => resolve(snap);
    tx.onerror = () => reject(tx.error);
    tx.onabort = () => reject(tx.error || new Error('IndexedDB readonly snapshot aborted'));
  });
}

/**
 * Atomically checks component existence and saves an event inside a single readwrite transaction (ST-MED-1).
 */
export async function saveEventAtomic(
  event: ComponentEvent,
  locale: SupportedLocale = 'it'
): Promise<void> {
  const db = await openDatabase(locale);
  return new Promise((resolve, reject) => {
    const tx = db.transaction([STORES.COMPONENTS, STORES.EVENTS], 'readwrite');
    const compStore = tx.objectStore(STORES.COMPONENTS);
    const eventStore = tx.objectStore(STORES.EVENTS);
    let refMissing = false;

    const checkReq = compStore.get(event.componentId);
    checkReq.onsuccess = () => {
      if (!checkReq.result) {
        refMissing = true;
        tx.abort();
        return;
      }
      eventStore.put(event);
    };
    checkReq.onerror = () => {
      tx.abort();
    };

    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
    tx.onabort = () => {
      if (refMissing) {
        reject(new Error(translate(locale, 'storage_err_ref_integrity_comp', { id: event.componentId })));
      } else {
        reject(tx.error || new Error('IndexedDB saveEvent transaction aborted'));
      }
    };
  });
}

/**
 * Atomically deletes a single event and clears weak references in CHECKPOINTS and RECEIPTS (ST-CRIT-2).
 */
export async function deleteEventCascade(eventId: string): Promise<void> {
  const db = await openDatabase();
  const hasCheckpoints = db.objectStoreNames.contains(STORES.CHECKPOINTS);
  const hasReceipts = db.objectStoreNames.contains(STORES.RECEIPTS);
  const storeNames: StoreName[] = [STORES.EVENTS];
  if (hasCheckpoints) storeNames.push(STORES.CHECKPOINTS);
  if (hasReceipts) storeNames.push(STORES.RECEIPTS);

  return new Promise((resolve, reject) => {
    const tx = db.transaction(storeNames, 'readwrite');
    tx.objectStore(STORES.EVENTS).delete(eventId);

    if (hasCheckpoints) {
      const cpReq = tx.objectStore(STORES.CHECKPOINTS).openCursor();
      cpReq.onsuccess = () => {
        const cursor = cpReq.result;
        if (cursor) {
          const cp = cursor.value as Checkpoint;
          if (cp.anchorEventId === eventId) {
            cursor.update({ ...cp, anchorEventId: null });
          }
          cursor.continue();
        }
      };
    }

    if (hasReceipts) {
      const rReq = tx.objectStore(STORES.RECEIPTS).openCursor();
      rReq.onsuccess = () => {
        const cursor = rReq.result;
        if (cursor) {
          const rec = cursor.value as ComponentReceipt;
          if (rec.eventId === eventId) {
            const updated = { ...rec };
            delete updated.eventId;
            cursor.update(updated);
          }
          cursor.continue();
        }
      };
    }

    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
    tx.onabort = () => reject(tx.error || new Error('IndexedDB deleteEventCascade aborted'));
  });
}

/**
 * Elimina un componente, tutti i suoi eventi/upgrade/ricevute collegati e ripulisce
 * i riferimenti deboli in CHECKPOINTS (senza toccare snapshot congelati), MAINTENANCE,
 * TUNING e settings.maintenanceRoutines in un'unica transazione atomica multi-store.
 */
export async function deleteComponentCascade(componentId: string): Promise<void> {
  const db = await openDatabase();
  return new Promise((resolve, reject) => {
    const hasReceiptsStore = db.objectStoreNames.contains(STORES.RECEIPTS);
    const hasCheckpointsStore = db.objectStoreNames.contains(STORES.CHECKPOINTS);
    const hasMaintenanceStore = db.objectStoreNames.contains(STORES.MAINTENANCE);
    const hasTuningStore = db.objectStoreNames.contains(STORES.TUNING);
    const hasMetadataStore = db.objectStoreNames.contains(STORES.METADATA);

    const storeNames: StoreName[] = [STORES.COMPONENTS, STORES.EVENTS, STORES.UPGRADES];
    if (hasReceiptsStore) storeNames.push(STORES.RECEIPTS);
    if (hasCheckpointsStore) storeNames.push(STORES.CHECKPOINTS);
    if (hasMaintenanceStore) storeNames.push(STORES.MAINTENANCE);
    if (hasTuningStore) storeNames.push(STORES.TUNING);
    if (hasMetadataStore) storeNames.push(STORES.METADATA);

    const tx = db.transaction(storeNames, 'readwrite');
    const componentStore = tx.objectStore(STORES.COMPONENTS);
    const eventStore = tx.objectStore(STORES.EVENTS);
    const upgradeStore = tx.objectStore(STORES.UPGRADES);

    componentStore.delete(componentId);

    const deletedEventIds = new Set<string>();
    const deletedUpgradeIds = new Set<string>();
    let pendingScans = 2;

    const cleanCheckpointsAfterScans = () => {
      pendingScans--;
      if (pendingScans > 0 || !hasCheckpointsStore) return;
      if (deletedEventIds.size === 0 && deletedUpgradeIds.size === 0) return;

      const cpReq = tx.objectStore(STORES.CHECKPOINTS).openCursor();
      cpReq.onsuccess = () => {
        const cursor = cpReq.result;
        if (cursor) {
          const cp = cursor.value as Checkpoint;
          let changed = false;
          const nextCp: Checkpoint = { ...cp };
          if (nextCp.anchorEventId && deletedEventIds.has(nextCp.anchorEventId)) {
            nextCp.anchorEventId = null;
            changed = true;
          }
          if (nextCp.relatedUpgradeId && deletedUpgradeIds.has(nextCp.relatedUpgradeId)) {
            nextCp.relatedUpgradeId = null;
            changed = true;
          }
          if (changed) {
            cursor.update(nextCp);
          }
          cursor.continue();
        }
      };
    };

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

    const eventIndex = eventStore.index('componentId');
    const eventCursorRequest = eventIndex.openCursor(IDBKeyRange.only(componentId));
    eventCursorRequest.onsuccess = () => {
      const cursor = eventCursorRequest.result;
      if (cursor) {
        const ev = cursor.value as ComponentEvent;
        deletedEventIds.add(ev.id);
        cursor.delete();
        cursor.continue();
      } else {
        cleanCheckpointsAfterScans();
      }
    };

    const upgradeCursorRequest = upgradeStore.openCursor();
    upgradeCursorRequest.onsuccess = () => {
      const cursor = upgradeCursorRequest.result;
      if (cursor) {
        const upgrade = cursor.value as Upgrade;
        if (upgrade.oldComponentId === componentId || upgrade.newComponentId === componentId) {
          deletedUpgradeIds.add(upgrade.id);
          cursor.delete();
        }
        cursor.continue();
      } else {
        cleanCheckpointsAfterScans();
      }
    };

    if (hasMaintenanceStore) {
      const mReq = tx.objectStore(STORES.MAINTENANCE).openCursor();
      mReq.onsuccess = () => {
        const cursor = mReq.result;
        if (cursor) {
          const entry = cursor.value as MaintenanceEntry;
          if (Array.isArray(entry.componentIds) && entry.componentIds.includes(componentId)) {
            const filtered = entry.componentIds.filter((id) => id !== componentId);
            const nextEntry: MaintenanceEntry = { ...entry };
            if (filtered.length > 0) {
              nextEntry.componentIds = filtered;
            } else {
              delete nextEntry.componentIds;
            }
            cursor.update(nextEntry);
          }
          cursor.continue();
        }
      };
    }

    if (hasTuningStore) {
      const tReq = tx.objectStore(STORES.TUNING).openCursor();
      tReq.onsuccess = () => {
        const cursor = tReq.result;
        if (cursor) {
          const profile = cursor.value as TuningProfile;
          if (profile.componentId === componentId) {
            const nextProfile: TuningProfile = { ...profile };
            delete nextProfile.componentId;
            cursor.update(nextProfile);
          }
          cursor.continue();
        }
      };
    }

    if (hasMetadataStore) {
      const metaStore = tx.objectStore(STORES.METADATA);
      const settingsReq = metaStore.get('settings');
      settingsReq.onsuccess = () => {
        const row = settingsReq.result as { key: string; value: AppSettings } | undefined;
        const routines = row?.value?.maintenanceRoutines;
        if (row && Array.isArray(routines) && routines.length > 0) {
          let changed = false;
          const nextRoutines = routines.map((r) => {
            if (Array.isArray(r.componentIds) && r.componentIds.includes(componentId)) {
              changed = true;
              const filtered = r.componentIds.filter((id) => id !== componentId);
              const nextR = { ...r };
              if (filtered.length > 0) nextR.componentIds = filtered;
              else delete nextR.componentIds;
              return nextR;
            }
            return r;
          });
          if (changed) {
            metaStore.put({ key: 'settings', value: { ...row.value, maintenanceRoutines: nextRoutines } });
          }
        }
      };
    }

    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
    tx.onabort = () => reject(tx.error || new Error('IndexedDB deleteComponentCascade aborted'));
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
      if (hasOptHistoryStore) {
        tx.objectStore(STORES.OPTIMIZATION_HISTORY).clear();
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
  receipt?: ComponentReceipt;
}

/**
 * Salva un componente, i suoi eventi correlati (es. PURCHASE iniziale) e un'eventuale ricevuta
 * in una singola transazione IDB multi-store (tutto o niente).
 */
export async function saveComponentWithEventsAtomic(
  params: SaveComponentWithEventsAtomicParams,
  locale: SupportedLocale = 'it'
): Promise<void> {
  const db = await openDatabase(locale);
  const hasReceiptsStore = Boolean(params.receipt && db.objectStoreNames.contains(STORES.RECEIPTS));
  const storeNames: StoreName[] = [STORES.COMPONENTS, STORES.EVENTS];
  if (hasReceiptsStore) storeNames.push(STORES.RECEIPTS);

  return new Promise((resolve, reject) => {
    const tx = db.transaction(storeNames, 'readwrite');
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
      if (hasReceiptsStore && params.receipt) {
        tx.objectStore(STORES.RECEIPTS).put(params.receipt);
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
    tx.onabort = () => reject(tx.error || new Error('IndexedDB deleteReceiptsByComponentId aborted'));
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
    req.onerror = () => reject(req.error);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
    tx.onabort = () => reject(tx.error || new Error('IndexedDB clearOptimizationHistory aborted'));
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
    const hasCheckpointsStore = params.mode === 'replace_rig_data' && db.objectStoreNames.contains(STORES.CHECKPOINTS);
    if (hasCheckpointsStore) storeNames.push(STORES.CHECKPOINTS);
    const hasReceiptsStore = params.mode === 'replace_rig_data' && db.objectStoreNames.contains(STORES.RECEIPTS);
    if (hasReceiptsStore) storeNames.push(STORES.RECEIPTS);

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
        const validCompIds = new Set(params.componentsToPut.map((c) => c.id));
        const validEventIds = new Set(params.eventsToPut.map((e) => e.id));
        const validUpgradeIds = new Set(params.upgradesToPut.map((u) => u.id));

        compStore.clear();
        eventStore.clear();
        upgradeStore.clear();

        if (hasCheckpointsStore) {
          const cpReq = tx.objectStore(STORES.CHECKPOINTS).openCursor();
          cpReq.onsuccess = () => {
            const cursor = cpReq.result;
            if (cursor) {
              const cp = cursor.value as Checkpoint;
              let changed = false;
              const nextCp: Checkpoint = { ...cp };
              if (nextCp.anchorEventId && !validEventIds.has(nextCp.anchorEventId)) {
                nextCp.anchorEventId = null;
                changed = true;
              }
              if (nextCp.relatedUpgradeId && !validUpgradeIds.has(nextCp.relatedUpgradeId)) {
                nextCp.relatedUpgradeId = null;
                changed = true;
              }
              if (changed) {
                cursor.update(nextCp);
              }
              cursor.continue();
            }
          };
        }

        if (hasReceiptsStore) {
          const rReq = tx.objectStore(STORES.RECEIPTS).openCursor();
          rReq.onsuccess = () => {
            const cursor = rReq.result;
            if (cursor) {
              const rec = cursor.value as ComponentReceipt;
              if (!validCompIds.has(rec.componentId)) {
                cursor.delete();
              } else if (rec.eventId && !validEventIds.has(rec.eventId)) {
                const nextRec = { ...rec };
                delete nextRec.eventId;
                cursor.update(nextRec);
              }
              cursor.continue();
            }
          };
        }

        if (hasMaintenanceStore) {
          const mReq = tx.objectStore(STORES.MAINTENANCE).openCursor();
          mReq.onsuccess = () => {
            const cursor = mReq.result;
            if (cursor) {
              const entry = cursor.value as MaintenanceEntry;
              if (Array.isArray(entry.componentIds)) {
                const filtered = entry.componentIds.filter((id) => validCompIds.has(id));
                if (filtered.length !== entry.componentIds.length) {
                  const nextEntry = { ...entry };
                  if (filtered.length > 0) nextEntry.componentIds = filtered;
                  else delete nextEntry.componentIds;
                  cursor.update(nextEntry);
                }
              }
              cursor.continue();
            }
          };
        }

        if (hasTuningStore) {
          const tReq = tx.objectStore(STORES.TUNING).openCursor();
          tReq.onsuccess = () => {
            const cursor = tReq.result;
            if (cursor) {
              const profile = cursor.value as TuningProfile;
              if (profile.componentId && !validCompIds.has(profile.componentId)) {
                const nextProfile = { ...profile };
                delete nextProfile.componentId;
                cursor.update(nextProfile);
              }
              cursor.continue();
            }
          };
        }

        const sanitizeRoutineComponentIds = (settingsObj: AppSettings): { updated: AppSettings; changed: boolean } => {
          const routines = settingsObj?.maintenanceRoutines;
          if (!Array.isArray(routines) || routines.length === 0) {
            return { updated: settingsObj, changed: false };
          }
          let changed = false;
          const nextRoutines = routines.map((r) => {
            if (!Array.isArray(r.componentIds)) return r;
            const filtered = r.componentIds.filter((id) => validCompIds.has(id));
            if (filtered.length !== r.componentIds.length) {
              changed = true;
              const nextR = { ...r };
              if (filtered.length > 0) nextR.componentIds = filtered;
              else delete nextR.componentIds;
              return nextR;
            }
            return r;
          });
          return changed
            ? { updated: { ...settingsObj, maintenanceRoutines: nextRoutines }, changed: true }
            : { updated: settingsObj, changed: false };
        };

        if (params.settingsToSave) {
          const { updated } = sanitizeRoutineComponentIds(params.settingsToSave);
          metaStore.put({ key: 'settings', value: updated });
        } else {
          const settingsReq = metaStore.get('settings');
          settingsReq.onsuccess = () => {
            const row = settingsReq.result as { key: string; value: AppSettings } | undefined;
            if (row?.value) {
              const { updated, changed } = sanitizeRoutineComponentIds(row.value);
              if (changed) {
                metaStore.put({ key: 'settings', value: updated });
              }
            }
          };
        }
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

      if (params.settingsToSave && params.mode !== 'replace_rig_data') {
        metaStore.put({ key: 'settings', value: params.settingsToSave });
      }
      metaStore.put({ key: 'initialized', value: true });
    } catch (err) {
      tx.abort();
      reject(err);
    }
  });
}

