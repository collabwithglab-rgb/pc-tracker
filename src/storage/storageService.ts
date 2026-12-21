import {
  Component,
  ComponentEvent,
  ComponentReceipt,
  Upgrade,
  Checkpoint,
  DatabaseSchema,
  AppSettings,
  AccentColorPreference,
  EnvironmentThemePreference,
  TypographyPresetPreference,
  MaintenanceEntry,
  TuningProfile,
  OptimizationExecutionRecord,
  DEFAULT_SCHEDULER_SETTINGS,
  SupportedLocale,
  SupportedCurrency,
  AiPatchCommitPayload,
} from '../types';
import { APP_VERSION } from '../constants/version';
import * as idbModule from './indexedDB';
import {
  STORES,
  getAllFromStore,
  getByIdFromStore,
  putItem,
  deleteItemFromStore,
  deleteComponentCascade,
  saveUpgradeAtomic,
  SaveUpgradeAtomicParams,
  saveEventsAtomic,
  resetDatabaseAtomic,
  saveComponentWithEventsAtomic,
  saveBatchComponentsWithEventsAtomic,
  BatchComponentWithEventsItem,
  applyAiPatchAtomic,
} from './indexedDB';

function getOptionalIdbFn<T extends (...args: never[]) => unknown>(name: string): T | undefined {
  try {
    const candidate = (idbModule as unknown as Record<string, unknown>)[name];
    return typeof candidate === 'function' ? (candidate as T) : undefined;
  } catch {
    return undefined;
  }
}
import { CURRENT_SCHEMA_VERSION } from './migrations';
import {
  normalizeSchedulerSettings,
  normalizeReminderInteractions,
  normalizeMaintenanceRoutines,
} from '../domain/maintenanceSchedulerEngine';
import { isSupportedLocale, detectSystemLocale } from '../locales/registry';
import { translate } from '../locales/translator';
import {
  isSupportedCurrency,
  getCurrencySymbol,
  inferCurrencyFromSymbol,
  DEFAULT_CURRENCY,
} from '../locales/currencyRegistry';

export const DEFAULT_SETTINGS: AppSettings = {
  rigName: '',
  rigDescription: '',
  buildYear: undefined,
  quickSetupCompleted: false,
  uiMode: 'overview',
  language: 'it',
  currency: 'EUR',
  currencySymbol: '€',
  dateFormat: 'DD/MM/YYYY',
  uiDensity: 'comfortable',
  reducedMotion: 'system',
  accentColor: 'cyan',
  environmentTheme: 'obsidian',
  typographyPreset: 'default',
  defaultStartSection: 'dashboard',
  dashboardRecentCount: 7,
  showRigSynthesis: true,
  archiveDefaultSort: 'purchase_date_desc',
  archiveDefaultView: 'cards',
  confirmEventDeletion: true,
  autoCloseMovementModal: true,
  scheduler: DEFAULT_SCHEDULER_SETTINGS,
  reminderInteractions: {},
  mcpBridgeEnabled: true,
};

/**
 * Normalizza e completa le impostazioni applicative, garantendo retrocompatibilità
 * con database legacy o fallback solido in caso di dati parziali/corrotti.
 */
