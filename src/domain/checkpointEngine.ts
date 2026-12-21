import {
  Component,
  ComponentCategory,
  ComponentEvent,
  InstallEvent,
  PurchaseEvent,
  ExtraExpenseEvent,
  Upgrade,
  Checkpoint,
  CheckpointComponentEntry,
  CheckpointDiscrepancy,
  CheckpointTrigger,
  SupportedLocale,
} from '../types';
import { translate } from '../locales/translator';
import { generateId } from '../utils/id';
import { getLocalDateISO, sortEventsChronologically } from './lifecycleEngine';
import { isValidISODateString, VALID_CATEGORIES, ValidationErrors } from './validators';

/**
 * Valida il nome di un Checkpoint.
 * Regole:
 * - Obbligatorio e non nullo.
 * - Lunghezza compresa tra 2 e 100 caratteri dopo il trim.
 */
export function validateCheckpointName(
  name: string | undefined | null,
  locale: SupportedLocale = 'it'
): { isValid: boolean; error?: string } {
  if (!name || typeof name !== 'string') {
    return { isValid: false, error: translate(locale, 'chk_err_name_required') };
  }

  const trimmed = name.trim();
  if (trimmed.length === 0) {
    return { isValid: false, error: translate(locale, 'chk_err_name_empty') };
  }
  if (trimmed.length < 2) {
    return { isValid: false, error: translate(locale, 'chk_err_min_len') };
  }
  if (trimmed.length > 100) {
    return { isValid: false, error: translate(locale, 'chk_err_max_len') };
  }

  return { isValid: true };
}

/**
 * Valida la coerenza e l'esistenza di un eventuale evento di ancoraggio temporale.
 * Se specificato, l'evento deve esistere e la sua data deve coincidere con la referenceDate del checkpoint.
 */
export function isAnchorEventValid(
  anchorEventId: string | null | undefined,
  events: ComponentEvent[],
  referenceDate?: string,
  locale: SupportedLocale = 'it'
): { isValid: boolean; error?: string } {
  if (!anchorEventId) {
    return { isValid: true };
  }

  const foundEvent = events.find((e) => e.id === anchorEventId);
  if (!foundEvent) {
    return {
      isValid: false,
      error: translate(locale, 'chk_err_anchor_missing'),
    };
  }

  if (referenceDate && foundEvent.date !== referenceDate) {
    return {
      isValid: false,
      error: translate(locale, 'chk_err_anchor_date_mismatch', {
        eventDate: foundEvent.date,
        referenceDate,
      }),
    };
  }

  return { isValid: true };
}

/**
 * Valida l'esistenza di un eventuale upgrade associato al checkpoint.
 */
export function isRelatedUpgradeValid(
  relatedUpgradeId: string | null | undefined,
  upgrades: Upgrade[],
  locale: SupportedLocale = 'it'
): { isValid: boolean; error?: string } {
  if (!relatedUpgradeId) {
    return { isValid: true };
  }

  const foundUpgrade = upgrades.find((u) => u.id === relatedUpgradeId);
  if (!foundUpgrade) {
    return {
      isValid: false,
      error: translate(locale, 'chk_err_related_upgrade_missing'),
    };
  }

  return { isValid: true };
}

/**
 * Valida la struttura formale e l'integrità di un oggetto Checkpoint.
 */
