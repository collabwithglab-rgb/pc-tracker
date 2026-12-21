import {
  Component,
  ComponentEvent,
  Upgrade,
  Checkpoint,
  DatabaseSchema,
  ImportValidationResult,
  ValidationResult,
  PurchaseEvent,
  SaleEvent,
  ExtraExpenseEvent,
  ComponentReceipt,
  MAX_TOTAL_RECEIPTS_BACKUP_BYTES,
  MaintenanceEntry,
  TuningProfile,
  OptimizationExecutionRecord,
  AppSettings,
  SupportedCurrency,
  SupportedLocale,
} from '../types';
import { translate } from '../locales/translator';
import {
  sanitizeReceiptFileName,
  validateReceiptPayload,
} from '../domain/receiptValidation';
import {
  isSupportedCurrency,
  getCurrencySymbol,
  inferCurrencyFromSymbol,
  DEFAULT_CURRENCY,
} from '../locales/currencyRegistry';
import * as idbModule from './indexedDB';
import {
  STORES,
  getAllFromStore,
  getByIdFromStore,
  putItem,
  replaceAllDataAtomic,
} from './indexedDB';

function getOptionalReadAllSnapshot(): typeof idbModule.readAllStoresSnapshot | undefined {
  try {
    const candidate = (idbModule as unknown as Record<string, unknown>)['readAllStoresSnapshot'];
    return typeof candidate === 'function'
      ? (candidate as typeof idbModule.readAllStoresSnapshot)
      : undefined;
  } catch {
    return undefined;
  }
}
import { CURRENT_SCHEMA_VERSION, migrateDatabase } from './migrations';
import { APP_VERSION } from '../constants/version';
import { validateLifecycleSequence, isValidISODateString, VALID_CATEGORIES } from '../domain/validators';
import { computeComponentStatus, computeDaysInUse } from '../domain/lifecycleEngine';
import { computeComponentNetCost } from '../domain/financialEngine';
import { validateMaintenanceEntry } from '../domain/maintenanceEngine';
import { validateTuningProfile } from '../domain/tuningEngine';
import {
  validateCheckpoint,
  sortCheckpointsChronologically,
  isAnchorEventValid,
  isRelatedUpgradeValid,
} from '../domain/checkpointEngine';
import { normalizeSettings } from './storageService';

const VALID_EVENT_TYPES = new Set<string>([
  'PURCHASE',
  'INSTALL',
  'UNINSTALL',
  'SALE',
  'EXTRA_EXPENSE',
  'GIFT',
  'DISPOSAL',
]);

function isPlainObject(v: unknown): v is Record<string, unknown> {
  return Boolean(v && typeof v === 'object' && !Array.isArray(v));
}

/**
 * Recupera il timestamp ISO dell'ultimo export effettuato con successo dall'applicazione,
 * memorizzato in IndexedDB (STORES.METADATA).
 * Restituisce null se non è ancora stato eseguito alcun export in questa installazione locale.
 */
export async function getLastExportedAt(): Promise<string | null> {
  try {
    const entry = await getByIdFromStore<{ key: string; value: string }>(
      STORES.METADATA,
      'lastExportedAt'
    );
    return entry?.value || null;
  } catch {
    return null;
  }
}

/**
 * Registra in modo persistente in IndexedDB il timestamp dell'ultimo export effettuato.
 */
export async function setLastExportedAt(isoDate: string): Promise<void> {
  try {
    await putItem(STORES.METADATA, { key: 'lastExportedAt', value: isoDate });
  } catch {
    // Silenzioso se operazione in contesto non-IDB
  }
}

/**
 * Ordina in modo deterministico e stabile le collezioni hardware prima della serializzazione JSON.
 * - Componenti ordinati per ID crescente.
 * - Eventi ordinati per data crescente, tipo e ID.
 * - Upgrade ordinati per data crescente e ID.
 * - Checkpoint ordinati per data crescente, sequenza eventi anchor, createdAt e ID.
 */
export function sortDataDeterministically(data: {
  components: Component[];
  events: ComponentEvent[];
  upgrades?: Upgrade[];
  checkpoints?: Checkpoint[];
  receipts?: ComponentReceipt[];
  maintenance?: MaintenanceEntry[];
  tuningProfiles?: TuningProfile[];
  optimizationHistory?: OptimizationExecutionRecord[];
}): void {
  data.components.sort((a, b) => a.id.localeCompare(b.id));

  data.events.sort((a, b) => {
    const dateComp = a.date.localeCompare(b.date);
    if (dateComp !== 0) return dateComp;
    const typeComp = a.type.localeCompare(b.type);
    if (typeComp !== 0) return typeComp;
    return a.id.localeCompare(b.id);
  });

  if (data.upgrades) {
    data.upgrades.sort((a, b) => {
      const dateComp = a.date.localeCompare(b.date);
      if (dateComp !== 0) return dateComp;
      return a.id.localeCompare(b.id);
    });
  }

  if (data.checkpoints) {
    const sorted = sortCheckpointsChronologically(data.checkpoints, data.events);
    data.checkpoints.length = 0;
    data.checkpoints.push(...sorted);
  }

  if (data.receipts) {
    data.receipts.sort((a, b) => {
      const compComp = a.componentId.localeCompare(b.componentId);
      if (compComp !== 0) return compComp;
      const dateComp = a.uploadedAt.localeCompare(b.uploadedAt);
      if (dateComp !== 0) return dateComp;
      return a.id.localeCompare(b.id);
    });
  }

  if (data.maintenance) {
    data.maintenance.sort((a, b) => {
      const dateComp = a.date.localeCompare(b.date);
      if (dateComp !== 0) return dateComp;
      const createdComp = (a.createdAt || '').localeCompare(b.createdAt || '');
      if (createdComp !== 0) return createdComp;
      return a.id.localeCompare(b.id);
    });
  }

  if (data.tuningProfiles) {
    data.tuningProfiles.sort((a, b) => {
      const dateComp = a.date.localeCompare(b.date);
      if (dateComp !== 0) return dateComp;
      const nameComp = a.name.localeCompare(b.name);
      if (nameComp !== 0) return nameComp;
      return a.id.localeCompare(b.id);
    });
  }

  if (data.optimizationHistory) {
    data.optimizationHistory.sort((a, b) => {
      const dateComp = a.timestampStarted.localeCompare(b.timestampStarted);
      if (dateComp !== 0) return dateComp;
      return a.id.localeCompare(b.id);
    });
  }
}

