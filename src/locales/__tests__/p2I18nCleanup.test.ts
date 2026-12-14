import { describe, it, expect } from 'vitest';
import * as fs from 'fs';
import * as path from 'path';
import {
  translate,
  SupportedLocale,
  getCategoryLabel,
  getComponentStatusLabel,
  getEventTypeLabel,
  getMaintenanceTypeLabel,
  getTuningTypeLabel,
  getTuningStabilityLabel,
  getWarrantyPresetLabel,
} from '../index';
import { computeWarrantyInfo } from '../../domain/warrantyEngine';
import {
  ComponentCategory,
  ComponentStatus,
  MaintenanceType,
  TuningType,
  TuningStability,
  PurchaseEvent,
} from '../../types';
import baseline from './hardcodedStringsBaseline.json';

const ALL_LOCALES: SupportedLocale[] = ['it', 'en', 'es', 'fr', 'de', 'zh'];

function collectSourceFiles(dir: string): string[] {
  const out: string[] = [];
  if (!fs.existsSync(dir)) return out;
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      if (entry.name === '__tests__') continue;
      out.push(...collectSourceFiles(full));
    } else if (/\.(ts|tsx)$/.test(entry.name) && !entry.name.endsWith('.d.ts')) {
      out.push(full);
    }
  }
  return out;
}

