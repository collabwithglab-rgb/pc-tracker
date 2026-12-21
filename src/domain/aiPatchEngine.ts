import {
  AI_PATCH_SCHEMA_VERSION,
  AiChangeSet,
  AiChangeSetMode,
  AiComponentUpsertInput,
  AiEventDraft,
  AiEventInput,
  AiMaintenanceInput,
  AiPatchCommitPayload,
  AiPatchPlanResult,
  AiPatchPlanSuccess,
  AiPatchPreviewItem,
  AiPatchValidationIssue,
  AiRoutineInput,
  AiSettingsPatch,
  AiTuningProfileInput,
  AiUpgradeInput,
  AppSettings,
  Component,
  ComponentCategory,
  ComponentEvent,
  DisposalEvent,
  EventType,
  ExtraExpenseEvent,
  GiftEvent,
  InstallEvent,
  MaintenanceEntry,
  MaintenanceRoutine,
  MaintenanceType,
  MAINTENANCE_TYPE_LABELS,
  PurchaseEvent,
  SaleEvent,
  SupportedLocale,
  TuningProfile,
  TuningStability,
  TuningType,
  TUNING_STABILITY_LABELS,
  TUNING_TYPE_LABELS,
  UninstallEvent,
  Upgrade,
} from '../types';
import {
  isValidISODateString,
  VALID_CATEGORIES,
  validateComponent,
  validateDisposalEvent,
  validateExtraExpenseEvent,
  validateGiftEvent,
  validateLifecycleSequence,
  validatePurchaseEvent,
  validateSaleEvent,
} from './validators';
import { computeComponentStatus, sortEventsChronologically } from './lifecycleEngine';
import { validateMaintenanceEntry } from './maintenanceEngine';
import { validateTuningProfile } from './tuningEngine';
import { normalizeMaintenanceRoutines, normalizeSchedulerSettings } from './maintenanceSchedulerEngine';
import { isSupportedLocale } from '../locales/registry';
import { isSupportedCurrency, getCurrencySymbol, DEFAULT_CURRENCY } from '../locales/currencyRegistry';
import { translate } from '../locales/translator';
import { generateId } from '../utils/id';

export interface AiPatchContextState {
  components: Component[];
  events: ComponentEvent[];
  upgrades: Upgrade[];
  maintenance: MaintenanceEntry[];
  tuningProfiles: TuningProfile[];
  settings: AppSettings;
}

export interface PlanAiPatchOptions {
  locale?: SupportedLocale;
  idGenerator?: () => string;
  nowIso?: string;
}

const VALID_EVENT_TYPES = new Set<EventType>([
  'PURCHASE',
  'INSTALL',
  'UNINSTALL',
  'SALE',
  'EXTRA_EXPENSE',
  'GIFT',
  'DISPOSAL',
]);

const VALID_MAINTENANCE_TYPES = new Set<string>(Object.keys(MAINTENANCE_TYPE_LABELS));
const VALID_TUNING_TYPES = new Set<string>(Object.keys(TUNING_TYPE_LABELS));
const VALID_TUNING_STABILITIES = new Set<string>(Object.keys(TUNING_STABILITY_LABELS));

const CATEGORY_ALIASES: Record<string, ComponentCategory> = {
  cpu: 'cpu',
  processor: 'cpu',
  processore: 'cpu',
  gpu: 'gpu',
  vga: 'gpu',
  graphics: 'gpu',
  'graphics card': 'gpu',
  'video card': 'gpu',
  'scheda video': 'gpu',
  motherboard: 'motherboard',
  mobo: 'motherboard',
  mainboard: 'motherboard',
  baseboard: 'motherboard',
  'scheda madre': 'motherboard',
  ram: 'ram',
  memory: 'ram',
  memoria: 'ram',
  storage: 'storage',
  ssd: 'storage',
  nvme: 'storage',
  hdd: 'storage',
  disk: 'storage',
  drive: 'storage',
  psu: 'psu',
  power: 'psu',
  'power supply': 'psu',
  alimentatore: 'psu',
  case: 'case',
  chassis: 'case',
  tower: 'case',
  cooling: 'cooling',
  cooler: 'cooling',
  aio: 'cooling',
  heatsink: 'cooling',
  fan: 'cooling',
  fans: 'cooling',
  dissipatore: 'cooling',
  monitor: 'monitor',
  display: 'monitor',
  screen: 'monitor',
  peripherals: 'peripherals',
  peripheral: 'peripherals',
  keyboard: 'peripherals',
  mouse: 'peripherals',
  headset: 'peripherals',
  accessories: 'accessories',
  accessory: 'accessories',
  cable: 'accessories',
  cables: 'accessories',
  other: 'other',
};

const KNOWN_PATCH_KEYS = [
  'settingsPatch',
  'upsertComponents',
  'addEvents',
  'recordUpgrades',
  'addMaintenance',
  'addTuningProfiles',
  'upsertRoutines',
] as const;

export function normalizeCategoryAlias(raw: unknown): ComponentCategory | null {
  if (typeof raw !== 'string') return null;
  const key = raw.trim().toLowerCase();
  if ((VALID_CATEGORIES as string[]).includes(key)) {
    return key as ComponentCategory;
  }
  return CATEGORY_ALIASES[key] ?? null;
}

function isPlainObject(v: unknown): v is Record<string, unknown> {
  return Boolean(v && typeof v === 'object' && !Array.isArray(v));
}

const VALID_POWER_RATING_SOURCES = new Set<string>(['declared', 'estimated', 'userDefined']);

function parseFiniteNumber(raw: unknown): number | undefined {
  if (typeof raw === 'number' && Number.isFinite(raw)) {
    return raw;
  }
  if (typeof raw === 'string' && raw.trim().length > 0) {
    let cleaned = raw
      .trim()
      .replace(/[\u00a0\u202f\s]/g, '')
      .replace(/^(?:EUR|USD|GBP|CHF|CNY|JPY|INR|BRL|CAD|AUD)/i, '')
      .replace(/(?:EUR|USD|GBP|CHF|CNY|JPY|INR|BRL|CAD|AUD)$/i, '')
      .replace(/[€$£¥₹]/g, '');

    if (!cleaned) return undefined;

    const lastDot = cleaned.lastIndexOf('.');
    const lastComma = cleaned.lastIndexOf(',');
    if (lastDot !== -1 && lastComma !== -1) {
      if (lastComma > lastDot) {
        // European format: 1.299,50 -> 1299.50
        cleaned = cleaned.replace(/\./g, '').replace(',', '.');
      } else {
        // US format: 1,299.99 -> 1299.99
        cleaned = cleaned.replace(/,/g, '');
      }
    } else if (lastComma !== -1) {
      // Ambiguous comma only: treat 1,299 (3 trailing digits repeated) as thousands separator,
      // otherwise treat as decimal separator (e.g. 299,50 or 12,5).
      if (/^[+-]?\d{1,3}(?:,\d{3})+$/.test(cleaned)) {
        cleaned = cleaned.replace(/,/g, '');
      } else {
        cleaned = cleaned.replace(',', '.');
      }
    } else if (lastDot !== -1) {
      // Multiple dots like 1.299.000 -> thousands separators
      if (/^[+-]?\d{1,3}(?:\.\d{3}){2,}$/.test(cleaned)) {
        cleaned = cleaned.replace(/\./g, '');
      }
    }

    if (!/^[+-]?(?:\d+\.?\d*|\.\d+)$/.test(cleaned)) {
      return undefined;
    }
    const parsed = Number(cleaned);
    if (Number.isFinite(parsed)) {
      return parsed;
    }
  }
  return undefined;
}

function isExplicitValue(raw: unknown): boolean {
  if (raw === undefined || raw === null) return false;
  if (typeof raw === 'string' && raw.trim().length === 0) return false;
  return true;
}

function safeJsonParse(jsonStr: string): unknown {
  return JSON.parse(jsonStr, (key, value) => {
    if (key === '__proto__' || key === 'constructor' || key === 'prototype') {
      return undefined;
    }
    return value;
  });
}

