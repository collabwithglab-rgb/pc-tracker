import { describe, it, expect } from 'vitest';
import {
  buildAiPrompt,
  buildAiRepairPrompt,
  buildCompactRigState,
  extractJsonFromAiOutput,
  normalizeCategoryAlias,
  planAiPatch,
  compileSelectedAiPatch,
  AiPatchContextState,
} from '../index';
import { evaluateMaintenanceReminders, normalizeMaintenanceRoutines } from '../maintenanceSchedulerEngine';
import { DEFAULT_SETTINGS } from '../../storage/storageService';
import { Component, ComponentEvent, MaintenanceRoutine } from '../../types';

const BASE_COMPONENT: Component = {
  id: 'comp-gpu-existing',
  name: 'GeForce RTX 3080',
  brand: 'NVIDIA',
  model: 'Founders Edition 10GB',
  category: 'gpu',
  createdAt: '2023-01-01T00:00:00.000Z',
  updatedAt: '2023-01-01T00:00:00.000Z',
};

const BASE_EVENTS: ComponentEvent[] = [
  {
    id: 'ev-buy-3080',
    componentId: 'comp-gpu-existing',
    type: 'PURCHASE',
    date: '2023-01-01',
    price: 750,
    createdAt: '2023-01-01T00:00:00.000Z',
  },
  {
    id: 'ev-inst-3080',
    componentId: 'comp-gpu-existing',
    type: 'INSTALL',
    date: '2023-01-02',
    slotOrLocation: 'PCIe x16 Slot 1',
    createdAt: '2023-01-02T00:00:00.000Z',
  },
];

function createContextState(): AiPatchContextState {
  return {
    components: [BASE_COMPONENT],
    events: BASE_EVENTS,
    upgrades: [],
    maintenance: [],
    tuningProfiles: [],
    settings: {
      ...DEFAULT_SETTINGS,
      rigName: 'Test Rig',
      language: 'en',
      currency: 'EUR',
      currencySymbol: '€',
    },
  };
}

function deterministicIdGen() {
  let counter = 1;
  return () => `gen-id-${counter++}`;
}

