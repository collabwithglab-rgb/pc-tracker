import {
  DeviceProblemSeverity,
  MemoryCommitSnapshot,
  CommitPressureAssessment,
  SupportedLocale,
} from '../types';
import { translate } from '../locales/translator';
import { TranslationKey } from '../locales/types';

interface ProblemCodeMetadata {
  prob: string;
  descKey: TranslationKey;
  severity: DeviceProblemSeverity;
}

const PROBLEM_CODE_MAP: Record<number, ProblemCodeMetadata> = {
  1: { prob: 'CM_PROB_NOT_CONFIGURED', descKey: 'diag_prob_1_desc', severity: 'attention' },
  3: { prob: 'CM_PROB_OUT_OF_DEF_PARAMS', descKey: 'diag_prob_3_desc', severity: 'attention' },
  10: { prob: 'CM_PROB_FAILED_START', descKey: 'diag_prob_10_desc', severity: 'warning' },
  12: { prob: 'CM_PROB_NORMAL_CONFLICT', descKey: 'diag_prob_12_desc', severity: 'warning' },
  14: { prob: 'CM_PROB_NEED_RESTART', descKey: 'diag_prob_14_desc', severity: 'attention' },
  18: { prob: 'CM_PROB_REINSTALL', descKey: 'diag_prob_18_desc', severity: 'warning' },
  19: { prob: 'CM_PROB_REGISTRY_ERROR', descKey: 'diag_prob_19_desc', severity: 'warning' },
  21: { prob: 'CM_PROB_WILL_BE_REMOVED', descKey: 'diag_prob_21_desc', severity: 'info' },
  22: { prob: 'CM_PROB_DISABLED', descKey: 'diag_prob_22_desc', severity: 'info' },
  24: { prob: 'CM_PROB_DEVLOADER_NOT_READY', descKey: 'diag_prob_24_desc', severity: 'warning' },
  28: { prob: 'CM_PROB_NOT_INITIALIZED', descKey: 'diag_prob_28_desc', severity: 'attention' },
  29: { prob: 'CM_PROB_FAILED_FILTER', descKey: 'diag_prob_29_desc', severity: 'warning' },
  31: { prob: 'CM_PROB_FAILED_ADD', descKey: 'diag_prob_31_desc', severity: 'warning' },
  32: { prob: 'CM_PROB_DISABLED_SERVICE', descKey: 'diag_prob_32_desc', severity: 'attention' },
  37: { prob: 'CM_PROB_FAILED_DRIVER_ENTRY', descKey: 'diag_prob_37_desc', severity: 'warning' },
  38: { prob: 'CM_PROB_DRIVER_FAILED_LOAD', descKey: 'diag_prob_38_desc', severity: 'warning' },
  39: { prob: 'CM_PROB_FAILED_DRIVER_LOAD', descKey: 'diag_prob_39_desc', severity: 'warning' },
  41: { prob: 'CM_PROB_DRIVER_LOAD_ERROR', descKey: 'diag_prob_41_desc', severity: 'warning' },
  43: { prob: 'CM_PROB_FAILED_POST', descKey: 'diag_prob_43_desc', severity: 'critical' },
  44: { prob: 'CM_PROB_RESOURCE_LACK', descKey: 'diag_prob_44_desc', severity: 'warning' },
  45: { prob: 'CM_PROB_HARDWARE_NOT_PRESENT', descKey: 'diag_prob_45_desc', severity: 'info' },
  47: { prob: 'CM_PROB_WAITING_ON_CHILDREN', descKey: 'diag_prob_47_desc', severity: 'info' },
  48: { prob: 'CM_PROB_CALL_TO_FAILURE', descKey: 'diag_prob_48_desc', severity: 'warning' },
  51: { prob: 'CM_PROB_DEPENDENT_FAILED', descKey: 'diag_prob_51_desc', severity: 'warning' },
  52: { prob: 'CM_PROB_CANNOT_VERIFY_SIGNATURE', descKey: 'diag_prob_52_desc', severity: 'warning' },
  54: { prob: 'CM_PROB_FAILED_INSTALL', descKey: 'diag_prob_54_desc', severity: 'attention' },
};

/**
 * Mappatura pura ufficiale dei Problem Code Windows (CM_PROB_*).
 * Rispetta la Rule A.2: codici tecnici ufficiali ed etichette trasparenti senza inventare cause.
 */
export function mapProblemCode(
  code: number,
  locale: SupportedLocale = 'it'
): {
  label: string;
  description: string;
  severity: DeviceProblemSeverity;
} {
  const entry = PROBLEM_CODE_MAP[code];
  if (entry) {
    return {
      label: translate(locale, 'diag_prob_code_label', { prob: entry.prob, code }),
      description: translate(locale, entry.descKey),
      severity: entry.severity,
    };
  }
  return {
    label: translate(locale, 'diag_prob_unknown_label', { code }),
    description: translate(locale, 'diag_prob_unknown_desc', { code }),
    severity: 'attention',
  };
}

/**
 * Valuta la pressione sulla memoria di commit consumando uno o più campioni temporali (Rule B.2, B.3).
 * Distingue picchi isolati da pressione prolungata senza urlare "OOM imminente".
 */
export function evaluateCommitPressure(
  snapshots: MemoryCommitSnapshot[],
  locale: SupportedLocale = 'it'
): CommitPressureAssessment {
  const valid = snapshots.filter(
    (s) => s.availability === 'available' && s.commitLimitBytes > 0
  );

  if (valid.length === 0) {
    return {
      level: 'NORMAL',
      averageCommitUtilization: 0,
      averagePhysicalUtilization: 0,
      sampleCount: 0,
      isSustained: false,
      details: translate(locale, 'diag_commit_no_samples'),
    };
  }

  const sumCommit = valid.reduce((acc, s) => acc + s.commitUtilizationPercent, 0);
  const sumPhys = valid.reduce((acc, s) => acc + s.physicalUtilizationPercent, 0);
  const avgCommit = Math.round((sumCommit / valid.length) * 10) / 10;
  const avgPhys = Math.round((sumPhys / valid.length) * 10) / 10;

  // Pressione sostenuta: almeno 2 campioni sopra l'88% di commit E oltre l'80% di RAM fisica
  const highSamples = valid.filter(
    (s) => s.commitUtilizationPercent >= 88 && s.physicalUtilizationPercent >= 80
  );

  if (valid.length >= 2 && highSamples.length === valid.length) {
    return {
      level: 'SUSTAINED_PRESSURE',
      averageCommitUtilization: avgCommit,
      averagePhysicalUtilization: avgPhys,
      sampleCount: valid.length,
      isSustained: true,
      details: translate(locale, 'diag_commit_sustained', {
        avgCommit,
        avgPhys,
        count: valid.length,
      }),
    };
  }

  if (avgCommit >= 85 || valid[valid.length - 1].commitUtilizationPercent >= 90) {
    return {
      level: 'ELEVATED',
      averageCommitUtilization: avgCommit,
      averagePhysicalUtilization: avgPhys,
      sampleCount: valid.length,
      isSustained: false,
      details: translate(locale, 'diag_commit_elevated', { avgCommit, avgPhys }),
    };
  }

  return {
    level: 'NORMAL',
    averageCommitUtilization: avgCommit,
    averagePhysicalUtilization: avgPhys,
    sampleCount: valid.length,
    isSustained: false,
    details: translate(locale, 'diag_commit_normal', { avgCommit, count: valid.length }),
  };
}
