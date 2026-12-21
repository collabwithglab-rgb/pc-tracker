import { describe, it, expect, beforeEach, vi } from 'vitest';
import { planAiPatch } from '../../domain/aiPatchEngine';

const inMemoryStores = new Map<string, Map<string, unknown>>();
function getStore(name: string): Map<string, unknown> {
  if (!inMemoryStores.has(name)) {
    inMemoryStores.set(name, new Map());
  }
  return inMemoryStores.get(name)!;
}

function snapshotStores(): Map<string, Map<string, unknown>> {
  const snap = new Map<string, Map<string, unknown>>();
  for (const [k, v] of inMemoryStores.entries()) {
    snap.set(k, new Map(v));
  }
  return snap;
}

function restoreSnapshot(snap: Map<string, Map<string, unknown>>) {
  inMemoryStores.clear();
  for (const [k, v] of snap.entries()) {
    inMemoryStores.set(k, new Map(v));
  }
}

let shouldFailPatchTx = false;

vi.mock('../indexedDB', () => ({
  STORES: {
    COMPONENTS: 'components',
    EVENTS: 'events',
    UPGRADES: 'upgrades',
    METADATA: 'metadata',
    CHECKPOINTS: 'checkpoints',
    RECEIPTS: 'receipts',
    MAINTENANCE: 'maintenance',
    TUNING: 'tuningProfiles',
    OPTIMIZATION_HISTORY: 'optimizationHistory',
  },
  getAllFromStore: vi.fn(async (storeName: string) => Array.from(getStore(storeName).values())),
  getByIdFromStore: vi.fn(async (storeName: string, id: string) => getStore(storeName).get(id)),
  putItem: vi.fn(async (storeName: string, item: any) => {
    const key = storeName === 'metadata' ? item.key : item.id;
    getStore(storeName).set(key, item);
  }),
  deleteItemFromStore: vi.fn(async (storeName: string, id: string) => {
    getStore(storeName).delete(id);
  }),
  applyAiPatchAtomic: vi.fn(async (params: any) => {
    const snap = snapshotStores();
    try {
      if (params.mode === 'replace_rig_data') {
        getStore('components').clear();
        getStore('events').clear();
        getStore('upgrades').clear();
      }
      if (shouldFailPatchTx) {
        throw new Error('AI patch atomic transaction aborted and rolled back.');
      }
      for (const c of params.componentsToPut) getStore('components').set(c.id, c);
      for (const e of params.eventsToPut) getStore('events').set(e.id, e);
      for (const u of params.upgradesToPut) getStore('upgrades').set(u.id, u);
      for (const m of params.maintenanceToPut) getStore('maintenance').set(m.id, m);
      for (const tp of params.tuningProfilesToPut) getStore('tuningProfiles').set(tp.id, tp);
      if (params.settingsToSave) {
        getStore('metadata').set('settings', { key: 'settings', value: params.settingsToSave });
      }
      getStore('metadata').set('initialized', { key: 'initialized', value: true });
    } catch (err) {
      restoreSnapshot(snap);
      throw err;
    }
  }),
  replaceAllDataAtomic: vi.fn(async (params: any) => {
    for (const store of ['components', 'events', 'upgrades', 'metadata', 'checkpoints', 'receipts', 'maintenance', 'tuningProfiles']) {
      getStore(store).clear();
    }
    for (const c of params.components) getStore('components').set(c.id, c);
    for (const e of params.events) getStore('events').set(e.id, e);
    for (const u of params.upgrades) getStore('upgrades').set(u.id, u);
    for (const m of params.metadataItems) getStore('metadata').set(m.key, m);
  }),
}));

import {
  commitAiPatchAtomic,
  loadFullDatabase,
  exportDatabaseToJSON,
  importDatabaseFromJSON,
  DEFAULT_SETTINGS,
  saveComponent,
  saveSettings,
} from '../storageService';

