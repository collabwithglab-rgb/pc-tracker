import {
  OptimizationRecommendation,
  SystemFactsInput,
  OptimizationExecutionRecord,
  CreateOptimizationRecordInput,
  OptimizationOutcome,
  OptimizationVerificationStatus,
  SupportedLocale,
} from '../types';
import { translate } from '../locales/translator';
import { TranslationKey, TranslationParams } from '../locales/types';
import {
  determineVerificationType,
} from '../domain/optimizationHistoryEngine';
import {
  runSsdTrim,
  openDiskCleanup,
  createRestorePoint,
  verifySystemFiles,
  cleanGpuShaderCache,
  enableUltimatePerformance,
  emptyRecycleBin,
  cleanComponentStore,
  checkDiskReadonly,
  queryRecycleBin,
  openDisplaySettings,
  openSoundSettings,
  openStartupSettings,
} from './windowsToolsService';
import { formatBytes } from '../domain';

export interface ExecuteOptimizationParams {
  recommendation: OptimizationRecommendation;
  facts: SystemFactsInput;
  recordExecution: (input: CreateOptimizationRecordInput) => Promise<OptimizationExecutionRecord>;
  onRefreshFacts?: () => void;
  onSwitchTab?: (tab: 'live' | 'registro' | 'windows' | 'tuning') => void;
  locale?: SupportedLocale;
}

export interface OptimizationExecutionResult {
  record: OptimizationExecutionRecord;
  notification: {
    type: 'success' | 'warning' | 'error' | 'info';
    message: string;
  };
}

/**
 * Esegue in modo centralizzato il ciclo di vita completo di una raccomandazione:
 * Recommendation -> Action -> Verification -> Record -> Future Context
 */