function extractBalancedJsonObjects(text: string): string[] {
  const results: string[] = [];
  let i = 0;
  while (i < text.length) {
    const start = text.indexOf('{', i);
    if (start === -1) break;
    let depth = 0;
    let inString = false;
    let escaped = false;
    let foundEnd = -1;
    for (let j = start; j < text.length; j++) {
      const ch = text[j];
      if (inString) {
        if (escaped) {
          escaped = false;
        } else if (ch === '\\') {
          escaped = true;
        } else if (ch === '"') {
          inString = false;
        }
        continue;
      }
      if (ch === '"') {
        inString = true;
      } else if (ch === '{') {
        depth++;
      } else if (ch === '}') {
        depth--;
        if (depth === 0) {
          foundEnd = j;
          break;
        }
      }
    }
    if (foundEnd === -1) break;
    results.push(text.slice(start, foundEnd + 1));
    i = foundEnd + 1;
  }
  return results;
}

function extractJsonCandidatesFromAiOutput(rawText: string): string[] {
  const trimmed = rawText.trim();
  if (!trimmed) return [];

  const isPrioritized = (c: string): boolean =>
    c.includes('"patchVersion"') || KNOWN_PATCH_KEYS.some((k) => c.includes(`"${k}"`));

  // 1. Direct JSON object
  if (trimmed.startsWith('{') && trimmed.endsWith('}')) {
    return [trimmed];
  }

  // 2. Markdown fenced code blocks (prioritize blocks containing patchVersion or known keys)
  const fenceRegex = /```(?:json|jsonc)?\s*([\s\S]*?)```/gi;
  const fencedCandidates: string[] = [];
  let match: RegExpExecArray | null;
  while ((match = fenceRegex.exec(trimmed)) !== null) {
    const block = match[1].trim();
    if (block.startsWith('{') && block.endsWith('}')) {
      fencedCandidates.push(block);
    }
  }

  // 3. Balanced top-level JSON objects in prose
  const balancedCandidates = extractBalancedJsonObjects(trimmed);

  const seen = new Set<string>();
  const prioritized: string[] = [];
  const rest: string[] = [];
  for (const c of [...fencedCandidates, ...balancedCandidates]) {
    if (seen.has(c)) continue;
    seen.add(c);
    if (isPrioritized(c)) prioritized.push(c);
    else rest.push(c);
  }
  return [...prioritized, ...rest];
}

/**
 * Extracts a JSON object payload from raw AI chat output.
 * Supports pure JSON, fenced markdown blocks (```json ... ```), and prose-wrapped JSON.
 */
export function extractJsonFromAiOutput(rawText: string): string | null {
  const candidates = extractJsonCandidatesFromAiOutput(rawText);
  return candidates[0] ?? null;
}

function normalizeForMatch(s: string): string {
  return s.toLowerCase().replace(/[^a-z0-9]/g, '');
}

function findPotentialDuplicate(candidate: { category: ComponentCategory; name: string; model: string }, existing: Component[]): Component | undefined {
  const candNorm = normalizeForMatch(`${candidate.name} ${candidate.model}`);
  if (candNorm.length < 4) return undefined;
  return existing.find((comp) => {
    if (comp.category !== candidate.category) return false;
    const compNameNorm = normalizeForMatch(comp.name);
    const compModelNorm = normalizeForMatch(comp.model);
    if (compNameNorm.length >= 4 && (candNorm.includes(compNameNorm) || compNameNorm.includes(candNorm))) {
      return true;
    }
    if (compModelNorm.length >= 4 && (candNorm.includes(compModelNorm) || compModelNorm.includes(candNorm))) {
      return true;
    }
    return false;
  });
}

function pickSafeSettingsPatch(raw: Record<string, unknown>): AiSettingsPatch {
  const allowed: AiSettingsPatch = {};
  if (typeof raw.rigName === 'string') allowed.rigName = raw.rigName.trim();
  if (typeof raw.rigDescription === 'string') allowed.rigDescription = raw.rigDescription.trim();
  const buildYear = parseFiniteNumber(raw.buildYear);
  if (buildYear !== undefined) allowed.buildYear = Math.floor(buildYear);
  if (raw.uiMode === 'overview' || raw.uiMode === 'detailed') allowed.uiMode = raw.uiMode;
  if (typeof raw.language === 'string') allowed.language = raw.language as AppSettings['language'];
  if (typeof raw.currency === 'string') allowed.currency = raw.currency as AppSettings['currency'];
  if (raw.dateFormat === 'DD/MM/YYYY' || raw.dateFormat === 'YYYY-MM-DD') allowed.dateFormat = raw.dateFormat;
  if (raw.uiDensity === 'comfortable' || raw.uiDensity === 'compact') allowed.uiDensity = raw.uiDensity;
  if (raw.reducedMotion === 'system' || raw.reducedMotion === 'always' || raw.reducedMotion === 'never') {
    allowed.reducedMotion = raw.reducedMotion;
  }
  if (typeof raw.accentColor === 'string') allowed.accentColor = raw.accentColor as AppSettings['accentColor'];
  if (typeof raw.environmentTheme === 'string') {
    allowed.environmentTheme = raw.environmentTheme as AppSettings['environmentTheme'];
  }
  if (typeof raw.typographyPreset === 'string') {
    allowed.typographyPreset = raw.typographyPreset as AppSettings['typographyPreset'];
  }
  if (raw.defaultStartSection === 'dashboard' || raw.defaultStartSection === 'current-rig' || raw.defaultStartSection === 'archive') {
    allowed.defaultStartSection = raw.defaultStartSection;
  }
  const recentCount = parseFiniteNumber(raw.dashboardRecentCount);
  if (recentCount !== undefined) allowed.dashboardRecentCount = Math.floor(recentCount);
  if (typeof raw.showRigSynthesis === 'boolean') allowed.showRigSynthesis = raw.showRigSynthesis;
  if (raw.archiveDefaultSort === 'purchase_date_desc' || raw.archiveDefaultSort === 'name_asc' || raw.archiveDefaultSort === 'cost_desc') {
    allowed.archiveDefaultSort = raw.archiveDefaultSort;
  }
  if (raw.archiveDefaultView === 'cards' || raw.archiveDefaultView === 'table') {
    allowed.archiveDefaultView = raw.archiveDefaultView;
  }
  if (typeof raw.confirmEventDeletion === 'boolean') allowed.confirmEventDeletion = raw.confirmEventDeletion;
  if (typeof raw.autoCloseMovementModal === 'boolean') allowed.autoCloseMovementModal = raw.autoCloseMovementModal;
  if (raw.scheduler && typeof raw.scheduler === 'object' && !Array.isArray(raw.scheduler)) {
    const s = raw.scheduler as Record<string, unknown>;
    const schedPatch: AiSettingsPatch['scheduler'] = {};
    if (typeof s.enabled === 'boolean') schedPatch.enabled = s.enabled;
    if (typeof s.notificationMode === 'string') {
      schedPatch.notificationMode = s.notificationMode as NonNullable<AppSettings['scheduler']>['notificationMode'];
    }
    const lead = parseFiniteNumber(s.leadTimeDays);
    if (lead !== undefined) {
      schedPatch.leadTimeDays = lead as NonNullable<AppSettings['scheduler']>['leadTimeDays'];
    }
    if (Object.keys(schedPatch).length > 0) {
      allowed.scheduler = schedPatch;
    }
  }
  return allowed;
}