export function normalizeSettings(rawSettings: unknown): AppSettings {
  if (!rawSettings || typeof rawSettings !== 'object') {
    return { ...DEFAULT_SETTINGS };
  }

  const s = rawSettings as Partial<AppSettings>;

  let buildYear: number | undefined = undefined;
  if (
    typeof s.buildYear === 'number' &&
    !isNaN(s.buildYear) &&
    s.buildYear >= 1990 &&
    s.buildYear <= new Date().getFullYear() + 1
  ) {
    buildYear = Math.floor(s.buildYear);
  }

  const validRecentCounts = [5, 7, 10, 15];
  const dashboardRecentCount =
    typeof s.dashboardRecentCount === 'number' && validRecentCounts.includes(s.dashboardRecentCount)
      ? s.dashboardRecentCount
      : DEFAULT_SETTINGS.dashboardRecentCount;

  const validAccents: AccentColorPreference[] = ['cyan', 'arctic', 'violet', 'emerald', 'amber', 'crimson'];
  const accentColor: AccentColorPreference =
    typeof s.accentColor === 'string' && validAccents.includes(s.accentColor as AccentColorPreference)
      ? (s.accentColor as AccentColorPreference)
      : DEFAULT_SETTINGS.accentColor;

  const validEnvironments: EnvironmentThemePreference[] = ['obsidian', 'graphite', 'slate', 'midnight', 'carbon'];
  const environmentTheme: EnvironmentThemePreference =
    typeof s.environmentTheme === 'string' && validEnvironments.includes(s.environmentTheme as EnvironmentThemePreference)
      ? (s.environmentTheme as EnvironmentThemePreference)
      : DEFAULT_SETTINGS.environmentTheme;

  const validTypography: TypographyPresetPreference[] = ['default', 'minimal', 'system'];
  const typographyPreset: TypographyPresetPreference =
    typeof s.typographyPreset === 'string' && validTypography.includes(s.typographyPreset as TypographyPresetPreference)
      ? (s.typographyPreset as TypographyPresetPreference)
      : DEFAULT_SETTINGS.typographyPreset;

  const language: SupportedLocale = isSupportedLocale(s.language)
    ? s.language
    : (DEFAULT_SETTINGS.language || 'it');

  let currency: SupportedCurrency = DEFAULT_CURRENCY;
  if (isSupportedCurrency(s.currency)) {
    currency = s.currency;
  } else if (typeof s.currencySymbol === 'string' && s.currencySymbol.trim()) {
    currency = inferCurrencyFromSymbol(s.currencySymbol);
  }
  const currencySymbol = getCurrencySymbol(currency);

  return {
    rigName: typeof s.rigName === 'string' ? s.rigName.trim() : DEFAULT_SETTINGS.rigName,
    rigDescription:
      typeof s.rigDescription === 'string' ? s.rigDescription.trim() : DEFAULT_SETTINGS.rigDescription,
    buildYear,
    quickSetupCompleted: typeof s.quickSetupCompleted === 'boolean' ? s.quickSetupCompleted : false,
    uiMode: s.uiMode === 'detailed' ? 'detailed' : 'overview',
    language,
    currency,
    currencySymbol,
    dateFormat: s.dateFormat === 'YYYY-MM-DD' ? 'YYYY-MM-DD' : 'DD/MM/YYYY',
    uiDensity: s.uiDensity === 'compact' ? 'compact' : 'comfortable',
    reducedMotion:
      s.reducedMotion === 'always' || s.reducedMotion === 'never' ? s.reducedMotion : 'system',
    accentColor,
    environmentTheme,
    typographyPreset,
    defaultStartSection:
      s.defaultStartSection === 'current-rig' || s.defaultStartSection === 'archive'
        ? s.defaultStartSection
        : 'dashboard',
    dashboardRecentCount,
    showRigSynthesis:
      typeof s.showRigSynthesis === 'boolean'
        ? s.showRigSynthesis
        : DEFAULT_SETTINGS.showRigSynthesis,
    archiveDefaultSort:
      s.archiveDefaultSort === 'name_asc' || s.archiveDefaultSort === 'cost_desc'
        ? s.archiveDefaultSort
        : 'purchase_date_desc',
    archiveDefaultView: s.archiveDefaultView === 'table' ? 'table' : 'cards',
    confirmEventDeletion:
      typeof s.confirmEventDeletion === 'boolean'
        ? s.confirmEventDeletion
        : DEFAULT_SETTINGS.confirmEventDeletion,
    autoCloseMovementModal:
      typeof s.autoCloseMovementModal === 'boolean'
        ? s.autoCloseMovementModal
        : DEFAULT_SETTINGS.autoCloseMovementModal,
    scheduler: normalizeSchedulerSettings(s.scheduler),
    reminderInteractions: normalizeReminderInteractions(s.reminderInteractions),
    ...(Array.isArray(s.maintenanceRoutines) && s.maintenanceRoutines.length > 0
      ? { maintenanceRoutines: normalizeMaintenanceRoutines(s.maintenanceRoutines) }
      : {}),
    ...(typeof s.aiWorkspacePath === 'string' && s.aiWorkspacePath.trim()
      ? { aiWorkspacePath: s.aiWorkspacePath.trim() }
      : {}),
    mcpBridgeEnabled: typeof s.mcpBridgeEnabled === 'boolean' ? s.mcpBridgeEnabled : true,
    customCategories: Array.isArray(s.customCategories)
      ? s.customCategories
          .filter((c): c is string => typeof c === 'string' && c.trim().length > 0)
          .map((c) => c.trim())
      : undefined,
  };
}

/**
 * Salva o aggiorna le impostazioni dell'applicazione in IndexedDB.
 */
export async function saveSettings(settings: AppSettings): Promise<void> {
  const normalized = normalizeSettings(settings);
  await putItem(STORES.METADATA, { key: 'settings', value: normalized });
}

/**
 * Ripristina esclusivamente le impostazioni di default su IndexedDB,
 * senza toccare componenti, eventi, upgrade o flag di inizializzazione.
 */