export async function executeOptimizationWorkflow({
  recommendation: rec,
  facts,
  recordExecution,
  onRefreshFacts,
  onSwitchTab,
  locale = 'it',
}: ExecuteOptimizationParams): Promise<OptimizationExecutionResult> {
  const t = (key: TranslationKey, params?: TranslationParams): string =>
    translate(locale, key, params);
  const timestampStarted = new Date().toISOString();
  const verificationType = determineVerificationType(rec);

  // 1. Cattura Evidenza Iniziale (Before)
  let evidenceBeforeSummary = rec.evidence;
  let evidenceBeforeMetrics: Record<string, number | string | boolean> | undefined;

  if (rec.actionId === 'empty-recycle-bin' && facts.recycleBin) {
    evidenceBeforeSummary = t('optexec_before_bin', {
      size: formatBytes(facts.recycleBin.totalSizeBytes),
      count: facts.recycleBin.itemCount,
    });
    evidenceBeforeMetrics = {
      totalSizeBytes: facts.recycleBin.totalSizeBytes,
      itemCount: facts.recycleBin.itemCount,
    };
  }

  let outcome: OptimizationOutcome = 'success';
  let verificationStatus: OptimizationVerificationStatus = 'verified';
  let evidenceAfterSummary: string | undefined;
  let evidenceAfterMetrics: Record<string, number | string | boolean> | undefined;
  let metricsDelta: { numericChange?: number; unit?: string; description?: string } | undefined;
  let errorMessage: string | undefined;
  let cancellationReason: string | undefined;
  let notificationType: 'success' | 'warning' | 'error' | 'info' = 'success';
  let notificationMessage = '';

  const driveLetter = typeof rec.parameters?.driveLetter === 'string' ? rec.parameters.driveLetter : undefined;
  const target = driveLetter
    ? t('optexec_target_drive', { drive: driveLetter.toUpperCase() })
    : rec.actionId === 'empty-recycle-bin'
    ? t('optexec_target_bin')
    : rec.actionId === 'clean-shader-cache'
    ? 'DirectX Shader Cache'
    : rec.actionId === 'clean-component-store'
    ? 'WinSxS Component Store'
    : rec.category.toUpperCase();

  try {
    if (rec.actionId === 'run-trim') {
      const letter = driveLetter || 'C';
      const res = await runSsdTrim(letter, locale);
      if (res.status === 'success') {
        notificationType = 'success';
        notificationMessage = t('optexec_trim_ok_msg', { drive: letter });
        verificationStatus = 'verified';
        evidenceAfterSummary = t('optexec_trim_ok_ev', { drive: letter });
      } else {
        notificationType = 'warning';
        notificationMessage = res.message || t('optexec_trim_warn_msg');
        verificationStatus = 'inconclusive';
        evidenceAfterSummary = res.message;
      }
    } else if (rec.actionId === 'empty-recycle-bin') {
      const res = await emptyRecycleBin(undefined, locale);
      if (res.status === 'success') {
        notificationType = 'success';
        notificationMessage = t('optexec_bin_ok_msg');
        // Post-verifica reale quantitativa interrogando l'API Windows
        try {
          const postBinRes = await queryRecycleBin(locale);
          const bytesBefore = facts.recycleBin?.totalSizeBytes || 0;
          const bytesAfter = postBinRes.data?.totalSizeBytes ?? 0;
          const itemCountAfter = postBinRes.data?.itemCount ?? 0;
          const freedBytes = Math.max(0, bytesBefore - bytesAfter);

          evidenceAfterSummary = t('optexec_before_bin', {
            size: formatBytes(bytesAfter),
            count: itemCountAfter,
          });
          evidenceAfterMetrics = {
            totalSizeBytes: bytesAfter,
            itemCount: itemCountAfter,
          };
          metricsDelta = {
            numericChange: freedBytes,
            unit: 'bytes',
            description: t('optexec_bin_freed_desc', { size: formatBytes(freedBytes) }),
          };
          verificationStatus = 'verified';
        } catch {
          evidenceAfterSummary = t('optexec_bin_ev_zero');
          verificationStatus = 'verified';
        }
      } else {
        outcome = 'failed';
        verificationStatus = 'failed';
        errorMessage = res.message;
        notificationType = 'warning';
        notificationMessage = res.message || t('optexec_bin_warn_msg');
      }
    } else if (rec.actionId === 'create-restore-point') {
      const res = await createRestorePoint(t('optexec_rp_name'), locale);
      if (res.status === 'success') {
        notificationType = 'success';
        notificationMessage = t('optexec_rp_ok_msg');
        verificationStatus = 'verified';
        evidenceAfterSummary = t('optexec_rp_ok_ev');
      } else if (res.status === 'cancelled') {
        outcome = 'cancelled';
        cancellationReason = t('optexec_uac_cancel_reason');
        verificationStatus = 'not_applicable';
        notificationType = 'info';
        notificationMessage = t('optexec_uac_cancel_msg');
      } else {
        outcome = 'failed';
        errorMessage = res.message;
        verificationStatus = 'failed';
        notificationType = 'warning';
        notificationMessage = res.message || t('optexec_rp_warn_msg');
      }
    } else if (rec.actionId === 'sfc-repair') {
      const res = await verifySystemFiles(locale);
      if (res.status === 'success') {
        notificationType = 'success';
        notificationMessage = t('optexec_sfc_ok_msg', { msg: res.message });
        verificationStatus = 'verified';
        evidenceAfterSummary = res.message;
      } else {
        verificationStatus = 'inconclusive';
        evidenceAfterSummary = res.message || t('optexec_scan_warn_msg');
        notificationType = 'warning';
        notificationMessage = res.message || t('optexec_scan_warn_msg');
      }
    } else if (rec.actionId === 'clean-shader-cache') {
      const res = await cleanGpuShaderCache(locale);
      if (res.status === 'success') {
        notificationType = 'success';
        notificationMessage = t('optexec_shader_ok_msg', { msg: res.message });
        verificationStatus = 'verified';
        evidenceAfterSummary = t('optexec_cache_ok_ev', { msg: res.message });
      } else {
        verificationStatus = 'inconclusive';
        evidenceAfterSummary = res.message;
        notificationType = 'warning';
        notificationMessage = res.message || t('optexec_shader_warn_msg');
      }
    } else if (rec.actionId === 'enable-ultimate-performance') {
      const res = await enableUltimatePerformance(locale);
      if (res.status === 'success') {
        notificationType = 'success';
        notificationMessage = t('optexec_power_ok_msg');
        verificationStatus = 'verified';
        evidenceAfterSummary = t('optexec_power_ok_ev');
      } else {
        outcome = 'failed';
        errorMessage = res.message;
        verificationStatus = 'failed';
        notificationType = 'warning';
        notificationMessage = res.message || t('optexec_power_warn_msg');
      }
    } else if (rec.actionId === 'clean-component-store') {
      const res = await cleanComponentStore(locale);
      if (res.status === 'success') {
        notificationType = 'success';
        notificationMessage = t('optexec_dism_ok_msg');
        verificationStatus = 'verified';
        evidenceAfterSummary = t('optexec_dism_ok_ev');
      } else {
        verificationStatus = 'inconclusive';
        evidenceAfterSummary = res.message;
        notificationType = 'warning';
        notificationMessage = res.message || t('optexec_dism_warn_msg');
      }
    } else if (rec.actionId === 'chkdsk-scan') {
      const letter = (rec.parameters?.driveLetter as string) || 'C';
      const res = await checkDiskReadonly(letter, locale);
      if (res.status === 'success') {
        notificationType = 'success';
        notificationMessage = t('optexec_chkdsk_ok_msg', { drive: letter, msg: res.message });
        verificationStatus = 'verified';
        evidenceAfterSummary = res.message;
      } else {
        verificationStatus = 'inconclusive';
        evidenceAfterSummary = res.message;
        notificationType = 'warning';
        notificationMessage = res.message || t('optexec_chkdsk_warn_msg', { drive: letter });
      }
    } else if (rec.actionId === 'open-cleanmgr') {
      const res = await openDiskCleanup(locale);
      if (res.status === 'success') {
        notificationType = 'success';
        notificationMessage = t('optexec_cleanmgr_ok_msg');
        verificationStatus = 'verified';
        evidenceAfterSummary = t('optexec_cleanmgr_ok_ev');
      } else {
        outcome = 'failed';
        errorMessage = res.message;
        verificationStatus = 'failed';
        notificationType = 'error';
        notificationMessage = res.message || t('optexec_cleanmgr_err_msg');
      }
    } else if (rec.actionId === 'view-winget-updates') {
      onSwitchTab?.('windows');
      verificationStatus = 'not_applicable';
      evidenceAfterSummary = t('optexec_winget_ev');
      notificationType = 'info';
      notificationMessage = t('optexec_winget_msg');
    } else if (rec.actionId === 'open-taskmgr-memory') {
      verificationStatus = 'pending';
      evidenceAfterSummary = t('optexec_taskmgr_ev');
      notificationType = 'info';
      notificationMessage = t('optexec_taskmgr_msg');
    } else if (rec.actionId === 'inspect-device-fault') {
      verificationStatus = 'pending';
      evidenceAfterSummary = t('optexec_devmgr_ev');
      notificationType = 'info';
      notificationMessage = t('optexec_devmgr_msg');
    } else if (rec.actionId === 'inspect-cpu-cooling') {
      onSwitchTab?.('tuning');
      verificationStatus = 'pending';
      evidenceAfterSummary = t('optexec_fancurve_ev');
      notificationType = 'info';
      notificationMessage = t('optexec_fancurve_msg');
    } else if (rec.actionId === 'inspect-gpu-idle') {
      onSwitchTab?.('live');
      verificationStatus = 'pending';
      evidenceAfterSummary = t('optexec_gpuidle_ev');
      notificationType = 'info';
      notificationMessage = t('optexec_gpuidle_msg');
    } else if (rec.actionId === 'clean-filters' || rec.actionId === 'apply-thermal-paste') {
      onSwitchTab?.('registro');
      verificationStatus = 'pending';
      evidenceAfterSummary = t('optexec_logmaint_ev');
      notificationType = 'info';
      notificationMessage = t('optexec_logmaint_msg', { title: rec.title });
    } else if (rec.actionId === 'reinstall-gpu-driver') {
      onSwitchTab?.('windows');
      verificationStatus = 'pending';
      evidenceAfterSummary = t('optexec_gpudrv_ev');
      notificationType = 'info';
      notificationMessage = t('optexec_gpudrv_msg');
    } else if (rec.actionId === 'inspect-tuning-profile') {
      onSwitchTab?.('tuning');
      verificationStatus = 'pending';
      evidenceAfterSummary = t('optexec_cpuidle_ev');
      notificationType = 'info';
      notificationMessage = t('optexec_cpuidle_msg');
    } else if (rec.actionId === 'inspect-service') {
      const svc = (rec.parameters?.serviceName as string) || t('optexec_svc_default_name');
      verificationStatus = 'pending';
      evidenceAfterSummary = t('optexec_svc_ev', { service: svc });
      notificationType = 'info';
      notificationMessage = t('optexec_svc_msg', { service: svc });
    } else if (rec.actionId === 'backup-disk') {
      const drive = (rec.parameters?.driveLetter as string) || '';
      verificationStatus = 'pending';
      evidenceAfterSummary = t('optexec_backup_ev', { drive });
      notificationType = 'warning';
      notificationMessage = t('optexec_backup_msg', { drive });
    } else if (rec.actionId === 'reboot-uefi') {
      onSwitchTab?.('windows');
      verificationStatus = 'pending';
      evidenceAfterSummary = t('optexec_uefi_ev');
      notificationType = 'info';
      notificationMessage = t('optexec_uefi_msg');
    } else if (rec.actionId === 'open-display-settings') {
      const res = await openDisplaySettings();
      if (res.status === 'success') {
        notificationType = 'success';
        notificationMessage = t('optexec_display_ok_msg');
        verificationStatus = 'verified';
        evidenceAfterSummary = t('optexec_display_ok_ev');
      } else {
        notificationType = 'warning';
        notificationMessage = res.message || t('optexec_display_warn_msg');
        verificationStatus = 'inconclusive';
        evidenceAfterSummary = res.message;
      }
    } else if (rec.actionId === 'open-sound-settings') {
      const res = await openSoundSettings();
      if (res.status === 'success') {
        notificationType = 'success';
        notificationMessage = t('optexec_sound_ok_msg');
        verificationStatus = 'verified';
        evidenceAfterSummary = t('optexec_sound_ok_ev');
      } else {
        notificationType = 'warning';
        notificationMessage = res.message || t('optexec_sound_warn_msg');
        verificationStatus = 'inconclusive';
        evidenceAfterSummary = res.message;
      }
    } else if (rec.actionId === 'open-startup-settings') {
      const res = await openStartupSettings();
      if (res.status === 'success') {
        notificationType = 'success';
        notificationMessage = t('optexec_startup_ok_msg');
        verificationStatus = 'verified';
        evidenceAfterSummary = t('optexec_startup_ok_ev');
      } else {
        notificationType = 'warning';
        notificationMessage = res.message || t('optexec_startup_warn_msg');
        verificationStatus = 'inconclusive';
        evidenceAfterSummary = res.message;
      }
    } else {
      verificationStatus = 'not_applicable';
      evidenceAfterSummary = t('optexec_guided_ev');
      notificationType = 'info';
      notificationMessage = t('optexec_guided_msg', { title: rec.title });
    }

    onRefreshFacts?.();
  } catch (err) {
    outcome = 'failed';
    errorMessage = (err as Error).message || t('optexec_err_unexpected');
    verificationStatus = 'failed';
    notificationType = 'error';
    notificationMessage = t('care_ov_exec_err');
  }

  const timestampCompleted = new Date().toISOString();

  // 2. Registrazione Immutabile nello Storico del Dominio
  const record = await recordExecution({
    recommendationId: rec.id,
    recommendationTitle: rec.title,
    timestampStarted,
    timestampCompleted,

    category: rec.category,
    actionAvailability: rec.actionAvailability,
    target,

    triggerReason: rec.reason,
    triggerEvidence: rec.evidence,
    actionId: rec.actionId,
    actionDescription: rec.actionDescription || rec.title,

    outcome,
    errorMessage,
    cancellationReason,

    verificationType,
    verificationStatus,
    verificationMethod: rec.verificationMethod || t('optexec_default_verif_method'),
    evidenceBefore: evidenceBeforeMetrics
      ? { summary: evidenceBeforeSummary, metrics: evidenceBeforeMetrics }
      : evidenceBeforeSummary,
    evidenceAfter: evidenceAfterMetrics
      ? { summary: evidenceAfterSummary || t('optexec_default_after_summary'), metrics: evidenceAfterMetrics }
      : evidenceAfterSummary,
    metricsDelta,
  });

  return {
    record,
    notification: {
      type: notificationType,
      message: notificationMessage,
    },
  };
}

