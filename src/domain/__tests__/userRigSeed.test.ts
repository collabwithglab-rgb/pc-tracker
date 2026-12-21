import { describe, it, expect } from 'vitest';
import userRigData from './fixtures/userRigSeed.json';
import {
  computeTotalPurchased,
  computeTotalRecovered,
  computeHistoricalNetCost,
  computeCurrentRigCost,
  computeComponentComputedState,
  computeComponentStatus,
} from '../index';
import { DatabaseSchema } from '../../types';

describe('Synthetic Fixture Rig Data Verification', () => {
  const schema = userRigData as unknown as DatabaseSchema;
  const components = schema.components;
  const events = schema.events;
  const upgrades = schema.upgrades;

  it('contains exactly 10 synthetic components, 23 events and 1 upgrade', () => {
    expect(components.length).toBe(10);
    expect(events.length).toBe(23);
    expect(upgrades.length).toBe(1);
  });

  it('validates referential integrity for all events and upgrades', () => {
    const compIds = new Set(components.map((c) => c.id));
    for (const ev of events) {
      expect(compIds.has(ev.componentId)).toBe(true);
    }
    for (const up of upgrades) {
      if (up.oldComponentId) {
        expect(compIds.has(up.oldComponentId)).toBe(true);
      }
      expect(compIds.has(up.newComponentId)).toBe(true);
    }
  });

  it('matches all financial metrics for the synthetic fixture to the cent', () => {
    const totalPurchased = computeTotalPurchased(events);
    const totalRecovered = computeTotalRecovered(events);
    const historicalNetCost = computeHistoricalNetCost(events);
    const currentRigCost = computeCurrentRigCost(components, events);

    // 400 + 1000 + 250 + 120 + 180 + 150 + 80 + 50 + 60 + 100 = 2390.00
    expect(totalPurchased).toBeCloseTo(2390.0, 2);
    // 60 + 30 = 90.00
    expect(totalRecovered).toBeCloseTo(90.0, 2);
    // 2390 - 90 = 2300.00
    expect(historicalNetCost).toBeCloseTo(2300.0, 2);
    // 400 + 1000 + 250 + 120 + 180 + 150 = 2100.00
    expect(currentRigCost).toBeCloseTo(2100.0, 2);
  });

  it('verifies correct derived states for sold, stored and active components', () => {
    const oldPsu = components.find((c) => c.id === 'demo-psu-old-650w')!;
    expect(computeComponentStatus(events.filter((e) => e.componentId === oldPsu.id))).toBe('SOLD');
    expect(computeComponentComputedState(oldPsu, events.filter((e) => e.componentId === oldPsu.id)).netCost).toBe(20.0);

    const oldKb = components.find((c) => c.id === 'demo-kb-old-tkl')!;
    expect(computeComponentStatus(events.filter((e) => e.componentId === oldKb.id))).toBe('SOLD');
    expect(computeComponentComputedState(oldKb, events.filter((e) => e.componentId === oldKb.id)).netCost).toBe(20.0);

    for (const id of ['demo-cooler-spare', 'demo-ssd-spare']) {
      const comp = components.find((c) => c.id === id)!;
      expect(computeComponentStatus(events.filter((e) => e.componentId === comp.id))).toBe('IN_STORAGE');
    }

    const inUseComponents = components.filter((c) =>
      computeComponentStatus(events.filter((e) => e.componentId === c.id)) === 'IN_USE'
    );
    expect(inUseComponents.length).toBe(6);
  });
});
