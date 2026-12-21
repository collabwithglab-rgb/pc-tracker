import fs from 'fs';
import path from 'path';
import { describe, it, expect } from 'vitest';
import type { Component, ComponentEvent, Checkpoint, HealthFinding } from '../../types';
import { sortEventsChronologically, computeDaysInUse } from '../lifecycleEngine';
import { getComponentStatusAtPosition } from '../historyEngine';
import {
  createCheckpointFromCurrentRig,
  detectCheckpointDiscrepancy,
  sortCheckpointsChronologically,
  validateCheckpoint,
} from '../checkpointEngine';
import { validateLifecycleSequence, validatePurchaseEvent, isSafeHttpUrl } from '../validators';
import { validateMaintenanceEntry } from '../maintenanceEngine';
import { validateTuningProfile } from '../tuningEngine';
import { getFindingSemanticRank, sanitizeCorrelationWording } from '../healthEngine';
import { generatePlainMarkdown } from '../rigExportEngine';
import { evaluateMaintenanceReminders } from '../maintenanceSchedulerEngine';

const makeComp = (id: string, name = 'Test Part', category: Component['category'] = 'cpu'): Component => ({
  id,
  name,
  brand: 'Brand',
  model: 'Model',
  category,
  createdAt: '2025-01-01T00:00:00.000Z',
  updatedAt: '2025-01-01T00:00:00.000Z',
});