/**
 * Esporta tutti i dati correnti da IndexedDB in una stringa JSON deterministica e formattata.
 * Include:
 * - schemaVersion (1)
 * - appVersion ("0.1.0")
 * - exportedAt (ISO timestamp generato al momento dell'export)
 * - settings normalizzati
 * - components (ordinati stabilmente per ID)
 * - events (ordinati stabilmente per data, tipo, ID)
 * - upgrades (ordinati stabilmente per data, ID)
 * - checkpoints (ordinati stabilmente per data, anchor event, createdAt, ID)
 *
 * Registra inoltre `lastExportedAt` in STORES.METADATA per tenere traccia persistente
 * dell'ultimo export eseguito.
 */
export async function exportDatabaseToJSON(): Promise<string> {
  let components: Component[] = [];
  let events: ComponentEvent[] = [];
  let upgrades: Upgrade[] = [];
  let checkpoints: Checkpoint[] = [];
  let metadataList: Array<{ key: string; value: unknown }> = [];
  let receipts: ComponentReceipt[] = [];
  let maintenance: MaintenanceEntry[] = [];
  let tuningProfiles: TuningProfile[] = [];
  let optimizationHistory: OptimizationExecutionRecord[] = [];

  const readSnapshot = getOptionalReadAllSnapshot();
  if (readSnapshot) {
    const snap = await readSnapshot();
    components = snap.components;
    events = snap.events;
    upgrades = snap.upgrades;
    checkpoints = snap.checkpoints;
    metadataList = snap.metadata;
    receipts = snap.receipts;
    maintenance = snap.maintenance;
    tuningProfiles = snap.tuningProfiles;
    optimizationHistory = snap.optimizationHistory;
  } else {
    [components, events, upgrades, checkpoints, metadataList] = await Promise.all([
      getAllFromStore<Component>(STORES.COMPONENTS),
      getAllFromStore<ComponentEvent>(STORES.EVENTS),
      getAllFromStore<Upgrade>(STORES.UPGRADES),
      getAllFromStore<Checkpoint>(STORES.CHECKPOINTS),
      getAllFromStore<{ key: string; value: unknown }>(STORES.METADATA),
    ]);

    // Recupero sicuro delle ricevute (con fallback retrocompatibile per mock nei test)
    if (STORES.RECEIPTS) {
      try {
        receipts = await getAllFromStore<ComponentReceipt>(STORES.RECEIPTS);
      } catch {
        receipts = [];
      }
    }

    // Recupero sicuro della manutenzione (con fallback retrocompatibile per mock nei test)
    if (STORES.MAINTENANCE) {
      try {
        maintenance = await getAllFromStore<MaintenanceEntry>(STORES.MAINTENANCE);
      } catch {
        maintenance = [];
      }
    }

    // Recupero sicuro dei profili di tuning (con fallback retrocompatibile per mock nei test)
    if (STORES.TUNING) {
      try {
        tuningProfiles = await getAllFromStore<TuningProfile>(STORES.TUNING);
      } catch {
        tuningProfiles = [];
      }
    }

    // Recupero sicuro dello storico ottimizzazioni (con fallback retrocompatibile per mock nei test)
    if (STORES.OPTIMIZATION_HISTORY) {
      try {
        optimizationHistory = await getAllFromStore<OptimizationExecutionRecord>(STORES.OPTIMIZATION_HISTORY);
      } catch {
        optimizationHistory = [];
      }
    }
  }

  const settingsEntry = metadataList.find((m) => m.key === 'settings');
  const settings = normalizeSettings(settingsEntry?.value);

  // Ordinamento deterministico delle collezioni
  sortDataDeterministically({ components, events, upgrades, checkpoints, receipts, maintenance, tuningProfiles, optimizationHistory });

  const exportTimestamp = new Date().toISOString();

  // Persiste il timestamp dell'ultimo export locale in IndexedDB
  await setLastExportedAt(exportTimestamp);

  const payload: DatabaseSchema = {
    schemaVersion: CURRENT_SCHEMA_VERSION,
    appVersion: APP_VERSION,
    exportedAt: exportTimestamp,
    settings,
    components,
    events,
    upgrades,
    checkpoints,
    receipts: receipts.length > 0 ? receipts : undefined,
    maintenance: maintenance.length > 0 ? maintenance : undefined,
    tuningProfiles: tuningProfiles.length > 0 ? tuningProfiles : undefined,
    optimizationHistory: optimizationHistory.length > 0 ? optimizationHistory : undefined,
  };

  return JSON.stringify(payload, null, 2);
}