export function validateCheckpoint(
  checkpoint: Partial<Checkpoint>,
  locale: SupportedLocale = 'it'
): { isValid: boolean; errors: ValidationErrors } {
  const errors: ValidationErrors = {};

  // 1. Validazione Nome
  const nameResult = validateCheckpointName(checkpoint.name, locale);
  if (!nameResult.isValid && nameResult.error) {
    errors.name = nameResult.error;
  }

  // 2. Validazione Data di Riferimento
  if (!checkpoint.referenceDate || checkpoint.referenceDate.trim().length === 0) {
    errors.referenceDate = translate(locale, 'chk_err_ref_date_required');
  } else if (!isValidISODateString(checkpoint.referenceDate)) {
    errors.referenceDate = translate(locale, 'chk_err_ref_date_invalid_format');
  }

  // 3. Validazione Trigger
  const validTriggers: CheckpointTrigger[] = ['manual', 'suggested_upgrade', 'suggested_major'];
  if (!checkpoint.trigger || !validTriggers.includes(checkpoint.trigger)) {
    errors.trigger = translate(locale, 'chk_err_trigger_invalid');
  }

  // 4. Validazione Snapshot Componenti
  if (!Array.isArray(checkpoint.componentsSnapshot)) {
    errors.componentsSnapshot = translate(locale, 'chk_err_snapshot_not_array');
  } else {
    checkpoint.componentsSnapshot.forEach((entry, idx) => {
      if (!entry.name || entry.name.trim().length === 0) {
        errors[`componentsSnapshot[${idx}].name`] = translate(locale, 'chk_err_snapshot_name_missing');
      }
      if (!entry.category || !VALID_CATEGORIES.includes(entry.category)) {
        errors[`componentsSnapshot[${idx}].category`] = translate(locale, 'chk_err_snapshot_cat_invalid');
      }
      if (
        entry.purchasePrice !== undefined &&
        (typeof entry.purchasePrice !== 'number' || !Number.isFinite(entry.purchasePrice) || entry.purchasePrice < 0)
      ) {
        errors[`componentsSnapshot[${idx}].purchasePrice`] = translate(locale, 'chk_err_snapshot_price_neg');
      }
    });
  }

  // 5. Validazione Summary
  if (!checkpoint.summary) {
    errors.summary = translate(locale, 'chk_err_summary_required');
  } else {
    if (
      typeof checkpoint.summary.componentCount !== 'number' ||
      !Number.isFinite(checkpoint.summary.componentCount) ||
      checkpoint.summary.componentCount < 0
    ) {
      errors['summary.componentCount'] = translate(locale, 'chk_err_summary_count_neg');
    }
    if (
      typeof checkpoint.summary.rigPurchaseCost !== 'number' ||
      !Number.isFinite(checkpoint.summary.rigPurchaseCost) ||
      checkpoint.summary.rigPurchaseCost < 0
    ) {
      errors['summary.rigPurchaseCost'] = translate(locale, 'chk_err_summary_cost_neg');
    }
  }

  return {
    isValid: Object.keys(errors).length === 0,
    errors,
  };
}

/**
 * Crea deterministicamente un Checkpoint a partire da una configurazione di componenti montati.
 * Cattura lo snapshot leggero dei componenti e calcola le metriche di sintesi congelate.
 */