export async function resetSettings(): Promise<AppSettings> {
  const defaults: AppSettings = { ...DEFAULT_SETTINGS, language: detectSystemLocale() };
  await putItem(STORES.METADATA, { key: 'settings', value: defaults });
  return defaults;
}

/**
 * Carica l'intero database da IndexedDB (Single Source of Truth).
 */
export async function loadFullDatabase(): Promise<DatabaseSchema> {
  let components: Component[] = [];
  let events: ComponentEvent[] = [];
  let upgrades: Upgrade[] = [];
  let checkpoints: Checkpoint[] = [];
  let metadataList: Array<{ key: string; value: unknown }> = [];
  let maintenance: MaintenanceEntry[] = [];
  let tuningProfiles: TuningProfile[] = [];
  let optimizationHistory: OptimizationExecutionRecord[] = [];

  const readSnapshot = getOptionalIdbFn<typeof idbModule.readAllStoresSnapshot>('readAllStoresSnapshot');
  if (readSnapshot) {
    const snap = await readSnapshot();
    components = snap.components;
    events = snap.events;
    upgrades = snap.upgrades;
    checkpoints = snap.checkpoints;
    metadataList = snap.metadata;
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

    if (STORES.MAINTENANCE) {
      try {
        maintenance = await getAllFromStore<MaintenanceEntry>(STORES.MAINTENANCE);
      } catch {
        maintenance = [];
      }
    }

    if (STORES.TUNING) {
      try {
        tuningProfiles = await getAllFromStore<TuningProfile>(STORES.TUNING);
      } catch {
        tuningProfiles = [];
      }
    }

    if (STORES.OPTIMIZATION_HISTORY) {
      try {
        optimizationHistory = await getAllFromStore<OptimizationExecutionRecord>(STORES.OPTIMIZATION_HISTORY);
      } catch {
        optimizationHistory = [];
      }
    }
  }

  const settingsEntry = metadataList.find((m) => m.key === 'settings');
  // Prima installazione (nessun record impostazioni): adotta la lingua di sistema.
  // Gli utenti esistenti mantengono la lingua salvata (o l'italiano legacy pre-i18n).
  const settings = settingsEntry
    ? normalizeSettings(settingsEntry.value)
    : normalizeSettings({ language: detectSystemLocale() });

  return {
    schemaVersion: CURRENT_SCHEMA_VERSION,
    appVersion: APP_VERSION,
    lastModified: new Date().toISOString(),
    settings,
    components,
    events,
    upgrades,
    checkpoints,
    maintenance,
    tuningProfiles,
    optimizationHistory,
  };
}

/**
 * Salva o aggiorna un componente su IndexedDB.
 */
export async function saveComponent(component: Component): Promise<void> {
  const updatedComponent: Component = {
    ...component,
    updatedAt: new Date().toISOString(),
  };
  await putItem(STORES.COMPONENTS, updatedComponent);
}

/**
 * Salva o aggiorna un evento su IndexedDB con verifica di integrità referenziale.
 */
export async function saveEvent(
  event: ComponentEvent,
  locale: SupportedLocale = 'it'
): Promise<void> {
  const saveAtomic = getOptionalIdbFn<typeof idbModule.saveEventAtomic>('saveEventAtomic');
  if (saveAtomic) {
    await saveAtomic(event, locale);
    return;
  }
  const existingComponent = await getByIdFromStore<Component>(STORES.COMPONENTS, event.componentId);
  if (!existingComponent) {
    throw new Error(
      translate(locale, 'storage_err_ref_integrity_comp', { id: event.componentId })
    );
  }
  await putItem(STORES.EVENTS, event);
}

/**
 * Salva o aggiorna un upgrade su IndexedDB.
 */
export async function saveUpgrade(upgrade: Upgrade): Promise<void> {
  await putItem(STORES.UPGRADES, upgrade);
}

/**
 * Esegue il commit atomico dell'Upgrade su IndexedDB.
 * Salva il nuovo componente (se creato), tutti gli eventi collegati (INSTALL, UNINSTALL, SALE, PURCHASE)
 * e il record dell'Upgrade in un'unica transazione ACID multi-store.
 */
export async function commitUpgradeTransaction(params: SaveUpgradeAtomicParams): Promise<void> {
  await saveUpgradeAtomic(params);
}

/**
 * Salva una lista di eventi in una singola transazione atomica.
 * Usato da replaceComponent, recordSale, recordGift, recordDisposal per garantire che le sequenze di eventi
 * siano persistite atomicamente (tutte o nessuna).
 */
