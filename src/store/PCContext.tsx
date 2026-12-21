import React, { createContext, useContext, useEffect, useState, useMemo, useRef, ReactNode } from 'react';
import {
  Component,
  ComponentCategory,
  ComponentEvent,
  PurchaseEvent,
  InstallEvent,
  UninstallEvent,
  Upgrade,
  AppSettings,
  DatabaseSchema,
  ComponentComputedState,
  SaleEvent,
  ExtraExpenseEvent,
  GiftEvent,
  DisposalEvent,
  UpgradeExecutionInput,
  RigStatsSummary,
  Checkpoint,
  CheckpointTrigger,
  TemporalPosition,
  ComponentReceipt,
  WarrantyInfo,
  MaintenanceEntry,
  MaintenanceEntryInput,
  TuningProfile,
  TuningProfileInput,
  OptimizationExecutionRecord,
  CreateOptimizationRecordInput,
  SchedulerSettings,
  ReminderInteraction,
  MaintenanceReminder,
  OptimizationRecommendation,
  SystemFactsInput,
  SupportedCurrency,
  AiPatchCommitPayload,
  InstalledComponentItem,
} from '../types';
export type { InstalledComponentItem } from '../types';
import { validateReceiptPayload } from '../domain/receiptValidation';
import {
  isSupportedCurrency,
  getCurrencySymbol,
} from '../locales/currencyRegistry';
import { APP_VERSION } from '../constants/version';
import {
  loadFullDatabase,
  saveComponent,
  saveEvent,
  saveUpgrade,
  saveCheckpointAtomic,
  deleteCheckpointAtomic,
  commitUpgradeTransaction,
  commitEventsAtomic,
  commitComponentWithEventsAtomic,
  commitBatchComponentsWithEventsAtomic,
  BatchComponentWithEventsItem,
  commitAiPatchAtomic,
  deleteComponent as dbDeleteComponent,
  deleteEvent as dbDeleteEvent,
  isDatabaseInitialized,
  setDatabaseInitialized,
  saveSettings,
  resetSettings,
  DEFAULT_SETTINGS,
  normalizeSettings,
  getReceiptsByComponentId,
  saveReceiptAtomic,
  deleteReceiptAtomic,
  saveMaintenanceEntryAtomic,
  deleteMaintenanceEntryAtomic,
  saveTuningProfileAtomic,
  deleteTuningProfileAtomic,
  saveOptimizationRecord,
  deleteOptimizationRecord,
  clearOptimizationHistory,
} from '../storage';
import {
  computeTotalPurchased,
  computeTotalRecovered,
  computeHistoricalNetCost,
  computeCurrentRigCost,
  computeComponentComputedState,
  computeComponentStatus,
  sortEventsChronologically,
  validateComponent,
  validatePurchaseEvent,
  validateInstallEvent,
  validateUninstallEvent,
  validateSaleEvent,
  validateExtraExpenseEvent,
  validateGiftEvent,
  validateDisposalEvent,
  validateUpgrade,
  canDeleteEvent,
  canUpdateEvent,
  computeRigStats,
  createCheckpointFromCurrentRig,
  createCheckpointFromTemporalPosition,
  updateCheckpointMetadata,
  getConfigurationAtPosition,
  getEventsUpToPosition,
  computeWarrantyInfo,
  findPurchaseEvent,
  validateMaintenanceEntry,
  validateTuningProfile,
  createOptimizationExecutionRecord,
  validateOptimizationExecutionRecord,
  sortOptimizationRecords,
  normalizeSchedulerSettings,
  normalizeReminderInteractions,
  evaluateMaintenanceReminders,
  extractLocalDateString,
  isValidISODateString,
} from '../domain';
import { generateId } from '../utils/id';
import { translate, type TranslationKey, type TranslationParams } from '../locales/translator';
import { detectSystemLocale } from '../locales/registry';

export interface ComponentInput {
  name: string;
  brand?: string;
  model?: string;
  category: ComponentCategory;
  serialNumber?: string;
  notes?: string;
}

export interface InitialPurchaseInput {
  price: number;
  date: string;
  store?: string;
  condition?: 'new' | 'used';
  warrantyExpiryDate?: string;
  notes?: string;
  initialReceipt?: {
    fileName: string;
    fileType: string;
    fileSize: number;
    dataUrl: string;
    notes?: string;
  };
}

export interface InstallInput {
  date: string;
  slotOrLocation?: string;
  notes?: string;
}

export interface UninstallInput {
  date: string;
  reason?: UninstallEvent['reason'];
  notes?: string;
}

export interface SaleInput {
  date: string;
  price: number;
  platform?: string;
  buyer?: string;
  shippingCost?: number;
  fees?: number;
  notes?: string;
}

export interface ExtraExpenseInput {
  date: string;
  amount: number;
  description: string;
  notes?: string;
}

export interface GiftInput {
  date: string;
  recipient?: string;
  notes?: string;
}

export interface DisposalInput {
  date: string;
  disposalMethod: 'recycled' | 'broken_discarded' | 'eco_center';
  notes?: string;
}

export interface QuickSetupImportItem {
  category: ComponentCategory;
  brand: string;
  model: string;
  serialNumber?: string;
  notes?: string;
  purchasePrice?: number;
  slotOrLocation?: string;
}

export interface QuickSetupImportInput {
  rigName: string;
  rigDescription?: string;
  buildYear: number;
  currency?: SupportedCurrency;
  components: QuickSetupImportItem[];
}

export interface StoreNotification {
  type: 'success' | 'error';
  message: string;
}



export interface PCStoreState {
  components: Component[];
  events: ComponentEvent[];
  upgrades: Upgrade[];
  settings: AppSettings;
  isLoading: boolean;
  error: string | null;
  notification: StoreNotification | null;

  // 4 Metriche Finanziarie Formalizzate
  totalPurchased: number;
  totalRecovered: number;
  historicalNetCost: number;
  currentRigCost: number;

  // Riepilogo Statistiche di Dominio
  rigStats: RigStatsSummary;

  // Azioni di Notifica
  dismissNotification: () => void;
  showNotification: (type: 'success' | 'error', message: string) => void;

  // Azioni di Dominio / Componenti
  reloadFromDB: () => Promise<void>;
  createComponentWithOptionalPurchase: (
    componentInput: ComponentInput,
    purchaseInput?: InitialPurchaseInput
  ) => Promise<Component>;
  updateComponent: (
    id: string,
    updates: Partial<ComponentInput>
  ) => Promise<void>;
  deleteComponent: (id: string) => Promise<void>;

  // Azioni di Lifecycle & Movimentazione (Install / Uninstall / Sostituzione / Vendita / Spese / Dismissioni)
  installComponent: (componentId: string, input: InstallInput) => Promise<void>;
  uninstallComponent: (componentId: string, input: UninstallInput) => Promise<void>;
  replaceComponent: (
    oldComponentId: string,
    newComponentId: string,
    input: { date: string; slotOrLocation?: string; reason?: UninstallEvent['reason'] }
  ) => Promise<void>;
  recordSale: (componentId: string, input: SaleInput) => Promise<void>;
  recordExtraExpense: (componentId: string, input: ExtraExpenseInput) => Promise<void>;
  recordGift: (componentId: string, input: GiftInput) => Promise<void>;
  recordDisposal: (componentId: string, input: DisposalInput) => Promise<void>;
  executeUpgrade: (input: UpgradeExecutionInput) => Promise<Upgrade>;

  // Funzioni di lettura computate
  getComponentComputed: (id: string) => ComponentComputedState | undefined;
  getComponentEvents: (id: string) => ComponentEvent[];
  getInstalledComponents: () => InstalledComponentItem[];
  getAvailableForInstallComponents: (category?: ComponentCategory) => Component[];
  getSellableComponents: () => Component[];
  getNonTerminalComponents: () => Component[];

  // Azioni dirette per eventi/upgrade
  addEvent: (event: ComponentEvent) => Promise<void>;
  addUpgrade: (upgrade: Upgrade) => Promise<void>;
  removeEvent: (id: string) => Promise<void>;
  deleteComponentEvent: (eventId: string, componentId: string) => Promise<void>;
  updateComponentEvent: (event: ComponentEvent) => Promise<void>;

  // Azioni Impostazioni & Personalizzazione
  updateSettings: (updates: Partial<AppSettings>) => Promise<void>;
  resetSettingsToDefault: () => Promise<void>;
  importQuickSetupData: (input: QuickSetupImportInput) => Promise<void>;
  applyAiPatch: (payload: AiPatchCommitPayload) => Promise<void>;