export function createCheckpointFromRig(params: {
  name: string;
  referenceDate?: string;
  notes?: string;
  trigger?: CheckpointTrigger;
  anchorEventId?: string | null;
  relatedUpgradeId?: string | null;
  installedComponents: Component[];
  events: ComponentEvent[];
  id?: string;
  createdAt?: string;
  locale?: SupportedLocale;
}): Checkpoint {
  const locale = params.locale ?? 'it';
  const nameValidation = validateCheckpointName(params.name, locale);
  if (!nameValidation.isValid) {
    throw new Error(nameValidation.error);
  }

  const refDate = params.referenceDate || getLocalDateISO();
  if (!isValidISODateString(refDate)) {
    throw new Error(translate(locale, 'chk_err_ref_date_invalid_value', { date: refDate }));
  }

  const categoryCounts: Partial<Record<ComponentCategory, number>> = {};
  let rigPurchaseCost = 0;

  // Costruisce lo snapshot congelato per ciascun componente montato
  const componentsSnapshot: CheckpointComponentEntry[] = params.installedComponents.map((comp) => {
    // Eventi del componente fino alla data di riferimento
    const compEvents = sortEventsChronologically(
      params.events.filter((e) => e.componentId === comp.id && e.date <= refDate)
    );

    // Trova l'ultimo evento di installazione per ricavare slot/posizione
    const latestInstall = [...compEvents].reverse().find((e) => e.type === 'INSTALL') as
      | InstallEvent
      | undefined;

    // Somma TUTTI gli eventi PURCHASE e tutte le EXTRA_EXPENSE (parità con financialEngine, DOM-MED-1)
    const purchaseEvents = compEvents.filter((e) => e.type === 'PURCHASE') as PurchaseEvent[];
    const purchaseTotal = purchaseEvents.reduce((sum, p) => sum + (p.price || 0), 0);

    const extraExpenses = compEvents.filter((e) => e.type === 'EXTRA_EXPENSE') as ExtraExpenseEvent[];
    const extraAmount = extraExpenses.reduce((sum, ex) => sum + (ex.amount || 0), 0);

    const hasCostEvents = purchaseEvents.length > 0 || extraExpenses.length > 0;
    const purchasePrice = hasCostEvents
      ? Number((purchaseTotal + extraAmount).toFixed(2))
      : undefined;

    if (purchasePrice !== undefined) {
      rigPurchaseCost += purchasePrice;
    }

    categoryCounts[comp.category] = (categoryCounts[comp.category] || 0) + 1;

    return {
      componentId: comp.id,
      name: comp.name,
      brand: comp.brand || '',
      model: comp.model || '',
      category: comp.category,
      slotOrLocation: latestInstall?.slotOrLocation,
      purchasePrice,
      notes: comp.notes,
    };
  });

  return {
    id: params.id || generateId(),
    name: params.name.trim(),
    referenceDate: refDate,
    createdAt: params.createdAt || new Date().toISOString(),
    notes: params.notes?.trim() || undefined,
    trigger: params.trigger || 'manual',
    anchorEventId: params.anchorEventId ?? null,
    relatedUpgradeId: params.relatedUpgradeId ?? null,
    componentsSnapshot,
    summary: {
      componentCount: componentsSnapshot.length,
      rigPurchaseCost: Number(rigPurchaseCost.toFixed(2)),
      categoryCounts,
    },
  };
}

/**
 * Ordina deterministicamente una lista di Checkpoint.
 * Criteri in ordine di priorità:
 * 1. referenceDate cronologica crescente (YYYY-MM-DD).
 * 2. Posizione temporale dell'anchorEventId nella sequenza ordinata degli eventi (per discriminare stati nello stesso giorno).
 * 3. createdAt crescente come fallback infra-giornaliero.
 * 4. id crescente per assoluto determinismo.
 */
export function sortCheckpointsChronologically(
  checkpoints: Checkpoint[],
  events: ComponentEvent[] = []
): Checkpoint[] {
  if (checkpoints.length <= 1) {
    return [...checkpoints];
  }

  // Pre-calcola l'indice di apparizione di ciascun evento nella sequenza cronologica
  const sortedEvents = events.length > 0 ? sortEventsChronologically(events) : [];
  const eventIndexMap = new Map<string, number>();
  sortedEvents.forEach((ev, idx) => {
    eventIndexMap.set(ev.id, idx);
  });

  return [...checkpoints].sort((a, b) => {
    // Tupla lessicografica totale transitiva: (referenceDate, hasResolvedAnchor, anchorIdx, createdAt, id) (DOM-HIGH-4)
    if (a.referenceDate !== b.referenceDate) {
      return a.referenceDate.localeCompare(b.referenceDate);
    }

    const idxA = a.anchorEventId ? eventIndexMap.get(a.anchorEventId) : undefined;
    const idxB = b.anchorEventId ? eventIndexMap.get(b.anchorEventId) : undefined;
    const hasA = idxA !== undefined ? 0 : 1;
    const hasB = idxB !== undefined ? 0 : 1;
    if (hasA !== hasB) {
      return hasA - hasB;
    }

    const normIdxA = idxA ?? Number.MAX_SAFE_INTEGER;
    const normIdxB = idxB ?? Number.MAX_SAFE_INTEGER;
    if (normIdxA !== normIdxB) {
      return normIdxA - normIdxB;
    }

    const createdA = a.createdAt || '';
    const createdB = b.createdAt || '';
    if (createdA !== createdB) {
      return createdA.localeCompare(createdB);
    }

    return a.id.localeCompare(b.id);
  });
}

