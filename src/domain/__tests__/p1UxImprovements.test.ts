import { describe, it, expect } from 'vitest';
import * as fs from 'fs';
import * as path from 'path';
import { normalizeMaintenanceTab, NavSection } from '../../types/navigation';
import { getComponentDetailBackLabelKey } from '../../pages/ComponentDetailPage';
import { LONGEVITY_INITIAL_LIMIT } from '../../pages/StatsPage';
import { clearWindowsToolsSessionCache, getWindowsToolsSessionCache } from '../../pages/MaintenancePage';
import itLocale from '../../locales/it.json';
import enLocale from '../../locales/en.json';
import esLocale from '../../locales/es.json';
import frLocale from '../../locales/fr.json';
import deLocale from '../../locales/de.json';
import zhLocale from '../../locales/zh.json';

const ROOT = process.cwd();
const readSrc = (relPath: string) => fs.readFileSync(path.join(ROOT, relPath), 'utf8');

describe('P1 UX, Performance & Quality Improvements (UX-01 -> UX-09)', () => {
  it('UX-01: MaintenancePage defaults to panoramica tab with localized tab labels', () => {
    expect(normalizeMaintenanceTab(undefined)).toBe('panoramica');
    expect(normalizeMaintenanceTab('unknown')).toBe('panoramica');

    const maintSrc = readSrc('src/pages/MaintenancePage.tsx');
    expect(maintSrc).toContain("requestedTab ? normalizeMaintenanceTab(requestedTab) : 'panoramica'");
    expect(maintSrc).toContain("t('maintenance_tab_log_label')");
    expect(maintSrc).toContain("t('maintenance_tab_tuning_label')");
    expect(maintSrc).not.toContain('<span>Tuning Journal</span>');
  });

  it('UX-02: MaintenancePage caches the 14 Win32 queries in session cache and exposes explicit Refresh', () => {
    clearWindowsToolsSessionCache();
    expect(getWindowsToolsSessionCache()).toBeNull();

    const maintSrc = readSrc('src/pages/MaintenancePage.tsx');
    const winTabSrc = readSrc('src/components/maintenance/CareWindowsToolsTab.tsx');
    expect(maintSrc).toContain('if (!forceRefresh && windowsToolsSessionCache)');
    expect(maintSrc).toContain('loadWindowsToolsData(false)');
    expect(maintSrc).toContain('onRefreshAllWindowsData={() => loadWindowsToolsData(true)}');
    expect(winTabSrc).toContain('onClick={onRefreshAllWindowsData}');
    expect(maintSrc).toContain('onRefreshFacts={() => loadWindowsToolsData(true)}');
  });

  it('UX-03: AppShell keeps active Sidebar section on ComponentDetail and getComponentDetailBackLabelKey covers all 10 sections', () => {
    const appShellSrc = readSrc('src/components/layout/AppShell.tsx');
    expect(appShellSrc).not.toContain("if (selectedComponentId && currentSection === 'archive')");
    expect(appShellSrc).toContain('if (selectedComponentId)');

    const allSections: NavSection[] = [
      'dashboard',
      'current-rig',
      'time-travel',
      'archive',
      'upgrades',
      'marketplace',
      'stats',
      'maintenance',
      'wiki',
      'settings',
    ];
    const keys = allSections.map((s) => getComponentDetailBackLabelKey(s));
    expect(new Set(keys).size).toBe(10);

    const locales = [itLocale, enLocale, esLocale, frLocale, deLocale, zhLocale];
    for (const loc of locales) {
      for (const k of keys) {
        expect((loc as Record<string, string>)[k]?.trim().length).toBeGreaterThan(0);
      }
    }
  });

  it('UX-04: Detailed pages (Marketplace, Stats, TimeTravel, Wiki) do not duplicate global Header title/subtitle', () => {
    expect(readSrc('src/pages/MarketplacePage.tsx')).not.toContain("t('marketplace_title')");
    expect(readSrc('src/pages/StatsPage.tsx')).not.toContain("t('stats_title')");
    expect(readSrc('src/pages/TimeTravelPage.tsx')).not.toContain("t('timetravel_title')");
    expect(readSrc('src/pages/WikiPage.tsx')).not.toContain("t('wiki_title')");
  });

  it('UX-05: SettingsPage unifies all user feedback onto global Toast (showNotification)', () => {
    const settingsSrc = readSrc('src/pages/SettingsPage.tsx');
    expect(settingsSrc).not.toContain('setStatusMessage');
    expect(settingsSrc).not.toContain('setIsIdentitySaved');
    expect(settingsSrc).not.toContain('setSchedulerFeedback');
    expect(settingsSrc).toContain('showNotification(');
  });

  it('UX-06: Zero native window.confirm or alert() calls remain in application source files', () => {
    const pagesToCheck = [
      'src/pages/ComponentDetailPage.tsx',
      'src/pages/MaintenancePage.tsx',
      'src/pages/TimeTravelPage.tsx',
    ];
    for (const rel of pagesToCheck) {
      const src = readSrc(rel);
      expect(src, `${rel} must not use window.confirm`).not.toMatch(/window\.confirm\s*\(/);
      expect(src, `${rel} must not use alert()`).not.toMatch(/(?<![\w.])alert\s*\(/);
      expect(src, `${rel} should use ConfirmModal`).toContain('ConfirmModal');
    }
  });

  it('UX-07: MaintenancePage Windows Applet buttons clarify Win+R clipboard copy semantics', () => {
    const maintSrc = readSrc('src/pages/MaintenancePage.tsx');
    const winTabSrc = readSrc('src/components/maintenance/CareWindowsToolsTab.tsx');
    expect(winTabSrc).toContain("t('maintenance_applets_title')");
    expect(winTabSrc).toContain("t('maintenance_applets_copy_hint')");
    expect(maintSrc).toContain("t('maintenance_applet_copied'");
  });

  it('UX-08: Header contains no static stub notification bell', () => {
    const headerSrc = readSrc('src/components/layout/Header.tsx');
    expect(headerSrc).not.toContain('Tutti i sistemi hardware sono ottimali');
  });

  it('UX-09: StatsPage longevity table limits initial rows to 10 with expand/collapse toggle', () => {
    expect(LONGEVITY_INITIAL_LIMIT).toBe(10);
    const statsSrc = readSrc('src/pages/StatsPage.tsx');
    expect(statsSrc).toContain('slice(0, LONGEVITY_INITIAL_LIMIT)');
    expect(statsSrc).toContain("t('stats_longevity_show_all'");
    expect(statsSrc).toContain("t('stats_longevity_show_less'");
  });
});