export async function commitEventsAtomic(events: ComponentEvent[]): Promise<void> {
  await saveEventsAtomic(events);
}

/**
 * Salva un componente ed eventuali eventi correlati (es. PURCHASE iniziale) in una singola transazione atomica IDB.
 */
export async function commitComponentWithEventsAtomic(
  component: Component,
  events: ComponentEvent[] = [],
  receipt?: ComponentReceipt
): Promise<void> {
  await saveComponentWithEventsAtomic({ component, events, receipt });
}

/**
 * Salva in un'unica transazione atomica ACID multipli componenti con i rispettivi eventi
 * e opzionalmente aggiorna le impostazioni del setup (usato da Quick Setup).
 */
export async function commitBatchComponentsWithEventsAtomic(
  items: BatchComponentWithEventsItem[],
  settingsToUpdate?: AppSettings
): Promise<void> {
  await saveBatchComponentsWithEventsAtomic(items, settingsToUpdate);
}

/**
 * Commits a validated AiPatchCommitPayload atomically into IndexedDB.
 */
export async function commitAiPatchAtomic(payload: AiPatchCommitPayload): Promise<void> {
  await applyAiPatchAtomic({
    mode: payload.mode,
    componentsToPut: payload.componentsToPut,
    eventsToPut: payload.eventsToPut,
    upgradesToPut: payload.upgradesToPut,
    maintenanceToPut: payload.maintenanceToPut,
    tuningProfilesToPut: payload.tuningProfilesToPut,
    settingsToSave: payload.settingsToSave ? normalizeSettings(payload.settingsToSave) : undefined,
  });
}

/**
 * Elimina un componente e a cascata tutti i suoi eventi ed upgrade collegati da IndexedDB.
 * Operazione atomica: componente, eventi e upgrade vengono eliminati in una singola transazione IDB.
 */
export async function deleteComponent(componentId: string): Promise<void> {
  await deleteComponentCascade(componentId);
}

/**
 * Elimina un singolo evento da IndexedDB.
 */
export async function deleteEvent(eventId: string): Promise<void> {
  const deleteCascade = getOptionalIdbFn<typeof idbModule.deleteEventCascade>('deleteEventCascade');
  if (deleteCascade) {
    await deleteCascade(eventId);
    return;
  }
  await deleteItemFromStore(STORES.EVENTS, eventId);
}

export {
  exportDatabaseToJSON,
  validateImportJSON,
  executeImport,
  importDatabaseFromJSON,
  getLastExportedAt,
  setLastExportedAt,
  exportComponentsToCSV,
  exportEventsToCSV,
  downloadFile,
} from './backupService';

export {
  getAllCheckpoints,
  getCheckpointById,
  saveCheckpointAtomic,
  deleteCheckpointAtomic,
  getAllReceipts,
  getReceiptsByComponentId,
  getReceiptById,
  saveReceiptAtomic,
  deleteReceiptAtomic,
  deleteReceiptsByComponentId,
  getAllMaintenanceEntries,
  getMaintenanceEntryById,
  saveMaintenanceEntryAtomic,
  deleteMaintenanceEntryAtomic,
  getAllTuningProfiles,
  getTuningProfileById,
  saveTuningProfileAtomic,
  deleteTuningProfileAtomic,
} from './indexedDB';

export {
  getAllOptimizationRecords,
  getOptimizationRecordById,
  saveOptimizationRecordAtomic as saveOptimizationRecord,
  deleteOptimizationRecordAtomic as deleteOptimizationRecord,
  clearOptimizationHistoryAtomic as clearOptimizationHistory,
} from './indexedDB';

export {
  normalizeSchedulerSettings,
  normalizeReminderInteractions,
};

/**
 * Verifica se il database locale è già stato inizializzato esplicitamente.
 */
export async function isDatabaseInitialized(): Promise<boolean> {
  const entry = await getByIdFromStore<{ key: string; value: unknown }>(
    STORES.METADATA,
    'initialized'
  );
  return Boolean(entry?.value);
}

/**
 * Imposta il flag di inizializzazione nel database.
 */
export async function setDatabaseInitialized(value: boolean = true): Promise<void> {
  await putItem(STORES.METADATA, { key: 'initialized', value });
}

/**
 * Svuota completamente il database IndexedDB in una singola transazione atomica (AUD-001)
 * e imposta esplicitamente il flag initialized a true,
 * in modo che un successivo ricaricamento non reinserisca l'auto-seed.
 */
export async function resetDatabase(): Promise<void> {
  await resetDatabaseAtomic();
}