/**
 * Determina se un'operazione su un componente o un upgrade è un candidato naturale
 * per suggerire all'utente di creare un nuovo Checkpoint.
 */
export function shouldSuggestCheckpoint(params: {
  upgrade?: Upgrade;
  event?: ComponentEvent;
  component?: Component;
}): { shouldSuggest: boolean; reason?: 'upgrade' | 'major_change' } {
  // Un upgrade generazionale è il caso primario di suggerimento
  if (params.upgrade) {
    return { shouldSuggest: true, reason: 'upgrade' };
  }

  // Modifiche strutturali fondanti (es. installazione di una scheda madre o processore)
  if (params.event && params.event.type === 'INSTALL') {
    if (params.component && (params.component.category === 'motherboard' || params.component.category === 'cpu')) {
      return { shouldSuggest: true, reason: 'major_change' };
    }
  }

  return { shouldSuggest: false };
}

/**
 * Analizza le eventuali discrepanze tra la fotografia immutabile congelata nel Checkpoint
 * e la configurazione attualmente ricostruita dagli Eventi alla medesima data storica.
 *
 * Rispetta la regola fondamentale:
 * "Time Travel = verità ricostruita dagli Events."
 * "Checkpoint = memoria storica esplicita dell'utente."
 *
 * Questa funzione è puramente informativa e NON modifica lo snapshot del Checkpoint.
 */
export function detectCheckpointDiscrepancy(
  checkpoint: Checkpoint,
  reconstructedComponents: Component[],
  events: ComponentEvent[] = []
): CheckpointDiscrepancy {
  const reconstructedMap = new Map(reconstructedComponents.map((c) => [c.id, c]));
  const snapshotIdSet = new Set(checkpoint.componentsSnapshot.map((entry) => entry.componentId));

  // Componenti congelati nel checkpoint che non risultano più montati secondo gli eventi
  const missingInReconstruction = checkpoint.componentsSnapshot.filter(
    (entry) => !reconstructedMap.has(entry.componentId)
  );

  // Componenti che risultano montati secondo gli eventi ma non erano presenti nello snapshot
  const addedInReconstruction = reconstructedComponents
    .filter((comp) => !snapshotIdSet.has(comp.id))
    .map((comp) => ({ id: comp.id, name: comp.name, category: comp.category }));

  // Calcola il costo totale di acquisto della configurazione ricostruita (parità con financialEngine, DOM-MED-1)
  let reconstructedCost = 0;
  for (const comp of reconstructedComponents) {
    const compEvents = events.filter((e) => e.componentId === comp.id && e.date <= checkpoint.referenceDate);
    const purchases = compEvents.filter((e) => e.type === 'PURCHASE') as PurchaseEvent[];
    const purchaseTotal = purchases.reduce((sum, p) => sum + (p.price || 0), 0);
    const extras = compEvents.filter((e) => e.type === 'EXTRA_EXPENSE') as ExtraExpenseEvent[];
    const extraTotal = extras.reduce((sum, ex) => sum + (ex.amount || 0), 0);
    reconstructedCost += purchaseTotal + extraTotal;
  }

  const costDifference = Number((reconstructedCost - checkpoint.summary.rigPurchaseCost).toFixed(2));
  const hasDiscrepancies =
    missingInReconstruction.length > 0 ||
    addedInReconstruction.length > 0 ||
    Math.abs(costDifference) > 0.009;

  return {
    hasDiscrepancies,
    missingInReconstruction,
    addedInReconstruction,
    costDifference,
  };
}

