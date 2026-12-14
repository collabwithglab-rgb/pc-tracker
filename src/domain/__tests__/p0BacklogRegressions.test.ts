import { describe, it, expect } from 'vitest';
import * as fs from 'fs';
import * as path from 'path';
import { getLongevityStatusMeta } from '../../pages/StatsPage';
import { splitHighlightSegments } from '../../pages/WikiPage';
import { formatDate } from '../../utils';
import { formatUsageDuration } from '../listingEngine';
import { ComponentStatus } from '../../types';
import itLocale from '../../locales/it.json';
import enLocale from '../../locales/en.json';
import esLocale from '../../locales/es.json';
import frLocale from '../../locales/fr.json';
import deLocale from '../../locales/de.json';
import zhLocale from '../../locales/zh.json';

const ROOT = process.cwd();
const readSrc = (relPath: string) => fs.readFileSync(path.join(ROOT, relPath), 'utf8');

describe('P0 Backlog Regressions (BUG-01 -> BUG-10)', () => {
  it('BUG-01: MaintenancePage Area 3 Network Adapter card refreshes adapter & Wi-Fi instead of triggering ICMP ping', () => {
    const maintSrc = readSrc('src/pages/MaintenancePage.tsx');
    const winTabSrc = readSrc('src/components/maintenance/CareWindowsToolsTab.tsx');
    expect(maintSrc).toContain('handleRefreshNetworkAdapter');
    expect(maintSrc).toContain('queryNetworkAdapterDetails()');
    expect(maintSrc).toContain('queryWifiSignalMetrics()');
    expect(maintSrc).toContain('onRefreshNetworkAdapter={handleRefreshNetworkAdapter}');
    expect(winTabSrc).toContain('onClick={onRefreshNetworkAdapter}');
    expect(winTabSrc).toContain("t('care_network_refresh_btn')");
  });

  it('BUG-02: StatsPage longevity table maps all 5 ComponentStatus values explicitly with distinct badges & i18n keys', () => {
    const allStatuses: ComponentStatus[] = ['IN_USE', 'IN_STORAGE', 'SOLD', 'GIFTED', 'DISPOSED'];
    const metas = allStatuses.map((s) => ({ status: s, ...getLongevityStatusMeta(s) }));

    // Every status must map to a unique badge class and a unique translation key
    expect(new Set(metas.map((m) => m.badgeClass)).size).toBe(5);
    expect(new Set(metas.map((m) => m.labelKey)).size).toBe(5);

    expect(getLongevityStatusMeta('GIFTED')).toEqual({
      badgeClass: 'badge-gifted',
      labelKey: 'stats_status_gifted',
    });
    expect(getLongevityStatusMeta('DISPOSED')).toEqual({
      badgeClass: 'badge-disposed',
      labelKey: 'stats_status_disposed',
    });

    // Verify all keys exist in all 6 locales
    const locales = [itLocale, enLocale, esLocale, frLocale, deLocale, zhLocale];
    for (const loc of locales) {
      for (const meta of metas) {
        expect((loc as Record<string, string>)[meta.labelKey]?.trim().length).toBeGreaterThan(0);
      }
    }
  });

  it('BUG-03: WikiPage splitHighlightSegments highlights consecutive and repeated occurrences without lastIndex bug', () => {
    const consecutive = splitHighlightSegments('GPU GPU GPU', 'gpu');
    const highlightedConsecutive = consecutive.filter((s) => s.highlighted);
    expect(highlightedConsecutive).toHaveLength(3);
    expect(highlightedConsecutive.map((s) => s.text)).toEqual(['GPU', 'GPU', 'GPU']);

    const repeated = splitHighlightSegments('RTX 4090 vs RTX 4080 vs RTX 3080', 'rtx');
    const highlightedRepeated = repeated.filter((s) => s.highlighted);
    expect(highlightedRepeated).toHaveLength(3);

    const multiToken = splitHighlightSegments('Upgrade CPU e GPU per gaming 4K', 'cpu gpu');
    expect(multiToken.filter((s) => s.highlighted).map((s) => s.text)).toEqual(['CPU', 'GPU']);

    const regexSpecial = splitHighlightSegments('Slot M.2 (NVMe) PCIe 4.0', 'M.2 (NVMe)');
    expect(regexSpecial.filter((s) => s.highlighted).map((s) => s.text)).toEqual(['M.2', '(NVMe)']);

    const emptyQuery = splitHighlightSegments('Testo normale', '   ');
    expect(emptyQuery).toEqual([{ text: 'Testo normale', highlighted: false }]);
  });

  it('BUG-04: WikiPage article header uses a non-nested div wrapper with sibling trigger & action buttons', () => {
    const src = readSrc('src/pages/WikiPage.tsx');
    expect(src).toContain('<div className="wiki-article-header">');
    expect(src).toContain('className="wiki-article-header-trigger"');
    expect(src).not.toMatch(/<button[^>]*className="wiki-article-header"/);
  });

  it('BUG-05: pulse_storage_sub has no hardcoded € in any of the 6 locales and DashboardPage formats via formatCurrency', () => {
    const locales = { it: itLocale, en: enLocale, es: esLocale, fr: frLocale, de: deLocale, zh: zhLocale };
    for (const [code, loc] of Object.entries(locales)) {
      expect(loc.pulse_storage_sub, `${code}.json should not hardcode €`).not.toContain('€');
      expect(loc.pulse_storage_sub, `${code}.json must preserve {amount}`).toContain('{amount}');
    }
    const dashSrc = readSrc('src/pages/DashboardPage.tsx');
    expect(dashSrc).toContain("t('pulse_storage_sub', { amount: formatCurrency(inStorageTotalPurchase) })");
    expect(dashSrc).not.toContain('inStorageTotalPurchase.toFixed(0)');
  });

  it('BUG-06: MarketplacePage checks numeric daysInUse instead of comparing formatted string to Mai montato', () => {
    // Prove the old string comparison was broken
    expect(formatUsageDuration(0)).not.toBe('Mai montato');
    const marketSrc = readSrc('src/pages/MarketplacePage.tsx');
    expect(marketSrc).not.toContain("usageText === 'Mai montato'");
    expect(marketSrc).toContain('(computed?.daysInUse ?? 0) <= 0');
  });

  it('BUG-07: TimeTravelPage honors settings.dateFormat across all date displays', () => {
    const src = readSrc('src/pages/TimeTravelPage.tsx');
    expect(src).toContain('formatDate(value, settings.dateFormat)');
    // Ensure no direct formatDate(...) call bypasses settings.dateFormat
    const directCalls = src.match(/\bformatDate\([^,)]+\)/g) || [];
    expect(directCalls).toEqual([]);

    expect(formatDate('2024-06-15', 'YYYY-MM-DD')).toBe('2024-06-15');
    expect(formatDate('2024-06-15', 'DD/MM/YYYY')).toBe('15/06/2024');
  });

  it('BUG-08: SettingsPage aligns buildYear HTML max attribute with validation (currentYear)', () => {
    const settingsSrc = readSrc('src/pages/SettingsPage.tsx');
    const overviewSrc = readSrc('src/components/settings/SettingsOverviewView.tsx');
    const prefsSrc = readSrc('src/components/settings/SettingsDetailedPreferencesTab.tsx');
    const combined = `${settingsSrc}\n${overviewSrc}\n${prefsSrc}`;
    expect(combined).not.toContain('max={currentYear + 1}');
    expect(overviewSrc).toContain('max={currentYear}');
    expect(prefsSrc).toContain('max={currentYear}');
  });

  it('BUG-09: AppShell fallback default branch passes onOpenComparison to CurrentRigPage', () => {
    const src = readSrc('src/components/layout/AppShell.tsx');
    const switchIdx = src.indexOf('switch (currentSection)');
    expect(switchIdx).toBeGreaterThan(-1);
    const defaultBranchIdx = src.indexOf('default:', switchIdx);
    expect(defaultBranchIdx).toBeGreaterThan(-1);
    const defaultSlice = src.slice(defaultBranchIdx, defaultBranchIdx + 600);
    expect(defaultSlice).toContain('<CurrentRigPage');
    expect(defaultSlice).toContain('onOpenComparison={handleOpenComparison}');
  });

  it('BUG-10: Modal stabilizes onClose effect & guards overlay mousedown/click to prevent unexpected closure on select interaction', () => {
    const modalSrc = readSrc('src/components/common/Modal.tsx');
    expect(modalSrc).toContain('onCloseRef');
    expect(modalSrc).toContain('mouseDownOnOverlayRef');
    expect(modalSrc).toContain('}, [isOpen]);');
    expect(modalSrc).not.toContain('}, [isOpen, onClose]);');

    const selectorSrc = readSrc('src/components/components/MovementSelectorModal.tsx');
    expect(selectorSrc).toContain('useCallback');
    expect(selectorSrc).toContain('handlePurchaseSuccess');
  });
});