  // Checkpoint & Memoria Storica Congelata
  checkpoints: Checkpoint[];
  createCheckpointFromCurrent: (input: { name: string; notes?: string }) => Promise<Checkpoint>;
  createCheckpointFromPosition: (input: {
    name: string;
    notes?: string;
    position: TemporalPosition;
    trigger?: CheckpointTrigger;
    relatedUpgradeId?: string | null;
  }) => Promise<Checkpoint>;
  updateCheckpoint: (id: string, updates: { name?: string; notes?: string }) => Promise<void>;
  deleteCheckpoint: (id: string) => Promise<void>;

  // Cassaforte Ricevute & Garanzie (Task 1)
  getComponentWarranty: (componentId: string) => WarrantyInfo;
  getComponentReceipts: (componentId: string) => Promise<ComponentReceipt[]>;
  uploadReceipt: (
    componentId: string,
    fileData: { fileName: string; fileType: string; fileSize: number; dataUrl: string },
    notes?: string,
    eventId?: string
  ) => Promise<ComponentReceipt>;
  deleteReceipt: (receiptId: string) => Promise<void>;

  // Registro Manutenzione (Sessione 4)
  maintenanceEntries: MaintenanceEntry[];
  addMaintenanceEntry: (input: MaintenanceEntryInput) => Promise<MaintenanceEntry>;
  updateMaintenanceEntry: (id: string, updates: Partial<MaintenanceEntryInput>) => Promise<void>;
  deleteMaintenanceEntry: (id: string) => Promise<void>;
  getMaintenanceForComponent: (componentId: string) => MaintenanceEntry[];

  // Tuning Journal (Sessione 4)
  tuningProfiles: TuningProfile[];
  addTuningProfile: (input: TuningProfileInput) => Promise<TuningProfile>;
  updateTuningProfile: (id: string, updates: Partial<TuningProfileInput>) => Promise<void>;
  deleteTuningProfile: (id: string) => Promise<void>;
  getTuningProfilesForComponent: (componentId: string) => TuningProfile[];

  // Registro Storico Ottimizzazioni (PC Care Center - Tranche 4)
  optimizationHistory: OptimizationExecutionRecord[];
  recordOptimizationExecution: (input: CreateOptimizationRecordInput) => Promise<OptimizationExecutionRecord>;
  deleteOptimizationExecution: (id: string) => Promise<void>;
  clearOptimizationHistory: () => Promise<void>;

  // Smart Maintenance Scheduler (Tranche 2)
  schedulerSettings: SchedulerSettings;
  reminderInteractions: Record<string, ReminderInteraction>;
  maintenanceReminders: MaintenanceReminder[];
  updateSchedulerSettings: (updates: Partial<SchedulerSettings>) => Promise<void>;
  setReminderSnooze: (reminderId: string, snoozedUntil: string) => Promise<void>;
  clearReminderInteraction: (reminderId: string) => Promise<void>;
  markReminderNotified: (reminderId: string, notifiedDate?: string, cycleExecutionId?: string) => Promise<void>;
  computeMaintenanceReminders: (
    recommendations?: OptimizationRecommendation[],
    facts?: SystemFactsInput,
    currentTimestamp?: string
  ) => MaintenanceReminder[];
}

export const PCContext = createContext<PCStoreState | null>(null);

