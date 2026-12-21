/**
 * Optimization Engine — Motore puro e deterministico di raccomandazioni motivate
 * (PC Care Center - Tranche 3)
 * 
 * Trasforma fatti di sistema e report di salute in raccomandazioni trasparenti
 * con stima di beneficio atteso, livello di rischio, disponibilità di azione e rollback.
 * 
 * Regola: Zero registry cleaner, zero RAM booster fasulli, zero debloat automatico.
 */

import {
  OptimizationRecommendation,
  OptimizationReport,
  OptimizationCategory,
  OptimizationRisk,
  RecommendationEligibilityStatus,
} from '../types/optimization';
import { OptimizationExecutionRecord } from '../types/optimizationHistory';
import { SystemFactsInput, SystemHealthReport } from '../types/health';
import { evaluateSystemHealth, computeDaysBetween } from './healthEngine';
import { isMetricAvailable } from './monitoringHelpers';
import { evaluateRecommendationsWithHistory } from './optimizationLifecycleEngine';
import { localizedText } from '../locales/descriptor';
import type { LocalizedTextDescriptor, SupportedLocale } from '../types';
import type { TranslationKey, TranslationParams } from '../locales/translator';

type LocalizedSpec =
  | { key: TranslationKey; params?: TranslationParams }
  | { raw: string; descriptor?: LocalizedTextDescriptor };

function resolveSpec(
  locale: SupportedLocale,
  spec: LocalizedSpec
): { text: string; descriptor?: LocalizedTextDescriptor } {
  if ('raw' in spec) {
    return { text: spec.raw, descriptor: spec.descriptor };
  }
  return localizedText(locale, spec.key, spec.params);
}

function buildLocalizedRecommendation(
  locale: SupportedLocale,
  base: Omit<
    OptimizationRecommendation,
    'title' | 'reason' | 'evidence' | 'expectedBenefit' | 'actionDescription' | 'verificationMethod' | 'descriptors'
  >,
  fields: {
    title: LocalizedSpec;
    reason: LocalizedSpec;
    evidence: LocalizedSpec;
    expectedBenefit: LocalizedSpec;
    actionDescription?: LocalizedSpec;
    verificationMethod?: LocalizedSpec;
  }
): OptimizationRecommendation {
  const title = resolveSpec(locale, fields.title);
  const reason = resolveSpec(locale, fields.reason);
  const evidence = resolveSpec(locale, fields.evidence);
  const expectedBenefit = resolveSpec(locale, fields.expectedBenefit);
  const actionDescription = fields.actionDescription
    ? resolveSpec(locale, fields.actionDescription)
    : undefined;
  const verificationMethod = fields.verificationMethod
    ? resolveSpec(locale, fields.verificationMethod)
    : undefined;

  return {
    ...base,
    title: title.text,
    reason: reason.text,
    evidence: evidence.text,
    expectedBenefit: expectedBenefit.text,
    ...(actionDescription ? { actionDescription: actionDescription.text } : {}),
    ...(verificationMethod ? { verificationMethod: verificationMethod.text } : {}),
    descriptors: {
      ...(title.descriptor ? { title: title.descriptor } : {}),
      ...(reason.descriptor ? { reason: reason.descriptor } : {}),
      ...(evidence.descriptor ? { evidence: evidence.descriptor } : {}),
      ...(expectedBenefit.descriptor ? { expectedBenefit: expectedBenefit.descriptor } : {}),
      ...(actionDescription?.descriptor ? { actionDescription: actionDescription.descriptor } : {}),
      ...(verificationMethod?.descriptor ? { verificationMethod: verificationMethod.descriptor } : {}),
    },
  };
}

/**
 * Generates deterministic, justified optimization recommendations for the current system,
 * integrating execution history and lifecycle state.
 */
export function generateOptimizationRecommendations(
  facts: SystemFactsInput,
  providedHealthReport?: SystemHealthReport,
  optimizationHistory: OptimizationExecutionRecord[] = [],
  currentTimestamp?: string,
  locale: SupportedLocale = 'it'
): OptimizationReport {
  const recommendations: OptimizationRecommendation[] = [];
  const health = providedHealthReport || evaluateSystemHealth(facts, locale);
  const refDate = currentTimestamp || facts.referenceDate || new Date().toISOString();

  evaluateStorageRecommendations(facts, health, recommendations, refDate, locale);
  evaluateSafetyAndIntegrityRecommendations(facts, health, recommendations, refDate, locale);
  evaluateWindowsServicesRecommendations(facts, health, recommendations, locale);
  evaluatePerformanceRecommendations(facts, health, recommendations, locale);
  evaluateWindowsUpdateAndStartupRecommendations(facts, health, recommendations, locale);
  evaluateDisplayAndAudioRecommendations(facts, health, recommendations, locale);
  evaluateNetworkIntelligenceRecommendations(facts, health, recommendations, locale);
  evaluateThermalAndMaintenanceRecommendations(facts, health, recommendations, refDate, locale);

  // 5. Ordinamento deterministico per rilevanza (rischio/beneficio)
  sortRecommendationsByPriority(recommendations);

  // 6. Arricchimento con il ciclo di vita e memoria storica (Tranche 5)
  const {
    actionableRecommendations,
    resolvedOrCooldownRecommendations,
    byEligibility,
  } = evaluateRecommendationsWithHistory(recommendations, facts, optimizationHistory, refDate, locale);

  // 7. Costruzione del report aggregato
  return buildOptimizationReport(
    actionableRecommendations,
    resolvedOrCooldownRecommendations,
    byEligibility,
    refDate
  );
}


// ---------------------------------------------------------------------------
// 1. STORAGE RECOMMENDATIONS
// ---------------------------------------------------------------------------

