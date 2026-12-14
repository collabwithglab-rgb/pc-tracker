import { ScanNowResult } from '../types/windowsTools';
import { SupportedLocale } from '../types';
import { translate } from '../locales/translator';
import { getBcp47 } from '../locales/registry';

/**
 * Converte byte in formato leggibile standard (B, KB, MB, GB, TB) con precisione a 1 decimale.
 */
export function formatBytes(bytes: number): string {
  if (bytes <= 0 || isNaN(bytes)) return '0 B';
  const k = 1024;
  const sizes = ['B', 'KB', 'MB', 'GB', 'TB', 'PB'];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  const val = bytes / Math.pow(k, i);
  const formatted = val % 1 === 0 ? val.toFixed(0) : val.toFixed(1);
  return `${formatted} ${sizes[i]}`;
}

/**
 * Calcola la percentuale di spazio occupato di un'unità disco (da 0 a 100%).
 */
export function computeDriveUsagePercentage(freeBytes: number, totalBytes: number): number {
  if (totalBytes <= 0 || isNaN(totalBytes) || isNaN(freeBytes)) return 0;
  const used = totalBytes - freeBytes;
  const pct = (used / totalBytes) * 100;
  return Math.min(100, Math.max(0, Math.round(pct)));
}

/**
 * Formatta la durata di esecuzione in secondi o millisecondi (es. "4,2 s" o "350 ms").
 */
export function formatDurationMs(ms: number, locale: SupportedLocale = 'it'): string {
  if (isNaN(ms) || ms < 0) return '0 ms';
  if (ms >= 1000) {
    const sec = ms / 1000;
    const formatted = new Intl.NumberFormat(getBcp47(locale), {
      minimumFractionDigits: 1,
      maximumFractionDigits: 1,
    }).format(sec);
    return `${formatted} s`;
  }
  return `${Math.round(ms)} ms`;
}

/**
 * Valuta obiettivamente lo stato dei controlli diagnostici non distruttivi e restituisce
 * le eventuali azioni consigliate all'utente (senza mai applicare nulla in automatico).
 */
export function evaluateScanNowRecommendations(
  scan: Partial<ScanNowResult>,
  locale: SupportedLocale = 'it'
): ScanNowResult['recommendedActions'] {
  const actions: ScanNowResult['recommendedActions'] = [];

  // 1. Controllo volumi SSD compatibili per TRIM
  if (scan.drives && scan.drives.length > 0) {
    const ssdDrives = scan.drives.filter((d) => d.isSSD && d.trimSupported);
    for (const d of ssdDrives) {
      actions.push({
        id: `trim-${d.driveLetter}`,
        title: translate(locale, 'wt_scan_trim_title', { drive: d.driveLetter }),
        description: translate(locale, 'wt_scan_trim_desc', { target: d.friendlyName || d.driveLetter }),
        actionType: 'trim',
        driveLetter: d.driveLetter,
      });
    }
  }

  // 2. Controllo Cestino di Windows
  if (scan.recycleBin && scan.recycleBin.totalSizeBytes > 1024 * 1024 * 50) {
    // Più di 50 MB nel cestino
    actions.push({
      id: 'clean-recycle-bin',
      title: translate(locale, 'wt_scan_bin_title'),
      description: translate(locale, 'wt_scan_bin_desc', {
        size: formatBytes(scan.recycleBin.totalSizeBytes),
        count: scan.recycleBin.itemCount,
      }),
      actionType: 'clean_recycle_bin',
    });
  }

  // 3. Pulizia Disco nativa Windows (se poco spazio sul disco di sistema C:)
  if (scan.drives) {
    const cDrive = scan.drives.find((d) => d.driveLetter.toUpperCase().startsWith('C'));
    if (cDrive && computeDriveUsagePercentage(cDrive.freeBytes, cDrive.totalBytes) > 85) {
      actions.push({
        id: 'open-cleanmgr',
        title: translate(locale, 'wt_scan_cleanmgr_title'),
        description: translate(locale, 'wt_scan_cleanmgr_desc'),
        actionType: 'open_cleanmgr',
        driveLetter: 'C:',
      });
    }
  }

  // 4. File di sistema Windows
  if (scan.systemFilesStatus === 'corrupted') {
    actions.push({
      id: 'sfc-repair-notice',
      title: translate(locale, 'wt_scan_sfc_title'),
      description: translate(locale, 'wt_scan_sfc_desc'),
      actionType: 'sfc_scan',
    });
  }

  return actions;
}

