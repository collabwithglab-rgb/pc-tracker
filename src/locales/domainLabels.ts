import {
  ComponentCategory,
  ComponentStatus,
  ComponentEvent,
  UninstallEvent,
  ListingCondition,
  ShippingOption,
  MaintenanceType,
  TuningType,
  TuningStability,
} from '../types';
import { TranslationKey, TranslationParams } from './types';

type TranslateFn = (key: TranslationKey, params?: TranslationParams) => string;

const LISTING_CONDITION_KEY_MAP: Record<ListingCondition, TranslationKey> = {
  like_new: 'listing_cond_like_new',
  excellent: 'listing_cond_excellent',
  good: 'listing_cond_good',
  fair: 'listing_cond_fair',
};

const SHIPPING_OPTION_KEY_MAP: Record<ShippingOption, TranslationKey> = {
  both: 'listing_ship_both',
  hand_only: 'listing_ship_hand_only',
  shipping_only: 'listing_ship_shipping_only',
};

const UNINSTALL_REASON_KEY_MAP: Record<NonNullable<UninstallEvent['reason']>, TranslationKey> = {
  upgrade: 'uninstall_reason_upgrade',
  maintenance: 'uninstall_reason_maintenance',
  storage: 'uninstall_reason_storage',
  defect: 'uninstall_reason_defect',
  other: 'uninstall_reason_other',
};

const CATEGORY_KEY_MAP: Record<ComponentCategory, TranslationKey> = {
  cpu: 'category_cpu',
  gpu: 'category_gpu',
  motherboard: 'category_motherboard',
  ram: 'category_ram',
  storage: 'category_storage',
  psu: 'category_psu',
  case: 'category_case',
  cooling: 'category_cooling',
  monitor: 'category_monitor',
  peripherals: 'category_peripherals',
  accessories: 'category_accessories',
  other: 'category_other',
};

const STATUS_KEY_MAP: Record<ComponentStatus, TranslationKey> = {
  IN_USE: 'status_in_use',
  IN_STORAGE: 'status_in_storage',
  SOLD: 'status_sold',
  GIFTED: 'status_gifted',
  DISPOSED: 'status_disposed',
};

const EVENT_TYPE_KEY_MAP: Record<ComponentEvent['type'], TranslationKey> = {
  PURCHASE: 'event_type_purchase',
  INSTALL: 'event_type_install',
  UNINSTALL: 'event_type_uninstall',
  SALE: 'event_type_sale',
  EXTRA_EXPENSE: 'event_type_extra_expense',
  GIFT: 'event_type_gift',
  DISPOSAL: 'event_type_disposal',
};

const MAINTENANCE_TYPE_KEY_MAP: Record<MaintenanceType, TranslationKey> = {
  cleaning: 'maint_type_cleaning',
  filter_cleaning: 'maint_type_filter_cleaning',
  fan_cleaning: 'maint_type_fan_cleaning',
  thermal_paste: 'maint_type_thermal_paste',
  thermal_pad: 'maint_type_thermal_pad',
  storage_maintenance: 'maint_type_storage_maintenance',
  inspection: 'maint_type_inspection',
  system_maintenance: 'maint_type_system_maintenance',
  other: 'maint_type_other',
};

const TUNING_TYPE_KEY_MAP: Record<TuningType, TranslationKey> = {
  cpu_undervolt: 'tuning_type_cpu_undervolt',
  curve_optimizer: 'tuning_type_curve_optimizer',
  gpu_undervolt: 'tuning_type_gpu_undervolt',
  power_limit: 'tuning_type_power_limit',
  memory_xmp_expo: 'tuning_type_memory_xmp_expo',
  fan_profile: 'tuning_type_fan_profile',
  custom: 'tuning_type_custom',
};

const TUNING_STABILITY_KEY_MAP: Record<TuningStability, TranslationKey> = {
  daily: 'tuning_stability_daily',
  stable: 'tuning_stability_stable',
  testing: 'tuning_stability_testing',
  unstable: 'tuning_stability_unstable',
};

const WARRANTY_PRESET_KEY_MAP: Record<number, TranslationKey> = {
  24: 'warranty_preset_24',
  36: 'warranty_preset_36',
  60: 'warranty_preset_60',
  120: 'warranty_preset_120',
};

export function getCategoryLabel(category: ComponentCategory, t: TranslateFn): string {
  const key = CATEGORY_KEY_MAP[category];
  return key ? t(key) : category;
}

export function getComponentStatusLabel(status: ComponentStatus, t: TranslateFn): string {
  const key = STATUS_KEY_MAP[status];
  return key ? t(key) : status;
}

export function getEventTypeLabel(type: ComponentEvent['type'], t: TranslateFn): string {
  const key = EVENT_TYPE_KEY_MAP[type];
  return key ? t(key) : type;
}

export function getMaintenanceTypeLabel(type: MaintenanceType, t: TranslateFn): string {
  const key = MAINTENANCE_TYPE_KEY_MAP[type];
  return key ? t(key) : type;
}

export function getTuningTypeLabel(type: TuningType, t: TranslateFn): string {
  const key = TUNING_TYPE_KEY_MAP[type];
  return key ? t(key) : type;
}

export function getTuningStabilityLabel(stability: TuningStability, t: TranslateFn): string {
  const key = TUNING_STABILITY_KEY_MAP[stability];
  return key ? t(key) : stability;
}

export function getWarrantyPresetLabel(months: number, t: TranslateFn): string {
  const key = WARRANTY_PRESET_KEY_MAP[months];
  return key ? t(key) : `${months}m`;
}

export function getListingConditionLabel(condition: ListingCondition, t: TranslateFn): string {
  const key = LISTING_CONDITION_KEY_MAP[condition];
  return key ? t(key) : condition;
}

export function getShippingOptionLabel(option: ShippingOption, t: TranslateFn): string {
  const key = SHIPPING_OPTION_KEY_MAP[option];
  return key ? t(key) : option;
}

export function getUninstallReasonLabel(
  reason: NonNullable<UninstallEvent['reason']>,
  t: TranslateFn
): string {
  const key = UNINSTALL_REASON_KEY_MAP[reason];
  return key ? t(key) : reason;
}