export const PCProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
  const [data, setData] = useState<DatabaseSchema>({
    schemaVersion: 1,
    appVersion: APP_VERSION,
    lastModified: new Date().toISOString(),
    // Lingua non impostata finché IndexedDB non è caricato: l'I18nProvider usa
    // cache UI / lingua di sistema, evitando un flash in italiano al primo avvio.
    settings: { ...DEFAULT_SETTINGS, language: undefined },
    components: [],
    events: [],
    upgrades: [],
    checkpoints: [],
    maintenance: [],
    tuningProfiles: [],
    optimizationHistory: [],
  });

  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);
  const [notification, setNotification] = useState<StoreNotification | null>(null);
  const loadSeqRef = useRef<number>(0);
  const latestDataRef = useRef<DatabaseSchema>(data);
  const mutationQueueRef = useRef<Promise<unknown>>(Promise.resolve());

  useEffect(() => {
    latestDataRef.current = data;
  }, [data]);

  const enqueueMutation = <T,>(fn: () => Promise<T>): Promise<T> => {
    const run = mutationQueueRef.current.then(fn, fn);
    mutationQueueRef.current = run.then(
      () => undefined,
      () => undefined
    );
    return run;
  };

  const dismissNotification = () => setNotification(null);
  const showNotification = (type: 'success' | 'error', message: string) =>
    setNotification({ type, message });

  // Lingua attiva per i messaggi dello store e per le note auto-generate negli eventi.
  // Le note restano testo libero (nessuna migrazione): vengono scritte nella lingua attiva al momento della creazione.
  const lang = data.settings.language ?? detectSystemLocale();
  const tr = (key: TranslationKey, params?: TranslationParams): string => translate(lang, key, params);

  const reloadFromDB = async (opts?: { showLoading?: boolean }) => {
    const seq = ++loadSeqRef.current;
    const showLoading = Boolean(opts?.showLoading);
    try {
      if (showLoading) {
        setIsLoading(true);
      }
      setError(null);
      const initialized = await isDatabaseInitialized();
      const dbData = await loadFullDatabase();

      // Se IndexedDB non è mai stato inizializzato (primo avvio su installazione vergine)
      if (!initialized) {
        await setDatabaseInitialized(true);
      }

      if (seq !== loadSeqRef.current) {
        return;
      }
      latestDataRef.current = dbData;
      setData(dbData);
    } catch (err) {
      if (seq !== loadSeqRef.current) {
        return;
      }
      const msg = tr('store_load_error', { error: (err as Error).message });
      setError(msg);
      setNotification({ type: 'error', message: msg });
      throw err;
    } finally {
      if (showLoading && seq === loadSeqRef.current) {
        setIsLoading(false);
      }
    }
  };

  useEffect(() => {
    reloadFromDB({ showLoading: true }).catch(() => {});
  }, []);

  /**
   * Crea un nuovo componente con ID stabile e opzionalmente registra il primo acquisto.
   */
  const createComponentWithOptionalPurchase = async (
    componentInput: ComponentInput,
    purchaseInput?: InitialPurchaseInput
  ): Promise<Component> => {
    const compValidation = validateComponent(componentInput, lang);
    if (!compValidation.isValid) {
      const firstError = Object.values(compValidation.errors)[0];
      setNotification({ type: 'error', message: firstError });
      throw new Error(firstError);
    }

    const now = new Date().toISOString();
    const newComponent: Component = {
      id: generateId(),
      name: componentInput.name.trim(),
      brand: (componentInput.brand ?? '').trim(),
      model: (componentInput.model ?? '').trim(),
      category: componentInput.category,
      serialNumber: componentInput.serialNumber?.trim() || undefined,
      notes: componentInput.notes?.trim() || undefined,
      createdAt: now,
      updatedAt: now,
    };

    let purchaseEvent: PurchaseEvent | null = null;
    if (purchaseInput && purchaseInput.price !== undefined && purchaseInput.price !== null) {
      const purchaseValidation = validatePurchaseEvent({
        ...purchaseInput,
        componentId: newComponent.id,
      }, undefined, lang);

      if (!purchaseValidation.isValid) {
        const firstError = Object.values(purchaseValidation.errors)[0];
        setNotification({ type: 'error', message: firstError });
        throw new Error(firstError);
      }

      purchaseEvent = {
        id: generateId(),
        componentId: newComponent.id,
        type: 'PURCHASE',
        price: Number(purchaseInput.price),
        date: purchaseInput.date || now.split('T')[0],
        store: purchaseInput.store?.trim() || undefined,
        condition: purchaseInput.condition || 'new',
        warrantyExpiryDate: purchaseInput.warrantyExpiryDate?.trim() || undefined,
        notes: purchaseInput.notes?.trim() || undefined,
        createdAt: now,
      };
    }

    let receiptToSave: ComponentReceipt | undefined = undefined;
    if (purchaseInput?.initialReceipt) {
      const check = validateReceiptPayload(purchaseInput.initialReceipt);
      if (!check.valid) {
        const errMsg =
          check.code === 'size_exceeded'
            ? tr('store_receipt_too_large', {
                size: (purchaseInput.initialReceipt.fileSize / (1024 * 1024)).toFixed(1),
              })
            : check.code === 'unsupported_mime'
              ? tr('store_receipt_type_unsupported', {
                  type: purchaseInput.initialReceipt.fileType,
                })
              : tr('store_receipt_data_url_invalid', {
                  name: purchaseInput.initialReceipt.fileName,
                });
        showNotification('error', errMsg);
        throw new Error(errMsg);
      }
      receiptToSave = {
        id: generateId(),
        componentId: newComponent.id,
        eventId: purchaseEvent?.id,
        fileName: purchaseInput.initialReceipt.fileName.trim(),
        fileType: purchaseInput.initialReceipt.fileType,
        fileSize: purchaseInput.initialReceipt.fileSize,
        dataUrl: purchaseInput.initialReceipt.dataUrl,
        uploadedAt: now,
        notes: purchaseInput.initialReceipt.notes?.trim() || undefined,
      };
    }

    await commitComponentWithEventsAtomic(
      newComponent,
      purchaseEvent ? [purchaseEvent] : [],
      receiptToSave
    );

    await reloadFromDB();
    setNotification({
      type: 'success',
      message: tr('store_component_added', { name: newComponent.name }),
    });

    return newComponent;
  };

  /**
   * Modifica i dati anagrafici di un componente esistente.
   */
  const updateComponent = async (
    id: string,
    updates: Partial<ComponentInput>
  ): Promise<void> => {
    const existing = data.components.find((c) => c.id === id);
    if (!existing) {
      throw new Error(tr('store_component_not_found_id', { id }));
    }

    const mergedData: Partial<Component> = {
      ...existing,
      ...updates,
    };

    const validation = validateComponent(mergedData, lang);
    if (!validation.isValid) {
      const firstError = Object.values(validation.errors)[0];
      setNotification({ type: 'error', message: firstError });
      throw new Error(firstError);
    }

    const updatedComponent: Component = {
      ...existing,
      name: updates.name !== undefined ? updates.name.trim() : existing.name,
      brand: updates.brand !== undefined ? updates.brand.trim() : existing.brand,
      model: updates.model !== undefined ? updates.model.trim() : existing.model,
      category: updates.category || existing.category,
      serialNumber:
        updates.serialNumber !== undefined
          ? updates.serialNumber.trim() || undefined
          : existing.serialNumber,
      notes:
        updates.notes !== undefined ? updates.notes.trim() || undefined : existing.notes,
      updatedAt: new Date().toISOString(),
    };

    await saveComponent(updatedComponent);
    await reloadFromDB();
    setNotification({
      type: 'success',
      message: tr('store_component_updated', { name: updatedComponent.name }),
    });
  };

  /**
   * Elimina un componente e a cascata tutti i suoi eventi collegati.
   */
  const deleteComponent = async (id: string): Promise<void> => {
    const existing = data.components.find((c) => c.id === id);
    await dbDeleteComponent(id);
    await reloadFromDB();
    setNotification({
      type: 'success',
      message: existing
        ? tr('store_component_deleted_named', { name: existing.name })
        : tr('store_component_deleted'),
    });
  };

  /**
   * Installa un componente nel PC (crea evento INSTALL).
   */
  const installComponent = async (componentId: string, input: InstallInput): Promise<void> => {
    const comp = data.components.find((c) => c.id === componentId);
    if (!comp) {
      throw new Error(tr('store_component_not_found', { id: componentId }));
    }

    const compEvents = data.events.filter((e) => e.componentId === componentId);
    const currentStatus = computeComponentStatus(compEvents);

    const validation = validateInstallEvent(
      { componentId, date: input.date, slotOrLocation: input.slotOrLocation },
      currentStatus,
      undefined,
      lang
    );

    if (!validation.isValid) {
      const firstError = Object.values(validation.errors)[0];
      setNotification({ type: 'error', message: firstError });
      throw new Error(firstError);
    }

    const installEvent: InstallEvent = {
      id: generateId(),
      componentId,
      type: 'INSTALL',
      date: input.date,
      slotOrLocation: input.slotOrLocation?.trim() || undefined,
      notes: input.notes?.trim() || undefined,
      createdAt: new Date().toISOString(),
    };

    await saveEvent(installEvent, lang);
    await reloadFromDB();
    setNotification({
      type: 'success',
      message: tr('store_component_installed', { name: comp.name }),
    });
  };

  /**
   * Rimuove un componente montato nel PC (crea evento UNINSTALL).
   */
  const uninstallComponent = async (componentId: string, input: UninstallInput): Promise<void> => {
    const comp = data.components.find((c) => c.id === componentId);
    if (!comp) {
      throw new Error(tr('store_component_not_found', { id: componentId }));
    }

    const compEvents = data.events.filter((e) => e.componentId === componentId);
    const currentStatus = computeComponentStatus(compEvents);

    const validation = validateUninstallEvent(
      { componentId, date: input.date, reason: input.reason },
      currentStatus,
      undefined,
      lang
    );

    if (!validation.isValid) {
      const firstError = Object.values(validation.errors)[0];
      setNotification({ type: 'error', message: firstError });
      throw new Error(firstError);
    }

    const uninstallEvent: UninstallEvent = {
      id: generateId(),
      componentId,
      type: 'UNINSTALL',
      date: input.date,
      reason: input.reason || 'storage',
      notes: input.notes?.trim() || undefined,
      createdAt: new Date().toISOString(),
    };

    await saveEvent(uninstallEvent, lang);
    await reloadFromDB();
    setNotification({
      type: 'success',
      message: tr('store_component_uninstalled', { name: comp.name }),
    });
  };

  /**
   * Sostituzione semplice: rimuove il vecchio componente e installa il nuovo alla stessa data.
   */
  const replaceComponent = async (
    oldComponentId: string,
    newComponentId: string,
    input: { date: string; slotOrLocation?: string; reason?: UninstallEvent['reason'] }
  ): Promise<void> => {
    const oldComp = data.components.find((c) => c.id === oldComponentId);
    const newComp = data.components.find((c) => c.id === newComponentId);

    if (!oldComp || !newComp) {
      throw new Error(tr('store_replace_not_found'));
    }

    // Validazione lifecycle: il vecchio pezzo deve essere attualmente IN_USE
    const oldCompEvents = data.events.filter((e) => e.componentId === oldComponentId);
    const oldStatus = computeComponentStatus(oldCompEvents);
    if (oldStatus !== 'IN_USE') {
      const msg = tr('store_replace_old_not_in_use', { name: oldComp.name, status: oldStatus });
      setNotification({ type: 'error', message: msg });
      throw new Error(msg);
    }

    // Validazione lifecycle: il nuovo pezzo deve essere disponibile IN_STORAGE
    const newCompEvents = data.events.filter((e) => e.componentId === newComponentId);
    const newStatus = computeComponentStatus(newCompEvents);
    if (newStatus !== 'IN_STORAGE') {
      const msg = tr('store_replace_new_not_in_storage', { name: newComp.name, status: newStatus });
      setNotification({ type: 'error', message: msg });
      throw new Error(msg);
    }

    // Validazione data obbligatoria
    if (!input.date) {
      const msg = tr('store_replace_date_required');
      setNotification({ type: 'error', message: msg });
      throw new Error(msg);
    }

    const now = new Date().toISOString();

    // 1. Evento di rimozione del vecchio pezzo
    const uninstallEvent: UninstallEvent = {
      id: generateId(),
      componentId: oldComponentId,
      type: 'UNINSTALL',
      date: input.date,
      reason: input.reason || 'upgrade',
      notes: tr('store_note_replaced_with', { name: newComp.name }),
      createdAt: now,
    };

    // 2. Evento di montaggio del nuovo pezzo
    const installEvent: InstallEvent = {
      id: generateId(),
      componentId: newComponentId,
      type: 'INSTALL',
      date: input.date,
      slotOrLocation: input.slotOrLocation,
      notes: tr('store_note_replacement_for', { name: oldComp.name }),
      createdAt: now,
    };

    // Transazione atomica: UNINSTALL + INSTALL devono essere entrambi persistiti o nessuno.
    await commitEventsAtomic([uninstallEvent, installEvent]);
    await reloadFromDB();

    setNotification({
      type: 'success',
      message: tr('store_replace_done', { newName: newComp.name, oldName: oldComp.name }),
    });
  };

  const handleAddEvent = async (event: ComponentEvent) => {
    await saveEvent(event, lang);
    await reloadFromDB();
  };

  const handleAddUpgrade = async (upgrade: Upgrade) => {
    await saveUpgrade(upgrade);
    await reloadFromDB();
  };

  const handleRemoveEvent = async (id: string) => {
    await dbDeleteEvent(id);
    await reloadFromDB();
  };

  const handleDeleteComponentEvent = async (eventId: string, componentId: string) => {
    const compEvents = data.events.filter((e) => e.componentId === componentId);
    const check = canDeleteEvent(eventId, compEvents, lang);
    if (!check.canDelete) {
      const msg = check.error || tr('store_event_delete_denied');
      showNotification('error', msg);
      throw new Error(msg);
    }

    await dbDeleteEvent(eventId);
    await reloadFromDB();
    showNotification('success', tr('store_event_deleted'));
  };

  const handleUpdateComponentEvent = async (updatedEvent: ComponentEvent) => {
    const compEvents = data.events.filter((e) => e.componentId === updatedEvent.componentId);
    const check = canUpdateEvent(updatedEvent, compEvents, lang);
    if (!check.canUpdate) {
      const msg = check.error || tr('store_event_update_denied');
      showNotification('error', msg);
      throw new Error(msg);
    }

    await saveEvent(updatedEvent, lang);
    await reloadFromDB();
    showNotification('success', tr('store_event_updated'));
  };

  const getComponentComputed = (id: string): ComponentComputedState | undefined => {
    const component = data.components.find((c) => c.id === id);
    if (!component) return undefined;
    return computeComponentComputedState(component, data.events);
  };

  const getComponentEvents = (id: string): ComponentEvent[] => {
    return sortEventsChronologically(data.events.filter((e) => e.componentId === id));
  };

  /**
   * Restituisce tutti i componenti attualmente montati nel PC (stato IN_USE)
   * con le relative informazioni sull'ultimo evento di installazione.
   */
  const getInstalledComponents = (): InstalledComponentItem[] => {
    const result: InstalledComponentItem[] = [];

    for (const comp of data.components) {
      const computed = computeComponentComputedState(comp, data.events);

      if (computed.status === 'IN_USE') {
        const compEvents = data.events.filter((e) => e.componentId === comp.id);
        const installEvents = compEvents.filter((e): e is InstallEvent => e.type === 'INSTALL');
        const sortedInstalls = installEvents.length > 1 ? (sortEventsChronologically(installEvents) as InstallEvent[]) : installEvents;
        const lastInstall = sortedInstalls[sortedInstalls.length - 1];
        result.push({
          component: comp,
          lastInstallEvent: lastInstall,
          computed,
        });
      }
    }

    return result;
  };

  /**
   * Restituisce i componenti posseduti in magazzino (stato IN_STORAGE)
   * pronti per essere installati nel PC.
   */
  const getAvailableForInstallComponents = (category?: ComponentCategory): Component[] => {
    return data.components.filter((comp) => {
      if (category && comp.category !== category) return false;
      const compEvents = data.events.filter((e) => e.componentId === comp.id);
      const status = computeComponentStatus(compEvents);
      return status === 'IN_STORAGE';
    });
  };

  /**
   * Restituisce i componenti non ancora dismessi (non SOLD, non GIFTED, non DISPOSED).
   */
  const getNonTerminalComponents = (): Component[] => {
    return data.components.filter((comp) => {
      const compEvents = data.events.filter((e) => e.componentId === comp.id);
      const status = computeComponentStatus(compEvents);
      return status !== 'SOLD' && status !== 'GIFTED' && status !== 'DISPOSED';
    });
  };

  const getSellableComponents = (): Component[] => {
    return getNonTerminalComponents();
  };

  /**
   * Registra una vendita (SALE) su un componente esistente.
   * Se il componente è attualmente montato (IN_USE), registra prima uno smontaggio contestuale.
   */
  const recordSale = async (componentId: string, input: SaleInput): Promise<void> => {
    const component = data.components.find((c) => c.id === componentId);
    if (!component) {
      const msg = tr('store_component_not_found', { id: componentId });
      showNotification('error', msg);
      throw new Error(msg);
    }

    const compEvents = data.events.filter((e) => e.componentId === componentId);
    const currentStatus = computeComponentStatus(compEvents);
    const existingCompIds = new Set(data.components.map((c) => c.id));

    const validation = validateSaleEvent(
      { ...input, componentId },
      currentStatus,
      existingCompIds,
      lang
    );

    if (!validation.isValid) {
      const firstError = Object.values(validation.errors)[0];
      showNotification('error', firstError);
      throw new Error(firstError);
    }

    const now = new Date().toISOString();

    const eventsToCommit: ComponentEvent[] = [];

    // Se il pezzo è montato nel PC, effettua lo smontaggio preventivo per la vendita (atomico assieme a SALE)
    if (currentStatus === 'IN_USE') {
      const uninstallEvent: UninstallEvent = {
        id: generateId(),
        componentId,
        type: 'UNINSTALL',
        date: input.date,
        reason: 'upgrade',
        notes: tr('store_note_uninstalled_for_sale'),
        createdAt: now,
      };
      eventsToCommit.push(uninstallEvent);
    }

    const saleEvent: SaleEvent = {
      id: generateId(),
      componentId,
      type: 'SALE',
      date: input.date,
      price: Number(input.price),
      platform: input.platform?.trim() || undefined,
      buyer: input.buyer?.trim() || undefined,
      shippingCost: input.shippingCost !== undefined && !isNaN(input.shippingCost) ? Number(input.shippingCost) : undefined,
      fees: input.fees !== undefined && !isNaN(input.fees) ? Number(input.fees) : undefined,
      notes: input.notes?.trim() || undefined,
      createdAt: now,
    };
    eventsToCommit.push(saleEvent);

    await commitEventsAtomic(eventsToCommit);
    await reloadFromDB();

    const net = saleEvent.price - (saleEvent.shippingCost || 0) - (saleEvent.fees || 0);
    showNotification(
      'success',
      tr('store_sale_recorded', { name: component.name, net: net.toFixed(2) })
    );
  };

  /**
   * Registra una spesa accessoria (EXTRA_EXPENSE) collegata a un componente esistente.
   */
  const recordExtraExpense = async (
    componentId: string,
    input: ExtraExpenseInput
  ): Promise<void> => {
    const component = data.components.find((c) => c.id === componentId);
    if (!component) {
      const msg = tr('store_component_not_found', { id: componentId });
      showNotification('error', msg);
      throw new Error(msg);
    }

    const existingCompIds = new Set(data.components.map((c) => c.id));
    const validation = validateExtraExpenseEvent(
      { ...input, componentId },
      existingCompIds,
      lang
    );

    if (!validation.isValid) {
      const firstError = Object.values(validation.errors)[0];
      showNotification('error', firstError);
      throw new Error(firstError);
    }

    const now = new Date().toISOString();
    const expenseEvent: ExtraExpenseEvent = {
      id: generateId(),
      componentId,
      type: 'EXTRA_EXPENSE',
      date: input.date,
      amount: Number(input.amount),
      description: input.description.trim(),
      notes: input.notes?.trim() || undefined,
      createdAt: now,
    };

    await saveEvent(expenseEvent, lang);
    await reloadFromDB();

    showNotification(
      'success',
      tr('store_expense_recorded', { amount: expenseEvent.amount.toFixed(2), name: component.name })
    );
  };

  /**
   * Registra una donazione/regalo (GIFT) per un componente.
   */
  const recordGift = async (componentId: string, input: GiftInput): Promise<void> => {
    const component = data.components.find((c) => c.id === componentId);
    if (!component) {
      const msg = tr('store_component_not_found', { id: componentId });
      showNotification('error', msg);
      throw new Error(msg);
    }

    const compEvents = data.events.filter((e) => e.componentId === componentId);
    const currentStatus = computeComponentStatus(compEvents);
    const existingCompIds = new Set(data.components.map((c) => c.id));

    const validation = validateGiftEvent(
      { ...input, componentId },
      currentStatus,
      existingCompIds,
      lang
    );

    if (!validation.isValid) {
      const firstError = Object.values(validation.errors)[0];
      showNotification('error', firstError);
      throw new Error(firstError);
    }

    const now = new Date().toISOString();
    const eventsToCommit: ComponentEvent[] = [];

    if (currentStatus === 'IN_USE') {
      const uninstallEvent: UninstallEvent = {
        id: generateId(),
        componentId,
        type: 'UNINSTALL',
        date: input.date,
        reason: 'storage',
        notes: tr('store_note_uninstalled_for_gift'),
        createdAt: now,
      };
      eventsToCommit.push(uninstallEvent);
    }

    const giftEvent: GiftEvent = {
      id: generateId(),
      componentId,
      type: 'GIFT',
      date: input.date,
      recipient: input.recipient?.trim() || undefined,
      notes: input.notes?.trim() || undefined,
      createdAt: now,
    };
    eventsToCommit.push(giftEvent);

    await commitEventsAtomic(eventsToCommit);
    await reloadFromDB();

    showNotification(
      'success',
      tr('store_gift_recorded', { name: component.name })
    );
  };

  /**
   * Registra uno smaltimento (DISPOSAL) per un componente.
   */
  const recordDisposal = async (componentId: string, input: DisposalInput): Promise<void> => {
    const component = data.components.find((c) => c.id === componentId);
    if (!component) {
      const msg = tr('store_component_not_found', { id: componentId });
      showNotification('error', msg);
      throw new Error(msg);
    }

    const compEvents = data.events.filter((e) => e.componentId === componentId);
    const currentStatus = computeComponentStatus(compEvents);
    const existingCompIds = new Set(data.components.map((c) => c.id));

    const validation = validateDisposalEvent(
      { ...input, componentId },
      currentStatus,
      existingCompIds,
      lang
    );

    if (!validation.isValid) {
      const firstError = Object.values(validation.errors)[0];
      showNotification('error', firstError);
      throw new Error(firstError);
    }

    const now = new Date().toISOString();
    const eventsToCommit: ComponentEvent[] = [];

    if (currentStatus === 'IN_USE') {
      const uninstallEvent: UninstallEvent = {
        id: generateId(),
        componentId,
        type: 'UNINSTALL',
        date: input.date,
        reason: 'defect',
        notes: tr('store_note_uninstalled_for_disposal'),
        createdAt: now,
      };
      eventsToCommit.push(uninstallEvent);
    }

    const disposalEvent: DisposalEvent = {
      id: generateId(),
      componentId,
      type: 'DISPOSAL',
      date: input.date,
      disposalMethod: input.disposalMethod,
      notes: input.notes?.trim() || undefined,
      createdAt: now,
    };
    eventsToCommit.push(disposalEvent);

    await commitEventsAtomic(eventsToCommit);
    await reloadFromDB();

    showNotification(
      'success',
      tr('store_disposal_recorded', { name: component.name })
    );
  };

  /**
   * Esegue un Upgrade generazionale in modo atomico su IndexedDB.
   * Coordina in un'unica transazione ACID multi-store:
   * 1. Creazione nuovo componente (se mode === 'new')
   * 2. Registrazione PURCHASE nuovo componente (se indicato)
   * 3. Smontaggio UNINSTALL del vecchio componente (se montato IN_USE)
   * 4. Eventuale vendita SALE del vecchio componente (se richiesta)
   * 5. Installazione INSTALL del nuovo componente
   * 6. Creazione del record Upgrade
   * Se un qualsiasi passaggio fallisce, IndexedDB effettua il rollback totale.
   */
  const executeUpgrade = async (input: UpgradeExecutionInput): Promise<Upgrade> => {
    const validation = validateUpgrade(input, data.components, data.events, lang);
    if (!validation.isValid) {
      const firstError = Object.values(validation.errors)[0];
      showNotification('error', firstError);
      throw new Error(firstError);
    }

    const oldComp = data.components.find((c) => c.id === input.oldComponentId)!;
    const oldEvents = data.events.filter((e) => e.componentId === oldComp.id);
    const oldStatus = computeComponentStatus(oldEvents);

    const now = new Date().toISOString();
    const eventsToSave: ComponentEvent[] = [];
    let newCompToSave: Component | undefined = undefined;
    let targetNewId: string;
    let category: ComponentCategory;

    // 1. Nuovo componente: creazione anagrafica e acquisto contestuale (se mode === 'new')
    if (input.mode === 'new') {
      const newId = generateId();
      category = input.newComponentData!.category;
      newCompToSave = {
        id: newId,
        name: input.newComponentData!.name.trim(),
        brand: input.newComponentData!.brand?.trim() || '',
        model: input.newComponentData!.model?.trim() || '',
        category,
        notes: input.newComponentData!.notes?.trim() || undefined,
        createdAt: now,
        updatedAt: now,
      };

      if (input.newComponentData!.purchasePrice !== undefined) {
        const purchaseEvent: PurchaseEvent = {
          id: generateId(),
          componentId: newId,
          type: 'PURCHASE',
          date: input.date,
          price: Number(input.newComponentData!.purchasePrice),
          store: input.newComponentData!.store?.trim() || undefined,
          condition: input.newComponentData!.condition || 'new',
          warrantyExpiryDate: input.newComponentData!.warrantyExpiryDate || undefined,
          notes: input.newComponentData!.notes?.trim() || undefined,
          createdAt: now,
        };
        eventsToSave.push(purchaseEvent);
      }
      targetNewId = newId;
    } else {
      targetNewId = input.newComponentId!;
      const existingComp = data.components.find((c) => c.id === targetNewId)!;
      category = existingComp.category;
    }

    // 2. Smontaggio del vecchio componente se era montato nel PC
    if (oldStatus === 'IN_USE') {
      const uninstallEvent: UninstallEvent = {
        id: generateId(),
        componentId: oldComp.id,
        type: 'UNINSTALL',
        date: input.date,
        reason: 'upgrade',
        notes: input.notes?.trim()
          ? tr('store_note_uninstalled_for_upgrade_with_notes', { notes: input.notes.trim() })
          : tr('store_note_uninstalled_for_upgrade'),
        createdAt: now,
      };
      eventsToSave.push(uninstallEvent);
    }

    // 3. Eventuale vendita contestuale del vecchio componente
    if (input.saleOldComponent) {
      const saleEvent: SaleEvent = {
        id: generateId(),
        componentId: oldComp.id,
        type: 'SALE',
        date: input.date,
        price: Number(input.salePrice || 0),
        shippingCost: input.shippingCost !== undefined && !isNaN(input.shippingCost) ? Number(input.shippingCost) : undefined,
        fees: input.fees !== undefined && !isNaN(input.fees) ? Number(input.fees) : undefined,
        platform: input.platform?.trim() || undefined,
        buyer: input.buyer?.trim() || undefined,
        notes: input.saleNotes?.trim() || undefined,
        createdAt: now,
      };
      eventsToSave.push(saleEvent);
    }

    // 4. Montaggio del nuovo componente nel PC
    const installEvent: InstallEvent = {
      id: generateId(),
      componentId: targetNewId,
      type: 'INSTALL',
      date: input.date,
      slotOrLocation: input.slotOrLocation?.trim() || undefined,
      notes: tr('store_note_installed_via_upgrade', { name: oldComp.name }),
      createdAt: now,
    };
    eventsToSave.push(installEvent);

    // 5. Creazione record Upgrade relazionale
    const upgradeRecord: Upgrade = {
      id: generateId(),
      date: input.date,
      category,
      oldComponentId: oldComp.id,
      newComponentId: targetNewId,
      notes: input.notes?.trim() || undefined,
    };

    // 6. Commit Atomico Cross-Store su IndexedDB
    await commitUpgradeTransaction({
      newComponent: newCompToSave,
      eventsToSave,
      upgrade: upgradeRecord,
    });

    // 7. Ricaricamento deterministico dello stato
    await reloadFromDB();

    const targetName = newCompToSave ? newCompToSave.name : (data.components.find((c) => c.id === targetNewId)?.name || tr('store_upgrade_new_component_fallback'));
    showNotification(
      'success',
      tr('store_upgrade_recorded', { oldName: oldComp.name, newName: targetName })
    );

    return upgradeRecord;
  };

  /**
   * Aggiorna le impostazioni dell'applicazione in modo atomico e le persiste su IndexedDB.
   */
  const updateSettings = async (updates: Partial<AppSettings>) => {
    await enqueueMutation(async () => {
      const updated = normalizeSettings({ ...latestDataRef.current.settings, ...updates });
      await saveSettings(updated);
      const nextState: DatabaseSchema = {
        ...latestDataRef.current,
        settings: updated,
        lastModified: new Date().toISOString(),
      };
      latestDataRef.current = nextState;
      setData(nextState);
    });
  };

  /**
   * Ripristina esclusivamente le impostazioni di default, senza toccare componenti, eventi o upgrade.
   */
  const resetSettingsToDefault = async () => {
    const defaults = await resetSettings();
    setData((prev) => ({
      ...prev,
      settings: defaults,
      lastModified: new Date().toISOString(),
    }));
    showNotification('success', tr('store_settings_reset'));
  };

  // Metriche finanziarie calcolate
  const totalPurchased = useMemo(() => computeTotalPurchased(data.events), [data.events]);
  const totalRecovered = useMemo(() => computeTotalRecovered(data.events), [data.events]);
  const historicalNetCost = useMemo(() => computeHistoricalNetCost(data.events), [data.events]);
  const currentRigCost = useMemo(
    () => computeCurrentRigCost(data.components, data.events),
    [data.components, data.events]
  );

  const rigStats = useMemo(
    () => computeRigStats(data.components, data.events, data.upgrades),
    [data.components, data.events, data.upgrades]
  );

  /**
   * Creazione e gestione Checkpoint
   */
  const createCheckpointFromCurrent = async (input: { name: string; notes?: string }): Promise<Checkpoint> => {
    try {
      const newCheckpoint = createCheckpointFromCurrentRig({
        name: input.name,
        notes: input.notes,
        trigger: 'manual',
        components: data.components,
        events: data.events,
        locale: lang,
      });

      await saveCheckpointAtomic(newCheckpoint, lang);
      setData((prev) => ({
        ...prev,
        checkpoints: [...(prev.checkpoints || []), newCheckpoint],
      }));
      showNotification('success', tr('store_checkpoint_saved', { name: newCheckpoint.name }));
      return newCheckpoint;
    } catch (err) {
      const msg = tr('store_checkpoint_save_error', { error: (err as Error).message });
      showNotification('error', msg);
      throw err;
    }
  };

  const createCheckpointFromPosition = async (input: {
    name: string;
    notes?: string;
    position: TemporalPosition;
    trigger?: CheckpointTrigger;
    relatedUpgradeId?: string | null;
  }): Promise<Checkpoint> => {
    try {
      const installed = getConfigurationAtPosition(data.components, data.events, input.position);
      const relevantEvents = getEventsUpToPosition(data.events, input.position);

      const newCheckpoint = createCheckpointFromTemporalPosition({
        name: input.name,
        notes: input.notes,
        trigger: input.trigger || 'manual',
        position: input.position,
        installedComponents: installed,
        events: relevantEvents,
        relatedUpgradeId: input.relatedUpgradeId,
        locale: lang,
      });

      await saveCheckpointAtomic(newCheckpoint, lang);
      setData((prev) => ({
        ...prev,
        checkpoints: [...(prev.checkpoints || []), newCheckpoint],
      }));
      showNotification('success', tr('store_checkpoint_saved', { name: newCheckpoint.name }));
      return newCheckpoint;
    } catch (err) {
      const msg = tr('store_checkpoint_save_error', { error: (err as Error).message });
      showNotification('error', msg);
      throw err;
    }
  };

  const handleUpdateCheckpoint = async (id: string, updates: { name?: string; notes?: string }): Promise<void> => {
    try {
      const target = (data.checkpoints || []).find((c) => c.id === id);
      if (!target) {
        throw new Error(tr('store_checkpoint_not_found', { id }));
      }
      const updated = updateCheckpointMetadata(target, updates, lang);
      await saveCheckpointAtomic(updated, lang);
      setData((prev) => ({
        ...prev,
        checkpoints: (prev.checkpoints || []).map((c) => (c.id === id ? updated : c)),
      }));
      showNotification('success', tr('store_checkpoint_updated'));
    } catch (err) {
      const msg = tr('store_checkpoint_update_error', { error: (err as Error).message });
      showNotification('error', msg);
      throw err;
    }
  };

  const handleDeleteCheckpoint = async (id: string): Promise<void> => {
    try {
      await deleteCheckpointAtomic(id);
      setData((prev) => ({
        ...prev,
        checkpoints: (prev.checkpoints || []).filter((c) => c.id !== id),
      }));
      showNotification('success', tr('store_checkpoint_deleted'));
    } catch (err) {
      const msg = tr('store_checkpoint_delete_error', { error: (err as Error).message });
      showNotification('error', msg);
      throw err;
    }
  };

  const handleImportQuickSetupData = async (input: QuickSetupImportInput): Promise<void> => {
    try {
      const now = new Date().toISOString();
      const currentDate = now.split('T')[0];
      const currentYear = new Date().getFullYear();

      const installDate =
        input.buildYear === currentYear ? currentDate : `${input.buildYear}-01-01`;

      const selectedCurrency = input.currency && isSupportedCurrency(input.currency)
        ? input.currency
        : (data.settings.currency || 'EUR');

      const newSettings: AppSettings = {
        ...data.settings,
        rigName: input.rigName.trim() || tr('store_quick_setup_default_rig_name'),
        rigDescription: input.rigDescription?.trim() || '',
        buildYear: input.buildYear,
        quickSetupCompleted: true,
        currency: selectedCurrency,
        currencySymbol: getCurrencySymbol(selectedCurrency),
      };

      const getDefaultSlot = (cat: ComponentCategory): string => {
        switch (cat) {
          case 'cpu':
            return tr('store_slot_cpu');
          case 'gpu':
            return tr('store_slot_gpu');
          case 'motherboard':
            return tr('store_slot_motherboard');
          case 'ram':
            return tr('store_slot_ram');
          case 'storage':
            return tr('store_slot_storage');
          case 'psu':
            return tr('store_slot_psu');
          case 'case':
            return tr('store_slot_case');
          case 'cooling':
            return tr('store_slot_cooling');
          default:
            return tr('store_slot_default');
        }
      };

      const batchItems: BatchComponentWithEventsItem[] = input.components.map((item) => {
        const compId = generateId();
        const comp: Component = {
          id: compId,
          name: `${item.brand} ${item.model}`.trim(),
          brand: item.brand.trim() || 'Generic',
          model: item.model.trim() || 'Hardware Component',
          category: item.category,
          serialNumber: item.serialNumber?.trim() || undefined,
          notes: item.notes?.trim() || tr('store_note_quick_setup_component'),
          createdAt: now,
          updatedAt: now,
        };

        const compEvents: ComponentEvent[] = [];

        // Se l'utente ha indicato un prezzo d'acquisto reale, creiamo l'evento PURCHASE
        if (typeof item.purchasePrice === 'number' && !isNaN(item.purchasePrice) && item.purchasePrice > 0) {
          const purchaseEv: PurchaseEvent = {
            id: generateId(),
            componentId: compId,
            type: 'PURCHASE',
            date: installDate,
            price: item.purchasePrice,
            condition: 'new',
            notes: tr('store_note_quick_setup_price'),
            createdAt: now,
          };
          compEvents.push(purchaseEv);
        }

        const installEv: InstallEvent = {
          id: generateId(),
          componentId: compId,
          type: 'INSTALL',
          date: installDate,
          slotOrLocation: item.slotOrLocation || getDefaultSlot(item.category),
          notes: tr('store_note_quick_setup_install'),
          createdAt: now,
        };
        compEvents.push(installEv);

        return {
          component: comp,
          events: compEvents,
        };
      });

      await commitBatchComponentsWithEventsAtomic(batchItems, newSettings);
      await reloadFromDB();
      showNotification(
        'success',
        tr('store_quick_setup_done', { count: input.components.length })
      );
    } catch (err) {
      const msg = tr('store_quick_setup_error', { error: (err as Error).message });
      showNotification('error', msg);
      throw err;
    }
  };

  /**
   * Applies a deterministically validated AI ChangeSet atomically into IndexedDB.
   */
  const handleApplyAiPatch = async (payload: AiPatchCommitPayload): Promise<void> => {
    try {
      await commitAiPatchAtomic(payload);
      await reloadFromDB();
      const totalCount =
        payload.counts.componentsCreated +
        payload.counts.componentsUpdated +
        payload.counts.eventsAdded +
        payload.counts.upgradesAdded +
        payload.counts.maintenanceAdded +
        payload.counts.tuningAdded +
        payload.counts.routinesUpserted +
        (payload.counts.settingsChanged ? 1 : 0);
      showNotification('success', tr('ai_toast_patch_applied', { count: totalCount }));
    } catch (err) {
      const msg = tr('ai_toast_patch_error', { error: (err as Error).message });
      showNotification('error', msg);
      throw err;
    }
  };

  /**
   * Calcola lo stato di garanzia e i giorni residui per un componente.
   */
  const getComponentWarranty = (componentId: string): WarrantyInfo => {
    const compEvents = data.events.filter((e) => e.componentId === componentId);
    const purchase = findPurchaseEvent(compEvents);
    return computeWarrantyInfo(purchase, undefined, lang);
  };

  /**
   * Recupera on-demand tutte le ricevute associate a un componente.
   */
  const getComponentReceipts = async (componentId: string): Promise<ComponentReceipt[]> => {
    return getReceiptsByComponentId(componentId);
  };

  /**
   * Salva una ricevuta/fattura nella cassaforte locale di IndexedDB.
   */
  const uploadReceipt = async (
    componentId: string,
    fileData: { fileName: string; fileType: string; fileSize: number; dataUrl: string },
    notes?: string,
    eventId?: string
  ): Promise<ComponentReceipt> => {
    const comp = data.components.find((c) => c.id === componentId);
    if (!comp) {
      throw new Error(tr('store_component_not_found_id', { id: componentId }));
    }

    const receiptCheck = validateReceiptPayload(fileData);
    if (!receiptCheck.valid) {
      const err =
        receiptCheck.code === 'size_exceeded'
          ? tr('store_receipt_too_large', { size: (fileData.fileSize / (1024 * 1024)).toFixed(1) })
          : receiptCheck.code === 'unsupported_mime'
            ? tr('store_receipt_type_unsupported', { type: fileData.fileType })
            : tr('store_receipt_data_url_invalid', { name: fileData.fileName });
      showNotification('error', err);
      throw new Error(err);
    }

    const receipt: ComponentReceipt = {
      id: generateId(),
      componentId,
      eventId,
      fileName: fileData.fileName.trim(),
      fileType: fileData.fileType,
      fileSize: fileData.fileSize,
      dataUrl: fileData.dataUrl,
      uploadedAt: new Date().toISOString(),
      notes: notes?.trim() || undefined,
    };

    await saveReceiptAtomic(receipt);
    showNotification('success', tr('store_receipt_saved', { name: receipt.fileName }));
    return receipt;
  };

  /**
   * Elimina una ricevuta dalla cassaforte locale di IndexedDB.
   */
  const deleteReceipt = async (receiptId: string): Promise<void> => {
    await deleteReceiptAtomic(receiptId);
    showNotification('success', tr('store_receipt_deleted'));
  };

  // --- AZIONI REGISTRO MANUTENZIONE (SESSIONE 4) ---

  const addMaintenanceEntry = async (input: MaintenanceEntryInput): Promise<MaintenanceEntry> => {
    const validation = validateMaintenanceEntry(input, lang);
    if (!validation.isValid) {
      const firstError = Object.values(validation.errors)[0] || tr('store_maintenance_invalid');
      showNotification('error', firstError);
      throw new Error(firstError);
    }

    const nowIso = new Date().toISOString();
    const entry: MaintenanceEntry = {
      id: generateId(),
      date: input.date,
      type: input.type,
      title: input.title.trim(),
      description: input.description?.trim() || '',
      componentIds: input.componentIds && input.componentIds.length > 0 ? input.componentIds : undefined,
      cost: typeof input.cost === 'number' && !isNaN(input.cost) ? input.cost : undefined,
      productUsed: input.productUsed?.trim() || undefined,
      notes: input.notes?.trim() || undefined,
      nextDueDate: input.nextDueDate || undefined,
      source: input.source || 'manual',
      createdAt: nowIso,
      updatedAt: nowIso,
    };

    await saveMaintenanceEntryAtomic(entry);
    setData((prev) => ({
      ...prev,
      maintenance: [...(prev.maintenance || []), entry],
    }));
    showNotification('success', tr('store_maintenance_added', { title: entry.title }));
    return entry;
  };

  const updateMaintenanceEntry = async (
    id: string,
    updates: Partial<MaintenanceEntryInput>
  ): Promise<void> => {
    const existing = (data.maintenance || []).find((m) => m.id === id);
    if (!existing) {
      throw new Error(tr('store_maintenance_not_found', { id }));
    }

    const merged = { ...existing, ...updates };
    const validation = validateMaintenanceEntry(merged, lang);
    if (!validation.isValid) {
      const firstError = Object.values(validation.errors)[0] || tr('store_maintenance_invalid');
      showNotification('error', firstError);
      throw new Error(firstError);
    }

    const updatedEntry: MaintenanceEntry = {
      ...existing,
      ...updates,
      title: updates.title !== undefined ? updates.title.trim() : existing.title,
      description: updates.description !== undefined ? updates.description.trim() : existing.description,
      productUsed: updates.productUsed !== undefined ? updates.productUsed.trim() || undefined : existing.productUsed,
      notes: updates.notes !== undefined ? updates.notes.trim() || undefined : existing.notes,
      updatedAt: new Date().toISOString(),
    };

    await saveMaintenanceEntryAtomic(updatedEntry);
    setData((prev) => ({
      ...prev,
      maintenance: (prev.maintenance || []).map((m) => (m.id === id ? updatedEntry : m)),
    }));
    showNotification('success', tr('store_maintenance_updated', { title: updatedEntry.title }));
  };

  const deleteMaintenanceEntry = async (id: string): Promise<void> => {
    await deleteMaintenanceEntryAtomic(id);
    setData((prev) => ({
      ...prev,
      maintenance: (prev.maintenance || []).filter((m) => m.id !== id),
    }));
    showNotification('success', tr('store_maintenance_deleted'));
  };

  const getMaintenanceForComponent = (componentId: string): MaintenanceEntry[] => {
    return (data.maintenance || []).filter(
      (m) => m.componentIds && m.componentIds.includes(componentId)
    );
  };

  // --- AZIONI TUNING JOURNAL (SESSIONE 4) ---

  const addTuningProfile = async (input: TuningProfileInput): Promise<TuningProfile> => {
    const validation = validateTuningProfile(input, lang);
    if (!validation.isValid) {
      const firstError = Object.values(validation.errors)[0] || tr('store_tuning_invalid');
      showNotification('error', firstError);
      throw new Error(firstError);
    }

    const nowIso = new Date().toISOString();
    const profile: TuningProfile = {
      id: generateId(),
      name: input.name.trim(),
      componentId: input.componentId || undefined,
      category: input.category,
      date: input.date,
      type: input.type,
      parameters: input.parameters || {},
      stability: input.stability,
      benchmarks: input.benchmarks && input.benchmarks.length > 0 ? input.benchmarks : undefined,
      temperatures: input.temperatures || undefined,
      observedPowerWatts: typeof input.observedPowerWatts === 'number' && !isNaN(input.observedPowerWatts) ? input.observedPowerWatts : undefined,
      notes: input.notes?.trim() || undefined,
      createdAt: nowIso,
      updatedAt: nowIso,
    };

    await saveTuningProfileAtomic(profile);
    setData((prev) => ({
      ...prev,
      tuningProfiles: [...(prev.tuningProfiles || []), profile],
    }));
    showNotification('success', tr('store_tuning_added', { name: profile.name }));
    return profile;
  };

  const updateTuningProfile = async (
    id: string,
    updates: Partial<TuningProfileInput>
  ): Promise<void> => {
    const existing = (data.tuningProfiles || []).find((t) => t.id === id);
    if (!existing) {
      throw new Error(tr('store_tuning_not_found', { id }));
    }

    const merged = { ...existing, ...updates };
    const validation = validateTuningProfile(merged, lang);
    if (!validation.isValid) {
      const firstError = Object.values(validation.errors)[0] || tr('store_tuning_invalid');
      showNotification('error', firstError);
      throw new Error(firstError);
    }

    const updatedProfile: TuningProfile = {
      ...existing,
      ...updates,
      name: updates.name !== undefined ? updates.name.trim() : existing.name,
      notes: updates.notes !== undefined ? updates.notes.trim() || undefined : existing.notes,
      updatedAt: new Date().toISOString(),
    };

    await saveTuningProfileAtomic(updatedProfile);
    setData((prev) => ({
      ...prev,
      tuningProfiles: (prev.tuningProfiles || []).map((t) => (t.id === id ? updatedProfile : t)),
    }));
    showNotification('success', tr('store_tuning_updated', { name: updatedProfile.name }));
  };

  const deleteTuningProfile = async (id: string): Promise<void> => {
    await deleteTuningProfileAtomic(id);
    setData((prev) => ({
      ...prev,
      tuningProfiles: (prev.tuningProfiles || []).filter((t) => t.id !== id),
    }));
    showNotification('success', tr('store_tuning_deleted'));
  };

  const getTuningProfilesForComponent = (componentId: string): TuningProfile[] => {
    return (data.tuningProfiles || []).filter((t) => t.componentId === componentId);
  };

  const recordOptimizationExecution = async (
    input: CreateOptimizationRecordInput
  ): Promise<OptimizationExecutionRecord> => {
    const record = createOptimizationExecutionRecord(input);
    const validation = validateOptimizationExecutionRecord(record);
    if (!validation.isValid) {
      throw new Error(tr('store_optimization_record_invalid', { error: String(validation.error) }));
    }

    await saveOptimizationRecord(record);
    setData((prev) => {
      const currentList = prev.optimizationHistory || [];
      const updatedList = [record, ...currentList.filter((r) => r.id !== record.id)];
      return {
        ...prev,
        optimizationHistory: sortOptimizationRecords(updatedList),
      };
    });

    return record;
  };

  const deleteOptimizationExecution = async (id: string): Promise<void> => {
    await deleteOptimizationRecord(id);
    setData((prev) => ({
      ...prev,
      optimizationHistory: (prev.optimizationHistory || []).filter((r) => r.id !== id),
    }));
    showNotification('success', tr('store_optimization_entry_deleted'));
  };

  const handleClearOptimizationHistory = async (): Promise<void> => {
    await clearOptimizationHistory();
    setData((prev) => ({
      ...prev,
      optimizationHistory: [],
    }));
    showNotification('success', tr('store_optimization_history_cleared'));
  };

  // --- SMART MAINTENANCE SCHEDULER (TRANCHE 2) ---

  const schedulerSettings: SchedulerSettings = useMemo(
    () => normalizeSchedulerSettings(data.settings.scheduler),
    [data.settings.scheduler]
  );

  const reminderInteractions: Record<string, ReminderInteraction> = useMemo(
    () => normalizeReminderInteractions(data.settings.reminderInteractions),
    [data.settings.reminderInteractions]
  );

  const maintenanceReminders: MaintenanceReminder[] = useMemo(() => {
    return evaluateMaintenanceReminders({
      recommendations: [],
      maintenanceEntries: data.maintenance || [],
      routines: data.settings.maintenanceRoutines || [],
      optimizationHistory: data.optimizationHistory || [],
      settings: schedulerSettings,
      interactions: reminderInteractions,
      currentTimestamp: new Date().toISOString(),
      dateFormat: data.settings.dateFormat,
      locale: lang,
    });
  }, [data.maintenance, data.settings.maintenanceRoutines, data.settings.dateFormat, data.optimizationHistory, schedulerSettings, reminderInteractions, lang]);

  const computeMaintenanceReminders = (
    recommendations: OptimizationRecommendation[] = [],
    facts?: SystemFactsInput,
    currentTimestamp?: string
  ): MaintenanceReminder[] => {
    return evaluateMaintenanceReminders({
      recommendations,
      facts,
      maintenanceEntries: data.maintenance || [],
      routines: data.settings.maintenanceRoutines || [],
      optimizationHistory: data.optimizationHistory || [],
      settings: schedulerSettings,
      interactions: reminderInteractions,
      currentTimestamp: currentTimestamp || new Date().toISOString(),
      dateFormat: data.settings.dateFormat,
      locale: lang,
    });
  };

  const updateSchedulerSettings = async (updates: Partial<SchedulerSettings>): Promise<void> => {
    await enqueueMutation(async () => {
      const currentSettings = latestDataRef.current.settings;
      const currentScheduler = normalizeSchedulerSettings(currentSettings.scheduler);
      const mergedScheduler = normalizeSchedulerSettings({ ...currentScheduler, ...updates });
      const updatedSettings: AppSettings = {
        ...currentSettings,
        scheduler: mergedScheduler,
      };
      await saveSettings(updatedSettings);
      const nextState: DatabaseSchema = {
        ...latestDataRef.current,
        settings: updatedSettings,
        lastModified: new Date().toISOString(),
      };
      latestDataRef.current = nextState;
      setData(nextState);
    });
  };

  const setReminderSnooze = async (reminderId: string, snoozedUntil: string): Promise<void> => {
    if (!reminderId || typeof reminderId !== 'string') {
      throw new Error(tr('store_reminder_id_invalid'));
    }
    if (!isValidISODateString(snoozedUntil)) {
      throw new Error(tr('store_snooze_date_invalid', { date: snoozedUntil }));
    }

    await enqueueMutation(async () => {
      const currentSettings = latestDataRef.current.settings;
      const currentInteractions = normalizeReminderInteractions(currentSettings.reminderInteractions);
      const existingInteraction = currentInteractions[reminderId] || { reminderId };
      const updatedInteractions: Record<string, ReminderInteraction> = {
        ...currentInteractions,
        [reminderId]: {
          ...existingInteraction,
          reminderId,
          snoozedUntil,
        },
      };

      const updatedSettings: AppSettings = {
        ...currentSettings,
        reminderInteractions: updatedInteractions,
      };
      await saveSettings(updatedSettings);
      const nextState: DatabaseSchema = {
        ...latestDataRef.current,
        settings: updatedSettings,
        lastModified: new Date().toISOString(),
      };
      latestDataRef.current = nextState;
      setData(nextState);
    });
  };

  const clearReminderInteraction = async (reminderId: string): Promise<void> => {
    if (!reminderId) return;
    await enqueueMutation(async () => {
      const currentSettings = latestDataRef.current.settings;
      const currentInteractions = normalizeReminderInteractions(currentSettings.reminderInteractions);
      if (!currentInteractions[reminderId]) return;

      const updatedInteractions = { ...currentInteractions };
      delete updatedInteractions[reminderId];

      const updatedSettings: AppSettings = {
        ...currentSettings,
        reminderInteractions: updatedInteractions,
      };
      await saveSettings(updatedSettings);
      const nextState: DatabaseSchema = {
        ...latestDataRef.current,
        settings: updatedSettings,
        lastModified: new Date().toISOString(),
      };
      latestDataRef.current = nextState;
      setData(nextState);
    });
  };

  const markReminderNotified = async (
    reminderId: string,
    notifiedDate?: string,
    cycleExecutionId?: string
  ): Promise<void> => {
    if (!reminderId || typeof reminderId !== 'string') {
      throw new Error(tr('store_reminder_id_invalid'));
    }
    const dateToSet = notifiedDate && isValidISODateString(notifiedDate)
      ? notifiedDate
      : extractLocalDateString(new Date().toISOString());

    await enqueueMutation(async () => {
      const currentSettings = latestDataRef.current.settings;
      const currentInteractions = normalizeReminderInteractions(currentSettings.reminderInteractions);
      const existingInteraction = currentInteractions[reminderId] || { reminderId };
      const updatedInteractions: Record<string, ReminderInteraction> = {
        ...currentInteractions,
        [reminderId]: {
          ...existingInteraction,
          reminderId,
          lastNotifiedDate: dateToSet,
          ...(cycleExecutionId ? { cycleExecutionId } : {}),
        },
      };

      const updatedSettings: AppSettings = {
        ...currentSettings,
        reminderInteractions: updatedInteractions,
      };
      await saveSettings(updatedSettings);
      const nextState: DatabaseSchema = {
        ...latestDataRef.current,
        settings: updatedSettings,
        lastModified: new Date().toISOString(),
      };
      latestDataRef.current = nextState;
      setData(nextState);
    });
  };

  const contextValue: PCStoreState = useMemo(
    () => ({
      components: data.components,
      events: data.events,
      upgrades: data.upgrades,
      settings: data.settings,
      checkpoints: data.checkpoints || [],
      isLoading,
      error,
      notification,
      totalPurchased,
      totalRecovered,
      historicalNetCost,
      currentRigCost,
      rigStats,
      dismissNotification,
      showNotification,
      reloadFromDB,
      createComponentWithOptionalPurchase,
      updateComponent,
      deleteComponent,
      installComponent,
      uninstallComponent,
      replaceComponent,
      recordSale,
      recordExtraExpense,
      recordGift,
      recordDisposal,
      executeUpgrade,
      getComponentComputed,
      getComponentEvents,
      getInstalledComponents,
      getAvailableForInstallComponents,
      getSellableComponents,
      getNonTerminalComponents,
      addEvent: handleAddEvent,
      addUpgrade: handleAddUpgrade,
      removeEvent: handleRemoveEvent,
      deleteComponentEvent: handleDeleteComponentEvent,
      updateComponentEvent: handleUpdateComponentEvent,
      updateSettings,
      resetSettingsToDefault,
      importQuickSetupData: handleImportQuickSetupData,
      applyAiPatch: handleApplyAiPatch,
      createCheckpointFromCurrent,
      createCheckpointFromPosition,
      updateCheckpoint: handleUpdateCheckpoint,
      deleteCheckpoint: handleDeleteCheckpoint,
      getComponentWarranty,
      getComponentReceipts,
      uploadReceipt,
      deleteReceipt,
      maintenanceEntries: data.maintenance || [],
      addMaintenanceEntry,
      updateMaintenanceEntry,
      deleteMaintenanceEntry,
      getMaintenanceForComponent,
      tuningProfiles: data.tuningProfiles || [],
      addTuningProfile,
      updateTuningProfile,
      deleteTuningProfile,
      getTuningProfilesForComponent,
      optimizationHistory: data.optimizationHistory || [],
      recordOptimizationExecution,
      deleteOptimizationExecution,
      clearOptimizationHistory: handleClearOptimizationHistory,
      schedulerSettings,
      reminderInteractions,
      maintenanceReminders,
      updateSchedulerSettings,
      setReminderSnooze,
      clearReminderInteraction,
      markReminderNotified,
      computeMaintenanceReminders,
    }),
    [
      data,
      isLoading,
      error,
      notification,
      totalPurchased,
      totalRecovered,
      historicalNetCost,
      currentRigCost,
      rigStats,
      schedulerSettings,
      reminderInteractions,
      maintenanceReminders,
    ]
  );

  return <PCContext.Provider value={contextValue}>{children}</PCContext.Provider>;
};

export function usePCStore(): PCStoreState {
  const context = useContext(PCContext);
  if (!context) {
    throw new Error(translate(detectSystemLocale(), 'store_hook_outside_provider'));
  }
  return context;
}