/**
 * Classifica lo stato di salute di un'unità fisica basandosi su parametri S.M.A.R.T. e contatori di affidabilità.
 */
export function classifyDiskHealth(
  smart: import('../types/windowsTools').DiskSmartHealth,
  locale: SupportedLocale = 'it'
): {
  status: 'healthy' | 'warning' | 'critical';
  label: string;
  badgeClass: string;
} {
  const isHealthyStr = (smart.healthStatus || '').toLowerCase().includes('healthy');
  const hasErrors = smart.readErrorsTotal > 0 || smart.writeErrorsTotal > 0;
  const isOverheating = smart.temperatureCelsius !== undefined && smart.temperatureCelsius >= 70;
  const isHighWear = smart.wearPercentage !== undefined && smart.wearPercentage >= 80;
  const isCriticalWear = smart.wearPercentage !== undefined && smart.wearPercentage >= 95;

  if (!isHealthyStr || isCriticalWear) {
    return {
      status: 'critical',
      label: translate(locale, 'wt_disk_critical'),
      badgeClass: 'badge-ruby',
    };
  }

  if (hasErrors || isOverheating || isHighWear) {
    return {
      status: 'warning',
      label: translate(locale, 'wt_disk_warning'),
      badgeClass: 'badge-amber',
    };
  }

  return {
    status: 'healthy',
    label: translate(locale, 'wt_disk_healthy'),
    badgeClass: 'badge-emerald',
  };
}

/**
 * Formatta la temperatura in gradi Celsius o restituisce 'N/D' localizzato.
 */
export function formatTemperatureCelsius(temp?: number, locale: SupportedLocale = 'it'): string {
  if (temp === undefined || isNaN(temp)) return translate(locale, 'common_na');
  return `${Math.round(temp)}°C`;
}

/**
 * Formatta la percentuale di usura (Wear) riportata dal controller SSD.
 */
export function formatWearPercentage(wear?: number, locale: SupportedLocale = 'it'): string {
  if (wear === undefined || isNaN(wear)) return translate(locale, 'common_na');
  const remaining = Math.max(0, 100 - wear);
  return translate(locale, 'wt_smart_wear_fmt', { wear, remaining });
}

/**
 * Valuta l'audit di sicurezza e kernel restituendo un punteggio e le eventuali raccomandazioni.
 */
export function evaluateSecurityAuditStatus(
  audit: import('../types/windowsTools').SecurityAuditData,
  locale: SupportedLocale = 'it'
): {
  isOptimal: boolean;
  score: number;
  maxScore: number;
  recommendations: string[];
} {
  let score = 0;
  const maxScore = 5;
  const recommendations: string[] = [];

  if (audit.secureBootEnabled) {
    score += 1;
  } else {
    recommendations.push(translate(locale, 'wt_sec_rec_secureboot'));
  }

  if (audit.tpmPresent && audit.tpmReady) {
    score += 1;
  } else {
    recommendations.push(translate(locale, 'wt_sec_rec_tpm'));
  }

  if (audit.vbsRunning) {
    score += 1;
  } else {
    recommendations.push(translate(locale, 'wt_sec_rec_vbs'));
  }

  if (audit.hvciRunning) {
    score += 1;
  } else {
    recommendations.push(translate(locale, 'wt_sec_rec_hvci'));
  }

  if (audit.hostsFileClean) {
    score += 1;
  } else {
    recommendations.push(translate(locale, 'wt_sec_rec_hosts', { count: audit.hostsCustomEntriesCount }));
  }

  return {
    isOptimal: score === maxScore,
    score,
    maxScore,
    recommendations,
  };
}