describe('Formal Invariants Regression Suite (Block 3)', () => {
  it('DOM-HIGH-1: historyEngine matches lifecycleEngine for components installed without PURCHASE', () => {
    const events: ComponentEvent[] = [
      { id: 'ev-1', componentId: 'c1', type: 'INSTALL', date: '2025-01-10', createdAt: '2025-01-10T10:00:00Z' },
    ];
    expect(getComponentStatusAtPosition('c1', events, { date: '2025-01-10', boundary: 'end_of_day' })).toBe('IN_USE');
    expect(getComponentStatusAtPosition('c1', events, { date: '2025-01-09', boundary: 'end_of_day' })).toBe('NOT_YET_PURCHASED');
  });

  it('DOM-HIGH-2: EVENT_TYPE_ORDER sorts same-day same-timestamp events as PURCHASE -> INSTALL -> UNINSTALL -> SALE', () => {
    const ts = '2025-03-01T10:00:00.000Z';
    const events: ComponentEvent[] = [
      { id: 'e4', componentId: 'c1', type: 'SALE', price: 50, date: '2025-03-01', createdAt: ts },
      { id: 'e3', componentId: 'c1', type: 'UNINSTALL', date: '2025-03-01', createdAt: ts },
      { id: 'e2', componentId: 'c1', type: 'INSTALL', date: '2025-03-01', createdAt: ts },
      { id: 'e1', componentId: 'c1', type: 'PURCHASE', price: 100, date: '2025-03-01', createdAt: ts },
    ];
    const sorted = sortEventsChronologically(events);
    expect(sorted.map((e) => e.type)).toEqual(['PURCHASE', 'INSTALL', 'UNINSTALL', 'SALE']);
  });

  it('DOM-HIGH-3: computeDaysInUse stops at first terminal event and validateLifecycleSequence rejects same-day INSTALL after terminal', () => {
    const events: ComponentEvent[] = [
      { id: 'e1', componentId: 'c1', type: 'INSTALL', date: '2025-01-01', createdAt: '2025-01-01T08:00:00Z' },
      { id: 'e2', componentId: 'c1', type: 'SALE', price: 50, date: '2025-01-11', createdAt: '2025-01-11T09:00:00Z' },
      { id: 'e3', componentId: 'c1', type: 'INSTALL', date: '2025-01-11', createdAt: '2025-01-11T12:00:00Z' },
    ];
    expect(computeDaysInUse(events, '2025-12-31')).toBe(10);
    expect(validateLifecycleSequence(events, 'en').isValid).toBe(false);
  });

  it('DOM-HIGH-4: sortCheckpointsChronologically is a strict transitive total order', () => {
    const events: ComponentEvent[] = [
      { id: 'e1', componentId: 'c1', type: 'INSTALL', date: '2025-05-01', createdAt: '2025-05-01T08:00:00Z' },
      { id: 'e2', componentId: 'c1', type: 'UNINSTALL', date: '2025-05-01', createdAt: '2025-05-01T09:00:00Z' },
    ];
    const a: Checkpoint = {
      id: 'cp-a', name: 'A', referenceDate: '2025-05-01', createdAt: '2025-05-01T12:00:00Z',
      trigger: 'manual', anchorEventId: 'e1', componentsSnapshot: [], summary: { componentCount: 0, rigPurchaseCost: 0, categoryCounts: {} },
    };
    const b: Checkpoint = {
      id: 'cp-b', name: 'B', referenceDate: '2025-05-01', createdAt: '2025-05-01T10:00:00Z',
      trigger: 'manual', anchorEventId: 'e2', componentsSnapshot: [], summary: { componentCount: 0, rigPurchaseCost: 0, categoryCounts: {} },
    };
    const c: Checkpoint = {
      id: 'cp-c', name: 'C', referenceDate: '2025-05-01', createdAt: '2025-05-01T11:00:00Z',
      trigger: 'manual', anchorEventId: null, componentsSnapshot: [], summary: { componentCount: 0, rigPurchaseCost: 0, categoryCounts: {} },
    };
    const r1 = sortCheckpointsChronologically([a, b, c], events).map((x) => x.id);
    const r2 = sortCheckpointsChronologically([c, b, a], events).map((x) => x.id);
    const r3 = sortCheckpointsChronologically([b, c, a], events).map((x) => x.id);
    expect(r1).toEqual(['cp-a', 'cp-b', 'cp-c']);
    expect(r2).toEqual(r1);
    expect(r3).toEqual(r1);
  });

  it('DOM-HIGH-5 & DOM-MED-1: checkpoint anchors removed component UNINSTALL and sums all PURCHASE + EXTRA_EXPENSE', () => {
    const c1 = makeComp('c1', 'CPU', 'cpu');
    const c2 = makeComp('c2', 'Old GPU', 'gpu');
    const events: ComponentEvent[] = [
      { id: 'p1', componentId: 'c1', type: 'PURCHASE', price: 200, date: '2025-01-01', createdAt: '2025-01-01T08:00:00Z' },
      { id: 'p2', componentId: 'c1', type: 'PURCHASE', price: 50, date: '2025-01-02', createdAt: '2025-01-02T08:00:00Z' },
      { id: 'ex1', componentId: 'c1', type: 'EXTRA_EXPENSE', amount: 25, description: 'Paste', date: '2025-01-03', createdAt: '2025-01-03T08:00:00Z' },
      { id: 'i1', componentId: 'c1', type: 'INSTALL', date: '2025-01-03', createdAt: '2025-01-03T09:00:00Z' },
      { id: 'i2', componentId: 'c2', type: 'INSTALL', date: '2025-01-01', createdAt: '2025-01-01T09:00:00Z' },
      { id: 'u2', componentId: 'c2', type: 'UNINSTALL', date: '2025-02-01', createdAt: '2025-02-01T10:00:00Z' },
    ];
    const cp = createCheckpointFromCurrentRig({
      name: 'After Swap',
      components: [c1, c2],
      events,
      referenceDate: '2025-02-01',
    });
    expect(cp.anchorEventId).toBe('u2');
    expect(cp.summary.rigPurchaseCost).toBe(275);

    const disc = detectCheckpointDiscrepancy(cp, [c1], events);
    expect(disc.hasDiscrepancies).toBe(false);
    expect(disc.costDifference).toBe(0);

    const altered = events.map((e) => (e.id === 'ex1' ? { ...e, amount: 40 } : e));
    const discCost = detectCheckpointDiscrepancy(cp, [c1], altered);
    expect(discCost.hasDiscrepancies).toBe(true);
    expect(discCost.costDifference).toBe(15);
  });

  it('DOM-HIGH-6: validators reject Infinity and -Infinity', () => {
    expect(isSafeHttpUrl('javascript:alert(1)')).toBe(false);
    expect(isSafeHttpUrl('https://example.com/item')).toBe(true);
    expect(validatePurchaseEvent({ componentId: 'c1', price: Infinity, date: '2025-01-01' }, undefined, 'en').isValid).toBe(false);
    expect(validateMaintenanceEntry({ title: 'Clean', date: '2025-01-01', type: 'cleaning', cost: Infinity }, 'en').isValid).toBe(false);
    expect(validateTuningProfile({ name: 'UV', type: 'cpu_undervolt', stability: 'stable', observedPowerWatts: Infinity, temperatures: { idle: -Infinity } }, 'en').isValid).toBe(false);
    expect(
      validateCheckpoint(
        {
          id: 'cp-1', name: 'Inf', referenceDate: '2025-01-01', createdAt: '2025-01-01T00:00:00Z',
          trigger: 'manual', componentsSnapshot: [], summary: { componentCount: 0, rigPurchaseCost: Infinity, categoryCounts: {} },
        },
        'en'
      ).isValid
    ).toBe(false);
  });

  it('DOM-HIGH-7: healthEngine.getFindingSemanticRank assigns expected ranks to emitted prefixes', () => {
    const mk = (id: string): HealthFinding => ({
      id, area: 'system', severity: 'WARNING', confidence: 'HIGH', title: id, evidence: '', explanation: '',
    });
    expect(getFindingSemanticRank(mk('storage-c-critical'))).toBe(2);
    expect(getFindingSemanticRank(mk('ram-critical-pressure'))).toBe(2);
    expect(getFindingSemanticRank(mk('gpu-hotspot-warning-0'))).toBe(2);
    expect(getFindingSemanticRank(mk('gpu-vram-saturation-0'))).toBe(2);
    expect(getFindingSemanticRank(mk('maint-thermal-paste-cpu'))).toBe(5);
    expect(getFindingSemanticRank(mk('system-sfc-corrupted'))).toBe(5);
    expect(getFindingSemanticRank(mk('sec-secure-boot-disabled'))).toBe(5);
  });

  it('DOM-MED-2: sanitizeCorrelationWording works across locales, routine ignores empty componentIds, markdown escapes cells', () => {
    expect(sanitizeCorrelationWording('Active undervolt profile detected', 'en')).not.toMatch(/active undervolt/i);
    expect(sanitizeCorrelationWording('temporal coincidence', 'en')).not.toMatch(/temporal coincidence/i);

    const reminders = evaluateMaintenanceReminders({
      recommendations: [],
      maintenanceEntries: [
        { id: 'm1', title: 'Generic paste', description: 'Re-paste', date: '2026-12-01', type: 'thermal_paste', createdAt: '2026-12-01T00:00:00Z', updatedAt: '2026-12-01T00:00:00Z' },
      ],
      routines: [
        { id: 'r1', title: 'GPU Paste', type: 'thermal_paste', intervalDays: 180, enabled: true, componentIds: ['gpu-1'] },
      ],
      currentTimestamp: '2026-12-10T10:00:00Z',
      locale: 'en',
    });
    expect(reminders.some((r) => r.routineId === 'r1' && r.urgency === 'action_required')).toBe(true);

    const md = generatePlainMarkdown(
      [{ component: makeComp('c1', 'Bad | `Name`\nLine2', 'cpu'), computed: { component: makeComp('c1'), status: 'IN_USE', totalPurchaseCost: 100, totalSaleRevenue: 0, netCost: 100, daysInUse: 10, daysOwned: 10, costPerDayInUse: 10 } }],
      { format: 'markdown', detailLevel: 'detailed', locale: 'en' } as unknown as Parameters<typeof generatePlainMarkdown>[1]
    );
    expect(md).toContain('Bad \\| \\`Name\\` Line2');
  });

  it('DOM-MED-3: src/domain contains zero upward imports from storage, store, or services', () => {
    const domainDir = path.resolve(__dirname, '..');
    const entries = fs.readdirSync(domainDir, { withFileTypes: true });
    for (const entry of entries) {
      if (!entry.isFile() || !entry.name.endsWith('.ts')) continue;
      const content = fs.readFileSync(path.join(domainDir, entry.name), 'utf8');
      expect(content, `Upward import in src/domain/${entry.name}`).not.toMatch(/from\s+['"]\.\.\/(storage|store|services)(\/|['"])/);
    }
  });
});