describe('AI Integration Domain Engines (AiContextEngine + AiPatchEngine + Routines)', () => {
  describe('1. Context & Prompt Builder', () => {
    it('builds localized contextual prompts with existing component IDs and respects includePrices', () => {
      const state = createContextState();
      const promptWithPrices = buildAiPrompt({
        ...state,
        scenario: 'update_and_upgrades',
        locale: 'en',
        includePrices: true,
        todayIso: '2026-12-14',
      });

      expect(promptWithPrices).toContain('Test Rig');
      expect(promptWithPrices).toContain('componentId="comp-gpu-existing"');
      expect(promptWithPrices).toContain('cost=750 EUR');
      expect(promptWithPrices).toContain('"patchVersion": 1');

      const promptNoPrices = buildAiPrompt({
        ...state,
        scenario: 'setup_rig',
        locale: 'it',
        includePrices: false,
        todayIso: '2026-12-14',
      });

      expect(promptNoPrices).toContain('OBIETTIVO');
      expect(promptNoPrices).not.toContain('cost=750');
    });

    it('buildCompactRigState omits receipts and summarizes derived status & finances', () => {
      const state = createContextState();
      const compact = buildCompactRigState({ ...state, includePrices: true });
      expect(compact.components).toHaveLength(1);
      expect(compact.components[0].status).toBe('IN_USE');
      expect(compact.financialSummary?.currentRigCost).toBe(750);
    });

    it('generates self-repair prompt listing validation issues', () => {
      const msg = buildAiRepairPrompt(
        [{ path: 'upsertComponents[0].category', message: 'Invalid hardware category: toaster.' }],
        'en'
      );
      expect(msg).toContain('[upsertComponents[0].category]');
      expect(msg).toContain('toaster');
    });
  });

  describe('2. JSON Extraction & Normalization', () => {
    it('extracts JSON from fenced markdown wrapped in conversational prose', () => {
      const raw = `Sure! Here is your ready-to-import patch:\n\n\`\`\`json\n{"patchVersion": 1, "settingsPatch": {"rigName": "Nova"}}\n\`\`\`\n\nLet me know if you want changes!`;
      const extracted = extractJsonFromAiOutput(raw);
      expect(extracted).toBe('{"patchVersion": 1, "settingsPatch": {"rigName": "Nova"}}');
    });

    it('normalizes common hardware category aliases deterministically', () => {
      expect(normalizeCategoryAlias('Power Supply')).toBe('psu');
      expect(normalizeCategoryAlias('NVMe')).toBe('storage');
      expect(normalizeCategoryAlias('Video Card')).toBe('gpu');
      expect(normalizeCategoryAlias('Mainboard')).toBe('motherboard');
      expect(normalizeCategoryAlias('AIO')).toBe('cooling');
      expect(normalizeCategoryAlias('invalid-cat')).toBeNull();
    });
  });

  describe('3. Deterministic Patch Validation, Upgrade Synthesis & Selective Compilation', () => {
    it('validates a full multi-entity patch (components, events, upgrades, maintenance, tuning, routines, settings)', () => {
      const state = createContextState();
      const payload = JSON.stringify({
        patchVersion: 1,
        mode: 'merge',
        summary: 'GPU upgrade + PSU + routine + tuning',
        settingsPatch: {
          rigName: 'Nova Workstation',
          accentColor: 'emerald',
          scheduler: { leadTimeDays: 7 },
        },
        upsertComponents: [
          {
            ref: 'new-gpu',
            category: 'Video Card',
            brand: 'MSI',
            name: 'GeForce RTX 5070 Ti',
            model: 'Gaming Trio 16GB',
            powerRating: 300,
            events: [{ type: 'PURCHASE', date: '2026-12-10', price: '899.50', store: 'Amazon' }],
          },
          {
            ref: 'new-psu',
            category: 'Power Supply',
            brand: 'Seasonic',
            name: 'Focus GX-850',
            model: 'ATX 3.1',
            powerRating: 850,
            events: [
              { type: 'PURCHASE', date: '2026-12-10', price: 145 },
              { type: 'INSTALL', date: '2026-12-11', slotOrLocation: 'PSU Bay' },
            ],
          },
        ],
        recordUpgrades: [
          {
            date: '2026-12-12',
            oldComponentId: 'comp-gpu-existing',
            newComponentRef: 'new-gpu',
            slotOrLocation: 'PCIe x16 Slot 1',
            notes: 'Big jump',
            saleOldComponent: { price: 400, platform: 'eBay', shippingCost: 15, fees: 20 },
          },
        ],
        addMaintenance: [
          {
            date: '2026-12-12',
            type: 'filter_cleaning',
            title: 'Cleaned chassis dust filters',
            nextDueDate: '2027-03-12',
          },
        ],
        addTuningProfiles: [
          {
            name: 'RTX 5070 Ti UV 925mV',
            componentRef: 'new-gpu',
            category: 'gpu',
            date: '2026-12-13',
            type: 'gpu_undervolt',
            parameters: { voltageMv: 925, clockMhz: 2700 },
            stability: 'testing',
          },
        ],
        upsertRoutines: [
          {
            id: 'routine-filters',
            title: 'Clean dust filters',
            type: 'filter_cleaning',
            intervalDays: 90,
            enabled: true,
          },
        ],
      });

      const plan = planAiPatch(payload, state, {
        locale: 'en',
        idGenerator: deterministicIdGen(),
        nowIso: '2026-12-14T10:00:00.000Z',
      });

      expect(plan.isValid).toBe(true);
      if (!plan.isValid) return;

      expect(plan.commitPayload.counts.componentsCreated).toBe(2);
      expect(plan.commitPayload.counts.upgradesAdded).toBe(1);
      // 3 explicit inline events + synthesized UNINSTALL old + SALE old + INSTALL new = 6 events
      expect(plan.commitPayload.eventsToPut).toHaveLength(6);
      expect(plan.commitPayload.maintenanceToPut).toHaveLength(1);
      expect(plan.commitPayload.tuningProfilesToPut).toHaveLength(1);
      expect(plan.commitPayload.settingsToSave?.rigName).toBe('Nova Workstation');
      expect(plan.commitPayload.settingsToSave?.accentColor).toBe('emerald');
      expect(plan.commitPayload.settingsToSave?.scheduler?.leadTimeDays).toBe(7);
      expect(plan.commitPayload.settingsToSave?.maintenanceRoutines).toHaveLength(1);
      expect(plan.commitPayload.settingsToSave?.maintenanceRoutines?.[0].intervalDays).toBe(90);

      // Selective compilation: uncheck new-gpu -> upgrade & tuning depending on new-gpu are excluded cleanly
      const allKeys = new Set(plan.items.map((i) => i.itemKey));
      allKeys.delete('comp:0'); // new-gpu
      const partial = compileSelectedAiPatch(plan, allKeys, state, {
        locale: 'en',
        idGenerator: deterministicIdGen(),
        nowIso: '2026-12-14T10:00:00.000Z',
      });

      expect(partial.isValid).toBe(true);
      if (!partial.isValid) return;
      expect(partial.commitPayload.counts.componentsCreated).toBe(1); // only PSU
      expect(partial.commitPayload.counts.upgradesAdded).toBe(0); // dependent on new-gpu
      expect(partial.commitPayload.counts.tuningAdded).toBe(0); // dependent on new-gpu
    });

    it('rejects lifecycle conflicts (double INSTALL on already mounted component)', () => {
      const state = createContextState();
      const badPayload = JSON.stringify({
        patchVersion: 1,
        addEvents: [
          {
            componentId: 'comp-gpu-existing',
            type: 'INSTALL',
            date: '2026-12-14',
            slotOrLocation: 'PCIe Slot 2',
          },
        ],
      });

      const res = planAiPatch(badPayload, state, { locale: 'en' });
      expect(res.isValid).toBe(false);
      if (!res.isValid) {
        expect(res.issues.some((i) => i.path.startsWith('lifecycle('))).toBe(true);
      }
    });

    it('blocks prototype pollution and distinguishes full backup JSON from AiChangeSet', () => {
      const state = createContextState();
      const fullBackup = JSON.stringify({
        schemaVersion: 1,
        components: [],
        events: [],
        upgrades: [],
      });
      const resBackup = planAiPatch(fullBackup, state, { locale: 'en' });
      expect(resBackup.isValid).toBe(false);
      if (!resBackup.isValid) {
        expect(resBackup.issues[0].path).toBe('schemaVersion');
      }

      const polluted = '{"patchVersion":1,"__proto__":{"pollutedAi":true},"settingsPatch":{"rigName":"Safe"}}';
      const resSafe = planAiPatch(polluted, state, { locale: 'en' });
      expect(resSafe.isValid).toBe(true);
      expect((Object.prototype as Record<string, unknown>).pollutedAi).toBeUndefined();
    });
  });

  describe('4. Maintenance Routines in Smart Maintenance Scheduler', () => {
    it('evaluates overdue, due_soon and initial reminders from recurring routines', () => {
      const routines: MaintenanceRoutine[] = normalizeMaintenanceRoutines([
        {
          id: 'r-filters',
          title: 'Clean Dust Filters',
          type: 'filter_cleaning',
          intervalDays: 90,
          enabled: true,
        },
        {
          id: 'r-paste',
          title: 'Replace Thermal Paste',
          type: 'thermal_paste',
          intervalDays: 365,
          enabled: true,
        },
        {
          id: 'r-disabled',
          title: 'Ignored Routine',
          type: 'cleaning',
          intervalDays: 30,
          enabled: false,
        },
      ]);

      expect(routines).toHaveLength(3);

      const reminders = evaluateMaintenanceReminders({
        recommendations: [],
        maintenanceEntries: [
          {
            id: 'm1',
            date: '2026-09-01', // +90 days = 2026-11-30 -> overdue by 14 days on 2026-12-14
            type: 'filter_cleaning',
            title: 'Filters cleaned',
            description: '',
            createdAt: '2026-09-01T00:00:00Z',
            updatedAt: '2026-09-01T00:00:00Z',
          },
        ],
        routines,
        currentTimestamp: '2026-12-14T10:00:00.000Z',
        locale: 'en',
      });

      const filterRem = reminders.find((r) => r.routineId === 'r-filters');
      const pasteRem = reminders.find((r) => r.routineId === 'r-paste');
      const disabledRem = reminders.find((r) => r.routineId === 'r-disabled');

      expect(filterRem).toBeDefined();
      expect(filterRem?.urgency).toBe('overdue');
      expect(filterRem?.daysRemaining).toBe(-14);

      expect(pasteRem).toBeDefined();
      expect(pasteRem?.urgency).toBe('action_required');

      expect(disabledRem).toBeUndefined();
    });
  });
});