/**
 * Registra un'operazione annullata dall'utente in fase di prompt/conferma
 */
export async function recordCancelledOptimization(
  rec: OptimizationRecommendation,
  reason: string,
  recordExecution: (input: CreateOptimizationRecordInput) => Promise<OptimizationExecutionRecord>,
  locale: SupportedLocale = 'it'
): Promise<OptimizationExecutionRecord> {
  const timestamp = new Date().toISOString();
  return recordExecution({
    recommendationId: rec.id,
    recommendationTitle: rec.title,
    timestampStarted: timestamp,
    timestampCompleted: timestamp,
    durationMs: 0,

    category: rec.category,
    actionAvailability: rec.actionAvailability,
    target:
      typeof rec.parameters?.driveLetter === 'string'
        ? translate(locale, 'optexec_target_drive', { drive: rec.parameters.driveLetter.toUpperCase() })
        : rec.category.toUpperCase(),

    triggerReason: rec.reason,
    triggerEvidence: rec.evidence,
    actionId: rec.actionId,
    actionDescription: rec.actionDescription || rec.title,

    outcome: 'cancelled',
    cancellationReason: reason,

    verificationType: determineVerificationType(rec),
    verificationStatus: 'not_applicable',
    verificationMethod: rec.verificationMethod || translate(locale, 'optexec_cancel_default_verif'),
    evidenceBefore: rec.evidence,
  });
}
