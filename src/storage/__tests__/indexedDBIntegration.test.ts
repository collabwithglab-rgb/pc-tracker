import 'fake-indexeddb/auto';
import { beforeEach, describe, expect, it } from 'vitest';
import {
  STORES,
  openDatabase,
  resetDatabaseAtomic,
  readAllStoresSnapshot,
  saveComponentWithEventsAtomic,
  saveEventAtomic,
  deleteEventCascade,
  deleteComponentCascade,
  saveCheckpointAtomic,
  saveMaintenanceEntryAtomic,
  saveTuningProfileAtomic,
  saveOptimizationRecordAtomic,
  applyAiPatchAtomic,
  putItem,
} from '../indexedDB';
import { exportDatabaseToJSON, validateImportJSON } from '../backupService';
import type {
  AppSettings,
  Checkpoint,
  Component,
  ComponentEvent,
  ComponentReceipt,
  MaintenanceEntry,
  OptimizationExecutionRecord,
  TuningProfile,
  Upgrade,
} from '../../types';

const nowIso = '2026-12-21T10:00:00.000Z';
const TINY_PNG_DATA_URL =
  'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==';

function makeComponent(id: string, name: string, category: Component['category'] = 'cpu'): Component {
  return {
    id,
    name,
    brand: 'TestBrand',
    model: name,
    category,
    createdAt: nowIso,
    updatedAt: nowIso,
  };
}

function makePurchase(id: string, componentId: string, price = 300): ComponentEvent {
  return {
    id,
    componentId,
    type: 'PURCHASE',
    date: '2026-01-10',
    price,
    condition: 'new',
    createdAt: nowIso,
  };
}

function makeReceipt(id: string, componentId: string, eventId?: string): ComponentReceipt {
  return {
    id,
    componentId,
    ...(eventId ? { eventId } : {}),
    fileName: `${id}.png`,
    fileType: 'image/png',
    fileSize: 68,
    dataUrl: TINY_PNG_DATA_URL,
    uploadedAt: nowIso,
  };
}

function makeCheckpoint(id: string, compId: string, anchorEventId: string, relatedUpgradeId: string): Checkpoint {
  return {
    id,
    name: `Snap ${id}`,
    referenceDate: '2026-01-10',
    createdAt: nowIso,
    trigger: 'manual',
    anchorEventId,
    relatedUpgradeId,
    componentsSnapshot: [
      {
        componentId: compId,
        name: 'SnapCPU',
        brand: 'TestBrand',
        model: 'SnapCPU',
        category: 'cpu',
        purchasePrice: 300,
      },
    ],
    summary: {
      componentCount: 1,
      rigPurchaseCost: 300,
    },
  };
}

