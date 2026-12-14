/**
 * Pure localization descriptor contracts for domain engines (GEMINI.md §11.7).
 * Allows pure domain logic to emit immutable translation keys + interpolation params
 * without coupling to React or global UI state.
 */

export type LocalizedTextParams = Record<string, string | number>;

export interface LocalizedTextDescriptor {
  readonly key: string;
  readonly params?: LocalizedTextParams;
}
