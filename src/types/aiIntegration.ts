import { Component, ComponentCategory } from './component';
import { ComponentEvent, EventType, UninstallEvent } from './events';
import { Upgrade } from './upgrade';
import {
  AppSettings,
  UIModePreference,
  SupportedLocale,
  SupportedCurrency,
  DateFormatPreference,
  UIDensity,
  ReducedMotionPreference,
  AccentColorPreference,
  EnvironmentThemePreference,
  TypographyPresetPreference,
  DefaultSectionPreference,
  ArchiveSortPreference,
  ArchiveViewPreference,
} from './database';
import { MaintenanceEntry, MaintenanceType } from './maintenance';
import { TuningProfile, TuningType, TuningStability, TuningBenchmarkRecord } from './tuning';
import { SchedulerSettings, MaintenanceRoutine } from './scheduler';

export const AI_PATCH_SCHEMA_VERSION = 1 as const;

export type AiPromptScenario =
  | 'setup_rig'
  | 'update_and_upgrades'
  | 'diagnostics_and_care'
  | 'preferences_and_routines';

export type CodingAgentTarget = 'antigravity' | 'claude_code' | 'codex';

export type AiChangeSetMode = 'merge' | 'replace_rig_data';

export interface AiEventDraft {
  type: EventType;
  date: string;
  notes?: string;
  // PURCHASE
  price?: number;
  store?: string;
  orderNumber?: string;
  link?: string;
  condition?: 'new' | 'used';
  warrantyExpiryDate?: string;
  // INSTALL
  slotOrLocation?: string;
  // UNINSTALL
  reason?: UninstallEvent['reason'];
  // SALE
  platform?: string;
  buyer?: string;
  shippingCost?: number;
  fees?: number;
  // EXTRA_EXPENSE
  amount?: number;
  description?: string;
  // GIFT
  recipient?: string;
  // DISPOSAL
  disposalMethod?: 'recycled' | 'broken_discarded' | 'eco_center';
}

export interface AiComponentUpsertInput {
  ref?: string;
  componentId?: string;
  name: string;
  brand?: string;
  model?: string;
  category: ComponentCategory | string;
  serialNumber?: string;
  notes?: string;
  powerRating?: number;
  powerRatingSource?: 'declared' | 'estimated' | 'userDefined';
  events?: AiEventDraft[];
}

export interface AiEventInput extends AiEventDraft {
  componentId?: string;
  componentRef?: string;
}

export interface AiUpgradeSaleInput {
  price: number;
  platform?: string;
  buyer?: string;
  shippingCost?: number;
  fees?: number;
  notes?: string;
}

export interface AiUpgradeInput {
  date: string;
  category?: ComponentCategory | string;
  oldComponentId?: string;
  oldComponentRef?: string;
  newComponentId?: string;
  newComponentRef?: string;
  notes?: string;
  slotOrLocation?: string;
  uninstallReason?: UninstallEvent['reason'];
  saleOldComponent?: AiUpgradeSaleInput;
}

export interface AiMaintenanceInput {
  date: string;
  type: MaintenanceType | string;
  title: string;
  description?: string;
  componentIds?: string[];
  componentRefs?: string[];
  cost?: number;
  productUsed?: string;
  notes?: string;
  nextDueDate?: string;
}

export interface AiTuningProfileInput {
  name: string;
  componentId?: string;
  componentRef?: string;
  category: ComponentCategory | string;
  date: string;
  type: TuningType | string;
  parameters?: Record<string, string | number>;
  stability: TuningStability | string;
  biosVersion?: string;
  benchmarks?: TuningBenchmarkRecord[];
  temperatures?: {
    idle?: number;
    load?: number;
    ambient?: number;
  };
  observedPowerWatts?: number;
  notes?: string;
}

export interface AiRoutineInput {
  id?: string;
  title: string;
  type: MaintenanceType | string;
  intervalDays: number;
  enabled?: boolean;
  notes?: string;
  lastCompletedDate?: string;
  componentIds?: string[];
  componentRefs?: string[];
}

export interface AiSettingsPatch {
  rigName?: string;
  rigDescription?: string;
  buildYear?: number;
  uiMode?: UIModePreference;
  language?: SupportedLocale;
  currency?: SupportedCurrency;
  dateFormat?: DateFormatPreference;
  uiDensity?: UIDensity;
  reducedMotion?: ReducedMotionPreference;
  accentColor?: AccentColorPreference;
  environmentTheme?: EnvironmentThemePreference;
  typographyPreset?: TypographyPresetPreference;
  defaultStartSection?: DefaultSectionPreference;
  dashboardRecentCount?: number;
  showRigSynthesis?: boolean;
  archiveDefaultSort?: ArchiveSortPreference;
  archiveDefaultView?: ArchiveViewPreference;
  confirmEventDeletion?: boolean;
  autoCloseMovementModal?: boolean;
  scheduler?: Partial<SchedulerSettings>;
}

export interface AiChangeSet {
  patchVersion: 1;
  mode?: AiChangeSetMode;
  summary?: string;
  generatedBy?: string;
  settingsPatch?: AiSettingsPatch;
  upsertComponents?: AiComponentUpsertInput[];
  addEvents?: AiEventInput[];
  recordUpgrades?: AiUpgradeInput[];
  addMaintenance?: AiMaintenanceInput[];
  addTuningProfiles?: AiTuningProfileInput[];
  upsertRoutines?: AiRoutineInput[];
}

export type AiPatchItemKind =
  | 'settings'
  | 'component_create'
  | 'component_update'
  | 'event_add'
  | 'upgrade_record'
  | 'maintenance_add'
  | 'tuning_add'
  | 'routine_upsert';

export interface AiPatchPreviewItem {
  itemKey: string;
  kind: AiPatchItemKind;
  title: string;
  subtitle?: string;
  badge?: string;
  dependsOnKeys?: string[];
}

export interface AiPatchValidationIssue {
  path: string;
  message: string;
}

export interface AiPatchCounts {
  componentsCreated: number;
  componentsUpdated: number;
  eventsAdded: number;
  upgradesAdded: number;
  maintenanceAdded: number;
  tuningAdded: number;
  routinesUpserted: number;
  settingsChanged: boolean;
}

export interface AiPatchCommitPayload {
  mode: AiChangeSetMode;
  summary?: string;
  componentsToPut: Component[];
  eventsToPut: ComponentEvent[];
  upgradesToPut: Upgrade[];
  maintenanceToPut: MaintenanceEntry[];
  tuningProfilesToPut: TuningProfile[];
  settingsToSave?: AppSettings;
  counts: AiPatchCounts;
}

export interface AiPatchPlanSuccess {
  isValid: true;
  mode: AiChangeSetMode;
  summary?: string;
  generatedBy?: string;
  normalizedChangeSet: AiChangeSet;
  items: AiPatchPreviewItem[];
  warnings: string[];
  commitPayload: AiPatchCommitPayload;
  resolvedRefToId: Record<string, string>;
  routinesToUpsert: MaintenanceRoutine[];
}

export interface AiPatchPlanFailure {
  isValid: false;
  issues: AiPatchValidationIssue[];
  warnings: string[];
}

export type AiPatchPlanResult = AiPatchPlanSuccess | AiPatchPlanFailure;

export interface AiInboxPatchFile {
  fileName: string;
  filePath: string;
  content: string;
}