function resolveDriveLetter(facts: SystemFactsInput, target?: string, friendlyName?: string): string {
  if (target) {
    const match = target.match(/(?:^|[\s(])([a-zA-Z]):/);
    if (match) return match[1].toUpperCase();
    const targetLower = target.trim().toLowerCase();
    const driveByLabel = (facts.drives || []).find((d) => {
      const cleanLetter = d.driveLetter.toLowerCase().replace(':', '');
      const label = d.label?.trim().toLowerCase();
      return (
        targetLower === cleanLetter ||
        targetLower === `${cleanLetter}:` ||
        Boolean(label && targetLower.includes(label))
      );
    });
    if (driveByLabel) return driveByLabel.driveLetter.toUpperCase().replace(':', '');
  }
  if (friendlyName) {
    const matchingDrive = (facts.drives || []).find(
      (d) =>
        (d.friendlyName && d.friendlyName.toLowerCase() === friendlyName.toLowerCase()) ||
        (d.label && d.label.trim().length > 0 && friendlyName.toLowerCase().includes(d.label.toLowerCase()))
    );
    if (matchingDrive) return matchingDrive.driveLetter.toUpperCase().replace(':', '');
  }
  return (facts.drives && facts.drives[0]?.driveLetter.toUpperCase().replace(':', '')) || 'C';
}

function evaluateStorageRecommendations(
  facts: SystemFactsInput,
  health: SystemHealthReport,
  recommendations: OptimizationRecommendation[],
  refDate: string,
  locale: SupportedLocale
): void {
  const ssdDrives = (facts.drives || []).filter((d) => d.isSSD && d.trimSupported);
  const lastTrimDate = (facts.maintenanceEntries || [])
    .filter((e) => e.type === 'storage_maintenance' || e.title.toUpperCase().includes('TRIM'))
    .sort((a, b) => b.date.localeCompare(a.date))[0]?.date;

  const daysSinceTrim = lastTrimDate ? computeDaysBetween(lastTrimDate, refDate) : 999;

  for (const drive of ssdDrives) {
    const letter = drive.driveLetter.toUpperCase().replace(':', '');
    if (daysSinceTrim >= 30) {
      recommendations.push(
        buildLocalizedRecommendation(
          locale,
          {
            id: `opt-trim-${letter}`,
            category: 'storage',
            risk: 'NONE',
            confidence: 'HIGH',
            actionAvailability: 'ONE_CLICK',
            rollbackAvailability: 'NOT_APPLICABLE',
            actionId: 'run-trim',
            parameters: { driveLetter: letter },
          },
          {
            title: { key: 'opt_trim_title', params: { letter } },
            reason: { key: 'opt_trim_reason' },
            evidence: {
              key: 'opt_trim_evidence',
              params: { letter, driveName: drive.friendlyName || drive.label || 'SSD' },
            },
            expectedBenefit: { key: 'opt_trim_benefit' },
            actionDescription: { key: 'opt_trim_action', params: { letter } },
            verificationMethod: { key: 'opt_trim_verify' },
          }
        )
      );
    }
  }

  const cDrive =
    (facts.drives || []).find((d) => d.driveLetter.toUpperCase().startsWith('C')) ||
    (facts.monitoring?.storage || []).find((s) => s.driveLetter.toUpperCase().startsWith('C'));

  if (cDrive) {
    const total = cDrive.totalBytes;
    const free = cDrive.freeBytes;
    const usagePct = total > 0 ? ((total - free) / total) * 100 : 0;

    if (usagePct >= 82) {
      recommendations.push(
        buildLocalizedRecommendation(
          locale,
          {
            id: 'opt-cleanmgr-c',
            category: 'storage',
            risk: 'LOW',
            confidence: 'HIGH',
            actionAvailability: 'ONE_CLICK',
            rollbackAvailability: 'NOT_APPLICABLE',
            actionId: 'open-cleanmgr',
            parameters: { driveLetter: 'C:' },
          },
          {
            title: { key: 'opt_cleanmgr_title' },
            reason: { key: 'opt_cleanmgr_reason', params: { usagePct: usagePct.toFixed(0) } },
            evidence: { key: 'opt_cleanmgr_evidence', params: { usagePct: usagePct.toFixed(1) } },
            expectedBenefit: { key: 'opt_cleanmgr_benefit' },
            actionDescription: { key: 'opt_cleanmgr_action' },
            verificationMethod: { key: 'opt_cleanmgr_verify' },
          }
        )
      );
    }
  }

  if (
    facts.recycleBin &&
    (facts.recycleBin.totalSizeBytes >= 500 * 1024 * 1024 || facts.recycleBin.itemCount >= 50)
  ) {
    const sizeMb = (facts.recycleBin.totalSizeBytes / (1024 * 1024)).toFixed(0);
    recommendations.push(
      buildLocalizedRecommendation(
        locale,
        {
          id: 'opt-empty-recycle-bin',
          category: 'storage',
          risk: 'LOW',
          confidence: 'HIGH',
          actionAvailability: 'USER_CONFIRMED',
          rollbackAvailability: 'NOT_APPLICABLE',
          actionId: 'empty-recycle-bin',
        },
        {
          title: { key: 'opt_bin_title' },
          reason: {
            key: 'opt_bin_reason',
            params: { itemCount: facts.recycleBin.itemCount, sizeMb },
          },
          evidence: {
            key: 'opt_bin_evidence',
            params: { itemCount: facts.recycleBin.itemCount, sizeMb },
          },
          expectedBenefit: { key: 'opt_bin_benefit', params: { sizeMb } },
          actionDescription: { key: 'opt_bin_action' },
          verificationMethod: { key: 'opt_bin_verify' },
        }
      )
    );
  }

  const disksWithErrors = (facts.smartDisks || []).filter(
    (d) => d.readErrorsTotal > 0 || d.writeErrorsTotal > 0
  );

  const ntfsOnlineFinding = health.findings.find(
    (f) =>
      f.id === 'event-ntfs-98-check-required' ||
      (f.id.startsWith('event-ntfs-') && f.recommendedActionId === 'chkdsk-scan')
  );
  const ntfsOfflineFinding = health.findings.find((f) => f.id === 'event-ntfs-55-corruption');
  const diskBadBlockFinding = health.findings.find((f) => f.id.startsWith('event-disk-7-'));
  const diskControllerFinding = health.findings.find((f) => f.id === 'event-disk-11-communication');
  const diskPagingFinding = health.findings.find((f) => f.id === 'event-disk-51-paging');

  const targetDrivesForChkdsk = new Set<string>();

  for (const disk of disksWithErrors) {
    const letter = resolveDriveLetter(facts, undefined, disk.friendlyName);
    targetDrivesForChkdsk.add(letter);
  }

  for (const f of health.findings) {
    if (f.recommendedActionId === 'chkdsk-scan') {
      const targetCtx = f.metadata?.targetContext as string | undefined;
      targetDrivesForChkdsk.add(resolveDriveLetter(facts, targetCtx));
    }
  }

  if (ntfsOnlineFinding) {
    const targetCtx = ntfsOnlineFinding.metadata?.targetContext as string | undefined;
    targetDrivesForChkdsk.add(resolveDriveLetter(facts, targetCtx));
  }

  if (ntfsOfflineFinding) {
    const targetCtx = ntfsOfflineFinding.metadata?.targetContext as string | undefined;
    targetDrivesForChkdsk.add(resolveDriveLetter(facts, targetCtx));
  }

  if (diskBadBlockFinding) {
    const targetCtx = diskBadBlockFinding.metadata?.targetContext as string | undefined;
    targetDrivesForChkdsk.add(resolveDriveLetter(facts, targetCtx));
  }

  if (diskControllerFinding) {
    const targetCtx = diskControllerFinding.metadata?.targetContext as string | undefined;
    targetDrivesForChkdsk.add(resolveDriveLetter(facts, targetCtx));
  }

  if (diskPagingFinding) {
    const targetCtx = diskPagingFinding.metadata?.targetContext as string | undefined;
    targetDrivesForChkdsk.add(resolveDriveLetter(facts, targetCtx));
  }

  for (const letter of targetDrivesForChkdsk) {
    const diskError = disksWithErrors.find(
      (d) => resolveDriveLetter(facts, undefined, d.friendlyName) === letter
    );

    let reasonSpec: LocalizedSpec = { key: 'opt_chkdsk_reason_io' };
    let evidenceSpec: LocalizedSpec = diskError
      ? {
          key: 'opt_chkdsk_evidence_disk',
          params: {
            readErrors: diskError.readErrorsTotal,
            writeErrors: diskError.writeErrorsTotal,
            drive: diskError.friendlyName,
          },
        }
      : { key: 'opt_chkdsk_evidence_generic', params: { letter } };

    if (ntfsOnlineFinding || ntfsOfflineFinding) {
      const finding = ntfsOfflineFinding || ntfsOnlineFinding;
      reasonSpec = { key: 'opt_chkdsk_reason_ntfs' };
      evidenceSpec = finding?.evidence
        ? { raw: finding.evidence, descriptor: finding.descriptors?.evidence }
        : { key: 'opt_chkdsk_evidence_ntfs', params: { letter } };
    } else if (diskBadBlockFinding) {
      reasonSpec = { key: 'opt_chkdsk_reason_badblock' };
      evidenceSpec = {
        raw: diskBadBlockFinding.evidence,
        descriptor: diskBadBlockFinding.descriptors?.evidence,
      };
    }

    recommendations.push(
      buildLocalizedRecommendation(
        locale,
        {
          id: `opt-chkdsk-scan-${letter}`,
          category: 'storage',
          risk: 'NONE',
          confidence: 'HIGH',
          actionAvailability: 'ASSISTED',
          rollbackAvailability: 'NOT_APPLICABLE',
          actionId: 'chkdsk-scan',
          parameters: { driveLetter: letter },
        },
        {
          title: { key: 'opt_chkdsk_title', params: { letter } },
          reason: reasonSpec,
          evidence: evidenceSpec,
          expectedBenefit: { key: 'opt_chkdsk_benefit' },
          actionDescription: { key: 'opt_chkdsk_action', params: { letter } },
          verificationMethod: { key: 'opt_chkdsk_verify' },
        }
      )
    );
  }

  const backupFinding = health.findings.find((f) => f.recommendedActionId === 'backup-disk');
  const criticalSmartDisk = (facts.smartDisks || []).find((d) => {
    const status = (d.healthStatus || '').toLowerCase();
    return status.includes('critical') || status.includes('unhealthy') || status.includes('warning');
  });

  if (backupFinding || criticalSmartDisk || diskBadBlockFinding) {
    const letter = resolveDriveLetter(
      facts,
      backupFinding?.metadata?.targetContext as string | undefined,
      criticalSmartDisk?.friendlyName
    );

    const evidenceSpec: LocalizedSpec = backupFinding?.evidence
      ? { raw: backupFinding.evidence, descriptor: backupFinding.descriptors?.evidence }
      : criticalSmartDisk
      ? {
          key: 'opt_backup_disk_evidence_smart',
          params: {
            drive: criticalSmartDisk.friendlyName,
            status: criticalSmartDisk.healthStatus || 'Unknown',
          },
        }
      : diskBadBlockFinding?.evidence
      ? { raw: diskBadBlockFinding.evidence, descriptor: diskBadBlockFinding.descriptors?.evidence }
      : { key: 'opt_backup_disk_evidence_generic', params: { letter } };

    recommendations.push(
      buildLocalizedRecommendation(
        locale,
        {
          id: `opt-backup-disk-${letter}`,
          category: 'storage',
          risk: 'NONE',
          confidence: 'HIGH',
          actionAvailability: 'USER_CONFIRMED',
          rollbackAvailability: 'NOT_APPLICABLE',
          actionId: 'backup-disk',
          parameters: { driveLetter: letter },
        },
        {
          title: { key: 'opt_backup_disk_title', params: { letter } },
          reason: { key: 'opt_backup_disk_reason' },
          evidence: evidenceSpec,
          expectedBenefit: { key: 'opt_backup_disk_benefit' },
          actionDescription: { key: 'opt_backup_disk_action' },
          verificationMethod: { key: 'opt_backup_disk_verify' },
        }
      )
    );
  }
}

// ---------------------------------------------------------------------------
// 2. SAFETY & SYSTEM INTEGRITY RECOMMENDATIONS
// ---------------------------------------------------------------------------

function evaluateSafetyAndIntegrityRecommendations(
  facts: SystemFactsInput,
  health: SystemHealthReport,
  recommendations: OptimizationRecommendation[],
  refDate: string,
  locale: SupportedLocale
): void {
  const lastRestorePoint = (facts.maintenanceEntries || [])
    .filter((e) => e.title.toLowerCase().includes('ripristino') || e.title.toLowerCase().includes('restore'))
    .sort((a, b) => b.date.localeCompare(a.date))[0]?.date;

  const daysSinceRestore = lastRestorePoint ? computeDaysBetween(lastRestorePoint, refDate) : 999;

  if (daysSinceRestore >= 14) {
    recommendations.push(
      buildLocalizedRecommendation(
        locale,
        {
          id: 'opt-create-restore-point',
          category: 'system',
          risk: 'NONE',
          confidence: 'HIGH',
          actionAvailability: 'ASSISTED',
          rollbackAvailability: 'NOT_APPLICABLE',
          actionId: 'create-restore-point',
        },
        {
          title: { key: 'opt_restore_title' },
          reason: { key: 'opt_restore_reason' },
          evidence: lastRestorePoint
            ? { key: 'opt_restore_evidence_days', params: { days: daysSinceRestore } }
            : { key: 'opt_restore_evidence_none' },
          expectedBenefit: { key: 'opt_restore_benefit' },
          actionDescription: { key: 'opt_restore_action' },
          verificationMethod: { key: 'opt_restore_verify' },
        }
      )
    );
  }

  const sfcFinding = health.findings.find((f) => f.id === 'system-sfc-corrupted');
  if (sfcFinding || facts.systemFilesStatus === 'corrupted') {
    recommendations.push(
      buildLocalizedRecommendation(
        locale,
        {
          id: 'opt-sfc-repair',
          category: 'system',
          risk: 'LOW',
          confidence: 'HIGH',
          actionAvailability: 'ASSISTED',
          rollbackAvailability: 'MANUAL_RESTORE',
          actionId: 'sfc-repair',
        },
        {
          title: { key: 'opt_sfc_title' },
          reason: { key: 'opt_sfc_reason' },
          evidence: { key: 'opt_sfc_evidence' },
          expectedBenefit: { key: 'opt_sfc_benefit' },
          actionDescription: { key: 'opt_sfc_action' },
          verificationMethod: { key: 'opt_sfc_verify' },
        }
      )
    );
  }

  const secFinding = health.findings.find((f) => f.id === 'sec-secure-boot-disabled');
  if (secFinding || facts.securityAudit?.secureBootEnabled === false) {
    recommendations.push(
      buildLocalizedRecommendation(
        locale,
        {
          id: 'opt-enable-secure-boot',
          category: 'security',
          risk: 'LOW',
          confidence: 'HIGH',
          actionAvailability: 'MANUAL',
          rollbackAvailability: 'NOT_APPLICABLE',
          actionId: 'reboot-uefi',
        },
        {
          title: { key: 'opt_secboot_title' },
          reason: { key: 'opt_secboot_reason' },
          evidence: { key: 'opt_secboot_evidence' },
          expectedBenefit: { key: 'opt_secboot_benefit' },
          actionDescription: { key: 'opt_secboot_action' },
          verificationMethod: { key: 'opt_secboot_verify' },
        }
      )
    );
  }

  const lastDismDate = (facts.maintenanceEntries || [])
    .filter((e) => e.title.toUpperCase().includes('WINSXS') || e.title.toUpperCase().includes('DISM'))
    .sort((a, b) => b.date.localeCompare(a.date))[0]?.date;
  const daysSinceDism = lastDismDate ? computeDaysBetween(lastDismDate, refDate) : 999;
  const cDrive =
    (facts.drives || []).find((d) => d.driveLetter.toUpperCase().startsWith('C')) ||
    (facts.monitoring?.storage || []).find((s) => s.driveLetter.toUpperCase().startsWith('C'));
  const cUsagePct =
    cDrive && cDrive.totalBytes > 0 ? ((cDrive.totalBytes - cDrive.freeBytes) / cDrive.totalBytes) * 100 : 0;

  if (cDrive && daysSinceDism >= 60 && (cUsagePct >= 80 || facts.systemFilesStatus === 'corrupted')) {
    recommendations.push(
      buildLocalizedRecommendation(
        locale,
        {
          id: 'opt-clean-component-store',
          category: 'system',
          risk: 'LOW',
          confidence: 'HIGH',
          actionAvailability: 'ASSISTED',
          rollbackAvailability: 'NOT_APPLICABLE',
          actionId: 'clean-component-store',
        },
        {
          title: { key: 'opt_dism_title' },
          reason: { key: 'opt_dism_reason' },
          evidence: lastDismDate
            ? { key: 'opt_dism_evidence_days', params: { days: daysSinceDism } }
            : { key: 'opt_dism_evidence_none' },
          expectedBenefit: { key: 'opt_dism_benefit' },
          actionDescription: { key: 'opt_dism_action' },
          verificationMethod: { key: 'opt_dism_verify' },
        }
      )
    );
  }
}

// ---------------------------------------------------------------------------
// 2b. WINDOWS SERVICES RESTORATION RECOMMENDATIONS (Tranche 8D-4)
// ---------------------------------------------------------------------------

function evaluateWindowsServicesRecommendations(
  facts: SystemFactsInput,
  health: SystemHealthReport,
  recommendations: OptimizationRecommendation[],
  locale: SupportedLocale
): void {
  const serviceFindings = health.findings.filter((f) => f.id.startsWith('service-'));
  const services = facts.diagnostics?.systemServices?.services || [];

  const vssFinding = serviceFindings.find((f) => f.id === 'service-vss-disabled');
  const vssService = services.find((s) => s.serviceName.toLowerCase() === 'vss');
  if (vssFinding || (vssService && vssService.startType === 'disabled')) {
    recommendations.push(
      buildLocalizedRecommendation(
        locale,
        {
          id: 'opt-service-restore-vss',
          category: 'system',
          risk: 'LOW',
          confidence: 'HIGH',
          actionAvailability: 'ASSISTED',
          rollbackAvailability: 'NOT_APPLICABLE',
          actionId: 'inspect-service',
          parameters: { serviceName: 'VSS' },
        },
        {
          title: { key: 'opt_svc_vss_title' },
          reason: { key: 'opt_svc_vss_reason' },
          evidence: vssFinding?.evidence
            ? { raw: vssFinding.evidence, descriptor: vssFinding.descriptors?.evidence }
            : { key: 'opt_svc_vss_evidence' },
          expectedBenefit: { key: 'opt_svc_vss_benefit' },
          actionDescription: { key: 'opt_svc_vss_action' },
          verificationMethod: { key: 'opt_svc_vss_verify' },
        }
      )
    );
  }

  const eventLogFinding = serviceFindings.find((f) => f.id.startsWith('service-eventlog'));
  const eventLogService = services.find((s) => s.serviceName.toLowerCase() === 'eventlog');
  if (
    eventLogFinding ||
    (eventLogService &&
      (eventLogService.currentState === 'stopped' ||
        eventLogService.startType === 'disabled' ||
        eventLogService.win32ExitCode !== 0))
  ) {
    recommendations.push(
      buildLocalizedRecommendation(
        locale,
        {
          id: 'opt-service-restore-eventlog',
          category: 'system',
          risk: 'LOW',
          confidence: 'HIGH',
          actionAvailability: 'ASSISTED',
          rollbackAvailability: 'NOT_APPLICABLE',
          actionId: 'inspect-service',
          parameters: { serviceName: 'EventLog' },
        },
        {
          title: { key: 'opt_svc_eventlog_title' },
          reason: { key: 'opt_svc_eventlog_reason' },
          evidence: eventLogFinding?.evidence
            ? { raw: eventLogFinding.evidence, descriptor: eventLogFinding.descriptors?.evidence }
            : { key: 'opt_svc_eventlog_evidence' },
          expectedBenefit: { key: 'opt_svc_eventlog_benefit' },
          actionDescription: { key: 'opt_svc_eventlog_action' },
          verificationMethod: { key: 'opt_svc_eventlog_verify' },
        }
      )
    );
  }

  const wuauservFinding = serviceFindings.find((f) => f.id === 'service-wuauserv-disabled');
  const wuauservService = services.find((s) => s.serviceName.toLowerCase() === 'wuauserv');
  if (wuauservFinding || (wuauservService && wuauservService.startType === 'disabled')) {
    recommendations.push(
      buildLocalizedRecommendation(
        locale,
        {
          id: 'opt-service-restore-wuauserv',
          category: 'system',
          risk: 'LOW',
          confidence: 'HIGH',
          actionAvailability: 'ASSISTED',
          rollbackAvailability: 'NOT_APPLICABLE',
          actionId: 'inspect-service',
          parameters: { serviceName: 'wuauserv' },
        },
        {
          title: { key: 'opt_svc_wuauserv_title' },
          reason: { key: 'opt_svc_wuauserv_reason' },
          evidence: wuauservFinding?.evidence
            ? { raw: wuauservFinding.evidence, descriptor: wuauservFinding.descriptors?.evidence }
            : { key: 'opt_svc_wuauserv_evidence' },
          expectedBenefit: { key: 'opt_svc_wuauserv_benefit' },
          actionDescription: { key: 'opt_svc_wuauserv_action' },
          verificationMethod: { key: 'opt_svc_wuauserv_verify' },
        }
      )
    );
  }

  const winmgmtFinding = serviceFindings.find((f) => f.id.startsWith('service-winmgmt'));
  const winmgmtService = services.find((s) => s.serviceName.toLowerCase() === 'winmgmt');
  if (
    winmgmtFinding ||
    (winmgmtService &&
      (winmgmtService.currentState === 'stopped' ||
        winmgmtService.startType === 'disabled' ||
        winmgmtService.win32ExitCode !== 0))
  ) {
    recommendations.push(
      buildLocalizedRecommendation(
        locale,
        {
          id: 'opt-service-restore-winmgmt',
          category: 'system',
          risk: 'LOW',
          confidence: 'HIGH',
          actionAvailability: 'ASSISTED',
          rollbackAvailability: 'NOT_APPLICABLE',
          actionId: 'inspect-service',
          parameters: { serviceName: 'Winmgmt' },
        },
        {
          title: { key: 'opt_svc_winmgmt_title' },
          reason: { key: 'opt_svc_winmgmt_reason' },
          evidence: winmgmtFinding?.evidence
            ? { raw: winmgmtFinding.evidence, descriptor: winmgmtFinding.descriptors?.evidence }
            : { key: 'opt_svc_winmgmt_evidence' },
          expectedBenefit: { key: 'opt_svc_winmgmt_benefit' },
          actionDescription: { key: 'opt_svc_winmgmt_action' },
          verificationMethod: { key: 'opt_svc_winmgmt_verify' },
        }
      )
    );
  }
}

// ---------------------------------------------------------------------------
// 2c. WINDOWS UPDATE & STARTUP INTELLIGENCE RECOMMENDATIONS (TRANCHE 10)
// ---------------------------------------------------------------------------

function evaluateWindowsUpdateAndStartupRecommendations(
  facts: SystemFactsInput,
  health: SystemHealthReport,
  recommendations: OptimizationRecommendation[],
  locale: SupportedLocale
): void {
  const rebootFinding = health.findings.find((f) => f.id === 'system-reboot-pending');
  if (facts.windowsUpdate?.rebootPending || rebootFinding) {
    const sources = facts.windowsUpdate?.rebootSources || [];
    recommendations.push(
      buildLocalizedRecommendation(
        locale,
        {
          id: 'opt-finalize-windows-update',
          category: 'system',
          risk: 'NONE',
          confidence: 'HIGH',
          actionAvailability: 'ASSISTED',
          rollbackAvailability: 'NOT_APPLICABLE',
          actionId: 'reboot-system',
          cadenceType: 'STATE_REMEDIATION',
          parameters: { rebootSources: sources.join('; ') },
        },
        {
          title: { key: 'opt_finalize_windows_update_title' },
          reason: { key: 'opt_finalize_windows_update_reason' },
          evidence: {
            raw: rebootFinding?.evidence || sources.join(', ') || 'Windows Update',
            descriptor: rebootFinding?.descriptors?.evidence,
          },
          expectedBenefit: { key: 'opt_finalize_windows_update_benefit' },
          actionDescription: { key: 'opt_finalize_windows_update_action' },
          verificationMethod: { raw: 'RebootPending flag cleared post-reboot' },
        }
      )
    );
  }

  const startupFinding = health.findings.find((f) => f.id === 'startup-apps-high-count');
  if ((facts.startupApps && facts.startupApps.enabledCount > 15) || startupFinding) {
    const enabled = facts.startupApps?.enabledCount ?? 16;
    const total = facts.startupApps?.totalApps ?? enabled;
    recommendations.push(
      buildLocalizedRecommendation(
        locale,
        {
          id: 'opt-review-startup-apps',
          category: 'performance',
          risk: 'LOW',
          confidence: 'HIGH',
          actionAvailability: 'ONE_CLICK',
          rollbackAvailability: 'NOT_APPLICABLE',
          actionId: 'open-startup-settings',
          cadenceType: 'STATE_REMEDIATION',
          parameters: { enabledCount: enabled, totalApps: total },
        },
        {
          title: { key: 'opt_review_startup_apps_title' },
          reason: { key: 'opt_review_startup_apps_reason' },
          evidence: {
            raw: startupFinding?.evidence || `${enabled} / ${total}`,
            descriptor: startupFinding?.descriptors?.evidence,
          },
          expectedBenefit: { key: 'opt_review_startup_apps_benefit' },
          actionDescription: { key: 'opt_review_startup_apps_action' },
          verificationMethod: { raw: 'Startup apps count <= 15' },
        }
      )
    );
  }
}

// ---------------------------------------------------------------------------
// 3c. DISPLAY DIAGNOSTICS & AUDIO LATENCY INTELLIGENCE (TRANCHE 11)
// ---------------------------------------------------------------------------

function evaluateDisplayAndAudioRecommendations(
  facts: SystemFactsInput,
  health: SystemHealthReport,
  recommendations: OptimizationRecommendation[],
  locale: SupportedLocale
): void {
  if (facts.displayDiagnostics?.monitors) {
    for (const monitor of facts.displayDiagnostics.monitors) {
      const finding = health.findings.find(
        (f) => f.id === `display-refresh-rate-limited-${monitor.id}`
      );
      if (monitor.isRefreshRateLimited || finding) {
        recommendations.push(
          buildLocalizedRecommendation(
            locale,
            {
              id: `opt-display-refresh-rate-${monitor.id}`,
              category: 'performance',
              risk: 'NONE',
              confidence: 'HIGH',
              actionAvailability: 'ASSISTED',
              rollbackAvailability: 'NOT_APPLICABLE',
              actionId: 'open-display-settings',
              cadenceType: 'STATE_REMEDIATION',
              parameters: {
                monitorId: monitor.id,
                targetHz: monitor.maxSupportedRefreshRate,
              },
            },
            {
              title: {
                key: 'opt_display_maximize_refresh_rate_title',
                params: {
                  monitor: monitor.monitorName,
                  maxHz: monitor.maxSupportedRefreshRate,
                },
              },
              reason: {
                key: 'opt_display_maximize_refresh_rate_reason',
                params: {
                  monitor: monitor.monitorName,
                  currentHz: monitor.currentRefreshRate,
                  maxHz: monitor.maxSupportedRefreshRate,
                },
              },
              evidence: {
                raw:
                  finding?.evidence ||
                  `${monitor.currentRefreshRate} Hz -> ${monitor.maxSupportedRefreshRate} Hz`,
                descriptor: finding?.descriptors?.evidence,
              },
              expectedBenefit: {
                key: 'opt_display_maximize_refresh_rate_benefit',
                params: { maxHz: monitor.maxSupportedRefreshRate },
              },
              actionDescription: { key: 'opt_display_maximize_refresh_rate_action' },
              verificationMethod: { raw: 'Display settings updated to maximum refresh rate' },
            }
          )
        );
      }
    }
  }

  const audioDegraded = health.findings.find((f) => f.id === 'audio-sample-rate-degraded');
  const audioServiceStopped = health.findings.find((f) => f.id === 'audio-service-stopped');
  const audioIssues = health.findings.find((f) => f.id === 'audio-issues-detected');

  if (
    audioDegraded ||
    audioServiceStopped ||
    audioIssues ||
    (facts.audioDiagnostics && facts.audioDiagnostics.engineStatus === 'degraded')
  ) {
    const evFinding = audioDegraded || audioServiceStopped;
    recommendations.push(
      buildLocalizedRecommendation(
        locale,
        {
          id: 'opt-audio-format-review',
          category: 'system',
          risk: 'NONE',
          confidence: 'HIGH',
          actionAvailability: 'ASSISTED',
          rollbackAvailability: 'NOT_APPLICABLE',
          actionId: 'open-sound-settings',
          cadenceType: 'STATE_REMEDIATION',
        },
        {
          title: { key: 'opt_audio_format_review_title' },
          reason: { key: 'opt_audio_format_review_reason' },
          evidence: {
            raw:
              evFinding?.evidence ||
              facts.audioDiagnostics?.issueSummary ||
              `${facts.audioDiagnostics?.defaultSampleRateHz || 0} Hz`,
            descriptor: evFinding?.descriptors?.evidence,
          },
          expectedBenefit: { key: 'opt_audio_format_review_benefit' },
          actionDescription: { key: 'opt_audio_format_review_action' },
          verificationMethod: { raw: 'Windows Audio settings opened for sample rate review' },
        }
      )
    );
  }
}

function evaluateNetworkIntelligenceRecommendations(
  facts: SystemFactsInput,
  health: SystemHealthReport,
  recommendations: OptimizationRecommendation[],
  locale: SupportedLocale
): void {
  const ethernetDowngraded = health.findings.find(
    (f) => f.id === 'network-ethernet-link-downgraded'
  );
  if (
    ethernetDowngraded ||
    (facts.networkAdapter?.adapterType === 'ethernet' &&
      facts.networkAdapter.isLinkSpeedDowngraded)
  ) {
    const adapter = facts.networkAdapter;
    const speed = adapter?.linkSpeedMbps || 100;
    const nominal = adapter?.maxSpeedMbps || 1000;
    recommendations.push(
      buildLocalizedRecommendation(
        locale,
        {
          id: 'opt-network-verify-ethernet-cable',
          category: 'system',
          risk: 'NONE',
          confidence: 'HIGH',
          actionAvailability: 'MANUAL',
          rollbackAvailability: 'NOT_APPLICABLE',
          actionId: 'verify-ethernet-cable',
          cadenceType: 'STATE_REMEDIATION',
          parameters: { currentSpeedMbps: speed, nominalSpeedMbps: nominal },
        },
        {
          title: { key: 'opt_network_verify_cable_title' },
          reason: {
            key: 'opt_network_verify_cable_reason',
            params: { speed, nominal },
          },
          evidence: ethernetDowngraded?.evidence
            ? { raw: ethernetDowngraded.evidence, descriptor: ethernetDowngraded.descriptors?.evidence }
            : { key: 'opt_network_verify_cable_evidence', params: { speed, nominal } },
          expectedBenefit: {
            key: 'opt_network_verify_cable_benefit',
            params: { nominal },
          },
          actionDescription: { key: 'opt_network_verify_cable_action' },
          verificationMethod: { raw: 'Physical CAT5e/CAT6 cable and router switch port check' },
        }
      )
    );
  }

  const wifiWeak = health.findings.find((f) => f.id === 'network-wifi-weak-signal');
  if (
    wifiWeak ||
    (facts.wifiSignal?.isConnected &&
      facts.wifiSignal.signalQualityPercent > 0 &&
      facts.wifiSignal.signalQualityPercent < 45)
  ) {
    const wifi = facts.wifiSignal;
    const pct = wifi?.signalQualityPercent || 35;
    const rssi = wifi?.rssiDbm || -80;
    const band = wifi?.band || '5GHz';
    recommendations.push(
      buildLocalizedRecommendation(
        locale,
        {
          id: 'opt-network-optimize-wifi-reception',
          category: 'system',
          risk: 'NONE',
          confidence: 'HIGH',
          actionAvailability: 'MANUAL',
          rollbackAvailability: 'NOT_APPLICABLE',
          actionId: 'optimize-wifi-reception',
          cadenceType: 'STATE_REMEDIATION',
          parameters: { signalQualityPercent: pct, rssiDbm: rssi, band },
        },
        {
          title: { key: 'opt_network_wifi_reception_title' },
          reason: {
            key: 'opt_network_wifi_reception_reason',
            params: { percent: pct, rssi },
          },
          evidence: wifiWeak?.evidence
            ? { raw: wifiWeak.evidence, descriptor: wifiWeak.descriptors?.evidence }
            : { key: 'opt_network_wifi_reception_evidence', params: { percent: pct, rssi, band } },
          expectedBenefit: { key: 'opt_network_wifi_reception_benefit' },
          actionDescription: { key: 'opt_network_wifi_reception_action' },
          verificationMethod: { raw: 'Wi-Fi antenna orientation and access point positioning check' },
        }
      )
    );
  }
}

// ---------------------------------------------------------------------------
// 3. PERFORMANCE & CACHE RECOMMENDATIONS
// ---------------------------------------------------------------------------

function evaluatePerformanceRecommendations(
  facts: SystemFactsInput,
  health: SystemHealthReport,
  recommendations: OptimizationRecommendation[],
  locale: SupportedLocale
): void {
  const hasDiscreteGpu =
    (facts.monitoring?.gpus || []).some((g) => g.isDiscrete) ||
    (facts.currentRigComponents || []).some((c) => c.category === 'gpu');

  const tdrFinding = health.findings.find((f) => f.id.startsWith('event-display-tdr'));
  const gpuCorrelation = health.findings
    .flatMap((f) => f.correlations || [])
    .find((c) => c.correlationId.startsWith('correlation:gpu:') || c.correlationId.includes('gpu'));
  const hasDeviceFaultGpu = (facts.diagnostics?.deviceProblems?.devicesWithProblems || []).some(
    (d) =>
      d.problemCode === 43 ||
      (d.friendlyName || '').toLowerCase().includes('nvidia') ||
      (d.friendlyName || '').toLowerCase().includes('geforce') ||
      (d.friendlyName || '').toLowerCase().includes('radeon') ||
      (d.friendlyName || '').toLowerCase().includes('rtx') ||
      (d.friendlyName || '').toLowerCase().includes('arc') ||
      (d.deviceId || '').toLowerCase().includes('ven_10de') ||
      (d.deviceId || '').toLowerCase().includes('ven_1002') ||
      (d.deviceId || '').toLowerCase().includes('ven_8086') ||
      ((d.severity === 'critical' || d.severity === 'warning') &&
        ((d.friendlyName || '').toLowerCase().includes('pci') || (d.deviceId || '').toLowerCase().includes('pci')))
  );

  if (hasDiscreteGpu) {
    const isTdrContextualized = Boolean(tdrFinding || gpuCorrelation);
    recommendations.push(
      buildLocalizedRecommendation(
        locale,
        {
          id: 'opt-clean-shader-cache',
          category: 'performance',
          risk: 'LOW',
          confidence: isTdrContextualized ? 'HIGH' : 'MEDIUM',
          actionAvailability: 'USER_CONFIRMED',
          rollbackAvailability: 'NOT_APPLICABLE',
          actionId: 'clean-shader-cache',
        },
        {
          title: { key: isTdrContextualized ? 'opt_shader_tdr_title' : 'opt_shader_std_title' },
          reason: { key: isTdrContextualized ? 'opt_shader_tdr_reason' : 'opt_shader_std_reason' },
          evidence:
            isTdrContextualized && tdrFinding
              ? { raw: tdrFinding.evidence, descriptor: tdrFinding.descriptors?.evidence }
              : { key: 'opt_shader_evidence_gpu' },
          expectedBenefit: { key: 'opt_shader_benefit' },
          actionDescription: { key: 'opt_shader_action' },
          verificationMethod: { key: 'opt_shader_verify' },
        }
      )
    );

    const directGpuRecovery =
      gpuCorrelation?.strength === 'DIRECT_MATCH' ||
      health.findings.some((f) => f.recommendedActionId === 'reinstall-gpu-driver') ||
      Boolean(tdrFinding && hasDeviceFaultGpu) ||
      Boolean(gpuCorrelation && hasDeviceFaultGpu);

    if (directGpuRecovery) {
      recommendations.push(
        buildLocalizedRecommendation(
          locale,
          {
            id: 'opt-gpu-driver-recovery',
            category: 'performance',
            risk: 'LOW',
            confidence: 'HIGH',
            actionAvailability: 'ASSISTED',
            rollbackAvailability: 'MANUAL_RESTORE',
            actionId: 'reinstall-gpu-driver',
          },
          {
            title: { key: 'opt_gpu_recovery_title' },
            reason: { key: 'opt_gpu_recovery_reason' },
            evidence: gpuCorrelation
              ? { raw: gpuCorrelation.explanation, descriptor: gpuCorrelation.descriptors?.explanation }
              : tdrFinding?.evidence
              ? { raw: tdrFinding.evidence, descriptor: tdrFinding.descriptors?.evidence }
              : { key: 'opt_gpu_recovery_evidence' },
            expectedBenefit: { key: 'opt_gpu_recovery_benefit' },
            actionDescription: { key: 'opt_gpu_recovery_action' },
            verificationMethod: { key: 'opt_gpu_recovery_verify' },
          }
        )
      );
    }
  }

  const wheaFinding = health.findings.find((f) => f.id.startsWith('event-whea-'));
  const wheaCorrelation = health.findings
    .flatMap((f) => f.correlations || [])
    .find((c) => c.correlationId.startsWith('correlation:cpu:') || c.correlationId.includes('undervolt_whea'));
  const cpuProfile = (facts.tuningProfiles || []).find((p) => p.category === 'cpu');

  if (wheaCorrelation || (wheaFinding && cpuProfile)) {
    const profileName = cpuProfile ? ` "${cpuProfile.name}"` : '';
    recommendations.push(
      buildLocalizedRecommendation(
        locale,
        {
          id: 'opt-cpu-tuning-review',
          category: 'performance',
          risk: 'NONE',
          confidence: 'HIGH',
          actionAvailability: 'MANUAL',
          rollbackAvailability: 'NOT_APPLICABLE',
          actionId: 'inspect-tuning-profile',
          parameters: cpuProfile ? { profileId: cpuProfile.id } : undefined,
        },
        {
          title: { key: 'opt_cpu_tuning_title' },
          reason: { key: 'opt_cpu_tuning_reason' },
          evidence: { key: 'opt_cpu_tuning_evidence', params: { profileName } },
          expectedBenefit: { key: 'opt_cpu_tuning_benefit' },
          actionDescription: { key: 'opt_cpu_tuning_action' },
          verificationMethod: { key: 'opt_cpu_tuning_verify' },
        }
      )
    );
  }

  const hasTuningDaily = (facts.tuningProfiles || []).some((p) => p.stability === 'daily');
  const power = facts.diagnostics?.powerStatus;
  const isBatteryActive = power?.isOnBattery === true || power?.batterySaverActive === true;
  const isBatteryCapable = power?.powerArchitecture === 'battery_capable';

  if (hasTuningDaily && !isBatteryActive && (!isBatteryCapable || power?.isOnAC === true)) {
    const isLaptopOnAc = Boolean(isBatteryCapable && power?.isOnAC);
    recommendations.push(
      buildLocalizedRecommendation(
        locale,
        {
          id: 'opt-ultimate-performance',
          category: 'performance',
          risk: 'LOW',
          confidence: 'HIGH',
          actionAvailability: 'ASSISTED',
          rollbackAvailability: 'AUTOMATIC',
          actionId: 'enable-ultimate-performance',
        },
        {
          title: { key: 'opt_ult_perf_title' },
          reason: {
            key: isLaptopOnAc ? 'opt_ult_perf_reason_laptop_ac' : 'opt_ult_perf_reason_desktop',
          },
          evidence: {
            key: isBatteryCapable ? 'opt_ult_perf_evidence_ac' : 'opt_ult_perf_evidence_desktop',
          },
          expectedBenefit: { key: 'opt_ult_perf_benefit' },
          actionDescription: { key: 'opt_ult_perf_action' },
          verificationMethod: { key: 'opt_ult_perf_verify' },
        }
      )
    );
  }

  const mem = facts.monitoring?.memory;
  const commit = facts.diagnostics?.memoryCommit;
  const isHighRam = mem && mem.totalBytes > 0 && mem.utilizationPercent >= 88;
  const isHighCommit = commit && commit.availability === 'available' && commit.commitUtilizationPercent >= 88;

  if (isHighRam || isHighCommit) {
    const ramPct = mem ? `${mem.utilizationPercent.toFixed(1)}%` : 'N/D';
    const hasCommit = Boolean(commit && commit.availability === 'available');
    recommendations.push(
      buildLocalizedRecommendation(
        locale,
        {
          id: 'opt-ram-pressure-triage',
          category: 'performance',
          risk: 'NONE',
          confidence: 'HIGH',
          actionAvailability: 'READ_ONLY',
          rollbackAvailability: 'NOT_APPLICABLE',
          actionId: 'open-taskmgr-memory',
        },
        {
          title: { key: 'opt_ram_triage_title' },
          reason: {
            key: isHighCommit ? 'opt_ram_triage_reason_commit' : 'opt_ram_triage_reason_ram',
          },
          evidence: hasCommit && commit
            ? {
                key: 'opt_ram_triage_evidence_commit',
                params: {
                  ramPct,
                  commitPct: commit.commitUtilizationPercent.toFixed(1),
                  commitTotalGb: (commit.commitTotalBytes / (1024 * 1024 * 1024)).toFixed(1),
                  commitLimitGb: (commit.commitLimitBytes / (1024 * 1024 * 1024)).toFixed(1),
                },
              }
            : { key: 'opt_ram_triage_evidence', params: { ramPct } },
          expectedBenefit: { key: 'opt_ram_triage_benefit' },
          actionDescription: { key: 'opt_ram_triage_action' },
          verificationMethod: { key: 'opt_ram_triage_verify' },
        }
      )
    );
  }

  const deviceProblems = (facts.diagnostics?.deviceProblems?.devicesWithProblems || []).filter(
    (d) => d.severity === 'critical' || d.severity === 'warning'
  );

  if (deviceProblems.length > 0) {
    const firstDev = deviceProblems[0];
    const devName = firstDev.friendlyName || firstDev.deviceId;
    recommendations.push(
      buildLocalizedRecommendation(
        locale,
        {
          id: 'opt-device-fault-inspection',
          category: 'system',
          risk: 'NONE',
          confidence: 'HIGH',
          actionAvailability: 'ASSISTED',
          rollbackAvailability: 'NOT_APPLICABLE',
          actionId: 'inspect-device-fault',
          parameters: { deviceId: firstDev.deviceId },
        },
        {
          title: { key: 'opt_dev_fault_title', params: { device: devName } },
          reason: {
            key: 'opt_dev_fault_reason',
            params: { problemLabel: firstDev.problemLabel },
          },
          evidence: { raw: `${firstDev.problemLabel}: ${firstDev.problemDescription}` },
          expectedBenefit: { key: 'opt_dev_fault_benefit' },
          actionDescription: { key: 'opt_dev_fault_action' },
          verificationMethod: { key: 'opt_dev_fault_verify' },
        }
      )
    );
  }

  if (facts.wingetUpdates && facts.wingetUpdates.length > 0) {
    const count = facts.wingetUpdates.length;
    const names = facts.wingetUpdates.slice(0, 2).map((u) => u.name).join(', ');
    recommendations.push(
      buildLocalizedRecommendation(
        locale,
        {
          id: 'opt-winget-updates',
          category: 'system',
          risk: 'LOW',
          confidence: 'HIGH',
          actionAvailability: 'ASSISTED',
          rollbackAvailability: 'NOT_APPLICABLE',
          actionId: 'view-winget-updates',
        },
        {
          title: { key: 'opt_winget_title', params: { count } },
          reason: { key: 'opt_winget_reason' },
          evidence:
            count > 2
              ? {
                  key: 'opt_winget_evidence_extra',
                  params: { count, names, extra: count - 2 },
                }
              : { key: 'opt_winget_evidence', params: { count, names } },
          expectedBenefit: { key: 'opt_winget_benefit' },
          actionDescription: { key: 'opt_winget_action' },
          verificationMethod: { key: 'opt_winget_verify' },
        }
      )
    );
  }
}

// ---------------------------------------------------------------------------
// 4. THERMAL & PHYSICAL MAINTENANCE RECOMMENDATIONS
// ---------------------------------------------------------------------------

function evaluateThermalAndMaintenanceRecommendations(
  facts: SystemFactsInput,
  health: SystemHealthReport,
  recommendations: OptimizationRecommendation[],
  _refDate: string,
  locale: SupportedLocale
): void {
  const baselineFinding = health.findings.find((f) => f.id.startsWith('gpu-baseline-divergence'));
  if (baselineFinding) {
    recommendations.push(
      buildLocalizedRecommendation(
        locale,
        {
          id: 'opt-cooling-baseline-divergence',
          category: 'thermal',
          risk: 'NONE',
          confidence: 'HIGH',
          actionAvailability: 'MANUAL',
          rollbackAvailability: 'NOT_APPLICABLE',
          actionId: 'clean-filters',
        },
        {
          title: { key: 'opt_gpu_baseline_title' },
          reason: { key: 'opt_gpu_baseline_reason' },
          evidence: {
            raw: baselineFinding.evidence,
            descriptor: baselineFinding.descriptors?.evidence,
          },
          expectedBenefit: { key: 'opt_gpu_baseline_benefit' },
          actionDescription: { key: 'opt_gpu_baseline_action' },
          verificationMethod: { key: 'opt_gpu_baseline_verify' },
        }
      )
    );
  }

  const dailyCpuProfile = (facts.tuningProfiles || []).find(
    (p) => p.category === 'cpu' && p.stability === 'daily' && p.temperatures?.load !== undefined
  );
  const baselineCpuLoadTemp = dailyCpuProfile?.temperatures?.load;
  const cpu = facts.monitoring?.cpu;

  if (
    dailyCpuProfile &&
    baselineCpuLoadTemp !== undefined &&
    cpu &&
    isMetricAvailable(cpu.packageTemperatureCelsius) &&
    isMetricAvailable(cpu.utilizationPercent) &&
    cpu.utilizationPercent.value >= 75
  ) {
    const cpuTemp = cpu.packageTemperatureCelsius.value;
    const delta = cpuTemp - baselineCpuLoadTemp;
    if (delta >= 10) {
      recommendations.push(
        buildLocalizedRecommendation(
          locale,
          {
            id: 'opt-cpu-baseline-divergence',
            category: 'thermal',
            risk: 'NONE',
            confidence: 'HIGH',
            actionAvailability: 'MANUAL',
            rollbackAvailability: 'NOT_APPLICABLE',
            actionId: 'inspect-cpu-cooling',
            parameters: { currentTemp: cpuTemp, baselineTemp: baselineCpuLoadTemp, delta },
          },
          {
            title: { key: 'opt_cpu_baseline_title' },
            reason: { key: 'opt_cpu_baseline_reason' },
            evidence: {
              key: 'opt_cpu_baseline_evidence',
              params: {
                load: cpu.utilizationPercent.value,
                currentTemp: cpuTemp,
                delta: delta.toFixed(0),
                baselineTemp: baselineCpuLoadTemp,
                profileName: dailyCpuProfile.name,
              },
            },
            expectedBenefit: { key: 'opt_cpu_baseline_benefit' },
            actionDescription: { key: 'opt_cpu_baseline_action' },
            verificationMethod: { key: 'opt_cpu_baseline_verify' },
          }
        )
      );
    }
  }

  const pasteFinding = health.findings.find((f) => f.id === 'maint-thermal-paste-overdue');
  if (pasteFinding) {
    recommendations.push(
      buildLocalizedRecommendation(
        locale,
        {
          id: 'opt-replace-thermal-paste',
          category: 'maintenance',
          risk: 'LOW',
          confidence: 'HIGH',
          actionAvailability: 'MANUAL',
          rollbackAvailability: 'NOT_APPLICABLE',
          actionId: 'apply-thermal-paste',
        },
        {
          title: { key: 'opt_paste_title' },
          reason: { key: 'opt_paste_reason' },
          evidence: {
            raw: pasteFinding.evidence,
            descriptor: pasteFinding.descriptors?.evidence,
          },
          expectedBenefit: { key: 'opt_paste_benefit' },
          actionDescription: { key: 'opt_paste_action' },
          verificationMethod: { key: 'opt_paste_verify' },
        }
      )
    );
  }

  const filterFinding = health.findings.find((f) => f.id === 'maint-filters-due');
  if (filterFinding) {
    recommendations.push(
      buildLocalizedRecommendation(
        locale,
        {
          id: 'opt-clean-dust-filters',
          category: 'maintenance',
          risk: 'NONE',
          confidence: 'HIGH',
          actionAvailability: 'MANUAL',
          rollbackAvailability: 'NOT_APPLICABLE',
          actionId: 'clean-filters',
        },
        {
          title: { key: 'opt_filters_title' },
          reason: { key: 'opt_filters_reason' },
          evidence: {
            raw: filterFinding.evidence,
            descriptor: filterFinding.descriptors?.evidence,
          },
          expectedBenefit: { key: 'opt_filters_benefit' },
          actionDescription: { key: 'opt_filters_action' },
          verificationMethod: { key: 'opt_filters_verify' },
        }
      )
    );
  }

  const gpus = facts.monitoring?.gpus || [];
  const primaryGpu = gpus.find((g) => g.isDiscrete) || gpus[0];
  if (
    primaryGpu &&
    primaryGpu.isDiscrete &&
    isMetricAvailable(primaryGpu.coreTemperatureCelsius) &&
    isMetricAvailable(primaryGpu.utilizationPercent) &&
    primaryGpu.utilizationPercent.value <= 10 &&
    primaryGpu.coreTemperatureCelsius.value >= 58
  ) {
    const idleTemp = primaryGpu.coreTemperatureCelsius.value;
    const idleLoad = primaryGpu.utilizationPercent.value;
    recommendations.push(
      buildLocalizedRecommendation(
        locale,
        {
          id: 'opt-gpu-idle-thermals',
          category: 'thermal',
          risk: 'NONE',
          confidence: 'MEDIUM',
          actionAvailability: 'MANUAL',
          rollbackAvailability: 'NOT_APPLICABLE',
          actionId: 'inspect-gpu-idle',
        },
        {
          title: { key: 'opt_gpu_idle_title', params: { gpu: primaryGpu.name } },
          reason: { key: 'opt_gpu_idle_reason' },
          evidence: {
            key: 'opt_gpu_idle_evidence',
            params: { load: idleLoad, temp: idleTemp },
          },
          expectedBenefit: { key: 'opt_gpu_idle_benefit' },
          actionDescription: { key: 'opt_gpu_idle_action' },
          verificationMethod: { key: 'opt_gpu_idle_verify' },
        }
      )
    );
  }
}

// ---------------------------------------------------------------------------
// 5. SORTING & RANKING DETERMINISTICO
// ---------------------------------------------------------------------------

function sortRecommendationsByPriority(recs: OptimizationRecommendation[]): void {
  // Punteggio di priorità per ordinamento deterministico:
  // 1. Correzioni integrità file di sistema Windows (SFC)
  // 2. Ripristino servizi critici OS e backup preventivo dischi a rischio (EventLog, Winmgmt, Backup Disk)
  // 3. Azioni critiche su volumi saturi e corruzioni file system (Cleanmgr C:, CHKDSK)
  // 4. Anomalie termiche rispetto a baseline validata (GPU/CPU baseline divergence)
  // 5. Pressione memoria RAM e Cestino saturo (RAM triage, Recycle Bin)
  // 6. Misure preventive e manutenzione sistema (Restore Point, VSS, CPU Tuning Review, GPU Driver Recovery, Windows Update)
  // 7. Manutenzioni storage e componenti Windows (TRIM, WinSxS)
  // 8. Manutenzioni fisiche e aggiornamenti (Pasta termica, Shader cache, WinGet, filtri)
  // 9. Ottimizzazioni prestazionali e firmware (Ultimate Performance, Idle thermals, Secure Boot)
  const priorityWeight: Record<string, number> = {
    'opt-sfc-repair': 100,
    'opt-device-fault-inspection': 98,
    'opt-service-restore-eventlog': 96,
    'opt-service-restore-winmgmt': 95,
    'opt-cleanmgr-c': 90,
    'opt-cooling-baseline-divergence': 85,
    'opt-cpu-baseline-divergence': 84,
    'opt-ram-pressure-triage': 82,
    'opt-empty-recycle-bin': 81,
    'opt-create-restore-point': 80,
    'opt-service-restore-vss': 79,
    'opt-cpu-tuning-review': 78,
    'opt-gpu-driver-recovery': 77,
    'opt-service-restore-wuauserv': 76,
    'opt-finalize-windows-update': 74,
    'opt-clean-component-store': 72,
    'opt-replace-thermal-paste': 70,
    'opt-network-verify-ethernet-cable': 68,
    'opt-clean-shader-cache': 65,
    'opt-network-optimize-wifi-reception': 64,
    'opt-winget-updates': 62,
    'opt-review-startup-apps': 61,
    'opt-clean-dust-filters': 60,
    'opt-gpu-idle-thermals': 58,
    'opt-audio-format-review': 56,
    'opt-ultimate-performance': 55,
    'opt-enable-secure-boot': 50,
  };

  const getWeight = (rec: OptimizationRecommendation): number => {
    const id = rec.id;
    if (priorityWeight[id] !== undefined) {
      if (
        id === 'opt-clean-shader-cache' &&
        (rec.descriptors?.reason?.key === 'opt_shader_tdr_reason' ||
          rec.reason.includes('4101') ||
          rec.reason.includes('timeout'))
      ) {
        return 75;
      }
      return priorityWeight[id];
    }
    if (id.startsWith('opt-backup-disk-')) return 94;
    if (id.startsWith('opt-chkdsk-scan')) return 88;
    if (id.startsWith('opt-trim-')) return 75;
    if (id.startsWith('opt-service-restore-')) return 76;
    if (id.startsWith('opt-display-refresh-rate-')) return 57;
    return rec.risk === 'NONE' ? 40 : 30;
  };

  recs.sort((a, b) => {
    const weightA = getWeight(a);
    const weightB = getWeight(b);
    if (weightB !== weightA) {
      return weightB - weightA;
    }
    return a.id.localeCompare(b.id);
  });
}

function buildOptimizationReport(
  actionableRecommendations: OptimizationRecommendation[],
  resolvedOrCooldownRecommendations: OptimizationRecommendation[] = [],
  byEligibility: Record<RecommendationEligibilityStatus, number> = {
    ELIGIBLE: actionableRecommendations.length,
    COOLDOWN: 0,
    ALREADY_RESOLVED: 0,
    PENDING_VERIFICATION: 0,
    RECURRING_ACTIVE: 0,
    NOT_ELIGIBLE: 0,
  },
  evaluatedAt: string = new Date().toISOString()
): OptimizationReport {
  const byCategory: Record<OptimizationCategory, number> = {
    storage: 0,
    maintenance: 0,
    system: 0,
    performance: 0,
    security: 0,
    thermal: 0,
  };

  const byRisk: Record<OptimizationRisk, number> = {
    NONE: 0,
    LOW: 0,
    MODERATE: 0,
    HIGH: 0,
  };

  for (const r of actionableRecommendations) {
    byCategory[r.category] = (byCategory[r.category] || 0) + 1;
    byRisk[r.risk] = (byRisk[r.risk] || 0) + 1;
  }

  return {
    evaluatedAt,
    recommendations: actionableRecommendations,
    resolvedOrCooldownRecommendations,
    totalCount: actionableRecommendations.length,
    byCategory,
    byRisk,
    byEligibility,
  };
}


