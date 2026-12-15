import { describe, it, expect } from 'vitest';
import * as fs from 'fs';
import * as path from 'path';
import { evaluateSystemHealth } from '../healthEngine';
import { generateOptimizationRecommendations } from '../optimizationEngine';
import { computeDiagnosticCorrelations } from '../diagnosticCorrelationEngine';
import { resolveDescriptor } from '../../locales';
import type { SystemFactsInput } from '../../types';

const ROOT = process.cwd();
const readSrc = (relPath: string) => fs.readFileSync(path.join(ROOT, relPath), 'utf8');

describe('P3 Architectural Refactor & Performance (ARCH-01 -> ARCH-06)', () => {
  it('ARCH-01: MaintenancePage & CareOverviewTab are modularized with single modal mounts and shared StorageVolumesList', () => {
    const maintSrc = readSrc('src/pages/MaintenancePage.tsx');
    const overviewSrc = readSrc('src/components/maintenance/CareOverviewTab.tsx');
    const liveSrc = readSrc('src/components/maintenance/CareLiveTab.tsx');
    const winSrc = readSrc('src/components/maintenance/CareWindowsToolsTab.tsx');

    expect(maintSrc).toContain('<CareLogTab');
    expect(maintSrc).toContain('<CareWindowsToolsTab');
    expect(maintSrc).toContain('<CareTuningTab');
    expect(maintSrc).toContain('<EventLogInspectionModal');
    expect(maintSrc).toContain('<WindowsServicesInspectionModal');

    expect(overviewSrc).toContain('<CareNativeDiagnosticsGrid');
    expect(overviewSrc).toContain('<CareOptimizationHistorySection');
    expect(overviewSrc).toContain('<CareHealthFindingsSection');
    expect(overviewSrc).not.toContain('<EventLogInspectionModal');
    expect(overviewSrc).not.toContain('<WindowsServicesInspectionModal');

    expect(liveSrc).toContain('<StorageVolumesList');
    expect(winSrc).toContain('<StorageVolumesList');
  });

  it('ARCH-02: SettingsPage reuses shared ImportBackupModal with checkpoints and delegates to modular src/components/settings/', () => {
    const settingsSrc = readSrc('src/pages/SettingsPage.tsx');
    const unifiedSrc = readSrc('src/components/settings/SettingsUnifiedView.tsx');
    expect(settingsSrc).toContain('<ImportBackupModal');
    expect(settingsSrc).toContain('checkpoints: checkpoints.length');
    expect(settingsSrc).toContain('<SettingsUnifiedView');
    expect(unifiedSrc).toContain('buildGeneralGroups');
    expect(unifiedSrc).toContain('buildViewsGroups');
    expect(unifiedSrc).toContain('buildCareGroups');
    expect(unifiedSrc).toContain('buildAppearanceGroups');
    expect(unifiedSrc).toContain('buildBackupGroups');
    expect(unifiedSrc).toContain('buildDataGroups');
  });

  it('ARCH-03: AppShell delegates global modals to GlobalModalsHost and eliminates duplicate ListingGeneratorModal mount', () => {
    const appShellSrc = readSrc('src/components/layout/AppShell.tsx');
    const modalsHostSrc = readSrc('src/components/layout/GlobalModalsHost.tsx');
    const detailSrc = readSrc('src/pages/ComponentDetailPage.tsx');

    expect(appShellSrc).toContain('<GlobalModalsHost');
    expect(modalsHostSrc).toContain('<ListingGeneratorModal');
    expect(detailSrc).not.toContain('<ListingGeneratorModal');
    expect(detailSrc).not.toContain('ListingGeneratorModal');
  });

  it('ARCH-04: ComponentDetailPage extracts sections, removes decorative emojis, and uses Vanilla CSS classes instead of inline styles object', () => {
    const detailSrc = readSrc('src/pages/ComponentDetailPage.tsx');
    const careTuningSrc = readSrc('src/components/components/detail/ComponentCareAndTuningSection.tsx');

    expect(detailSrc).toContain('<SpecsAndTimelineSection');
    expect(detailSrc).toContain('<WarrantyAndReceiptsSection');
    expect(detailSrc).toContain('<ComponentCareAndTuningSection');
    expect(detailSrc).not.toContain('const styles: Record<string, React.CSSProperties>');
    expect(detailSrc).not.toContain('⭐');
    expect(careTuningSrc).not.toContain('⭐');
  });

  it('ARCH-05: Domain engines (health, optimization, correlation) emit immutable localization descriptors and support non-Italian locales', () => {
    const facts: SystemFactsInput = {
      referenceDate: '2026-10-01T12:00:00.000Z',
      drives: [
        {
          driveLetter: 'C:',
          label: 'OS',
          fileSystem: 'NTFS',
          totalBytes: 500 * 1024 * 1024 * 1024,
          freeBytes: 10 * 1024 * 1024 * 1024,
          mediaType: 'SSD',
          isSSD: true,
          trimSupported: true,
        },
      ],
      systemFilesStatus: 'corrupted',
      securityAudit: {
        secureBootEnabled: false,
        tpmPresent: true,
        tpmReady: true,
        vbsRunning: true,
        hvciRunning: true,
        hostsFileClean: true,
        hostsCustomEntriesCount: 0,
        details: 'ok',
      },
    };

    // Default Italian remains backward-compatible
    const healthIt = evaluateSystemHealth(facts);
    const critIt = healthIt.findings.find((f) => f.id === 'storage-c-critical');
    expect(critIt?.title).toBe('Spazio Critico su Unità di Sistema C:');
    expect(critIt?.descriptors?.title?.key).toBe('hf_vol_c_crit_title');

    // Explicit English locale renders English text directly
    const healthEn = evaluateSystemHealth(facts, 'en');
    const critEn = healthEn.findings.find((f) => f.id === 'storage-c-critical');
    expect(critEn?.title).toBe('Critical Space on System Drive C:');
    expect(healthEn.diagnosticCoverage?.summaryDescriptor?.key).toBeDefined();

    // Immutable descriptor re-resolves cleanly into any of the 6 locales without re-running engine
    expect(resolveDescriptor(critIt?.descriptors?.title, critIt!.title, 'de')).toBe(
      'Kritischer Speicherplatz auf Systemlaufwerk C:'
    );
    expect(resolveDescriptor(critIt?.descriptors?.title, critIt!.title, 'fr')).toBe(
      'Espace critique sur le lecteur système C:'
    );

    // Optimization engine emits localized recommendations + descriptors
    const optEn = generateOptimizationRecommendations(facts, healthEn, [], facts.referenceDate, 'en');
    const sfcRecEn = optEn.recommendations.find((r) => r.id === 'opt-sfc-repair');
    expect(sfcRecEn?.title).toBe('Run Windows System File Repair (SFC)');
    expect(sfcRecEn?.descriptors?.title?.key).toBe('opt_sfc_title');
    expect(resolveDescriptor(sfcRecEn?.descriptors?.title, sfcRecEn!.title, 'es')).toBe(
      'Ejecutar reparación de archivos de sistema de Windows (SFC)'
    );

    // Diagnostic correlation engine emits localized correlations + descriptors
    const corrsEn = computeDiagnosticCorrelations(
      {
        eventLog: {
          availability: 'available',
          source: 'Wevtapi_SystemLog',
          queryTimeWindowHours: 168,
          maxEventsCap: 50,
          returnedEventCount: 1,
          truncated: true,
          events: [
            {
              channel: 'System',
              provider: 'Display',
              eventId: 4101,
              level: 3,
              timestamp: '2026-10-01T10:00:00.000Z',
              recordId: 1,
              targetContext: 'nvlddmkm',
              payload: { type: 'display', driverName: 'nvlddmkm' },
            },
          ],
        },
      },
      '2026-10-01T12:00:00.000Z',
      'en'
    );
    expect(corrsEn).toHaveLength(1);
    expect(corrsEn[0].title).toBe('Display Driver TDR Recovery Events (Display 4101)');
    expect(corrsEn[0].eventEvidence).toContain('limited diagnostic sample');
    expect(corrsEn[0].descriptors?.title?.key).toBe('diag_corr_gpu_tdr_title');
  });

  it('ARCH-06: AppShell lazy-loads Detailed-only pages via React.lazy + Suspense and Vite splits vendor/locale chunks', () => {
    const appShellSrc = readSrc('src/components/layout/AppShell.tsx');
    const viteConfigSrc = readSrc('vite.config.ts');

    for (const page of [
      'UpgradesPage',
      'StatsPage',
      'MaintenancePage',
      'TimeTravelPage',
      'MarketplacePage',
      'WikiPage',
    ]) {
      expect(appShellSrc).toContain(`const ${page} = lazy(`);
    }
    expect(appShellSrc).toContain('<Suspense');
    expect(viteConfigSrc).toContain('manualChunks');
  });
});