function mergeSafeSettings(base: AppSettings, patch: AiSettingsPatch, routines?: MaintenanceRoutine[]): AppSettings {
  const validAccents = ['cyan', 'arctic', 'violet', 'emerald', 'amber', 'crimson'];
  const validEnvs = ['obsidian', 'graphite', 'slate', 'midnight', 'carbon'];
  const validTypo = ['default', 'minimal', 'system'];
  const validRecent = [5, 7, 10, 15];
  const currentYear = new Date().getFullYear();

  const currency = patch.currency && isSupportedCurrency(patch.currency)
    ? patch.currency
    : base.currency || DEFAULT_CURRENCY;

  const language = patch.language && isSupportedLocale(patch.language)
    ? patch.language
    : base.language || 'it';

  const buildYear =
    patch.buildYear !== undefined && patch.buildYear >= 1990 && patch.buildYear <= currentYear + 1
      ? Math.floor(patch.buildYear)
      : base.buildYear;

  return {
    ...base,
    ...(patch.rigName !== undefined ? { rigName: patch.rigName.trim() } : {}),
    ...(patch.rigDescription !== undefined ? { rigDescription: patch.rigDescription.trim() } : {}),
    buildYear,
    uiMode: patch.uiMode === 'detailed' || patch.uiMode === 'overview' ? patch.uiMode : base.uiMode || 'overview',
    language,
    currency,
    currencySymbol: getCurrencySymbol(currency),
    dateFormat: patch.dateFormat === 'YYYY-MM-DD' || patch.dateFormat === 'DD/MM/YYYY' ? patch.dateFormat : base.dateFormat,
    uiDensity: patch.uiDensity === 'compact' || patch.uiDensity === 'comfortable' ? patch.uiDensity : base.uiDensity,
    reducedMotion:
      patch.reducedMotion === 'always' || patch.reducedMotion === 'never' || patch.reducedMotion === 'system'
        ? patch.reducedMotion
        : base.reducedMotion,
    accentColor:
      patch.accentColor && validAccents.includes(patch.accentColor) ? patch.accentColor : base.accentColor,
    environmentTheme:
      patch.environmentTheme && validEnvs.includes(patch.environmentTheme)
        ? patch.environmentTheme
        : base.environmentTheme,
    typographyPreset:
      patch.typographyPreset && validTypo.includes(patch.typographyPreset)
        ? patch.typographyPreset
        : base.typographyPreset,
    defaultStartSection:
      patch.defaultStartSection === 'dashboard' ||
      patch.defaultStartSection === 'current-rig' ||
      patch.defaultStartSection === 'archive'
        ? patch.defaultStartSection
        : base.defaultStartSection,
    dashboardRecentCount:
      patch.dashboardRecentCount !== undefined && validRecent.includes(patch.dashboardRecentCount)
        ? patch.dashboardRecentCount
        : base.dashboardRecentCount,
    showRigSynthesis: patch.showRigSynthesis !== undefined ? patch.showRigSynthesis : base.showRigSynthesis,
    archiveDefaultSort:
      patch.archiveDefaultSort === 'purchase_date_desc' ||
      patch.archiveDefaultSort === 'name_asc' ||
      patch.archiveDefaultSort === 'cost_desc'
        ? patch.archiveDefaultSort
        : base.archiveDefaultSort,
    archiveDefaultView:
      patch.archiveDefaultView === 'cards' || patch.archiveDefaultView === 'table'
        ? patch.archiveDefaultView
        : base.archiveDefaultView,
    confirmEventDeletion:
      patch.confirmEventDeletion !== undefined ? patch.confirmEventDeletion : base.confirmEventDeletion,
    autoCloseMovementModal:
      patch.autoCloseMovementModal !== undefined ? patch.autoCloseMovementModal : base.autoCloseMovementModal,
    scheduler: patch.scheduler
      ? normalizeSchedulerSettings({ ...base.scheduler, ...patch.scheduler })
      : normalizeSchedulerSettings(base.scheduler),
    maintenanceRoutines:
      routines !== undefined ? normalizeMaintenanceRoutines(routines) : normalizeMaintenanceRoutines(base.maintenanceRoutines),
  };
}

function buildConcreteEvent(
  draft: AiEventDraft,
  componentId: string,
  path: string,
  locale: SupportedLocale,
  idGen: () => string,
  nowIso: string,
  issues: AiPatchValidationIssue[]
): ComponentEvent | null {
  const rawType = typeof draft.type === 'string' ? draft.type.trim().toUpperCase() : '';
  if (!VALID_EVENT_TYPES.has(rawType as EventType)) {
    issues.push({
      path: `${path}.type`,
      message: translate(locale, 'ai_err_invalid_event_type', { value: String(draft.type ?? '') }),
    });
    return null;
  }

  const date = typeof draft.date === 'string' ? draft.date.trim() : '';
  if (!isValidISODateString(date)) {
    issues.push({
      path: `${path}.date`,
      message: translate(locale, 'ai_err_invalid_date', { value: date }),
    });
    return null;
  }

  const base = {
    id: idGen(),
    componentId,
    date,
    createdAt: nowIso,
    ...(typeof draft.notes === 'string' && draft.notes.trim() ? { notes: draft.notes.trim() } : {}),
  };

  switch (rawType as EventType) {
    case 'PURCHASE': {
      let price = 0;
      if (isExplicitValue(draft.price)) {
        const parsedPrice = parseFiniteNumber(draft.price);
        if (parsedPrice === undefined) {
          issues.push({
            path: `${path}.price`,
            message: translate(locale, 'ai_err_invalid_number', { value: String(draft.price) }),
          });
          return null;
        }
        price = parsedPrice;
      }
      const ev: PurchaseEvent = {
        ...base,
        type: 'PURCHASE',
        price,
        ...(typeof draft.store === 'string' && draft.store.trim() ? { store: draft.store.trim() } : {}),
        ...(typeof draft.orderNumber === 'string' && draft.orderNumber.trim()
          ? { orderNumber: draft.orderNumber.trim() }
          : {}),
        ...(typeof draft.link === 'string' && draft.link.trim() ? { link: draft.link.trim() } : {}),
        ...(draft.condition === 'new' || draft.condition === 'used' ? { condition: draft.condition } : {}),
        ...(typeof draft.warrantyExpiryDate === 'string' && isValidISODateString(draft.warrantyExpiryDate)
          ? { warrantyExpiryDate: draft.warrantyExpiryDate.trim() }
          : {}),
      };
      const val = validatePurchaseEvent(ev, undefined, locale);
      if (!val.isValid) {
        for (const [k, msg] of Object.entries(val.errors)) {
          issues.push({ path: `${path}.${k}`, message: msg });
        }
        return null;
      }
      return ev;
    }

    case 'INSTALL': {
      const ev: InstallEvent = {
        ...base,
        type: 'INSTALL',
        ...(typeof draft.slotOrLocation === 'string' && draft.slotOrLocation.trim()
          ? { slotOrLocation: draft.slotOrLocation.trim() }
          : {}),
      };
      return ev;
    }

    case 'UNINSTALL': {
      const validReasons = ['upgrade', 'maintenance', 'storage', 'defect', 'other'];
      const reason =
        typeof draft.reason === 'string' && validReasons.includes(draft.reason)
          ? (draft.reason as UninstallEvent['reason'])
          : 'storage';
      const ev: UninstallEvent = {
        ...base,
        type: 'UNINSTALL',
        reason,
      };
      return ev;
    }

    case 'SALE': {
      let price = 0;
      if (isExplicitValue(draft.price)) {
        const parsedPrice = parseFiniteNumber(draft.price);
        if (parsedPrice === undefined) {
          issues.push({
            path: `${path}.price`,
            message: translate(locale, 'ai_err_invalid_number', { value: String(draft.price) }),
          });
          return null;
        }
        price = parsedPrice;
      }
      let shippingCost: number | undefined = undefined;
      if (isExplicitValue(draft.shippingCost)) {
        const parsedShip = parseFiniteNumber(draft.shippingCost);
        if (parsedShip === undefined) {
          issues.push({
            path: `${path}.shippingCost`,
            message: translate(locale, 'ai_err_invalid_number', { value: String(draft.shippingCost) }),
          });
          return null;
        }
        shippingCost = parsedShip;
      }
      let fees: number | undefined = undefined;
      if (isExplicitValue(draft.fees)) {
        const parsedFees = parseFiniteNumber(draft.fees);
        if (parsedFees === undefined) {
          issues.push({
            path: `${path}.fees`,
            message: translate(locale, 'ai_err_invalid_number', { value: String(draft.fees) }),
          });
          return null;
        }
        fees = parsedFees;
      }
      const ev: SaleEvent = {
        ...base,
        type: 'SALE',
        price,
        ...(typeof draft.platform === 'string' && draft.platform.trim() ? { platform: draft.platform.trim() } : {}),
        ...(typeof draft.buyer === 'string' && draft.buyer.trim() ? { buyer: draft.buyer.trim() } : {}),
        ...(shippingCost !== undefined ? { shippingCost } : {}),
        ...(fees !== undefined ? { fees } : {}),
      };
      const val = validateSaleEvent(ev, 'IN_STORAGE', undefined, locale);
      if (!val.isValid) {
        for (const [k, msg] of Object.entries(val.errors)) {
          issues.push({ path: `${path}.${k}`, message: msg });
        }
        return null;
      }
      return ev;
    }

    case 'EXTRA_EXPENSE': {
      let amount = 0;
      if (isExplicitValue(draft.amount)) {
        const parsedAmount = parseFiniteNumber(draft.amount);
        if (parsedAmount === undefined) {
          issues.push({
            path: `${path}.amount`,
            message: translate(locale, 'ai_err_invalid_number', { value: String(draft.amount) }),
          });
          return null;
        }
        amount = parsedAmount;
      }
      const description = typeof draft.description === 'string' ? draft.description.trim() : '';
      const ev: ExtraExpenseEvent = {
        ...base,
        type: 'EXTRA_EXPENSE',
        amount,
        description,
      };
      const val = validateExtraExpenseEvent(ev, undefined, locale);
      if (!val.isValid) {
        for (const [k, msg] of Object.entries(val.errors)) {
          issues.push({ path: `${path}.${k}`, message: msg });
        }
        return null;
      }
      return ev;
    }

    case 'GIFT': {
      const ev: GiftEvent = {
        ...base,
        type: 'GIFT',
        ...(typeof draft.recipient === 'string' && draft.recipient.trim() ? { recipient: draft.recipient.trim() } : {}),
      };
      const val = validateGiftEvent(ev, 'IN_STORAGE', undefined, locale);
      if (!val.isValid) {
        for (const [k, msg] of Object.entries(val.errors)) {
          issues.push({ path: `${path}.${k}`, message: msg });
        }
        return null;
      }
      return ev;
    }

    case 'DISPOSAL': {
      const method =
        draft.disposalMethod === 'recycled' ||
        draft.disposalMethod === 'broken_discarded' ||
        draft.disposalMethod === 'eco_center'
          ? draft.disposalMethod
          : 'recycled';
      const ev: DisposalEvent = {
        ...base,
        type: 'DISPOSAL',
        disposalMethod: method,
      };
      const val = validateDisposalEvent(ev, 'IN_STORAGE', undefined, locale);
      if (!val.isValid) {
        for (const [k, msg] of Object.entries(val.errors)) {
          issues.push({ path: `${path}.${k}`, message: msg });
        }
        return null;
      }
      return ev;
    }
  }
}

