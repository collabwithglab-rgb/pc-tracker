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
  makeDescriptor,
  resolveDescriptor,
  resolveDescriptorWithT,
  localizedText,
} from './descriptor';
export type { TypedTextDescriptor } from './descriptor';
export {
  getCategoryLabel,
  getComponentStatusLabel,
  getEventTypeLabel,
  getMaintenanceTypeLabel,
  getTuningTypeLabel,
  getTuningStabilityLabel,
  getWarrantyPresetLabel,
  getListingConditionLabel,
  getShippingOptionLabel,
  getUninstallReasonLabel,
} from './domainLabels';
export { default as hardwareGlossary } from './glossary.json';