describe('Tranche P2 — i18n Cleanup & Regression Guards (I18N-01..I18N-06)', () => {
  it('domainLabels resolvers return localized non-empty labels across all 6 locales', () => {
    const categories: ComponentCategory[] = [
      'cpu', 'gpu', 'motherboard', 'ram', 'storage', 'psu',
      'case', 'cooling', 'monitor', 'peripherals', 'accessories', 'other',
    ];
    const statuses: ComponentStatus[] = ['IN_USE', 'IN_STORAGE', 'SOLD', 'GIFTED', 'DISPOSED'];
    const events = ['PURCHASE', 'INSTALL', 'UNINSTALL', 'SALE', 'EXTRA_EXPENSE', 'GIFT', 'DISPOSAL'] as const;
    const maintTypes: MaintenanceType[] = [
      'cleaning', 'filter_cleaning', 'fan_cleaning', 'thermal_paste',
      'thermal_pad', 'storage_maintenance', 'inspection', 'system_maintenance', 'other',
    ];
    const tuningTypes: TuningType[] = [
      'cpu_undervolt', 'curve_optimizer', 'gpu_undervolt', 'power_limit',
      'memory_xmp_expo', 'fan_profile', 'custom',
    ];
    const stabilities: TuningStability[] = ['daily', 'stable', 'testing', 'unstable'];
    const presets = [24, 36, 60, 120];

    for (const locale of ALL_LOCALES) {
      const t = (key: Parameters<typeof translate>[1], params?: Parameters<typeof translate>[2]) =>
        translate(locale, key, params);

      for (const c of categories) expect(getCategoryLabel(c, t).trim().length).toBeGreaterThan(0);
      for (const s of statuses) expect(getComponentStatusLabel(s, t).trim().length).toBeGreaterThan(0);
      for (const ev of events) expect(getEventTypeLabel(ev, t).trim().length).toBeGreaterThan(0);
      for (const m of maintTypes) expect(getMaintenanceTypeLabel(m, t).trim().length).toBeGreaterThan(0);
      for (const tt of tuningTypes) expect(getTuningTypeLabel(tt, t).trim().length).toBeGreaterThan(0);
      for (const st of stabilities) expect(getTuningStabilityLabel(st, t).trim().length).toBeGreaterThan(0);
      for (const p of presets) expect(getWarrantyPresetLabel(p, t).trim().length).toBeGreaterThan(0);
    }

    // Spot check English diverges from Italian on core labels
    const tEn = (key: Parameters<typeof translate>[1]) => translate('en', key);
    const tIt = (key: Parameters<typeof translate>[1]) => translate('it', key);
    expect(getCategoryLabel('motherboard', tEn)).not.toEqual(getCategoryLabel('motherboard', tIt));
    expect(getMaintenanceTypeLabel('thermal_paste', tEn)).not.toEqual(getMaintenanceTypeLabel('thermal_paste', tIt));
    expect(getTuningStabilityLabel('unstable', tEn)).not.toEqual(getTuningStabilityLabel('unstable', tIt));
  });

  it('I18N-05: computeWarrantyInfo localizes status labels across locales and keeps Italian default', () => {
    const purchaseActive: PurchaseEvent = {
      id: 'ev-1',
      componentId: 'comp-1',
      type: 'PURCHASE',
      date: '2025-01-01',
      createdAt: '2025-01-01T10:00:00Z',
      price: 500,
      warrantyExpiryDate: '2028-01-01',
    };

    const noneIt = computeWarrantyInfo(undefined, '2026-06-01');
    const noneEn = computeWarrantyInfo(undefined, '2026-06-01', 'en');
    expect(noneIt.status).toBe('none');
    expect(noneEn.status).toBe('none');
    expect(noneIt.humanLabel).toContain('Nessuna');
    expect(noneEn.humanLabel).not.toContain('Nessuna');
    expect(noneEn.humanLabel.toLowerCase()).toContain('warranty');

    const activeIt = computeWarrantyInfo(purchaseActive, '2026-06-01', 'it');
    const activeEn = computeWarrantyInfo(purchaseActive, '2026-06-01', 'en');
    const activeDe = computeWarrantyInfo(purchaseActive, '2026-06-01', 'de');
    expect(activeIt.status).toBe('active');
    expect(activeEn.status).toBe('active');
    expect(activeEn.humanLabel).not.toEqual(activeIt.humanLabel);
    expect(activeDe.humanLabel).not.toEqual(activeIt.humanLabel);
  });

  it('I18N-04: zero direct Italian *_LABELS[...] indexing remains in src/pages or src/components', () => {
    const root = process.cwd();
    const uiFiles = [
      ...collectSourceFiles(path.join(root, 'src', 'pages')),
      ...collectSourceFiles(path.join(root, 'src', 'components')),
    ];
    const directLabelRegex =
      /(COMPONENT_CATEGORY_LABELS|MAINTENANCE_TYPE_LABELS|TUNING_TYPE_LABELS|TUNING_STABILITY_LABELS)\[/;

    const hits: string[] = [];
    for (const file of uiFiles) {
      const lines = fs.readFileSync(file, 'utf8').split(/\r?\n/);
      lines.forEach((line, idx) => {
        if (directLabelRegex.test(line)) {
          hits.push(`${path.relative(root, file).replace(/\\/g, '/')}:${idx + 1}`);
        }
      });
    }
    expect(hits).toEqual([]);
  });

  it('UX-06 / P2 guard: zero native window.confirm or alert calls remain in src/', () => {
    const root = process.cwd();
    const srcFiles = collectSourceFiles(path.join(root, 'src'));
    const nativeDialogRegex = /\b(window\.)?(confirm|alert)\s*\(/;

    const hits: string[] = [];
    for (const file of srcFiles) {
      const lines = fs.readFileSync(file, 'utf8').split(/\r?\n/);
      lines.forEach((line, idx) => {
        const trimmed = line.trim();
        if (trimmed.startsWith('//') || trimmed.startsWith('*')) return;
        if (nativeDialogRegex.test(line)) {
          hits.push(`${path.relative(root, file).replace(/\\/g, '/')}:${idx + 1}`);
        }
      });
    }
    expect(hits).toEqual([]);
  });

  it('I18N-06: all P2 cleaned files are locked at 0 in hardcodedStringsBaseline.json', () => {
    const baselineRecord = baseline as Record<string, number>;
    const zeroedFiles = [
      'src/components/layout/AppShell.tsx',
      'src/components/components/MovementSelectorModal.tsx',
      'src/components/components/InstallModal.tsx',
      'src/components/maintenance/CareLiveTab.tsx',
      'src/components/maintenance/CareOverviewTab.tsx',
      'src/pages/MaintenancePage.tsx',
      'src/pages/SettingsPage.tsx',
      'src/pages/DashboardPage.tsx',
      'src/pages/CurrentRigPage.tsx',
      'src/domain/warrantyEngine.ts',
    ];
    for (const file of zeroedFiles) {
      expect(baselineRecord[file] ?? 0, `Expected ${file} to be locked at 0`).toBe(0);
    }
  });
});