/**
 * Fase 1: Parsing e Validazione completa del file JSON di backup, SENZA alterare il database.
 * Controlla:
 * 1. Formato JSON valido
 * 2. Presenza array obbligatori 'components' ed 'events'
 * 3. Version checking: rifiuto versioni future o non supportate
 * 4. Unicità di tutti gli ID (componenti, eventi, upgrade)
 * 5. Integrità referenziale (eventi -> componenti; upgrade -> old/new components)
 * 6. Date ISO YYYY-MM-DD reali e conformi al calendario gregoriano
 * 7. Coerenza del ciclo di vita con il motore formale (validateLifecycleSequence)
 *
 * Restituisce `ImportPreview` in caso di successo (con conteggi e metadati)
 * oppure `ImportError` con messaggio dettagliato del motivo di rifiuto.
 */
export interface ValidateImportOptions {
  stripOrphanReceipts?: boolean;
}

export function validateImportJSON(
  jsonString: string,
  locale: SupportedLocale = 'it',
  options?: ValidateImportOptions
): ImportValidationResult {
  try {
    const warnings: string[] = [];
    // Protezione incondizionata contro Prototype Pollution (CWE-1321)
    const rawData = JSON.parse(jsonString, (key, value) => {
      if (key === '__proto__' || key === 'constructor' || key === 'prototype') {
        return undefined;
      }
      return value;
    }) as Record<string, unknown>;

    if (!isPlainObject(rawData)) {
      return { isValid: false, error: translate(locale, 'bkp_err_invalid_json') };
    }

    // 1. Version checking
    if (rawData.schemaVersion !== undefined) {
      if (typeof rawData.schemaVersion !== 'number' || !Number.isFinite(rawData.schemaVersion) || rawData.schemaVersion < 1) {
        return { isValid: false, error: translate(locale, 'bkp_err_schema_invalid') };
      }
      if (rawData.schemaVersion > CURRENT_SCHEMA_VERSION) {
        return {
          isValid: false,
          error: translate(locale, 'bkp_err_schema_unsupported', {
            fileVersion: rawData.schemaVersion,
            supportedVersion: CURRENT_SCHEMA_VERSION,
          }),
        };
      }
    }

    // 2. Struttura collezioni obbligatorie
    if (!Array.isArray(rawData.components) || !Array.isArray(rawData.events)) {
      return {
        isValid: false,
        error: translate(locale, 'bkp_err_missing_arrays'),
      };
    }

    if (rawData.upgrades !== undefined && !Array.isArray(rawData.upgrades)) {
      return {
        isValid: false,
        error: translate(locale, 'bkp_err_section_not_array', { section: 'upgrades' }),
      };
    }

    if (rawData.checkpoints !== undefined && !Array.isArray(rawData.checkpoints)) {
      return {
        isValid: false,
        error: translate(locale, 'bkp_err_section_not_array', { section: 'checkpoints' }),
      };
    }

    const migratedData = migrateDatabase(rawData);
    if (!migratedData.checkpoints) {
      migratedData.checkpoints = [];
    }

    // 3. Unicità e validità ID Componenti
    const compIds = new Set<string>();
    for (const comp of migratedData.components) {
      if (!isPlainObject(comp) || !comp.id || typeof comp.id !== 'string' || comp.id.trim().length === 0) {
        return { isValid: false, error: translate(locale, 'bkp_err_comp_no_id') };
      }
      if (compIds.has(comp.id)) {
        return { isValid: false, error: translate(locale, 'bkp_err_comp_dup_id', { id: comp.id }) };
      }
      if (typeof comp.name !== 'string' || comp.name.trim().length === 0) {
        return {
          isValid: false,
          error: translate(locale, 'bkp_err_validation_exception', {
            error: translate(locale, 'val_component_name_required'),
          }),
        };
      }
      if (typeof comp.category !== 'string' || !(VALID_CATEGORIES as string[]).includes(comp.category)) {
        return {
          isValid: false,
          error: translate(locale, 'ai_err_invalid_category', { value: String(comp.category ?? '') }),
        };
      }
      compIds.add(comp.id);
    }

    // 4. Unicità ID Eventi, Integrità Referenziale e Formato Date ISO
    const eventIds = new Set<string>();
    for (const ev of migratedData.events) {
      if (!isPlainObject(ev) || !ev.id || typeof ev.id !== 'string' || ev.id.trim().length === 0) {
        return { isValid: false, error: translate(locale, 'bkp_err_ev_no_id') };
      }
      if (eventIds.has(ev.id)) {
        return { isValid: false, error: translate(locale, 'bkp_err_ev_dup_id', { id: ev.id }) };
      }
      eventIds.add(ev.id);

      if (typeof ev.type !== 'string' || !VALID_EVENT_TYPES.has(ev.type)) {
        return {
          isValid: false,
          error: translate(locale, 'ai_err_invalid_event_type', { value: String(ev.type ?? '') }),
        };
      }

      if (!ev.componentId || !compIds.has(ev.componentId)) {
        return {
          isValid: false,
          error: translate(locale, 'bkp_err_ev_ref_missing', {
            id: ev.id,
            componentId: ev.componentId,
          }),
        };
      }

      if (!isValidISODateString(ev.date)) {
        return {
          isValid: false,
          error: translate(locale, 'bkp_err_ev_invalid_date', { id: ev.id, date: ev.date }),
        };
      }

      const evRecord = ev as unknown as Record<string, unknown>;
      for (const numField of ['price', 'amount', 'shippingCost', 'fees'] as const) {
        const val = evRecord[numField];
        if (val !== undefined && val !== null) {
          if (typeof val !== 'number' || !Number.isFinite(val) || val < 0) {
            return {
              isValid: false,
              error: translate(locale, 'ai_err_invalid_number', { value: String(val) }),
            };
          }
        }
      }
    }

    // 5. Unicità ID Upgrade, Integrità Referenziale e Date
    const upgradeIds = new Set<string>();
    for (const up of migratedData.upgrades || []) {
      if (!isPlainObject(up) || !up.id || typeof up.id !== 'string' || up.id.trim().length === 0) {
        return { isValid: false, error: translate(locale, 'bkp_err_upg_no_id') };
      }
      if (upgradeIds.has(up.id)) {
        return { isValid: false, error: translate(locale, 'bkp_err_upg_dup_id', { id: up.id }) };
      }
      upgradeIds.add(up.id);

      if (!up.oldComponentId || !compIds.has(up.oldComponentId)) {
        return {
          isValid: false,
          error: translate(locale, 'bkp_err_upg_old_ref_missing', {
            id: up.id,
            componentId: up.oldComponentId,
          }),
        };
      }
      if (!up.newComponentId || !compIds.has(up.newComponentId)) {
        return {
          isValid: false,
          error: translate(locale, 'bkp_err_upg_new_ref_missing', {
            id: up.id,
            componentId: up.newComponentId,
          }),
        };
      }
      if (up.oldComponentId === up.newComponentId) {
        return {
          isValid: false,
          error: translate(locale, 'ai_err_upgrade_same_component'),
        };
      }
      if (up.category !== undefined && !(VALID_CATEGORIES as string[]).includes(String(up.category))) {
        return {
          isValid: false,
          error: translate(locale, 'ai_err_invalid_category', { value: String(up.category) }),
        };
      }

      if (!isValidISODateString(up.date)) {
        return {
          isValid: false,
          error: translate(locale, 'bkp_err_upg_invalid_date', { id: up.id, date: up.date }),
        };
      }
    }

    // 6. Unicità ID Checkpoint, Validazione Formale e Integrità Referenziale
    const checkpointIds = new Set<string>();

    for (const cp of migratedData.checkpoints || []) {
      if (!isPlainObject(cp) || !cp.id || typeof cp.id !== 'string' || cp.id.trim().length === 0) {
        return { isValid: false, error: translate(locale, 'bkp_err_chk_no_id') };
      }
      if (checkpointIds.has(cp.id)) {
        return { isValid: false, error: translate(locale, 'bkp_err_chk_dup_id', { id: cp.id }) };
      }
      checkpointIds.add(cp.id);

      // Validazione formale del checkpoint tramite checkpointEngine
      const cpValidation = validateCheckpoint(cp, locale);
      if (!cpValidation.isValid) {
        const firstError = Object.values(cpValidation.errors)[0];
        return {
          isValid: false,
          error: translate(locale, 'bkp_err_chk_invalid', {
            id: cp.id,
            name: cp.name || translate(locale, 'bkp_unnamed'),
            error: firstError,
          }),
        };
      }

      // Validazione anchorEventId (se specificato)
      if (cp.anchorEventId) {
        const anchorCheck = isAnchorEventValid(cp.anchorEventId, migratedData.events, cp.referenceDate, locale);
        if (!anchorCheck.isValid) {
          return {
            isValid: false,
            error: translate(locale, 'bkp_err_chk_ref_violation', {
              id: cp.id,
              error: anchorCheck.error || '',
            }),
          };
        }
      }

      // Validazione relatedUpgradeId (se specificato)
      if (cp.relatedUpgradeId) {
        const upgradeCheck = isRelatedUpgradeValid(cp.relatedUpgradeId, migratedData.upgrades || [], locale);
        if (!upgradeCheck.isValid) {
          return {
            isValid: false,
            error: translate(locale, 'bkp_err_chk_ref_violation', {
              id: cp.id,
              error: upgradeCheck.error || '',
            }),
          };
        }
      }

      // NOTA ARCHITETTURALE (Regola 7):
      // componentsSnapshot[].componentId è un SOFT LINK storico.
      // Se un componente è stato rimosso o non esiste più nel catalogo components,
      // il Checkpoint rimane valido ed autosufficiente grazie allo snapshot congelato.
    }

    // 7. Coerenza del ciclo di vita per ciascun componente (validateLifecycleSequence)
    const eventsByComp = new Map<string, ComponentEvent[]>();
    for (const ev of migratedData.events) {
      const list = eventsByComp.get(ev.componentId) || [];
      list.push(ev);
      eventsByComp.set(ev.componentId, list);
    }

    for (const [cId, compEvents] of eventsByComp.entries()) {
      const lifecycleCheck = validateLifecycleSequence(compEvents, locale);
      if (!lifecycleCheck.isValid) {
        return {
          isValid: false,
          error: translate(locale, 'bkp_err_lifecycle_violation', {
            id: cId,
            error: lifecycleCheck.error || '',
          }),
        };
      }
    }

    // 8. Unicità ID Ricevute, Integrità Referenziale e Limiti Dimensione (Cassaforte Ricevute)
    if (rawData.receipts !== undefined && !Array.isArray(rawData.receipts)) {
      return {
        isValid: false,
        error: translate(locale, 'bkp_err_section_not_array', { section: 'receipts' }),
      };
    }

    const receiptIds = new Set<string>();
    const keptReceipts: ComponentReceipt[] = [];
    let totalReceiptsBytes = 0;
    let totalReceiptsDataUrlChars = 0;

    for (const r of migratedData.receipts || []) {
      if (!isPlainObject(r) || !r.id || typeof r.id !== 'string' || r.id.trim().length === 0) {
        return { isValid: false, error: translate(locale, 'bkp_err_rec_no_id') };
      }
      if (receiptIds.has(r.id)) {
        return { isValid: false, error: translate(locale, 'bkp_err_rec_dup_id', { id: r.id }) };
      }
      receiptIds.add(r.id);

      if (!r.componentId || !compIds.has(r.componentId)) {
        if (options?.stripOrphanReceipts) {
          warnings.push(
            translate(locale, 'bkp_warn_orphan_receipt_skipped', {
              fileName: typeof r.fileName === 'string' && r.fileName.trim() ? r.fileName : r.id,
              id: r.id,
              componentId: String(r.componentId ?? ''),
            })
          );
          continue;
        }
        return {
          isValid: false,
          error: translate(locale, 'bkp_err_rec_ref_missing', {
            id: r.id,
            componentId: r.componentId,
          }),
        };
      }

      if (typeof r.uploadedAt !== 'string' || r.uploadedAt.trim().length === 0) {
        return {
          isValid: false,
          error: translate(locale, 'bkp_err_validation_exception', {
            error: `receipt "${r.id}" missing uploadedAt`,
          }),
        };
      }

      const receiptCheck = validateReceiptPayload(r);
      if (!receiptCheck.valid) {
        if (receiptCheck.code === 'empty_file_name') {
          return { isValid: false, error: translate(locale, 'bkp_err_rec_no_filename', { id: r.id }) };
        }
        if (receiptCheck.code === 'unsupported_mime') {
          return {
            isValid: false,
            error: translate(locale, 'bkp_err_rec_unsupported_type', {
              fileName: r.fileName,
              fileType: r.fileType,
            }),
          };
        }
        if (receiptCheck.code === 'invalid_size') {
          return { isValid: false, error: translate(locale, 'bkp_err_rec_invalid_size', { fileName: r.fileName }) };
        }
        if (receiptCheck.code === 'size_exceeded') {
          return {
            isValid: false,
            error: translate(locale, 'bkp_err_rec_too_large', {
              fileName: r.fileName,
              sizeMb: (r.fileSize / (1024 * 1024)).toFixed(1),
            }),
          };
        }
        if (receiptCheck.code === 'invalid_data_url') {
          return {
            isValid: false,
            error: translate(locale, 'bkp_err_rec_invalid_dataurl', { fileName: r.fileName }),
          };
        }
        if (receiptCheck.code === 'data_url_too_large') {
          return {
            isValid: false,
            error: translate(locale, 'bkp_err_rec_dataurl_too_large', { fileName: r.fileName }),
          };
        }
        return {
          isValid: false,
          error: translate(locale, 'bkp_err_rec_mime_unauthorized', { fileName: r.fileName }),
        };
      }

      totalReceiptsBytes += r.fileSize;
      if (totalReceiptsBytes > MAX_TOTAL_RECEIPTS_BACKUP_BYTES) {
        return {
          isValid: false,
          error: translate(locale, 'bkp_err_rec_total_too_large'),
        };
      }

      totalReceiptsDataUrlChars += r.dataUrl.length;
      const maxTotalReceiptsDataUrlChars = Math.ceil(MAX_TOTAL_RECEIPTS_BACKUP_BYTES * 1.4) + 4096;
      if (totalReceiptsDataUrlChars > maxTotalReceiptsDataUrlChars) {
        return {
          isValid: false,
          error: translate(locale, 'bkp_err_rec_total_dataurl_too_large'),
        };
      }
      keptReceipts.push(r);
    }
    if (migratedData.receipts) {
      migratedData.receipts = keptReceipts;
    }

    // 9. Validazione Manutenzione (Sessione 4)
    if (rawData.maintenance !== undefined && !Array.isArray(rawData.maintenance)) {
      return {
        isValid: false,
        error: translate(locale, 'bkp_err_section_not_array', { section: 'maintenance' }),
      };
    }
    const maintIds = new Set<string>();
    for (const m of migratedData.maintenance || []) {
      if (!isPlainObject(m) || !m.id || typeof m.id !== 'string' || m.id.trim().length === 0) {
        return { isValid: false, error: translate(locale, 'bkp_err_maint_no_id') };
      }
      if (maintIds.has(m.id)) {
        return { isValid: false, error: translate(locale, 'bkp_err_maint_dup_id', { id: m.id }) };
      }
      maintIds.add(m.id);
      if (!isValidISODateString(m.date)) {
        return { isValid: false, error: translate(locale, 'bkp_err_maint_invalid_date', { id: m.id, date: m.date }) };
      }
      if (!m.title || typeof m.title !== 'string' || m.title.trim().length === 0) {
        return { isValid: false, error: translate(locale, 'bkp_err_maint_no_title', { id: m.id }) };
      }
      const mVal = validateMaintenanceEntry(m, locale);
      if (!mVal.isValid) {
        return {
          isValid: false,
          error: translate(locale, 'bkp_err_validation_exception', {
            error: Object.values(mVal.errors)[0] || m.id,
          }),
        };
      }
    }

    // 10. Validazione Tuning Profiles (Sessione 4)
    if (rawData.tuningProfiles !== undefined && !Array.isArray(rawData.tuningProfiles)) {
      return {
        isValid: false,
        error: translate(locale, 'bkp_err_section_not_array', { section: 'tuningProfiles' }),
      };
    }
    const tuningIds = new Set<string>();
    for (const t of migratedData.tuningProfiles || []) {
      if (!isPlainObject(t) || !t.id || typeof t.id !== 'string' || t.id.trim().length === 0) {
        return { isValid: false, error: translate(locale, 'bkp_err_tuning_no_id') };
      }
      if (tuningIds.has(t.id)) {
        return { isValid: false, error: translate(locale, 'bkp_err_tuning_dup_id', { id: t.id }) };
      }
      tuningIds.add(t.id);
      if (!isValidISODateString(t.date)) {
        return { isValid: false, error: translate(locale, 'bkp_err_tuning_invalid_date', { id: t.id, date: t.date }) };
      }
      if (!t.name || typeof t.name !== 'string' || t.name.trim().length === 0) {
        return { isValid: false, error: translate(locale, 'bkp_err_tuning_no_name', { id: t.id }) };
      }
      const tVal = validateTuningProfile(t, locale);
      if (!tVal.isValid) {
        return {
          isValid: false,
          error: translate(locale, 'bkp_err_validation_exception', {
            error: Object.values(tVal.errors)[0] || t.id,
          }),
        };
      }
    }

    // 11. Validazione Storico Ottimizzazioni (Tranche 4)
    if (rawData.optimizationHistory !== undefined && !Array.isArray(rawData.optimizationHistory)) {
      return {
        isValid: false,
        error: translate(locale, 'bkp_err_section_not_array', { section: 'optimizationHistory' }),
      };
    }
    const optIds = new Set<string>();
    for (const opt of migratedData.optimizationHistory || []) {
      if (!isPlainObject(opt) || !opt.id || typeof opt.id !== 'string' || opt.id.trim().length === 0) {
        return { isValid: false, error: translate(locale, 'bkp_err_opt_no_id') };
      }
      if (optIds.has(opt.id)) {
        return { isValid: false, error: translate(locale, 'bkp_err_opt_dup_id', { id: opt.id }) };
      }
      optIds.add(opt.id);
      if (!opt.timestampStarted || typeof opt.timestampStarted !== 'string' || isNaN(Date.parse(opt.timestampStarted))) {
        return { isValid: false, error: translate(locale, 'bkp_err_opt_invalid_ts', { id: opt.id }) };
      }
    }

    // Estrazione metadati opzionali di sintesi per la preview
    const rawSettings = (migratedData.settings || {}) as unknown as Record<string, unknown>;
    if (rawSettings.customCategories !== undefined) {
      if (
        !Array.isArray(rawSettings.customCategories) ||
        !rawSettings.customCategories.every((c) => typeof c === 'string')
      ) {
        return {
          isValid: false,
          error: translate(locale, 'bkp_err_section_not_array', { section: 'settings.customCategories' }),
        };
      }
    }
    let inferredCurrency: SupportedCurrency = DEFAULT_CURRENCY;
    if (isSupportedCurrency(rawSettings.currency)) {
      inferredCurrency = rawSettings.currency;
    } else if (typeof rawSettings.currencySymbol === 'string' && rawSettings.currencySymbol.trim()) {
      inferredCurrency = inferCurrencyFromSymbol(rawSettings.currencySymbol);
    }

    const settingsSummary = {
      rigName: typeof rawSettings.rigName === 'string' && rawSettings.rigName.trim() ? rawSettings.rigName.trim() : undefined,
      buildYear: typeof rawSettings.buildYear === 'number' ? rawSettings.buildYear : undefined,
      currency: inferredCurrency,
      currencySymbol: getCurrencySymbol(inferredCurrency),
    };

    const exportedAtString =
      typeof rawData.exportedAt === 'string'
        ? rawData.exportedAt
        : typeof rawData.lastModified === 'string'
        ? rawData.lastModified
        : undefined;

    return {
      isValid: true,
      schemaVersion: migratedData.schemaVersion || CURRENT_SCHEMA_VERSION,
      appVersion: typeof rawData.appVersion === 'string' ? rawData.appVersion : '0.1.0',
      exportedAt: exportedAtString,
      counts: {
        components: migratedData.components.length,
        events: migratedData.events.length,
        upgrades: (migratedData.upgrades || []).length,
        checkpoints: (migratedData.checkpoints || []).length,
        receipts: (migratedData.receipts || []).length,
        maintenance: (migratedData.maintenance || []).length,
        tuningProfiles: (migratedData.tuningProfiles || []).length,
        optimizationHistory: (migratedData.optimizationHistory || []).length,
      },
      settingsSummary,
      ...(warnings.length > 0 ? { warnings } : {}),
      parsedData: migratedData,
    };
  } catch (err) {
    return {
      isValid: false,
      error: translate(locale, 'bkp_err_validation_exception', { error: (err as Error).message }),
    };
  }
}

