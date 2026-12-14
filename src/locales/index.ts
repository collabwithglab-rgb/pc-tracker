export * from './types';
export * from './i18nContext';
export * from './currencyRegistry';
export {
  LOCALE_REGISTRY,
  SUPPORTED_LOCALES,
  MASTER_LOCALE,
  isSupportedLocale,
  getBcp47,
  resolveFallbackChain,
  resolveContentLocale,
} from './registry';
export { translate } from './translator';
export {
  getCategoryLabel,
  getComponentStatusLabel,
  getEventTypeLabel,
  getMaintenanceTypeLabel,
  getTuningTypeLabel,
  getTuningStabilityLabel,
  getWarrantyPresetLabel,
} from './domainLabels';
export { default as hardwareGlossary } from './glossary.json';