describe('AI Patch Atomic Persistence & Rollback Suite', () => {
  beforeEach(async () => {
    inMemoryStores.clear();
    shouldFailPatchTx = false;
    await saveSettings({ ...DEFAULT_SETTINGS, rigName: 'Initial Rig' });
    await saveComponent({
      id: 'comp-cpu-orig',
      name: 'Ryzen 7 7800X3D',
      brand: 'AMD',
      model: '7800X3D',
      category: 'cpu',
      createdAt: '2024-01-01T00:00:00.000Z',
      updatedAt: '2024-01-01T00:00:00.000Z',
    });
    // Pre-existing receipt & checkpoint must never be deleted by AI patches
    getStore('receipts').set('rec-1', { id: 'rec-1', componentId: 'comp-cpu-orig', fileName: 'cpu.pdf' });
    getStore('checkpoints').set('cp-1', { id: 'cp-1', name: 'Initial CP' });
  });

  it('applies merge patches atomically and round-trips maintenanceRoutines & aiWorkspacePath through JSON backup', async () => {
    const dbBefore = await loadFullDatabase();
    const plan = planAiPatch(
      JSON.stringify({
        patchVersion: 1,
        mode: 'merge',
        settingsPatch: { rigName: 'AI Enriched Rig' },
        upsertComponents: [
          {
            ref: 'psu-1',
            category: 'psu',
            brand: 'Corsair',
            name: 'RM850x',
            model: '2024 ATX 3.1',
            events: [
              { type: 'PURCHASE', date: '2026-12-01', price: 150 },
              { type: 'INSTALL', date: '2026-12-01' },
            ],
          },
        ],
        upsertRoutines: [
          {
            id: 'routine-dust',
            title: 'Clean Dust Filters',
            type: 'filter_cleaning',
            intervalDays: 90,
            enabled: true,
          },
        ],
      }),
      {
        components: dbBefore.components,
        events: dbBefore.events,
        upgrades: dbBefore.upgrades,
        maintenance: dbBefore.maintenance || [],
        tuningProfiles: dbBefore.tuningProfiles || [],
        settings: dbBefore.settings,
      },
      { locale: 'en' }
    );

    expect(plan.isValid).toBe(true);
    if (!plan.isValid) return;

    await commitAiPatchAtomic(plan.commitPayload);

    const dbAfter = await loadFullDatabase();
    expect(dbAfter.components).toHaveLength(2);
    expect(dbAfter.events).toHaveLength(2);
    expect(dbAfter.settings.rigName).toBe('AI Enriched Rig');
    expect(dbAfter.settings.maintenanceRoutines).toHaveLength(1);
    expect(getStore('receipts').has('rec-1')).toBe(true);
    expect(getStore('checkpoints').has('cp-1')).toBe(true);

    // Round-trip through full JSON backup
    await saveSettings({ ...dbAfter.settings, aiWorkspacePath: 'C:\\Users\\Demo\\PC-Tracker-AI' });
    const exported = await exportDatabaseToJSON();
    expect(exported).toContain('routine-dust');
    expect(exported).toContain('PC-Tracker-AI');

    // Strip receipts mock entry (missing required receipt schema fields) before validating backup JSON
    const parsedExport = JSON.parse(exported);
    delete parsedExport.receipts;
    delete parsedExport.checkpoints;

    const restored = await importDatabaseFromJSON(JSON.stringify(parsedExport));
    expect(restored.isValid).toBe(true);
    const dbRestored = await loadFullDatabase();
    expect(dbRestored.settings.maintenanceRoutines?.[0].id).toBe('routine-dust');
    // aiWorkspacePath is machine-local and must NOT be imported from external backups (ST-HIGH-2)
    expect(dbRestored.settings.aiWorkspacePath).toBeUndefined();
  });

  it('rolls back completely on transaction abort without corrupting pre-existing IndexedDB state', async () => {
    const dbBefore = await loadFullDatabase();
    const plan = planAiPatch(
      JSON.stringify({
        patchVersion: 1,
        mode: 'replace_rig_data',
        upsertComponents: [
          { ref: 'case-1', category: 'case', brand: 'Fractal', name: 'North', model: 'Mesh' },
        ],
      }),
      {
        components: dbBefore.components,
        events: dbBefore.events,
        upgrades: dbBefore.upgrades,
        maintenance: dbBefore.maintenance || [],
        tuningProfiles: dbBefore.tuningProfiles || [],
        settings: dbBefore.settings,
      },
      { locale: 'en' }
    );

    expect(plan.isValid).toBe(true);
    if (!plan.isValid) return;

    shouldFailPatchTx = true;
    await expect(commitAiPatchAtomic(plan.commitPayload)).rejects.toThrow('rolled back');

    const dbAfter = await loadFullDatabase();
    expect(dbAfter.components).toHaveLength(1);
    expect(dbAfter.components[0].id).toBe('comp-cpu-orig');
    expect(getStore('receipts').has('rec-1')).toBe(true);
    expect(getStore('checkpoints').has('cp-1')).toBe(true);
  });
});
