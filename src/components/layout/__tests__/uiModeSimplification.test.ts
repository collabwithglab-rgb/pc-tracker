import { describe, it, expect, beforeEach, vi } from 'vitest';
import {
  NavSection,
  OVERVIEW_SECTIONS,
  DETAILED_ONLY_SECTIONS,
  isSectionVisibleInMode,
  resolveSectionForMode,
} from '../../../types/navigation';
import { translate } from '../../../locales/translator';
import { SUPPORTED_LOCALES } from '../../../locales/registry';

const inMemoryStores = new Map<string, Map<string, unknown>>();
function getStore(name: string): Map<string, unknown> {
  if (!inMemoryStores.has(name)) {
    inMemoryStores.set(name, new Map());
  }
  return inMemoryStores.get(name)!;
}

vi.mock('../../../storage/indexedDB', () => ({
  STORES: {
    COMPONENTS: 'components',
    EVENTS: 'events',
    UPGRADES: 'upgrades',
    METADATA: 'metadata',
  },
  getAllFromStore: vi.fn(async (storeName: string) => Array.from(getStore(storeName).values())),
  getByIdFromStore: vi.fn(async (storeName: string, id: string) => getStore(storeName).get(id)),
  putItem: vi.fn(async (storeName: string, item: any) => {
    const key = storeName === 'metadata' ? item.key : item.id;
    getStore(storeName).set(key, item);
  }),
  putItems: vi.fn(async (storeName: string, items: any[]) => {
    for (const item of items) {
      const key = storeName === 'metadata' ? item.key : item.id;
      getStore(storeName).set(key, item);
    }
  }),
  deleteItemFromStore: vi.fn(async (storeName: string, id: string) => {
    getStore(storeName).delete(id);
  }),
  clearStore: vi.fn(async (storeName: string) => {
    getStore(storeName).clear();
  }),
  replaceAllDataAtomic: vi.fn(async (params: any) => {
    getStore('components').clear();
    getStore('events').clear();
    getStore('upgrades').clear();
    getStore('metadata').clear();
    for (const c of params.components) getStore('components').set(c.id, c);
    for (const e of params.events) getStore('events').set(e.id, e);
    for (const u of params.upgrades) getStore('upgrades').set(u.id, u);
    for (const m of params.metadataItems) getStore('metadata').set(m.key, m);
  }),
  resetDatabaseAtomic: vi.fn(async () => {
    getStore('components').clear();
    getStore('events').clear();
    getStore('upgrades').clear();
    getStore('metadata').clear();
    getStore('metadata').set('initialized', { key: 'initialized', value: true });
  }),
}));

import {
  DEFAULT_SETTINGS,
  normalizeSettings,
  saveSettings,
  resetSettings,
  loadFullDatabase,
  resetDatabase,
  exportDatabaseToJSON,
  importDatabaseFromJSON,
} from '../../../storage/storageService';

describe('UI Mode Simplification Suite (Overview vs Detailed — Strata Calm)', () => {
  beforeEach(async () => {
    inMemoryStores.clear();
    await resetDatabase();
  });

  describe('1. Settings Contract & Persistence (IndexedDB + Backup)', () => {
    it('defaults uiMode to overview for new and legacy profiles', () => {
      expect(DEFAULT_SETTINGS.uiMode).toBe('overview');
      expect(normalizeSettings({}).uiMode).toBe('overview');
      expect(normalizeSettings(null).uiMode).toBe('overview');
      expect(normalizeSettings({ uiMode: 'invalid' as any }).uiMode).toBe('overview');
      expect(normalizeSettings({ uiMode: 'detailed' }).uiMode).toBe('detailed');
      expect(normalizeSettings({ uiMode: 'overview' }).uiMode).toBe('overview');
    });

    it('persists uiMode in IndexedDB, round-trips JSON backups, and resets to overview', async () => {
      await saveSettings({ ...DEFAULT_SETTINGS, uiMode: 'detailed' });
      let db = await loadFullDatabase();
      expect(db.settings.uiMode).toBe('detailed');

      const json = await exportDatabaseToJSON();
      expect(json).toContain('"uiMode": "detailed"');

      await saveSettings({ ...DEFAULT_SETTINGS, uiMode: 'overview' });
      expect((await loadFullDatabase()).settings.uiMode).toBe('overview');

      const importRes = await importDatabaseFromJSON(json);
      expect(importRes.isValid).toBe(true);
      db = await loadFullDatabase();
      expect(db.settings.uiMode).toBe('detailed');

      const resetRes = await resetSettings();
      expect(resetRes.uiMode).toBe('overview');
    });
  });

  describe('2. Mode-Aware Navigation Partitioning & Fallback', () => {
    it('partitions all 10 NavSections cleanly into 4 Overview + 6 Detailed-only sections', () => {
      expect(OVERVIEW_SECTIONS).toEqual(['dashboard', 'current-rig', 'archive', 'settings']);
      expect(DETAILED_ONLY_SECTIONS).toEqual([
        'time-travel',
        'upgrades',
        'marketplace',
        'stats',
        'maintenance',
        'wiki',
      ]);

      const combined = new Set<NavSection>([...OVERVIEW_SECTIONS, ...DETAILED_ONLY_SECTIONS]);
      expect(combined.size).toBe(10);

      for (const sec of OVERVIEW_SECTIONS) {
        expect(DETAILED_ONLY_SECTIONS).not.toContain(sec);
      }
    });

    it('enforces section visibility and safe dashboard fallback when switching Detailed -> Overview', () => {
      for (const sec of OVERVIEW_SECTIONS) {
        expect(isSectionVisibleInMode(sec, 'overview')).toBe(true);
        expect(isSectionVisibleInMode(sec, 'detailed')).toBe(true);
        expect(resolveSectionForMode(sec, 'overview')).toBe(sec);
      }

      for (const sec of DETAILED_ONLY_SECTIONS) {
        expect(isSectionVisibleInMode(sec, 'overview')).toBe(false);
        expect(isSectionVisibleInMode(sec, 'detailed')).toBe(true);
        expect(resolveSectionForMode(sec, 'overview')).toBe('dashboard');
        expect(resolveSectionForMode(sec, 'detailed')).toBe(sec);
      }
    });
  });

  describe('3. 6-Locale i18n Parity & CLDR Pluralization for Strata Controls', () => {
    it('translates UI mode labels and CLDR plural rig summary across all 6 locales', () => {
      for (const locale of SUPPORTED_LOCALES) {
        expect(translate(locale, 'ui_mode_overview').trim().length).toBeGreaterThan(0);
        expect(translate(locale, 'ui_mode_detailed').trim().length).toBeGreaterThan(0);
        expect(translate(locale, 'sidebar_more').trim().length).toBeGreaterThan(0);

        const singlePart = translate(locale, 'sidebar_rig_summary_parts', { count: 1 });
        const multiParts = translate(locale, 'sidebar_rig_summary_parts', { count: 5 });
        expect(singlePart).toContain('1');
        expect(multiParts).toContain('5');
      }

      expect(translate('it', 'sidebar_rig_summary_parts', { count: 1 })).toBe('1 componente montato');
      expect(translate('it', 'sidebar_rig_summary_parts', { count: 5 })).toBe('5 componenti montati');
      expect(translate('en', 'sidebar_rig_summary_parts', { count: 1 })).toBe('1 installed part');
      expect(translate('en', 'sidebar_rig_summary_parts', { count: 5 })).toBe('5 installed parts');
    });
  });
});