/**
 * Fase 2: Esegue l'import effettivo e atomico su IndexedDB in una singola transazione multi-store.
 * Chiamato SOLO dopo la preview e la conferma esplicita dell'utente.
 * In caso di errore durante la transazione IDB, viene eseguito il rollback automatico
 * e il database preesistente rimane intatto.
 */
export async function executeImport(data: DatabaseSchema): Promise<void> {
  const rawSettings = data.settings || ({} as AppSettings);
  // Ignore machine-local aiWorkspacePath from untrusted backup files (ST-HIGH-2)
  const { aiWorkspacePath: _ignoredWorkspacePath, ...portableSettings } = rawSettings;
  void _ignoredWorkspacePath;
  const settingsWithInteractions = {
    ...portableSettings,
    reminderInteractions: portableSettings.reminderInteractions || data.reminderInteractions,
  };

  await replaceAllDataAtomic({
    components: data.components,
    events: data.events,
    upgrades: data.upgrades || [],
    checkpoints: data.checkpoints || [],
    receipts: data.receipts || [],
    maintenance: data.maintenance || [],
    tuningProfiles: data.tuningProfiles || [],
    optimizationHistory: data.optimizationHistory || [],
    metadataItems: [
      { key: 'settings', value: normalizeSettings(settingsWithInteractions) },
      { key: 'initialized', value: true },
    ],
  });
}