interface InternalCompileOptions {
  changeSet: AiChangeSet;
  state: AiPatchContextState;
  locale: SupportedLocale;
  idGen: () => string;
  nowIso: string;
  selectedKeys?: ReadonlySet<string>;
  existingRefMap?: Record<string, string>;
  initialWarnings?: string[];
}

function compileChangeSetInternal(opts: InternalCompileOptions): AiPatchPlanResult {
  const { changeSet, state, locale, idGen, nowIso, selectedKeys, existingRefMap } = opts;
  const issues: AiPatchValidationIssue[] = [];
  const warnings: string[] = [...(opts.initialWarnings || [])];
  const items: AiPatchPreviewItem[] = [];

  const baseMs = Date.parse(nowIso);
  let eventSeq = 0;
  const nextEventIso = (): string => {
    if (Number.isFinite(baseMs)) {
      return new Date(baseMs + eventSeq++).toISOString();
    }
    return nowIso;
  };

  const mode: AiChangeSetMode = changeSet.mode === 'replace_rig_data' ? 'replace_rig_data' : 'merge';
  if (mode === 'replace_rig_data') {
    warnings.push(translate(locale, 'ai_warn_receipts_preserved'));
  }

  const baseComponents = mode === 'replace_rig_data' ? [] : state.components;
  const baseEvents = mode === 'replace_rig_data' ? [] : state.events;
  const baseComponentMap = new Map<string, Component>(baseComponents.map((c) => [c.id, c]));

  const isSelected = (key: string, deps: string[] = []): boolean => {
    if (!selectedKeys) return true;
    if (!selectedKeys.has(key)) return false;
    return deps.every((d) => selectedKeys.has(d));
  };

  // Track resolved components and symbolic refs
  const refToId = new Map<string, string>();
  const refToItemKey = new Map<string, string>();
  const componentsToPut: Component[] = [];
  const eventsToPut: ComponentEvent[] = [];
  const upgradesToPut: Upgrade[] = [];
  const maintenanceToPut: MaintenanceEntry[] = [];
  const tuningProfilesToPut: TuningProfile[] = [];
  const routinesToUpsert: MaintenanceRoutine[] = [];

  let componentsCreated = 0;
  let componentsUpdated = 0;

  // Simulated map of all components available after upsertComponents
  const effectiveCompMap = new Map<string, Component>(baseComponentMap);

  // 1. Settings Patch
  let settingsToSave: AppSettings | undefined = undefined;
  let settingsChanged = false;
  const rawSettingsPatch = changeSet.settingsPatch;
  const hasSettingsPatch = Boolean(rawSettingsPatch && Object.keys(rawSettingsPatch).length > 0);
  if (hasSettingsPatch && rawSettingsPatch) {
    const key = 'settings:patch';
    const changedFields = Object.keys(rawSettingsPatch).join(', ');
    items.push({
      itemKey: key,
      kind: 'settings',
      title: translate(locale, 'ai_kind_settings'),
      subtitle: changedFields,
    });
    if (isSelected(key)) {
      settingsToSave = mergeSafeSettings(state.settings, rawSettingsPatch);
      settingsChanged = true;
    }
  }

  // 2. Upsert Components (+ optional inline events)
  const upsertList: AiComponentUpsertInput[] = Array.isArray(changeSet.upsertComponents)
    ? changeSet.upsertComponents
    : [];

  upsertList.forEach((rawComp, idx) => {
    const path = `upsertComponents[${idx}]`;
    const compKey = `comp:${idx}`;

    if (!isPlainObject(rawComp)) {
      issues.push({ path, message: translate(locale, 'ai_err_invalid_item') });
      return;
    }

    const normalizedCat = normalizeCategoryAlias(rawComp.category);
    if (!normalizedCat) {
      issues.push({
        path: `${path}.category`,
        message: translate(locale, 'ai_err_invalid_category', { value: String(rawComp.category ?? '') }),
      });
      return;
    }

    const ref = typeof rawComp.ref === 'string' && rawComp.ref.trim() ? rawComp.ref.trim() : undefined;
    if (ref) {
      if (refToId.has(ref)) {
        issues.push({
          path: `${path}.ref`,
          message: translate(locale, 'ai_err_duplicate_ref', { ref }),
        });
        return;
      }
    }

    const existingId =
      typeof rawComp.componentId === 'string' && rawComp.componentId.trim()
        ? rawComp.componentId.trim()
        : undefined;

    let isUpdate = false;
    let targetId: string;
    let resolvedComp: Component;

    if (existingId) {
      const existing = baseComponentMap.get(existingId);
      if (!existing) {
        issues.push({
          path: `${path}.componentId`,
          message: translate(locale, 'ai_err_unknown_ref', { ref: existingId }),
        });
        return;
      }
      isUpdate = true;
      targetId = existing.id;
      const powerRating = parseFiniteNumber(rawComp.powerRating);
      resolvedComp = {
        ...existing,
        name: typeof rawComp.name === 'string' && rawComp.name.trim() ? rawComp.name.trim() : existing.name,
        brand: typeof rawComp.brand === 'string' ? rawComp.brand.trim() : existing.brand,
        model: typeof rawComp.model === 'string' ? rawComp.model.trim() : existing.model,
        category: normalizedCat,
        serialNumber:
          typeof rawComp.serialNumber === 'string' ? rawComp.serialNumber.trim() || undefined : existing.serialNumber,
        notes: typeof rawComp.notes === 'string' ? rawComp.notes.trim() || undefined : existing.notes,
        powerRating: powerRating !== undefined && powerRating >= 0 ? powerRating : existing.powerRating,
        powerRatingSource:
          typeof rawComp.powerRatingSource === 'string' && VALID_POWER_RATING_SOURCES.has(rawComp.powerRatingSource)
            ? (rawComp.powerRatingSource as Component['powerRatingSource'])
            : existing.powerRatingSource,
        updatedAt: nowIso,
      };
    } else {
      targetId = (ref && existingRefMap?.[ref]) || idGen();
      const powerRating = parseFiniteNumber(rawComp.powerRating);
      const validPowerSource =
        typeof rawComp.powerRatingSource === 'string' && VALID_POWER_RATING_SOURCES.has(rawComp.powerRatingSource)
          ? (rawComp.powerRatingSource as Component['powerRatingSource'])
          : 'estimated';
      resolvedComp = {
        id: targetId,
        name: typeof rawComp.name === 'string' ? rawComp.name.trim() : '',
        brand: typeof rawComp.brand === 'string' && rawComp.brand.trim() ? rawComp.brand.trim() : 'Generic',
        model: typeof rawComp.model === 'string' ? rawComp.model.trim() : '',
        category: normalizedCat,
        ...(typeof rawComp.serialNumber === 'string' && rawComp.serialNumber.trim()
          ? { serialNumber: rawComp.serialNumber.trim() }
          : {}),
        ...(typeof rawComp.notes === 'string' && rawComp.notes.trim() ? { notes: rawComp.notes.trim() } : {}),
        ...(powerRating !== undefined && powerRating >= 0
          ? { powerRating, powerRatingSource: validPowerSource }
          : {}),
        createdAt: nowIso,
        updatedAt: nowIso,
      };
    }

    const compValidation = validateComponent(resolvedComp, locale);
    if (!compValidation.isValid) {
      for (const [field, msg] of Object.entries(compValidation.errors)) {
        issues.push({ path: `${path}.${field}`, message: msg });
      }
      return;
    }

    if (!isUpdate && !selectedKeys) {
      const dup = findPotentialDuplicate(resolvedComp, baseComponents);
      if (dup) {
        warnings.push(
          translate(locale, 'ai_warn_possible_duplicate', {
            name: `${resolvedComp.brand} ${resolvedComp.name}`.trim(),
            existing: `${dup.brand} ${dup.name}`.trim(),
          })
        );
      }
    }

    if (ref) {
      refToId.set(ref, targetId);
      refToItemKey.set(ref, compKey);
    }

    items.push({
      itemKey: compKey,
      kind: isUpdate ? 'component_update' : 'component_create',
      title: `${resolvedComp.brand} ${resolvedComp.name}`.trim(),
      subtitle: `${resolvedComp.category.toUpperCase()}${resolvedComp.model ? ` • ${resolvedComp.model}` : ''}`,
      badge: resolvedComp.category.toUpperCase(),
    });

    if (isSelected(compKey)) {
      effectiveCompMap.set(targetId, resolvedComp);
      componentsToPut.push(resolvedComp);
      if (isUpdate) componentsUpdated++;
      else componentsCreated++;
    }

    // Inline events for this component
    if (Array.isArray(rawComp.events)) {
      rawComp.events.forEach((evDraft, evIdx) => {
        const evPath = `${path}.events[${evIdx}]`;
        if (!isPlainObject(evDraft)) {
          issues.push({ path: evPath, message: translate(locale, 'ai_err_invalid_item') });
          return;
        }
        const evKey = `${compKey}:ev:${evIdx}`;
        const deps = isUpdate ? [] : [compKey];
        const built = buildConcreteEvent(
          evDraft as unknown as AiEventDraft,
          targetId,
          evPath,
          locale,
          idGen,
          nextEventIso(),
          issues
        );
        if (!built) return;

        const priceHint =
          built.type === 'PURCHASE' || built.type === 'SALE'
            ? ` • ${built.price}`
            : built.type === 'EXTRA_EXPENSE'
            ? ` • ${built.amount}`
            : '';

        items.push({
          itemKey: evKey,
          kind: 'event_add',
          title: `${built.type} — ${resolvedComp.name}`,
          subtitle: `${built.date}${priceHint}`,
          badge: built.type,
          dependsOnKeys: deps,
        });

        if (isSelected(evKey, deps)) {
          eventsToPut.push(built);
        }
      });
    }
  });

  // Helper to resolve componentId or componentRef
  const resolveComponentRef = (
    compId: string | undefined,
    compRef: string | undefined,
    path: string
  ): { id: string; depKey?: string } | null => {
    if (typeof compRef === 'string' && compRef.trim()) {
      const r = compRef.trim();
      const mapped = refToId.get(r);
      if (mapped) {
        return { id: mapped, depKey: refToItemKey.get(r) };
      }
      issues.push({ path, message: translate(locale, 'ai_err_unknown_ref', { ref: r }) });
      return null;
    }
    if (typeof compId === 'string' && compId.trim()) {
      const id = compId.trim();
      if (baseComponentMap.has(id) || effectiveCompMap.has(id)) {
        return { id };
      }
      issues.push({ path, message: translate(locale, 'ai_err_unknown_ref', { ref: id }) });
      return null;
    }
    issues.push({ path, message: translate(locale, 'ai_err_unknown_ref', { ref: '(empty)' }) });
    return null;
  };

  // 3. Standalone addEvents
  const addEventsList: AiEventInput[] = Array.isArray(changeSet.addEvents) ? changeSet.addEvents : [];
  addEventsList.forEach((rawEv, idx) => {
    const path = `addEvents[${idx}]`;
    const evKey = `event:${idx}`;
    if (!isPlainObject(rawEv)) {
      issues.push({ path, message: translate(locale, 'ai_err_invalid_item') });
      return;
    }
    const resolved = resolveComponentRef(rawEv.componentId, rawEv.componentRef, `${path}.componentId`);
    if (!resolved) return;

    const built = buildConcreteEvent(rawEv, resolved.id, path, locale, idGen, nextEventIso(), issues);
    if (!built) return;

    const deps = resolved.depKey ? [resolved.depKey] : [];
    const compName = effectiveCompMap.get(resolved.id)?.name || baseComponentMap.get(resolved.id)?.name || resolved.id;
    items.push({
      itemKey: evKey,
      kind: 'event_add',
      title: `${built.type} — ${compName}`,
      subtitle: built.date,
      badge: built.type,
      dependsOnKeys: deps,
    });

    if (isSelected(evKey, deps)) {
      eventsToPut.push(built);
    }
  });

  // 4. Upgrades (with automatic UNINSTALL / INSTALL / optional SALE synthesis if not already provided)
  const upgradeList: AiUpgradeInput[] = Array.isArray(changeSet.recordUpgrades) ? changeSet.recordUpgrades : [];
  upgradeList.forEach((rawUp, idx) => {
    const path = `recordUpgrades[${idx}]`;
    const upKey = `upgrade:${idx}`;

    if (!isPlainObject(rawUp)) {
      issues.push({ path, message: translate(locale, 'ai_err_invalid_item') });
      return;
    }

    const date = typeof rawUp.date === 'string' ? rawUp.date.trim() : '';
    if (!isValidISODateString(date)) {
      issues.push({
        path: `${path}.date`,
        message: translate(locale, 'ai_err_invalid_date', { value: date }),
      });
      return;
    }

    const oldResolved = resolveComponentRef(rawUp.oldComponentId, rawUp.oldComponentRef, `${path}.oldComponentId`);
    const newResolved = resolveComponentRef(rawUp.newComponentId, rawUp.newComponentRef, `${path}.newComponentId`);
    if (!oldResolved || !newResolved) return;

    if (oldResolved.id === newResolved.id) {
      issues.push({
        path,
        message: translate(locale, 'ai_err_upgrade_same_component'),
      });
      return;
    }

    const oldComp = effectiveCompMap.get(oldResolved.id) || baseComponentMap.get(oldResolved.id);
    const newComp = effectiveCompMap.get(newResolved.id) || baseComponentMap.get(newResolved.id);
    const cat =
      normalizeCategoryAlias(rawUp.category) || newComp?.category || oldComp?.category || 'other';

    const deps = [oldResolved.depKey, newResolved.depKey].filter((d): d is string => Boolean(d));
    const oldLabel = oldComp?.name || oldResolved.id;
    const newLabel = newComp?.name || newResolved.id;

    items.push({
      itemKey: upKey,
      kind: 'upgrade_record',
      title: `${oldLabel} -> ${newLabel}`,
      subtitle: `${date} • ${cat.toUpperCase()}`,
      badge: cat.toUpperCase(),
      dependsOnKeys: deps,
    });

    if (isSelected(upKey, deps)) {
      const upgradeRecord: Upgrade = {
        id: idGen(),
        date,
        category: cat,
        oldComponentId: oldResolved.id,
        newComponentId: newResolved.id,
        ...(typeof rawUp.notes === 'string' && rawUp.notes.trim() ? { notes: rawUp.notes.trim() } : {}),
      };
      upgradesToPut.push(upgradeRecord);

      // Synthesize lifecycle events only if not already present on that date
      const oldCurrentEvents = [
        ...baseEvents.filter((e) => e.componentId === oldResolved.id),
        ...eventsToPut.filter((e) => e.componentId === oldResolved.id),
      ];
      const oldStatusBefore = computeComponentStatus(oldCurrentEvents.filter((e) => e.date <= date));
      const oldHasUninstallOnDate = oldCurrentEvents.some((e) => e.type === 'UNINSTALL' && e.date === date);
      if (oldStatusBefore === 'IN_USE' && !oldHasUninstallOnDate) {
        eventsToPut.push({
          id: idGen(),
          componentId: oldResolved.id,
          type: 'UNINSTALL',
          date,
          reason: rawUp.uninstallReason || 'upgrade',
          notes: rawUp.notes?.trim() || undefined,
          createdAt: nextEventIso(),
        });
      }

      if (rawUp.saleOldComponent) {
        const salePrice = parseFiniteNumber(rawUp.saleOldComponent.price);
        if (salePrice === undefined || salePrice < 0) {
          issues.push({
            path: `${path}.saleOldComponent.price`,
            message: translate(locale, 'val_upgrade_sale_price_invalid'),
          });
        } else {
          const shippingCost = parseFiniteNumber(rawUp.saleOldComponent.shippingCost);
          const fees = parseFiniteNumber(rawUp.saleOldComponent.fees);
          eventsToPut.push({
            id: idGen(),
            componentId: oldResolved.id,
            type: 'SALE',
            date,
            price: salePrice,
            ...(rawUp.saleOldComponent.platform ? { platform: rawUp.saleOldComponent.platform.trim() } : {}),
            ...(rawUp.saleOldComponent.buyer ? { buyer: rawUp.saleOldComponent.buyer.trim() } : {}),
            ...(shippingCost !== undefined && shippingCost >= 0 ? { shippingCost } : {}),
            ...(fees !== undefined && fees >= 0 ? { fees } : {}),
            ...(rawUp.saleOldComponent.notes ? { notes: rawUp.saleOldComponent.notes.trim() } : {}),
            createdAt: nextEventIso(),
          });
        }
      }

      const newCurrentEvents = [
        ...baseEvents.filter((e) => e.componentId === newResolved.id),
        ...eventsToPut.filter((e) => e.componentId === newResolved.id),
      ];
      const newStatusBefore = computeComponentStatus(newCurrentEvents.filter((e) => e.date <= date));
      const newHasInstallOnDate = newCurrentEvents.some((e) => e.type === 'INSTALL' && e.date === date);
      if (newStatusBefore !== 'IN_USE' && !newHasInstallOnDate) {
        eventsToPut.push({
          id: idGen(),
          componentId: newResolved.id,
          type: 'INSTALL',
          date,
          ...(rawUp.slotOrLocation ? { slotOrLocation: rawUp.slotOrLocation.trim() } : {}),
          notes: rawUp.notes?.trim() || undefined,
          createdAt: nextEventIso(),
        });
      }
    }
  });

  // 5. Maintenance Entries
  const maintList: AiMaintenanceInput[] = Array.isArray(changeSet.addMaintenance) ? changeSet.addMaintenance : [];
  maintList.forEach((rawM, idx) => {
    const path = `addMaintenance[${idx}]`;
    const mKey = `maint:${idx}`;

    if (!isPlainObject(rawM)) {
      issues.push({ path, message: translate(locale, 'ai_err_invalid_item') });
      return;
    }

    const mType = typeof rawM.type === 'string' && VALID_MAINTENANCE_TYPES.has(rawM.type.trim())
      ? (rawM.type.trim() as MaintenanceType)
      : 'other';

    const linkedIds: string[] = [];
    const deps: string[] = [];
    if (Array.isArray(rawM.componentIds)) {
      for (const cid of rawM.componentIds) {
        if (typeof cid === 'string' && (baseComponentMap.has(cid) || effectiveCompMap.has(cid))) {
          linkedIds.push(cid);
        }
      }
    }
    if (Array.isArray(rawM.componentRefs)) {
      for (const cref of rawM.componentRefs) {
        const refStr = typeof cref === 'string' ? cref.trim() : '';
        const mapped = refStr ? refToId.get(refStr) : undefined;
        if (mapped) {
          linkedIds.push(mapped);
          const dk = refToItemKey.get(refStr);
          if (dk) deps.push(dk);
        } else if (refStr) {
          issues.push({
            path: `${path}.componentRefs`,
            message: translate(locale, 'ai_err_unknown_ref', { ref: refStr }),
          });
        }
      }
    }

    const cost = parseFiniteNumber(rawM.cost);
    const entry: MaintenanceEntry = {
      id: idGen(),
      date: typeof rawM.date === 'string' ? rawM.date.trim() : '',
      type: mType,
      title: typeof rawM.title === 'string' ? rawM.title.trim() : '',
      description: typeof rawM.description === 'string' ? rawM.description.trim() : '',
      ...(linkedIds.length > 0 ? { componentIds: Array.from(new Set(linkedIds)) } : {}),
      ...(cost !== undefined ? { cost } : {}),
      ...(typeof rawM.productUsed === 'string' && rawM.productUsed.trim() ? { productUsed: rawM.productUsed.trim() } : {}),
      ...(typeof rawM.notes === 'string' && rawM.notes.trim() ? { notes: rawM.notes.trim() } : {}),
      ...(typeof rawM.nextDueDate === 'string' && rawM.nextDueDate.trim() ? { nextDueDate: rawM.nextDueDate.trim() } : {}),
      source: 'manual',
      createdAt: nowIso,
      updatedAt: nowIso,
    };

    const val = validateMaintenanceEntry(entry);
    if (!val.isValid) {
      for (const [k, msg] of Object.entries(val.errors)) {
        issues.push({ path: `${path}.${k}`, message: msg });
      }
      return;
    }

    items.push({
      itemKey: mKey,
      kind: 'maintenance_add',
      title: entry.title,
      subtitle: `${entry.date}${entry.nextDueDate ? ` -> ${entry.nextDueDate}` : ''}`,
      badge: entry.type,
      dependsOnKeys: deps,
    });

    if (isSelected(mKey, deps)) {
      maintenanceToPut.push(entry);
    }
  });

  // 6. Tuning Profiles
  const tuningList: AiTuningProfileInput[] = Array.isArray(changeSet.addTuningProfiles)
    ? changeSet.addTuningProfiles
    : [];
  tuningList.forEach((rawT, idx) => {
    const path = `addTuningProfiles[${idx}]`;
    const tKey = `tuning:${idx}`;

    if (!isPlainObject(rawT)) {
      issues.push({ path, message: translate(locale, 'ai_err_invalid_item') });
      return;
    }

    const cat = normalizeCategoryAlias(rawT.category) || 'other';
    const tType = typeof rawT.type === 'string' && VALID_TUNING_TYPES.has(rawT.type.trim())
      ? (rawT.type.trim() as TuningType)
      : 'custom';
    const stab = typeof rawT.stability === 'string' && VALID_TUNING_STABILITIES.has(rawT.stability.trim())
      ? (rawT.stability.trim() as TuningStability)
      : 'testing';

    let linkedCompId: string | undefined;
    const deps: string[] = [];
    if (typeof rawT.componentRef === 'string' && rawT.componentRef.trim()) {
      const refStr = rawT.componentRef.trim();
      const mapped = refToId.get(refStr);
      if (mapped) {
        linkedCompId = mapped;
        const dk = refToItemKey.get(refStr);
        if (dk) deps.push(dk);
      } else {
        issues.push({
          path: `${path}.componentRef`,
          message: translate(locale, 'ai_err_unknown_ref', { ref: refStr }),
        });
      }
    } else if (typeof rawT.componentId === 'string' && (baseComponentMap.has(rawT.componentId) || effectiveCompMap.has(rawT.componentId))) {
      linkedCompId = rawT.componentId;
    }

    let safeBenchmarks: TuningProfile['benchmarks'] | undefined;
    if (Array.isArray(rawT.benchmarks) && rawT.benchmarks.length > 0) {
      const validBench = rawT.benchmarks.filter(
        (b) => isPlainObject(b) && typeof b.tool === 'string' && typeof b.score === 'number' && Number.isFinite(b.score)
      );
      if (validBench.length !== rawT.benchmarks.length) {
        issues.push({ path: `${path}.benchmarks`, message: translate(locale, 'ai_err_invalid_item') });
        return;
      }
      safeBenchmarks = validBench;
    }

    let safeTemperatures: TuningProfile['temperatures'] | undefined;
    if (rawT.temperatures !== undefined) {
      if (!isPlainObject(rawT.temperatures)) {
        issues.push({ path: `${path}.temperatures`, message: translate(locale, 'ai_err_invalid_item') });
        return;
      }
      safeTemperatures = rawT.temperatures as TuningProfile['temperatures'];
    }

    const obsWatts = parseFiniteNumber(rawT.observedPowerWatts);
    const profile: TuningProfile = {
      id: idGen(),
      name: typeof rawT.name === 'string' ? rawT.name.trim() : '',
      ...(linkedCompId ? { componentId: linkedCompId } : {}),
      category: cat,
      date: typeof rawT.date === 'string' ? rawT.date.trim() : '',
      type: tType,
      parameters:
        rawT.parameters && typeof rawT.parameters === 'object' && !Array.isArray(rawT.parameters)
          ? rawT.parameters
          : {},
      stability: stab,
      ...(typeof rawT.biosVersion === 'string' && rawT.biosVersion.trim() ? { biosVersion: rawT.biosVersion.trim() } : {}),
      ...(safeBenchmarks && safeBenchmarks.length > 0 ? { benchmarks: safeBenchmarks } : {}),
      ...(safeTemperatures ? { temperatures: safeTemperatures } : {}),
      ...(obsWatts !== undefined ? { observedPowerWatts: obsWatts } : {}),
      ...(typeof rawT.notes === 'string' && rawT.notes.trim() ? { notes: rawT.notes.trim() } : {}),
      createdAt: nowIso,
      updatedAt: nowIso,
    };

    const val = validateTuningProfile(profile);
    if (!val.isValid) {
      for (const [k, msg] of Object.entries(val.errors)) {
        issues.push({ path: `${path}.${k}`, message: msg });
      }
      return;
    }

    items.push({
      itemKey: tKey,
      kind: 'tuning_add',
      title: profile.name,
      subtitle: `${profile.category.toUpperCase()} • ${profile.stability} • ${profile.date}`,
      badge: profile.type,
      dependsOnKeys: deps,
    });

    if (isSelected(tKey, deps)) {
      tuningProfilesToPut.push(profile);
    }
  });

  // 7. Maintenance Routines (stored safely in AppSettings.maintenanceRoutines)
  const routinesList: AiRoutineInput[] = Array.isArray(changeSet.upsertRoutines) ? changeSet.upsertRoutines : [];
  routinesList.forEach((rawR, idx) => {
    const path = `upsertRoutines[${idx}]`;
    const rKey = `routine:${idx}`;

    if (!isPlainObject(rawR)) {
      issues.push({ path, message: translate(locale, 'ai_err_invalid_item') });
      return;
    }

    const title = typeof rawR.title === 'string' ? rawR.title.trim() : '';
    const interval = parseFiniteNumber(rawR.intervalDays);
    if (!title) {
      issues.push({ path: `${path}.title`, message: translate(locale, 'val_component_name_required') });
      return;
    }
    if (interval === undefined || interval < 1 || interval > 1825) {
      issues.push({ path: `${path}.intervalDays`, message: translate(locale, 'ai_err_invalid_routine_interval') });
      return;
    }
    if (rawR.lastCompletedDate !== undefined && !isValidISODateString(rawR.lastCompletedDate)) {
      issues.push({
        path: `${path}.lastCompletedDate`,
        message: translate(locale, 'ai_err_invalid_date', { value: String(rawR.lastCompletedDate) }),
      });
      return;
    }

    const mType = typeof rawR.type === 'string' && VALID_MAINTENANCE_TYPES.has(rawR.type.trim())
      ? (rawR.type.trim() as MaintenanceType)
      : 'other';

    const linkedIds: string[] = [];
    const deps: string[] = [];
    if (Array.isArray(rawR.componentIds)) {
      for (const cid of rawR.componentIds) {
        if (typeof cid === 'string' && (baseComponentMap.has(cid) || effectiveCompMap.has(cid))) {
          linkedIds.push(cid);
        }
      }
    }
    if (Array.isArray(rawR.componentRefs)) {
      for (const cref of rawR.componentRefs) {
        const refStr = typeof cref === 'string' ? cref.trim() : '';
        const mapped = refStr ? refToId.get(refStr) : undefined;
        if (mapped) {
          linkedIds.push(mapped);
          const dk = refToItemKey.get(refStr);
          if (dk) deps.push(dk);
        } else if (refStr) {
          issues.push({
            path: `${path}.componentRefs`,
            message: translate(locale, 'ai_err_unknown_ref', { ref: refStr }),
          });
        }
      }
    }

    const routineId =
      typeof rawR.id === 'string' && rawR.id.trim()
        ? rawR.id.trim()
        : `routine-${normalizeForMatch(title).slice(0, 24) || idx}`;

    const routine: MaintenanceRoutine = {
      id: routineId,
      title: title.slice(0, 120),
      type: mType,
      intervalDays: Math.floor(interval),
      enabled: typeof rawR.enabled === 'boolean' ? rawR.enabled : true,
      ...(typeof rawR.notes === 'string' && rawR.notes.trim() ? { notes: rawR.notes.trim() } : {}),
      ...(rawR.lastCompletedDate ? { lastCompletedDate: rawR.lastCompletedDate.trim() } : {}),
      ...(linkedIds.length > 0 ? { componentIds: Array.from(new Set(linkedIds)) } : {}),
    };

    items.push({
      itemKey: rKey,
      kind: 'routine_upsert',
      title: routine.title,
      subtitle: `${routine.type} • ${routine.intervalDays}d`,
      badge: `${routine.intervalDays}d`,
      dependsOnKeys: deps,
    });

    if (isSelected(rKey, deps)) {
      routinesToUpsert.push(routine);
    }
  });

  // Merge upserted routines into settingsToSave
  if (routinesToUpsert.length > 0) {
    const baseSettings = settingsToSave || state.settings;
    const existingRoutines = normalizeMaintenanceRoutines(baseSettings.maintenanceRoutines);
    const routineMap = new Map<string, MaintenanceRoutine>(existingRoutines.map((r) => [r.id, r]));
    for (const r of routinesToUpsert) {
      routineMap.set(r.id, r);
    }
    settingsToSave = mergeSafeSettings(baseSettings, {}, Array.from(routineMap.values()));
  }

  // 8. Full Lifecycle Sequence Integrity Gate across ALL affected components
  const affectedComponentIds = new Set<string>(eventsToPut.map((e) => e.componentId));
  for (const compId of affectedComponentIds) {
    const combined = sortEventsChronologically([
      ...baseEvents.filter((e) => e.componentId === compId),
      ...eventsToPut.filter((e) => e.componentId === compId),
    ]);
    const lc = validateLifecycleSequence(combined, locale);
    if (!lc.isValid) {
      const compName = effectiveCompMap.get(compId)?.name || baseComponentMap.get(compId)?.name || compId;
      issues.push({
        path: `lifecycle(${compId})`,
        message: translate(locale, 'ai_err_lifecycle_conflict', {
          component: compName,
          reason: lc.error || '',
        }),
      });
    }
  }

  if (issues.length > 0) {
    return {
      isValid: false,
      issues,
      warnings,
    };
  }

  if (mode === 'replace_rig_data' && componentsToPut.length === 0) {
    return {
      isValid: false,
      issues: [{ path: 'upsertComponents', message: translate(locale, 'ai_err_replace_empty_components') }],
      warnings,
    };
  }

  if (items.length === 0) {
    return {
      isValid: false,
      issues: [{ path: '$', message: translate(locale, 'ai_err_no_operations') }],
      warnings,
    };
  }

  const commitPayload: AiPatchCommitPayload = {
    mode,
    summary: changeSet.summary,
    componentsToPut,
    eventsToPut,
    upgradesToPut,
    maintenanceToPut,
    tuningProfilesToPut,
    settingsToSave,
    counts: {
      componentsCreated,
      componentsUpdated,
      eventsAdded: eventsToPut.length,
      upgradesAdded: upgradesToPut.length,
      maintenanceAdded: maintenanceToPut.length,
      tuningAdded: tuningProfilesToPut.length,
      routinesUpserted: routinesToUpsert.length,
      settingsChanged,
    },
  };

  return {
    isValid: true,
    mode,
    summary: changeSet.summary,
    generatedBy: changeSet.generatedBy,
    normalizedChangeSet: changeSet,
    items,
    warnings,
    commitPayload,
    resolvedRefToId: Object.fromEntries(refToId.entries()),
    routinesToUpsert,
  };
}

