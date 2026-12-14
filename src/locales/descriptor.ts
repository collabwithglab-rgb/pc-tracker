import type { LocalizedTextDescriptor, SupportedLocale } from '../types';
import { translate, TranslationKey, TranslationParams } from './translator';

export interface TypedTextDescriptor extends LocalizedTextDescriptor {
  readonly key: TranslationKey;
  readonly params?: TranslationParams;
}

export function makeDescriptor(
  key: TranslationKey,
  params?: TranslationParams
): TypedTextDescriptor {
  return params ? { key, params } : { key };
}

export function resolveDescriptor(
  descriptor: LocalizedTextDescriptor | undefined,
  fallback: string,
  locale: SupportedLocale
): string {
  if (!descriptor) return fallback;
  return translate(locale, descriptor.key as TranslationKey, descriptor.params);
}

export function resolveDescriptorWithT(
  descriptor: LocalizedTextDescriptor | undefined,
  fallback: string,
  t: (key: TranslationKey, params?: TranslationParams) => string
): string {
  if (!descriptor) return fallback;
  return t(descriptor.key as TranslationKey, descriptor.params);
}

export function localizedText(
  locale: SupportedLocale,
  key: TranslationKey,
  params?: TranslationParams
): { text: string; descriptor: TypedTextDescriptor } {
  const descriptor = makeDescriptor(key, params);
  return {
    text: translate(locale, key, params),
    descriptor,
  };
}