/**
 * Esegue validazione e import in un'unica operazione (API retrocompatibile).
 */
export async function importDatabaseFromJSON(
  jsonString: string,
  locale: SupportedLocale = 'it'
): Promise<ValidationResult> {
  const validation = validateImportJSON(jsonString, locale);
  if (!validation.isValid) {
    return { isValid: false, error: validation.error };
  }

  try {
    await executeImport(validation.parsedData);
    return {
      isValid: true,
      counts: validation.counts,
    };
  } catch (err) {
    return {
      isValid: false,
      error: translate(locale, 'bkp_err_import_exception', { error: (err as Error).message }),
    };
  }
}

/**
 * Funzione helper per l'escaping RFC 4180 dei campi CSV.
 * Se una cella contiene virgole, virgolette doppie o newline, viene racchiusa tra doppi apici
 * e ogni doppio apice interno viene raddoppiato ("").
 */
export function escapeCSVCell(value: unknown): string {
  if (value === null || value === undefined) return '';
  let str = String(value);

  // Protezione contro CSV Formula Injection (CWE-1236):
  // Se una cella testuale inizia (anche dopo whitespace) con caratteri formula (=, +, -, @, \t, \r)
  // o contiene una nuova riga seguita da caratteri formula, anteponiamo un apice singolo per forzare
  // il rendering testuale. I valori numerici con segno validi (es. -12.50) restano intatti.
  if (typeof value === 'string') {
    const isPlainSignedNumber = /^-?\d+(?:\.\d+)?$/.test(str);
    if (!isPlainSignedNumber && (/^\s*[=+\-@\t\r]/.test(str) || /[\r\n]\s*[=+\-@]/.test(str))) {
      str = `'${str}`;
    }
  }

  if (str.includes('"') || str.includes(',') || str.includes('\n') || str.includes('\r')) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

/**
 * Esporta la lista dei componenti in formato CSV conforme a RFC 4180 con BOM UTF-8 (\uFEFF).
 * Destinato ad analisi e lettura su Excel / fogli di calcolo esterni, NON al restore.
 */
export function exportComponentsToCSV(
  components: Component[],
  events: ComponentEvent[],
  locale: SupportedLocale = 'it'
): string {
  // Mappatura eventi per componente per calcolare lo stato e le metriche chiave
  const eventsByComp = new Map<string, ComponentEvent[]>();
  for (const ev of events) {
    const list = eventsByComp.get(ev.componentId) || [];
    list.push(ev);
    eventsByComp.set(ev.componentId, list);
  }

  const headers = [
    translate(locale, 'csv_comp_h_id'),
    translate(locale, 'csv_comp_h_name'),
    translate(locale, 'csv_comp_h_brand'),
    translate(locale, 'csv_comp_h_model'),
    translate(locale, 'csv_comp_h_category'),
    translate(locale, 'csv_comp_h_serial'),
    translate(locale, 'csv_comp_h_status'),
    translate(locale, 'csv_comp_h_purchase_date'),
    translate(locale, 'csv_comp_h_purchase_price'),
    translate(locale, 'csv_comp_h_extra_expenses'),
    translate(locale, 'csv_comp_h_sale_revenue'),
    translate(locale, 'csv_comp_h_net_cost'),
    translate(locale, 'csv_comp_h_days_in_use'),
    translate(locale, 'csv_comp_h_notes'),
    translate(locale, 'csv_comp_h_created_at'),
  ];

  // Ordinamento alfabetico/deterministico per nome e ID
  const sortedComponents = [...components].sort((a, b) => {
    const nameComp = a.name.localeCompare(b.name);
    if (nameComp !== 0) return nameComp;
    return a.id.localeCompare(b.id);
  });

  const rows: string[] = [];
  rows.push(headers.map(escapeCSVCell).join(','));

  for (const comp of sortedComponents) {
    const compEvents = eventsByComp.get(comp.id) || [];
    const status = computeComponentStatus(compEvents);

    const purchaseEvents = compEvents.filter((e): e is PurchaseEvent => e.type === 'PURCHASE');
    const firstPurchase = purchaseEvents[0];
    const totalPurchasePrice = purchaseEvents.reduce((sum, e) => sum + (e.price || 0), 0);
    const sale = compEvents.find((e) => e.type === 'SALE') as SaleEvent | undefined;
    const extraExpenses = compEvents
      .filter((e) => e.type === 'EXTRA_EXPENSE')
      .reduce((sum, e) => sum + ((e as ExtraExpenseEvent).amount || 0), 0);

    const netCost = computeComponentNetCost(comp.id, events);
    const daysInUse = computeDaysInUse(compEvents);

    const row = [
      comp.id,
      comp.name,
      comp.brand || '',
      comp.model || '',
      comp.category,
      comp.serialNumber || '',
      status,
      firstPurchase ? firstPurchase.date : '',
      purchaseEvents.length > 0 ? totalPurchasePrice.toFixed(2) : '',
      extraExpenses > 0 ? extraExpenses.toFixed(2) : '0.00',
      sale ? sale.price.toFixed(2) : '',
      netCost.toFixed(2),
      daysInUse,
      comp.notes || '',
      comp.createdAt || '',
    ];

    rows.push(row.map(escapeCSVCell).join(','));
  }

  // Prefisso BOM UTF-8 per garantire la corretta visualizzazione degli accenti in Microsoft Excel
  return '\uFEFF' + rows.join('\r\n');
}

/**
 * Esporta la cronologia di tutti gli eventi hardware in formato CSV conforme a RFC 4180 con BOM UTF-8.
 * Destinato ad analisi e visualizzazione tabellare esterna, NON al restore.
 */
export function exportEventsToCSV(
  events: ComponentEvent[],
  components: Component[],
  currencySymbol: string = '€',
  locale: SupportedLocale = 'it'
): string {
  const compMap = new Map<string, Component>();
  for (const c of components) {
    compMap.set(c.id, c);
  }

  const headers = [
    translate(locale, 'csv_ev_h_id'),
    translate(locale, 'csv_ev_h_comp_id'),
    translate(locale, 'csv_ev_h_comp_name'),
    translate(locale, 'csv_ev_h_category'),
    translate(locale, 'csv_ev_h_type'),
    translate(locale, 'csv_ev_h_date'),
    translate(locale, 'csv_ev_h_price', { symbol: currencySymbol }),
    translate(locale, 'csv_ev_h_store'),
    translate(locale, 'csv_ev_h_order_num'),
    translate(locale, 'csv_ev_h_link'),
    translate(locale, 'csv_ev_h_condition'),
    translate(locale, 'csv_ev_h_warranty'),
    translate(locale, 'csv_ev_h_slot'),
    translate(locale, 'csv_ev_h_uninstall_reason'),
    translate(locale, 'csv_ev_h_sale_platform'),
    translate(locale, 'csv_ev_h_buyer'),
    translate(locale, 'csv_ev_h_shipping', { symbol: currencySymbol }),
    translate(locale, 'csv_ev_h_fees', { symbol: currencySymbol }),
    translate(locale, 'csv_ev_h_extra_amount', { symbol: currencySymbol }),
    translate(locale, 'csv_ev_h_expense_desc'),
    translate(locale, 'csv_ev_h_gift_recipient'),
    translate(locale, 'csv_ev_h_disposal_method'),
    translate(locale, 'csv_ev_h_notes'),
    translate(locale, 'csv_ev_h_recorded_at'),
  ];

  // Ordinamento cronologico decrescente (eventi più recenti in cima) per analisi analitica
  const sortedEvents = [...events].sort((a, b) => {
    const dateComp = b.date.localeCompare(a.date);
    if (dateComp !== 0) return dateComp;
    return b.id.localeCompare(a.id);
  });

  const rows: string[] = [];
  rows.push(headers.map(escapeCSVCell).join(','));

  const removedComponentLabel = translate(locale, 'csv_ev_removed_component');

  for (const ev of sortedEvents) {
    const comp = compMap.get(ev.componentId);
    const p = ev as unknown as Record<string, unknown>;

    const row = [
      ev.id,
      ev.componentId,
      comp ? comp.name : removedComponentLabel,
      comp ? comp.category : '',
      ev.type,
      ev.date,
      typeof p.price === 'number' ? p.price.toFixed(2) : '',
      typeof p.store === 'string' ? p.store : '',
      typeof p.orderNumber === 'string' ? p.orderNumber : '',
      typeof p.link === 'string' ? p.link : '',
      typeof p.condition === 'string' ? p.condition : '',
      typeof p.warrantyExpiryDate === 'string' ? p.warrantyExpiryDate : '',
      typeof p.slotOrLocation === 'string' ? p.slotOrLocation : '',
      typeof p.reason === 'string' ? p.reason : '',
      typeof p.platform === 'string' ? p.platform : '',
      typeof p.buyer === 'string' ? p.buyer : '',
      typeof p.shippingCost === 'number' ? p.shippingCost.toFixed(2) : '',
      typeof p.fees === 'number' ? p.fees.toFixed(2) : '',
      typeof p.amount === 'number' ? p.amount.toFixed(2) : '',
      typeof p.description === 'string' ? p.description : '',
      typeof p.recipient === 'string' ? p.recipient : '',
      typeof p.disposalMethod === 'string' ? p.disposalMethod : '',
      typeof p.notes === 'string' ? p.notes : '',
      typeof p.createdAt === 'string' ? p.createdAt : '',
    ];

    rows.push(row.map(escapeCSVCell).join(','));
  }

  return '\uFEFF' + rows.join('\r\n');
}

/**
 * Sanitizza il nome file rimuovendo caratteri non ammessi e path traversal.
 */
export function sanitizeDownloadFileName(fileName: string): string {
  return sanitizeReceiptFileName(fileName);
}

/**
 * Helper per avviare il download locale di un file nel browser.
 */
export function downloadFile(fileName: string, content: string, mimeType: string): void {
  if (typeof document === 'undefined') {
    return;
  }
  const sanitizedFileName = sanitizeDownloadFileName(fileName);
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = sanitizedFileName;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