/**
 * Parses, normalizes and deterministically validates an AI output payload against current IndexedDB state.
 * Zero side effects: produces either a validated preview plan or exact path-indexed validation issues.
 */
export function planAiPatch(
  rawText: string,
  state: AiPatchContextState,
  options: PlanAiPatchOptions = {}
): AiPatchPlanResult {
  const locale = options.locale || state.settings.language || 'it';
  const idGen = options.idGenerator || generateId;
  const nowIso = options.nowIso || new Date().toISOString();

  if (!rawText || !rawText.trim()) {
    return {
      isValid: false,
      issues: [{ path: '$', message: translate(locale, 'ai_err_empty_input') }],
      warnings: [],
    };
  }

  const candidates = extractJsonCandidatesFromAiOutput(rawText);
  if (candidates.length === 0) {
    return {
      isValid: false,
      issues: [{ path: '$', message: translate(locale, 'ai_err_no_json_found') }],
      warnings: [],
    };
  }

  let parsed: unknown = undefined;
  let firstParseError: Error | null = null;
  let fallbackObject: Record<string, unknown> | null = null;

  for (const candidate of candidates) {
    let obj: unknown;
    try {
      obj = safeJsonParse(candidate);
    } catch (err) {
      if (!firstParseError) firstParseError = err as Error;
      continue;
    }
    if (!isPlainObject(obj)) continue;
    if (!fallbackObject) fallbackObject = obj;
    const isPatchLike =
      obj.patchVersion !== undefined ||
      KNOWN_PATCH_KEYS.some((k) => obj[k] !== undefined) ||
      (obj.schemaVersion !== undefined && Array.isArray(obj.components));
    if (isPatchLike) {
      parsed = obj;
      break;
    }
  }

  if (!parsed) {
    if (fallbackObject) {
      parsed = fallbackObject;
    } else if (firstParseError) {
      return {
        isValid: false,
        issues: [
          {
            path: '$',
            message: translate(locale, 'ai_err_invalid_json', { error: firstParseError.message }),
          },
        ],
        warnings: [],
      };
    } else {
      return {
        isValid: false,
        issues: [{ path: '$', message: translate(locale, 'ai_err_no_json_found') }],
        warnings: [],
      };
    }
  }

  const raw = parsed as Record<string, unknown>;
  const warnings: string[] = [];

  // Guard: full backup schema pasted into AI patch modal
  if (raw.patchVersion === undefined && raw.schemaVersion !== undefined && Array.isArray(raw.components)) {
    return {
      isValid: false,
      issues: [{ path: 'schemaVersion', message: translate(locale, 'ai_err_full_backup_detected') }],
      warnings: [],
    };
  }

  if (raw.patchVersion === undefined) {
    const hasAnyKnownKey = KNOWN_PATCH_KEYS.some((k) => raw[k] !== undefined);
    if (!hasAnyKnownKey) {
      return {
        isValid: false,
        issues: [{ path: '$', message: translate(locale, 'ai_err_no_operations') }],
        warnings: [],
      };
    }
    warnings.push(translate(locale, 'ai_warn_missing_patch_version'));
  } else if (raw.patchVersion !== AI_PATCH_SCHEMA_VERSION) {
    return {
      isValid: false,
      issues: [
        {
          path: 'patchVersion',
          message: translate(locale, 'ai_err_unsupported_version', { version: String(raw.patchVersion) }),
        },
      ],
      warnings: [],
    };
  }

  const normalizedChangeSet: AiChangeSet = {
    patchVersion: AI_PATCH_SCHEMA_VERSION,
    mode: raw.mode === 'replace_rig_data' ? 'replace_rig_data' : 'merge',
    ...(typeof raw.summary === 'string' && raw.summary.trim() ? { summary: raw.summary.trim() } : {}),
    ...(typeof raw.generatedBy === 'string' && raw.generatedBy.trim() ? { generatedBy: raw.generatedBy.trim() } : {}),
    ...(raw.settingsPatch && typeof raw.settingsPatch === 'object' && !Array.isArray(raw.settingsPatch)
      ? { settingsPatch: pickSafeSettingsPatch(raw.settingsPatch as Record<string, unknown>) }
      : {}),
    ...(Array.isArray(raw.upsertComponents) ? { upsertComponents: raw.upsertComponents as AiComponentUpsertInput[] } : {}),
    ...(Array.isArray(raw.addEvents) ? { addEvents: raw.addEvents as AiEventInput[] } : {}),
    ...(Array.isArray(raw.recordUpgrades) ? { recordUpgrades: raw.recordUpgrades as AiUpgradeInput[] } : {}),
    ...(Array.isArray(raw.addMaintenance) ? { addMaintenance: raw.addMaintenance as AiMaintenanceInput[] } : {}),
    ...(Array.isArray(raw.addTuningProfiles) ? { addTuningProfiles: raw.addTuningProfiles as AiTuningProfileInput[] } : {}),
    ...(Array.isArray(raw.upsertRoutines) ? { upsertRoutines: raw.upsertRoutines as AiRoutineInput[] } : {}),
  };

  return compileChangeSetInternal({
    changeSet: normalizedChangeSet,
    state,
    locale,
    idGen,
    nowIso,
    initialWarnings: warnings,
  });
}

/**
 * Re-compiles and re-validates ONLY the items selected by the user in the Preview Diff UI.
 * Guarantees lifecycle & referential integrity even when individual items are deselected.
 */
export function compileSelectedAiPatch(
  plan: AiPatchPlanSuccess,
  selectedKeys: ReadonlySet<string>,
  state: AiPatchContextState,
  options: PlanAiPatchOptions = {}
): AiPatchPlanResult {
  const locale = options.locale || state.settings.language || 'it';
  const idGen = options.idGenerator || generateId;
  const nowIso = options.nowIso || new Date().toISOString();

  return compileChangeSetInternal({
    changeSet: plan.normalizedChangeSet,
    state,
    locale,
    idGen,
    nowIso,
    selectedKeys,
    existingRefMap: plan.resolvedRefToId,
    initialWarnings: plan.warnings,
  });
}