/**
 * Crea un Checkpoint a partire dalla configurazione hardware corrente della macchina.
 * La logica di dominio determina automaticamente i componenti montati, l'eventuale evento
 * di ancoraggio più recente tra quelli attivi, e la data di riferimento odierna.
 * L'UI non deve compiere assunzioni né hardcodare anchorEventId.
 */
export function createCheckpointFromCurrentRig(params: {
  name: string;
  notes?: string;
  trigger?: CheckpointTrigger;
  components: Component[];
  events: ComponentEvent[];
  installedComponents?: Component[];
  relatedUpgradeId?: string | null;
  referenceDate?: string;
  locale?: SupportedLocale;
}): Checkpoint {
  const refDate = params.referenceDate || getLocalDateISO();

  // Se i componenti montati non sono forniti esplicitamente, ricavali filtrando per stato attuale
  const installed = params.installedComponents || params.components.filter((c) => {
    const compEvents = params.events.filter((e) => e.componentId === c.id);
    const sorted = sortEventsChronologically(compEvents);
    const latestInstallOrUninstall = [...sorted]
      .reverse()
      .find((e) => e.type === 'INSTALL' || e.type === 'UNINSTALL');
    const isTerminal = sorted.some((e) => e.type === 'SALE' || e.type === 'GIFT' || e.type === 'DISPOSAL');
    return !isTerminal && latestInstallOrUninstall?.type === 'INSTALL';
  });

  // Trova l'evento più recente alla refDate su TUTTA la timeline (evita false discrepanze su UNINSTALL, DOM-HIGH-5)
  const eventsOnRefDate = sortEventsChronologically(
    params.events.filter((e) => e.date === refDate)
  );
  const latestEventOnRefDate = eventsOnRefDate.length > 0
    ? eventsOnRefDate[eventsOnRefDate.length - 1]
    : undefined;

  const anchorEventId = latestEventOnRefDate ? latestEventOnRefDate.id : null;

  return createCheckpointFromRig({
    name: params.name,
    referenceDate: refDate,
    notes: params.notes,
    trigger: params.trigger || 'manual',
    anchorEventId,
    relatedUpgradeId: params.relatedUpgradeId,
    installedComponents: installed,
    events: params.events,
    locale: params.locale,
  });
}

/**
 * Crea un Checkpoint catturando fedelmente una precisa posizione temporale (Time Travel).
 * La logica di dominio deriva i componenti montati e le spese a quel punto temporale esatto.
 */
export function createCheckpointFromTemporalPosition(params: {
  name: string;
  notes?: string;
  trigger?: CheckpointTrigger;
  position: { date: string; anchorEventId?: string | null; boundary?: string };
  installedComponents: Component[];
  events: ComponentEvent[];
  relatedUpgradeId?: string | null;
  locale?: SupportedLocale;
}): Checkpoint {
  return createCheckpointFromRig({
    name: params.name,
    referenceDate: params.position.date,
    notes: params.notes,
    trigger: params.trigger || 'manual',
    anchorEventId: params.position.anchorEventId || null,
    relatedUpgradeId: params.relatedUpgradeId,
    installedComponents: params.installedComponents,
    events: params.events,
    locale: params.locale,
  });
}

/**
 * Aggiorna esclusivamente i metadati modificabili (nome e note) di un Checkpoint.
 * Preserva integralmente e inviolabilmente lo snapshot dei componenti e i dati di sintesi congelati.
 */
export function updateCheckpointMetadata(
  checkpoint: Checkpoint,
  updates: { name?: string; notes?: string },
  locale: SupportedLocale = 'it'
): Checkpoint {
  if (updates.name !== undefined) {
    const val = validateCheckpointName(updates.name, locale);
    if (!val.isValid) {
      throw new Error(val.error);
    }
  }

  return {
    ...checkpoint,
    name: updates.name !== undefined ? updates.name.trim() : checkpoint.name,
    notes: updates.notes !== undefined ? updates.notes.trim() || undefined : checkpoint.notes,
  };
}