describe('Real IndexedDB Integration (fake-indexeddb)', () => {
  beforeEach(async () => {
    await resetDatabaseAtomic('en');
  });

  it('creates all 9 object stores and resets OPTIMIZATION_HISTORY atomically', async () => {
    const db = await openDatabase('en');
    const storeList = Array.from(db.objectStoreNames);
    expect(storeList.length).toBe(9);
    for (const storeName of Object.values(STORES)) {
      expect(storeList).toContain(storeName);
    }

    const optRecord: OptimizationExecutionRecord = {
      id: 'opt-1',
      recommendationId: 'rec-trim',
      recommendationTitle: 'Trim SSD',
      timestampStarted: nowIso,
      timestampCompleted: nowIso,
      durationMs: 120,
      category: 'storage',
      actionAvailability: 'ONE_CLICK',
      triggerReason: 'Scheduled',
      triggerEvidence: 'SSD',
      actionId: 'trim-ssd',
      actionDescription: 'Trim',
      outcome: 'success',
      verificationType: 'command_based',
      verificationStatus: 'verified',
      verificationMethod: 'exit-code',
      schemaVersion: 1,
    };
    await saveOptimizationRecordAtomic(optRecord);
    const before = await readAllStoresSnapshot();
    expect(before.optimizationHistory.length).toBe(1);

    await resetDatabaseAtomic('en');
    const after = await readAllStoresSnapshot();
    expect(after.optimizationHistory.length).toBe(0);
    expect(after.metadata.find((m) => m.key === 'initialized')?.value).toBe(true);
  });

  it('commits component + events + initial receipt atomically and validates saveEventAtomic', async () => {
    const cpu = makeComponent('c-cpu', 'Ryzen 7 7800X3D', 'cpu');
    const buy = makePurchase('ev-1', cpu.id, 350);
    const rec = makeReceipt('rec-1', cpu.id, buy.id);

    await saveComponentWithEventsAtomic({ component: cpu, events: [buy], receipt: rec }, 'en');

    const snap = await readAllStoresSnapshot();
    expect(snap.components).toHaveLength(1);
    expect(snap.events).toHaveLength(1);
    expect(snap.receipts).toHaveLength(1);
    expect(snap.receipts[0].eventId).toBe(buy.id);

    await expect(
      saveEventAtomic(makePurchase('ev-orphan', 'missing-comp', 10), 'en')
    ).rejects.toThrow();

    const installEv: ComponentEvent = {
      id: 'ev-2',
      componentId: cpu.id,
      type: 'INSTALL',
      date: '2026-01-11',
      createdAt: nowIso,
    };
    await saveEventAtomic(installEv, 'en');
    const snapAfter = await readAllStoresSnapshot();
    expect(snapAfter.events).toHaveLength(2);
  });

  it('cascades deleteEventCascade and deleteComponentCascade across weak references', async () => {
    const cpuOld = makeComponent('c-old', 'Old CPU', 'cpu');
    const cpuNew = makeComponent('c-new', 'New CPU', 'cpu');
    const evOld = makePurchase('ev-old', cpuOld.id, 200);
    const evNew = makePurchase('ev-new', cpuNew.id, 400);
    const upgrade: Upgrade = {
      id: 'upg-1',
      date: '2026-01-10',
      category: 'cpu',
      oldComponentId: cpuOld.id,
      newComponentId: cpuNew.id,
    };
    const cp = makeCheckpoint('cp-1', cpuOld.id, evOld.id, upgrade.id);
    const maint: MaintenanceEntry = {
      id: 'm-1',
      date: '2026-01-15',
      type: 'thermal_paste',
      title: 'Paste',
      description: 'Re-paste',
      componentIds: [cpuOld.id, cpuNew.id],
      source: 'manual',
      createdAt: nowIso,
      updatedAt: nowIso,
    };
    const tuning: TuningProfile = {
      id: 't-1',
      name: 'Undervolt',
      componentId: cpuOld.id,
      category: 'cpu',
      date: '2026-01-20',
      type: 'cpu_undervolt',
      parameters: {},
      stability: 'stable',
      createdAt: nowIso,
      updatedAt: nowIso,
    };
    const settings = {
      maintenanceRoutines: [
        {
          id: 'r-1',
          title: 'Clean',
          type: 'cleaning',
          intervalDays: 90,
          enabled: true,
          componentIds: [cpuOld.id, cpuNew.id],
        },
      ],
    } as unknown as AppSettings;

    await saveComponentWithEventsAtomic({ component: cpuOld, events: [evOld], receipt: makeReceipt('r-old', cpuOld.id, evOld.id) }, 'en');
    await saveComponentWithEventsAtomic({ component: cpuNew, events: [evNew] }, 'en');
    await putItem(STORES.UPGRADES, upgrade);
    await saveCheckpointAtomic(cp, 'en');
    await saveMaintenanceEntryAtomic(maint);
    await saveTuningProfileAtomic(tuning);
    await putItem(STORES.METADATA, { key: 'settings', value: settings });

    await deleteEventCascade(evOld.id);
    const afterEventDelete = await readAllStoresSnapshot();
    expect(afterEventDelete.events.map((e) => e.id)).toEqual([evNew.id]);
    expect(afterEventDelete.checkpoints[0].anchorEventId).toBeNull();
    expect(afterEventDelete.checkpoints[0].componentsSnapshot).toHaveLength(1);
    expect(afterEventDelete.receipts[0].eventId).toBeUndefined();

    await deleteComponentCascade(cpuOld.id);
    const afterCompDelete = await readAllStoresSnapshot();
    expect(afterCompDelete.components.map((c) => c.id)).toEqual([cpuNew.id]);
    expect(afterCompDelete.upgrades).toHaveLength(0);
    expect(afterCompDelete.receipts).toHaveLength(0);
    expect(afterCompDelete.checkpoints[0].relatedUpgradeId).toBeNull();
    expect(afterCompDelete.maintenance[0].componentIds).toEqual([cpuNew.id]);
    expect(afterCompDelete.tuningProfiles[0].componentId).toBeUndefined();
    const savedSettings = afterCompDelete.metadata.find((m) => m.key === 'settings')?.value as AppSettings;
    expect(savedSettings.maintenanceRoutines?.[0].componentIds).toEqual([cpuNew.id]);
  });

  it('replace_rig_data cleans weak refs and round-trips through backup export + validateImportJSON', async () => {
    const oldCpu = makeComponent('c-old', 'Old CPU', 'cpu');
    const oldBuy = makePurchase('ev-old', oldCpu.id, 150);
    const oldUpg: Upgrade = {
      id: 'upg-old',
      date: '2026-01-10',
      category: 'cpu',
      oldComponentId: oldCpu.id,
      newComponentId: 'c-missing',
    };
    const cp = makeCheckpoint('cp-1', oldCpu.id, oldBuy.id, oldUpg.id);
    const oldRec = makeReceipt('rec-old', oldCpu.id, oldBuy.id);
    const maint: MaintenanceEntry = {
      id: 'm-1',
      date: '2026-01-12',
      type: 'cleaning',
      title: 'Dust',
      description: 'Air duster',
      componentIds: [oldCpu.id],
      source: 'manual',
      createdAt: nowIso,
      updatedAt: nowIso,
    };
    const tuning: TuningProfile = {
      id: 't-1',
      name: 'Curve',
      componentId: oldCpu.id,
      category: 'cpu',
      date: '2026-01-12',
      type: 'cpu_undervolt',
      parameters: {},
      stability: 'stable',
      createdAt: nowIso,
      updatedAt: nowIso,
    };
    const settings = {
      maintenanceRoutines: [
        {
          id: 'r-1',
          title: 'Paste',
          type: 'thermal_paste',
          intervalDays: 180,
          enabled: true,
          componentIds: [oldCpu.id],
        },
      ],
    } as unknown as AppSettings;

    await saveComponentWithEventsAtomic({ component: oldCpu, events: [oldBuy], receipt: oldRec }, 'en');
    await putItem(STORES.UPGRADES, oldUpg);
    await saveCheckpointAtomic(cp, 'en');
    await saveMaintenanceEntryAtomic(maint);
    await saveTuningProfileAtomic(tuning);
    await putItem(STORES.METADATA, { key: 'settings', value: settings });

    const newCpu = makeComponent('c-new', 'Ryzen 9 9950X', 'cpu');
    const newBuy = makePurchase('ev-new', newCpu.id, 650);
    await applyAiPatchAtomic(
      {
        mode: 'replace_rig_data',
        componentsToPut: [newCpu],
        eventsToPut: [newBuy],
        upgradesToPut: [],
        maintenanceToPut: [],
        tuningProfilesToPut: [],
      },
      'en'
    );

    const exportedJson = await exportDatabaseToJSON();
    const validated = validateImportJSON(exportedJson, 'en');
    expect(validated.isValid).toBe(true);

    const snap = await readAllStoresSnapshot();
    expect(snap.receipts).toHaveLength(0);
    expect(snap.checkpoints[0].anchorEventId).toBeNull();
    expect(snap.checkpoints[0].relatedUpgradeId).toBeNull();
    expect(snap.maintenance[0].componentIds).toBeUndefined();
    expect(snap.tuningProfiles[0].componentId).toBeUndefined();
    const updatedSettings = snap.metadata.find((m) => m.key === 'settings')?.value as AppSettings;
    expect(updatedSettings.maintenanceRoutines?.[0].componentIds).toBeUndefined();
  });
});
