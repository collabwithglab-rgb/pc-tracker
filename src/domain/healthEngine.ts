/**
 * Health Engine — Motore puro e deterministico di analisi salute del PC
 * (PC Care Center - Tranche 2)
 * 
 * Riceve fatti di sistema oggettivi (telemetria, S.M.A.R.T., volumi, sicurezza, manutenzione, tuning)
 * e produce un report trasparente HealthFinding[] con punteggio e categorizzazione per area.
 * 
 * Regola: Zero effetti collaterali, zero dipendenze UI, zero valori inventati.
 */

import {
  HealthFinding,
  HealthSeverity,
  HealthAffectedArea,
  SystemFactsInput,
  SystemHealthReport,
  AreaHealthSummary,
  DiagnosticCoverage,
  DiagnosticChannel,
  DiagnosticChannelStatus,
  DiagnosticCoverageLevel,
  AbsorbedFindingEvidence,
  HealthFindingCorrelationEvidence,
} from '../types/health';
import { isMetricAvailable } from './monitoringHelpers';
import {
  EventLogNativeFact,
  WindowsServiceNativeFact,
  WINDOWS_SERVICES_CATALOG,
  DiagnosticCorrelation,
  DiagnosticCorrelationInput,
  CorrelationStrength,
} from '../types/diagnostics';
import { computeDiagnosticCorrelations } from './diagnosticCorrelationEngine';
import { translate } from '../locales/translator';
import { localizedText } from '../locales/descriptor';
import type { LocalizedTextDescriptor, SupportedLocale } from '../types';
import type { TranslationKey, TranslationParams } from '../locales/translator';

type LocalizedFieldSpec =
  | { key: TranslationKey; params?: TranslationParams }
  | { raw: string; descriptor?: LocalizedTextDescriptor };

function resolveField(
  locale: SupportedLocale,
  spec: LocalizedFieldSpec
): { text: string; descriptor?: LocalizedTextDescriptor } {
  if ('raw' in spec) {
    return { text: spec.raw, descriptor: spec.descriptor };
  }
  return localizedText(locale, spec.key, spec.params);
}

function buildLocalizedFinding(
  locale: SupportedLocale,
  base: Omit<HealthFinding, 'title' | 'evidence' | 'explanation' | 'descriptors'>,
  fields: {
    title: LocalizedFieldSpec;
    evidence: LocalizedFieldSpec;
    explanation: LocalizedFieldSpec;
  }
): HealthFinding {
  const title = resolveField(locale, fields.title);
  const evidence = resolveField(locale, fields.evidence);
  const explanation = resolveField(locale, fields.explanation);
  return {
    ...base,
    title: title.text,
    evidence: evidence.text,
    explanation: explanation.text,
    descriptors: {
      ...(title.descriptor ? { title: title.descriptor } : {}),
      ...(evidence.descriptor ? { evidence: evidence.descriptor } : {}),
      ...(explanation.descriptor ? { explanation: explanation.descriptor } : {}),
    },
  };
}

const MS_PER_DAY = 1000 * 60 * 60 * 24;

/**
 * Calcola i giorni trascorsi tra una data target e una data di riferimento (o oggi).
 */
function parseDateConsistent(dateStr: string): number {
  const trimmed = dateStr.trim();
  const bare = /^(\d{4})-(\d{2})-(\d{2})$/.exec(trimmed);
  if (bare) {
    return new Date(Number(bare[1]), Number(bare[2]) - 1, Number(bare[3])).getTime();
  }
  return new Date(trimmed).getTime();
}

export function computeDaysBetween(targetDateIso: string, referenceDateIso?: string): number {
  const target = parseDateConsistent(targetDateIso);
  if (!Number.isFinite(target)) return 0;

  const ref = referenceDateIso ? parseDateConsistent(referenceDateIso) : Date.now();
  if (!Number.isFinite(ref)) return 0;

  return Math.max(0, Math.floor((ref - target) / MS_PER_DAY));
}

/**
 * Converte byte in gigabyte con arrotondamento a 1 decimale.
 */
function toGb(bytes: number): number {
  if (bytes <= 0 || isNaN(bytes)) return 0;
  return Math.round((bytes / (1024 * 1024 * 1024)) * 10) / 10;
}

// Costanti denominate per soglie Memory Commit e Disponibilità Fisica (Rule J - No Magic Numbers)
export const MEMORY_COMMIT_HIGH_THRESHOLD_PERCENT = 88;
export const MEMORY_COMMIT_CRITICAL_THRESHOLD_PERCENT = 94;
export const MEMORY_PHYSICAL_LOW_AVAILABILITY_PERCENT = 15;
export const MEMORY_PHYSICAL_CRITICAL_AVAILABILITY_PERCENT = 8;

/**
 * Canali diagnostici strettamente legati a sensori fisici e telemetria hardware diretta (Tranche 8D-2.1).
 * hasHardwareGaps = true esclusivamente se uno di questi 5 canali hardware/termici/SMART non è disponibile.
 */
export const HARDWARE_SENSOR_CHANNEL_IDS = new Set<string>([
  'cpu_temp',
  'cpu_power',
  'gpu_telemetry',
  'gpu_temp',
  'storage_smart',
]);

/**
 * Determina in modo deterministico e puro se lo stato di un canale diagnostico
 * rappresenta un reale "Hardware Gap" (assenza fisica o mancata rilevazione hardware)
 * oppure un "Coverage / Telemetry Gap" (canale momentaneamente non accessibile,
 * non supportato da driver/OS user-space, errore transitorio o permessi UAC).
 *
 * Canali hardware (5):
 * - cpu_temp, cpu_power, gpu_telemetry, gpu_temp, storage_smart.
 *
 * Regole per canale e status:
 * - 'available'           -> false (nessun gap)
 * - 'not_detected'        -> true solo per i 5 canali hardware (hardware/sensore non presente)
 * - 'unavailable'         -> false (telemetry gap transitorio / non caricato, non assenza hardware)
 * - 'permission_required' -> false (telemetry gap per permessi UAC Windows)
 * - 'error'               -> false (telemetry gap dovuto a eccezione di interrogazione)
 * - 'unsupported'         -> false: per cpu_temp/power indica assenza di driver ring-0 in user-space;
 *                            per gpu_telemetry indica driver/API proprietaria non esposta;
 *                            per storage_smart indica protocollo di storage non compatibile SMART;
 *                            in nessun caso equivale a guasto o assenza fisica dell'hardware.
 *
 * Canali OS / software (10):
 * - cpu_load, ram_usage, storage_volumes, system_security, system_files, device_faults,
 *   memory_commit, power_architecture, system_events, system_services
 *   generano Coverage Gap ma NON impostano mai isHardwareGap = true.
 */
export function isHardwareGap(channelId: string, status: DiagnosticChannelStatus): boolean {
  if (status === 'available') {
    return false;
  }

  if (!HARDWARE_SENSOR_CHANNEL_IDS.has(channelId)) {
    return false;
  }

  switch (channelId) {
    case 'gpu_telemetry':
    case 'gpu_temp':
      // not_detected indica che nessuna scheda grafica è presente o rilevata nel sistema -> Hardware Gap
      // unavailable, permission_required, error, unsupported sono lacune di telemetria -> no Hardware Gap
      return status === 'not_detected';

    case 'storage_smart':
      // not_detected indica assenza di dischi fisici compatibili con telemetria SMART -> Hardware Gap
      // unavailable, permission_required, error, unsupported sono lacune di telemetria -> no Hardware Gap
      return status === 'not_detected';

    case 'cpu_temp':
    case 'cpu_power':
      // not_detected indica sensore CPU non rilevato a livello hardware/firmware -> Hardware Gap
      // unavailable, permission_required, error, unsupported (es. blocco ring-0 OS) sono lacune di telemetria -> no Hardware Gap
      return status === 'not_detected';

    default:
      return false;
  }
}

/**
 * Valuta obiettivamente i fatti di sistema e produce il report di salute completo.
 */
export function evaluateSystemHealth(
  facts: SystemFactsInput,
  locale: SupportedLocale = 'it'
): SystemHealthReport {
  const findings: HealthFinding[] = [];
  const refDate = facts.referenceDate || new Date().toISOString();

  evaluateStorageHealth(facts, findings, locale);
  evaluateMemoryHealth(facts, findings, locale);
  evaluateMemoryCommitAndPressure(facts, findings, locale);
  evaluateDeviceProblems(facts, findings, locale);
  evaluateGpuAndThermalHealth(facts, findings, locale);
  evaluateMaintenanceHealth(facts, findings, refDate, locale);
  evaluateSystemAndSecurityHealth(facts, findings, locale);

  const eventFindings = evaluateEventLogHealth(facts, locale);
  findings.push(...eventFindings);

  const serviceFindings = evaluateWindowsServicesHealth(facts, locale);
  findings.push(...serviceFindings);

  evaluateWindowsUpdateAndStartupHealth(facts, findings, locale);
  evaluateDisplayAndAudioHealth(facts, findings, locale);
  evaluateNetworkIntelligenceHealth(facts, findings, locale);

  const correlationInput: DiagnosticCorrelationInput = {
    deviceProblems: facts.diagnostics?.deviceProblems,
    eventLog: facts.diagnostics?.eventLog,
    services: facts.diagnostics?.systemServices,
    tuningProfiles: facts.tuningProfiles,
    smartDisks: facts.smartDisks,
    powerStatus: facts.diagnostics?.powerStatus,
  };
  const correlations = computeDiagnosticCorrelations(correlationInput, refDate, locale);
  const finalFindings = enrichFindingsWithCorrelations(findings, correlations, locale);

  const report = buildHealthReport(finalFindings, refDate);
  report.diagnosticCoverage = computeDiagnosticCoverage(facts, locale);

  return report;
}

// ---------------------------------------------------------------------------
// 1. STORAGE HEALTH EVALUATION
// ---------------------------------------------------------------------------

function evaluateStorageHealth(
  facts: SystemFactsInput,
  findings: HealthFinding[],
  locale: SupportedLocale
): void {
  if (facts.smartDisks && facts.smartDisks.length > 0) {
    for (const disk of facts.smartDisks) {
      if (
        disk.smartStatus === 'permission_required' ||
        disk.smartStatus === 'unsupported' ||
        disk.smartStatus === 'unavailable' ||
        disk.smartStatus === 'not_detected'
      ) {
        continue;
      }

      const isHealthyStatus = (disk.healthStatus || '').toLowerCase().includes('healthy');
      const hasErrors = disk.readErrorsTotal > 0 || disk.writeErrorsTotal > 0;
      const isCriticalWear = disk.wearPercentage !== undefined && disk.wearPercentage >= 90;
      const isHighWear =
        disk.wearPercentage !== undefined && disk.wearPercentage >= 80 && disk.wearPercentage < 90;
      const isOverheating = disk.temperatureCelsius !== undefined && disk.temperatureCelsius >= 70;

      const isExplicitlyUnhealthy =
        disk.healthStatus !== undefined &&
        disk.healthStatus.trim() !== '' &&
        !isHealthyStatus &&
        disk.healthStatus.toLowerCase() !== 'unknown';

      if (isExplicitlyUnhealthy || isCriticalWear || (disk.readErrorsTotal > 0 && disk.writeErrorsTotal > 0)) {
        findings.push(
          buildLocalizedFinding(
            locale,
            {
              id: `smart-critical-${disk.deviceId}`,
              severity: 'CRITICAL',
              area: 'storage',
              confidence: 'HIGH',
              recommendedActionId: 'backup-disk',
              metadata: { deviceId: disk.deviceId, wear: disk.wearPercentage ?? 0 },
            },
            {
              title: { key: 'hf_smart_crit_title', params: { drive: disk.friendlyName } },
              evidence: {
                key: 'hf_smart_crit_ev',
                params: {
                  readErrors: disk.readErrorsTotal,
                  writeErrors: disk.writeErrorsTotal,
                  wear: disk.wearPercentage ?? 'N/D',
                },
              },
              explanation: { key: 'hf_smart_crit_expl' },
            }
          )
        );
      } else if (isHighWear) {
        findings.push(
          buildLocalizedFinding(
            locale,
            {
              id: `smart-wear-warning-${disk.deviceId}`,
              severity: 'WARNING',
              area: 'storage',
              confidence: 'HIGH',
              recommendedActionId: 'monitor-storage',
            },
            {
              title: { key: 'hf_smart_wear_title', params: { drive: disk.friendlyName } },
              evidence: {
                key: 'hf_smart_wear_ev',
                params: {
                  wear: disk.wearPercentage ?? 0,
                  remaining: 100 - (disk.wearPercentage || 0),
                },
              },
              explanation: { key: 'hf_smart_wear_expl' },
            }
          )
        );
      } else if (isOverheating) {
        findings.push(
          buildLocalizedFinding(
            locale,
            {
              id: `smart-temp-warning-${disk.deviceId}`,
              severity: 'WARNING',
              area: 'thermal',
              confidence: 'HIGH',
              recommendedActionId: 'inspect-cooling',
            },
            {
              title: { key: 'hf_smart_temp_title', params: { drive: disk.friendlyName } },
              evidence: {
                key: 'hf_smart_temp_ev',
                params: { temp: disk.temperatureCelsius ?? 0 },
              },
              explanation: { key: 'hf_smart_temp_expl' },
            }
          )
        );
      } else if (hasErrors) {
        findings.push(
          buildLocalizedFinding(
            locale,
            {
              id: `smart-errors-attention-${disk.deviceId}`,
              severity: 'ATTENTION',
              area: 'storage',
              confidence: 'MEDIUM',
              recommendedActionId: 'check-disk',
            },
            {
              title: { key: 'hf_smart_err_title', params: { drive: disk.friendlyName } },
              evidence: {
                key: 'hf_smart_err_ev',
                params: {
                  readErrors: disk.readErrorsTotal,
                  writeErrors: disk.writeErrorsTotal,
                },
              },
              explanation: { key: 'hf_smart_err_expl' },
            }
          )
        );
      } else if (isHealthyStatus && (disk.wearPercentage === undefined || disk.wearPercentage < 50)) {
        findings.push(
          buildLocalizedFinding(
            locale,
            {
              id: `smart-healthy-${disk.deviceId}`,
              severity: 'GOOD',
              area: 'storage',
              confidence: 'HIGH',
            },
            {
              title: { key: 'hf_smart_ok_title', params: { drive: disk.friendlyName } },
              evidence: { key: 'hf_smart_ok_ev' },
              explanation: { key: 'hf_smart_ok_expl' },
            }
          )
        );
      }
    }
  }

  const volumeList =
    facts.drives && facts.drives.length > 0
      ? facts.drives.map((d) => ({
          letter: d.driveLetter.toUpperCase().replace(':', ''),
          usedBytes: d.totalBytes - d.freeBytes,
          totalBytes: d.totalBytes,
          freeBytes: d.freeBytes,
          isSSD: d.isSSD,
          trimSupported: d.trimSupported,
        }))
      : (facts.monitoring?.storage || []).map((s) => ({
          letter: s.driveLetter.toUpperCase().replace(':', ''),
          usedBytes: s.usedBytes,
          totalBytes: s.totalBytes,
          freeBytes: s.freeBytes,
          isSSD: true,
          trimSupported: true,
        }));

  for (const vol of volumeList) {
    if (vol.totalBytes <= 0) continue;
    const usagePct = (vol.usedBytes / vol.totalBytes) * 100;
    const freeGb = toGb(vol.freeBytes);
    const isSystemDrive = vol.letter === 'C';

    if (isSystemDrive) {
      if (usagePct >= 90 || vol.freeBytes < 15 * 1024 * 1024 * 1024) {
        findings.push(
          buildLocalizedFinding(
            locale,
            {
              id: 'storage-c-critical',
              severity: 'CRITICAL',
              area: 'storage',
              confidence: 'HIGH',
              recommendedActionId: 'clean-disk',
            },
            {
              title: { key: 'hf_vol_c_crit_title' },
              evidence: {
                key: 'hf_vol_c_crit_ev',
                params: { pct: usagePct.toFixed(1), freeGb },
              },
              explanation: { key: 'hf_vol_c_crit_expl' },
            }
          )
        );
      } else if (usagePct >= 82) {
        findings.push(
          buildLocalizedFinding(
            locale,
            {
              id: 'storage-c-attention',
              severity: 'ATTENTION',
              area: 'storage',
              confidence: 'HIGH',
              recommendedActionId: 'clean-disk',
            },
            {
              title: { key: 'hf_vol_c_att_title' },
              evidence: {
                key: 'hf_vol_c_att_ev',
                params: { pct: usagePct.toFixed(1), freeGb },
              },
              explanation: { key: 'hf_vol_c_att_expl' },
            }
          )
        );
      } else {
        findings.push(
          buildLocalizedFinding(
            locale,
            {
              id: 'storage-c-healthy',
              severity: 'GOOD',
              area: 'storage',
              confidence: 'HIGH',
            },
            {
              title: { key: 'hf_vol_c_ok_title' },
              evidence: {
                key: 'hf_vol_c_ok_ev',
                params: { pct: usagePct.toFixed(1), freeGb },
              },
              explanation: { key: 'hf_vol_c_ok_expl' },
            }
          )
        );
      }
    } else {
      if (usagePct >= 95) {
        findings.push(
          buildLocalizedFinding(
            locale,
            {
              id: `storage-${vol.letter}-warning`,
              severity: 'WARNING',
              area: 'storage',
              confidence: 'HIGH',
              recommendedActionId: 'clean-disk',
            },
            {
              title: { key: 'hf_vol_sec_warn_title', params: { letter: vol.letter } },
              evidence: {
                key: 'hf_vol_sec_warn_ev',
                params: { pct: usagePct.toFixed(1), freeGb },
              },
              explanation: { key: 'hf_vol_sec_warn_expl' },
            }
          )
        );
      } else if (usagePct >= 88) {
        findings.push(
          buildLocalizedFinding(
            locale,
            {
              id: `storage-${vol.letter}-attention`,
              severity: 'ATTENTION',
              area: 'storage',
              confidence: 'MEDIUM',
            },
            {
              title: { key: 'hf_vol_sec_att_title', params: { letter: vol.letter } },
              evidence: {
                key: 'hf_vol_sec_att_ev',
                params: { pct: usagePct.toFixed(1), freeGb },
              },
              explanation: { key: 'hf_vol_sec_att_expl' },
            }
          )
        );
      }
    }

    if (vol.isSSD && vol.trimSupported) {
      findings.push(
        buildLocalizedFinding(
          locale,
          {
            id: `storage-trim-supported-${vol.letter}`,
            severity: 'INFO',
            area: 'storage',
            confidence: 'HIGH',
            recommendedActionId: 'run-trim',
          },
          {
            title: { key: 'hf_trim_info_title', params: { letter: vol.letter } },
            evidence: { key: 'hf_trim_info_ev' },
            explanation: { key: 'hf_trim_info_expl' },
          }
        )
      );
    }
  }
}

// ---------------------------------------------------------------------------
// 2. MEMORY HEALTH EVALUATION
// ---------------------------------------------------------------------------

function evaluateMemoryHealth(
  facts: SystemFactsInput,
  findings: HealthFinding[],
  locale: SupportedLocale
): void {
  const mem = facts.monitoring?.memory;
  if (!mem || mem.totalBytes <= 0) return;

  const usagePct = mem.utilizationPercent;
  const usedGb = toGb(mem.usedBytes);
  const totalGb = toGb(mem.totalBytes);
  const availGb = toGb(mem.availableBytes);

  if (usagePct >= 92) {
    findings.push(
      buildLocalizedFinding(
        locale,
        {
          id: 'ram-critical-pressure',
          severity: 'WARNING',
          area: 'ram',
          confidence: 'HIGH',
          recommendedActionId: 'close-heavy-apps',
        },
        {
          title: { key: 'hf_ram_crit_title' },
          evidence: {
            key: 'hf_ram_crit_ev',
            params: { pct: usagePct.toFixed(1), usedGb, totalGb },
          },
          explanation: { key: 'hf_ram_crit_expl' },
        }
      )
    );
  } else if (usagePct >= 82) {
    findings.push(
      buildLocalizedFinding(
        locale,
        {
          id: 'ram-attention-pressure',
          severity: 'ATTENTION',
          area: 'ram',
          confidence: 'MEDIUM',
        },
        {
          title: { key: 'hf_ram_att_title' },
          evidence: {
            key: 'hf_ram_att_ev',
            params: { pct: usagePct.toFixed(1), availGb },
          },
          explanation: { key: 'hf_ram_att_expl' },
        }
      )
    );
  } else if (usagePct < 75) {
    findings.push(
      buildLocalizedFinding(
        locale,
        {
          id: 'ram-healthy',
          severity: 'GOOD',
          area: 'ram',
          confidence: 'HIGH',
        },
        {
          title: { key: 'hf_ram_ok_title' },
          evidence: {
            key: 'hf_ram_ok_ev',
            params: { pct: usagePct.toFixed(1), availGb },
          },
          explanation: { key: 'hf_ram_ok_expl' },
        }
      )
    );
  }
}

// ---------------------------------------------------------------------------
// 2b. MEMORY COMMIT & PRESSURE EVALUATION (TRANCHE 7B - RULE J)
// ---------------------------------------------------------------------------

function evaluateMemoryCommitAndPressure(
  facts: SystemFactsInput,
  findings: HealthFinding[],
  locale: SupportedLocale
): void {
  const commit = facts.diagnostics?.memoryCommit;
  if (!commit || commit.availability !== 'available' || commit.commitLimitBytes <= 0) {
    return;
  }

  const commitPct = commit.commitUtilizationPercent;
  const physPct = commit.physicalUtilizationPercent;
  const availPhysGb = toGb(commit.physicalAvailableBytes);
  const commitTotalGb = toGb(commit.commitTotalBytes);
  const commitLimitGb = toGb(commit.commitLimitBytes);
  const physAvailPct = 100 - physPct;

  if (
    commitPct >= MEMORY_COMMIT_CRITICAL_THRESHOLD_PERCENT &&
    physAvailPct <= MEMORY_PHYSICAL_CRITICAL_AVAILABILITY_PERCENT
  ) {
    findings.push(
      buildLocalizedFinding(
        locale,
        {
          id: 'memory-commit-critical-exhaustion',
          severity: 'WARNING',
          area: 'ram',
          confidence: 'HIGH',
          recommendedActionId: 'inspect-memory-pressure',
          metadata: { commitPct, physPct, commitTotalGb, commitLimitGb },
        },
        {
          title: { key: 'hf_commit_crit_title' },
          evidence: {
            key: 'hf_commit_crit_ev',
            params: {
              commitPct: commitPct.toFixed(1),
              commitTotalGb,
              commitLimitGb,
              availPhysGb,
            },
          },
          explanation: { key: 'hf_commit_crit_expl' },
        }
      )
    );
  } else if (
    commitPct >= MEMORY_COMMIT_HIGH_THRESHOLD_PERCENT &&
    physAvailPct <= MEMORY_PHYSICAL_LOW_AVAILABILITY_PERCENT
  ) {
    findings.push(
      buildLocalizedFinding(
        locale,
        {
          id: 'memory-commit-high-pressure',
          severity: 'ATTENTION',
          area: 'ram',
          confidence: 'MEDIUM',
          recommendedActionId: 'inspect-memory-pressure',
          metadata: { commitPct, physPct },
        },
        {
          title: { key: 'hf_commit_high_title' },
          evidence: {
            key: 'hf_commit_high_ev',
            params: {
              commitPct: commitPct.toFixed(1),
              commitTotalGb,
              commitLimitGb,
              availPhysGb,
            },
          },
          explanation: { key: 'hf_commit_high_expl' },
        }
      )
    );
  } else if (commitPct < 75 && physPct < 75) {
    findings.push(
      buildLocalizedFinding(
        locale,
        {
          id: 'memory-commit-optimal',
          severity: 'GOOD',
          area: 'ram',
          confidence: 'HIGH',
        },
        {
          title: { key: 'hf_commit_ok_title' },
          evidence: {
            key: 'hf_commit_ok_ev',
            params: {
              commitPct: commitPct.toFixed(1),
              commitTotalGb,
              commitLimitGb,
              availPhysGb,
            },
          },
          explanation: { key: 'hf_commit_ok_expl' },
        }
      )
    );
  }
}

// ---------------------------------------------------------------------------
// 2c. DEVICE & DRIVER FAULTS EVALUATION (TRANCHE 7B - RULE I)
// ---------------------------------------------------------------------------

function evaluateDeviceProblems(
  facts: SystemFactsInput,
  findings: HealthFinding[],
  locale: SupportedLocale
): void {
  const devFacts = facts.diagnostics?.deviceProblems;
  if (!devFacts || devFacts.availability !== 'available') {
    return;
  }

  if (devFacts.problemCount === 0 || devFacts.devicesWithProblems.length === 0) {
    findings.push(
      buildLocalizedFinding(
        locale,
        {
          id: 'device-tree-healthy',
          severity: 'GOOD',
          area: 'system',
          confidence: 'HIGH',
        },
        {
          title: { key: 'hf_dev_ok_title' },
          evidence: {
            key: 'hf_dev_ok_ev',
            params: { count: devFacts.totalDevicesScanned },
          },
          explanation: { key: 'hf_dev_ok_expl' },
        }
      )
    );
    return;
  }

  for (const dev of devFacts.devicesWithProblems) {
    const devName = dev.friendlyName || dev.deviceId;
    const isCritical = dev.severity === 'critical';
    const isWarning = dev.severity === 'warning';
    const isInfo = dev.severity === 'info';

    let severity: HealthSeverity = 'ATTENTION';
    if (isCritical) severity = 'CRITICAL';
    else if (isWarning) severity = 'WARNING';
    else if (isInfo) severity = 'INFO';

    const safeId = dev.deviceId.replace(/[^a-zA-Z0-9-_]/g, '_').slice(-24);
    findings.push(
      buildLocalizedFinding(
        locale,
        {
          id: `device-fault-${dev.problemCode}-${safeId}`,
          severity,
          area: 'system',
          confidence: 'HIGH',
          recommendedActionId: 'inspect-device-fault',
          metadata: { deviceId: dev.deviceId, problemCode: dev.problemCode },
        },
        {
          title: { key: 'hf_dev_fault_title', params: { device: devName } },
          evidence: { raw: `${dev.problemLabel}: ${dev.problemDescription}` },
          explanation: {
            key: 'hf_dev_fault_expl',
            params: {
              code: dev.problemCode,
              flags: (dev.statusFlags ?? 0).toString(16).toUpperCase(),
            },
          },
        }
      )
    );
  }
}

// ---------------------------------------------------------------------------
// 3. GPU & THERMAL EVALUATION (WITH PERSONAL BASELINE)
// ---------------------------------------------------------------------------

function evaluateGpuAndThermalHealth(
  facts: SystemFactsInput,
  findings: HealthFinding[],
  locale: SupportedLocale
): void {
  const gpus = facts.monitoring?.gpus;
  if (!gpus || gpus.length === 0) return;

  const dailyGpuProfile = (facts.tuningProfiles || []).find(
    (p) => p.category === 'gpu' && p.stability === 'daily' && p.temperatures?.load !== undefined
  );
  const baselineLoadTemp = dailyGpuProfile?.temperatures?.load;

  for (const gpu of gpus) {
    if (!gpu.isDiscrete && gpus.some((g) => g.isDiscrete)) {
      continue;
    }

    if (isMetricAvailable(gpu.coreTemperatureCelsius)) {
      const temp = gpu.coreTemperatureCelsius.value;

      if (temp >= 88) {
        findings.push(
          buildLocalizedFinding(
            locale,
            {
              id: `gpu-temp-critical-${gpu.id}`,
              severity: 'CRITICAL',
              area: 'thermal',
              confidence: 'HIGH',
              recommendedActionId: 'inspect-cooling',
            },
            {
              title: { key: 'hf_gpu_crit_title', params: { gpu: gpu.name } },
              evidence: { key: 'hf_gpu_crit_ev', params: { temp } },
              explanation: { key: 'hf_gpu_crit_expl' },
            }
          )
        );
      } else if (temp >= 82) {
        findings.push(
          buildLocalizedFinding(
            locale,
            {
              id: `gpu-temp-warning-${gpu.id}`,
              severity: 'WARNING',
              area: 'thermal',
              confidence: 'HIGH',
              recommendedActionId: 'inspect-cooling',
            },
            {
              title: { key: 'hf_gpu_warn_title', params: { gpu: gpu.name } },
              evidence: { key: 'hf_gpu_warn_ev', params: { temp } },
              explanation: { key: 'hf_gpu_warn_expl' },
            }
          )
        );
      } else if (temp <= 74 && temp >= 25) {
        findings.push(
          buildLocalizedFinding(
            locale,
            {
              id: `gpu-temp-healthy-${gpu.id}`,
              severity: 'GOOD',
              area: 'thermal',
              confidence: 'HIGH',
            },
            {
              title: { key: 'hf_gpu_ok_title', params: { gpu: gpu.name } },
              evidence: { key: 'hf_gpu_ok_ev', params: { temp } },
              explanation: { key: 'hf_gpu_ok_expl' },
            }
          )
        );
      }

      if (
        baselineLoadTemp !== undefined &&
        isMetricAvailable(gpu.utilizationPercent) &&
        gpu.utilizationPercent.value >= 75
      ) {
        const delta = temp - baselineLoadTemp;
        if (delta >= 8) {
          findings.push(
            buildLocalizedFinding(
              locale,
              {
                id: `gpu-baseline-divergence-${gpu.id}`,
                severity: 'WARNING',
                area: 'thermal',
                confidence: 'HIGH',
                recommendedActionId: 'clean-filters',
                metadata: { currentTemp: temp, baselineTemp: baselineLoadTemp, delta },
              },
              {
                title: { key: 'hf_gpu_base_title', params: { gpu: gpu.name } },
                evidence: {
                  key: 'hf_gpu_base_ev',
                  params: {
                    load: gpu.utilizationPercent.value,
                    temp,
                    delta: delta.toFixed(0),
                    baselineTemp: baselineLoadTemp,
                  },
                },
                explanation: {
                  key: 'hf_gpu_base_expl',
                  params: {
                    delta: delta.toFixed(0),
                    profileName: dailyGpuProfile?.name || '',
                  },
                },
              }
            )
          );
        }
      }
    }

    if (isMetricAvailable(gpu.hotspotTemperatureCelsius)) {
      const hotspot = gpu.hotspotTemperatureCelsius.value;
      if (hotspot >= 110) {
        findings.push(
          buildLocalizedFinding(
            locale,
            {
              id: `gpu-hotspot-critical-${gpu.id}`,
              severity: 'CRITICAL',
              area: 'thermal',
              confidence: 'HIGH',
              recommendedActionId: 'inspect-cooling',
            },
            {
              title: { key: 'hf_gpu_hot_crit_title', params: { gpu: gpu.name } },
              evidence: { raw: `Hotspot TJunction: ${hotspot}°C` },
              explanation: { key: 'hf_gpu_hot_crit_expl' },
            }
          )
        );
      } else if (hotspot >= 100) {
        findings.push(
          buildLocalizedFinding(
            locale,
            {
              id: `gpu-hotspot-warning-${gpu.id}`,
              severity: 'WARNING',
              area: 'thermal',
              confidence: 'HIGH',
              recommendedActionId: 'inspect-cooling',
            },
            {
              title: { key: 'hf_gpu_hot_warn_title', params: { gpu: gpu.name } },
              evidence: { raw: `Hotspot TJunction: ${hotspot}°C` },
              explanation: { key: 'hf_gpu_hot_warn_expl' },
            }
          )
        );
      }
    }

    if (isMetricAvailable(gpu.vramUtilizationPercent) && gpu.vramUtilizationPercent.value >= 95) {
      findings.push(
        buildLocalizedFinding(
          locale,
          {
            id: `gpu-vram-saturation-${gpu.id}`,
            severity: 'ATTENTION',
            area: 'gpu',
            confidence: 'HIGH',
          },
          {
            title: { key: 'hf_gpu_vram_title', params: { gpu: gpu.name } },
            evidence: {
              key: 'hf_gpu_vram_ev',
              params: { pct: gpu.vramUtilizationPercent.value },
            },
            explanation: { key: 'hf_gpu_vram_expl' },
          }
        )
      );
    }
  }
}

// ---------------------------------------------------------------------------
// 4. MAINTENANCE & LONGEVITY EVALUATION
// ---------------------------------------------------------------------------

function evaluateMaintenanceHealth(
  facts: SystemFactsInput,
  findings: HealthFinding[],
  refDate: string,
  locale: SupportedLocale
): void {
  const entries = facts.maintenanceEntries || [];

  const thermalPasteEntries = entries
    .filter((e) => e.type === 'thermal_paste' || e.type === 'thermal_pad')
    .sort((a, b) => b.date.localeCompare(a.date));

  if (thermalPasteEntries.length > 0) {
    const latest = thermalPasteEntries[0];
    const days = computeDaysBetween(latest.date, refDate);

    if (days >= 730) {
      findings.push(
        buildLocalizedFinding(
          locale,
          {
            id: 'maint-thermal-paste-overdue',
            severity: 'WARNING',
            area: 'maintenance',
            confidence: 'HIGH',
            recommendedActionId: 'apply-thermal-paste',
            metadata: { daysElapsed: days, lastDate: latest.date },
          },
          {
            title: { key: 'hf_paste_over_title' },
            evidence: { key: 'hf_paste_over_ev', params: { days, date: latest.date } },
            explanation: { key: 'hf_paste_over_expl' },
          }
        )
      );
    } else if (days >= 365) {
      findings.push(
        buildLocalizedFinding(
          locale,
          {
            id: 'maint-thermal-paste-monitor',
            severity: 'ATTENTION',
            area: 'maintenance',
            confidence: 'MEDIUM',
          },
          {
            title: { key: 'hf_paste_mon_title' },
            evidence: { key: 'hf_paste_mon_ev', params: { days, date: latest.date } },
            explanation: { key: 'hf_paste_mon_expl' },
          }
        )
      );
    } else if (days <= 90) {
      const product =
        latest.productUsed || translate(locale, 'hf_paste_fresh_fallback');
      findings.push(
        buildLocalizedFinding(
          locale,
          {
            id: 'maint-thermal-paste-fresh',
            severity: 'GOOD',
            area: 'maintenance',
            confidence: 'HIGH',
          },
          {
            title: { key: 'hf_paste_fresh_title' },
            evidence: { key: 'hf_paste_fresh_ev', params: { days, product } },
            explanation: { key: 'hf_paste_fresh_expl' },
          }
        )
      );
    }
  } else if ((facts.currentRigComponents || []).some((c) => c.category === 'cpu' || c.category === 'gpu')) {
    findings.push(
      buildLocalizedFinding(
        locale,
        {
          id: 'maint-thermal-paste-never',
          severity: 'INFO',
          area: 'maintenance',
          confidence: 'HIGH',
          recommendedActionId: 'log-maintenance',
        },
        {
          title: { key: 'hf_paste_never_title' },
          evidence: { key: 'hf_paste_never_ev' },
          explanation: { key: 'hf_paste_never_expl' },
        }
      )
    );
  }

  const cleaningEntries = entries
    .filter((e) => e.type === 'cleaning' || e.type === 'filter_cleaning' || e.type === 'fan_cleaning')
    .sort((a, b) => b.date.localeCompare(a.date));

  if (cleaningEntries.length > 0) {
    const latest = cleaningEntries[0];
    const days = computeDaysBetween(latest.date, refDate);

    if (days >= 180) {
      findings.push(
        buildLocalizedFinding(
          locale,
          {
            id: 'maint-filters-due',
            severity: 'ATTENTION',
            area: 'maintenance',
            confidence: 'HIGH',
            recommendedActionId: 'clean-filters',
          },
          {
            title: { key: 'hf_filters_due_title' },
            evidence: { key: 'hf_filters_due_ev', params: { days, date: latest.date } },
            explanation: { key: 'hf_filters_due_expl' },
          }
        )
      );
    } else if (days <= 45) {
      findings.push(
        buildLocalizedFinding(
          locale,
          {
            id: 'maint-filters-clean',
            severity: 'GOOD',
            area: 'maintenance',
            confidence: 'HIGH',
          },
          {
            title: { key: 'hf_filters_ok_title' },
            evidence: { key: 'hf_filters_ok_ev', params: { days } },
            explanation: { key: 'hf_filters_ok_expl' },
          }
        )
      );
    }
  }
}

// ---------------------------------------------------------------------------
// 5. SYSTEM INTEGRITY & SECURITY EVALUATION
// ---------------------------------------------------------------------------

function evaluateSystemAndSecurityHealth(
  facts: SystemFactsInput,
  findings: HealthFinding[],
  locale: SupportedLocale
): void {
  if (facts.systemFilesStatus === 'corrupted') {
    findings.push(
      buildLocalizedFinding(
        locale,
        {
          id: 'system-sfc-corrupted',
          severity: 'WARNING',
          area: 'system',
          confidence: 'HIGH',
          recommendedActionId: 'sfc-repair',
        },
        {
          title: { key: 'hf_sfc_bad_title' },
          evidence: { key: 'hf_sfc_bad_ev' },
          explanation: { key: 'hf_sfc_bad_expl' },
        }
      )
    );
  } else if (facts.systemFilesStatus === 'clean') {
    findings.push(
      buildLocalizedFinding(
        locale,
        {
          id: 'system-sfc-clean',
          severity: 'GOOD',
          area: 'system',
          confidence: 'HIGH',
        },
        {
          title: { key: 'hf_sfc_ok_title' },
          evidence: { key: 'hf_sfc_ok_ev' },
          explanation: { key: 'hf_sfc_ok_expl' },
        }
      )
    );
  }

  const sec = facts.securityAudit;
  if (sec) {
    if (!sec.secureBootEnabled) {
      findings.push(
        buildLocalizedFinding(
          locale,
          {
            id: 'sec-secure-boot-disabled',
            severity: 'ATTENTION',
            area: 'security',
            confidence: 'HIGH',
            recommendedActionId: 'enable-secure-boot',
          },
          {
            title: { key: 'hf_secboot_off_title' },
            evidence: { key: 'hf_secboot_off_ev' },
            explanation: { key: 'hf_secboot_off_expl' },
          }
        )
      );
    }

    if (!sec.tpmPresent || !sec.tpmReady) {
      findings.push(
        buildLocalizedFinding(
          locale,
          {
            id: 'sec-tpm-missing',
            severity: 'ATTENTION',
            area: 'security',
            confidence: 'HIGH',
          },
          {
            title: { key: 'hf_tpm_off_title' },
            evidence: { key: 'hf_tpm_off_ev' },
            explanation: { key: 'hf_tpm_off_expl' },
          }
        )
      );
    }

    if (!sec.vbsRunning) {
      findings.push(
        buildLocalizedFinding(
          locale,
          {
            id: 'sec-vbs-disabled',
            severity: 'INFO',
            area: 'security',
            confidence: 'MEDIUM',
          },
          {
            title: { key: 'hf_vbs_off_title' },
            evidence: { key: 'hf_vbs_off_ev' },
            explanation: { key: 'hf_vbs_off_expl' },
          }
        )
      );
    }

    if (!sec.hvciRunning) {
      findings.push(
        buildLocalizedFinding(
          locale,
          {
            id: 'sec-hvci-disabled',
            severity: 'INFO',
            area: 'security',
            confidence: 'MEDIUM',
          },
          {
            title: { key: 'hf_hvci_off_title' },
            evidence: { key: 'hf_hvci_off_ev' },
            explanation: { key: 'hf_hvci_off_expl' },
          }
        )
      );
    }

    if (sec.hostsCustomEntriesCount > 10) {
      findings.push(
        buildLocalizedFinding(
          locale,
          {
            id: 'sec-hosts-custom-rules',
            severity: 'ATTENTION',
            area: 'security',
            confidence: 'MEDIUM',
          },
          {
            title: { key: 'hf_hosts_title' },
            evidence: {
              key: 'hf_hosts_ev',
              params: { count: sec.hostsCustomEntriesCount },
            },
            explanation: { key: 'hf_hosts_expl' },
          }
        )
      );
    }

    if (sec.secureBootEnabled && sec.tpmReady && sec.vbsRunning && sec.hvciRunning) {
      findings.push(
        buildLocalizedFinding(
          locale,
          {
            id: 'sec-optimal-security',
            severity: 'GOOD',
            area: 'security',
            confidence: 'HIGH',
          },
          {
            title: { key: 'hf_sec_ok_title' },
            evidence: { key: 'hf_sec_ok_ev' },
            explanation: { key: 'hf_sec_ok_expl' },
          }
        )
      );
    }
  }
}

export function evaluateWindowsUpdateAndStartupHealth(
  facts: SystemFactsInput,
  findings: HealthFinding[],
  locale: SupportedLocale = 'it'
): void {
  if (facts.windowsUpdate?.rebootPending) {
    const sources = facts.windowsUpdate.rebootSources || [];
    const sourcesLabel = sources.length > 0 ? sources.join(', ') : 'Windows Update';
    findings.push(
      buildLocalizedFinding(
        locale,
        {
          id: 'system-reboot-pending',
          severity: 'WARNING',
          area: 'system',
          confidence: 'HIGH',
          recommendedActionId: 'reboot_system_patch',
          metadata: {
            rebootSources: sources.join('; '),
            pendingRenames: facts.windowsUpdate.pendingFileRenameCount,
          },
        },
        {
          title: { key: 'health_finding_reboot_pending_title' },
          evidence: { raw: sourcesLabel },
          explanation: { key: 'health_finding_reboot_pending_explanation' },
        }
      )
    );
  }

  if (facts.startupApps && facts.startupApps.enabledCount > 15) {
    findings.push(
      buildLocalizedFinding(
        locale,
        {
          id: 'startup-apps-high-count',
          severity: 'ATTENTION',
          area: 'system',
          confidence: 'HIGH',
          recommendedActionId: 'review_startup_apps',
          metadata: {
            enabledCount: facts.startupApps.enabledCount,
            totalApps: facts.startupApps.totalApps,
          },
        },
        {
          title: { key: 'health_finding_startup_apps_high_title' },
          evidence: { raw: `${facts.startupApps.enabledCount} / ${facts.startupApps.totalApps}` },
          explanation: { key: 'health_finding_startup_apps_high_explanation' },
        }
      )
    );
  }
}

export function evaluateDisplayAndAudioHealth(
  facts: SystemFactsInput,
  findings: HealthFinding[],
  locale: SupportedLocale = 'it'
): void {
  if (facts.displayDiagnostics?.monitors) {
    for (const monitor of facts.displayDiagnostics.monitors) {
      if (monitor.isRefreshRateLimited) {
        findings.push(
          buildLocalizedFinding(
            locale,
            {
              id: `display-refresh-rate-limited-${monitor.id}`,
              severity: 'WARNING',
              area: 'system',
              confidence: 'HIGH',
              recommendedActionId: 'optimize_display_refresh_rate',
              metadata: {
                monitorId: monitor.id,
                monitorName: monitor.monitorName,
                currentRefreshRate: monitor.currentRefreshRate,
                maxSupportedRefreshRate: monitor.maxSupportedRefreshRate,
              },
            },
            {
              title: {
                key: 'health_finding_display_limited_title',
                params: {
                  monitor: monitor.monitorName,
                  currentHz: monitor.currentRefreshRate,
                  maxHz: monitor.maxSupportedRefreshRate,
                },
              },
              evidence: {
                raw: `${monitor.currentRefreshRate} Hz (max: ${monitor.maxSupportedRefreshRate} Hz)`,
              },
              explanation: {
                key: 'health_finding_display_limited_explanation',
                params: {
                  monitor: monitor.monitorName,
                  currentHz: monitor.currentRefreshRate,
                  maxHz: monitor.maxSupportedRefreshRate,
                },
              },
            }
          )
        );
      }
    }

    if (facts.displayDiagnostics.hasMixedRefreshRates) {
      findings.push(
        buildLocalizedFinding(
          locale,
          {
            id: 'display-mixed-refresh-rates',
            severity: 'INFO',
            area: 'system',
            confidence: 'HIGH',
            recommendedActionId: 'review_display_settings',
          },
          {
            title: { key: 'health_finding_display_mixed_rates_title' },
            evidence: {
              raw: facts.displayDiagnostics.monitors.map((m) => `${m.currentRefreshRate} Hz`).join(' / '),
            },
            explanation: { key: 'health_finding_display_mixed_rates_explanation' },
          }
        )
      );
    }
  }

  if (facts.audioDiagnostics) {
    if (!facts.audioDiagnostics.audioServiceRunning) {
      findings.push(
        buildLocalizedFinding(
          locale,
          {
            id: 'audio-service-stopped',
            severity: 'WARNING',
            area: 'system',
            confidence: 'HIGH',
            recommendedActionId: 'review_audio_subsystem',
          },
          {
            title: { key: 'health_finding_audio_service_stopped_title' },
            evidence: { raw: 'Audiosrv: STOPPED' },
            explanation: { key: 'health_finding_audio_service_stopped_explanation' },
          }
        )
      );
    } else if (
      facts.audioDiagnostics.engineStatus === 'degraded' ||
      (facts.audioDiagnostics.defaultSampleRateHz && facts.audioDiagnostics.defaultSampleRateHz < 44100)
    ) {
      findings.push(
        buildLocalizedFinding(
          locale,
          {
            id: 'audio-sample-rate-degraded',
            severity: 'ATTENTION',
            area: 'system',
            confidence: 'HIGH',
            recommendedActionId: 'optimize_audio_format',
          },
          {
            title: { key: 'health_finding_audio_sample_rate_degraded_title' },
            evidence: { raw: `${facts.audioDiagnostics.defaultSampleRateHz || 0} Hz` },
            explanation: { key: 'health_finding_audio_sample_rate_degraded_explanation' },
          }
        )
      );
    } else if (facts.audioDiagnostics.glitchOrIssueDetected) {
      findings.push(
        buildLocalizedFinding(
          locale,
          {
            id: 'audio-issues-detected',
            severity: 'ATTENTION',
            area: 'system',
            confidence: 'MEDIUM',
            recommendedActionId: 'review_audio_subsystem',
          },
          {
            title: { key: 'health_finding_audio_issues_title' },
            evidence: { raw: facts.audioDiagnostics.issueSummary || 'Audio issues detected' },
            explanation: { key: 'health_finding_audio_issues_explanation' },
          }
        )
      );
    }
  }
}

export function evaluateNetworkIntelligenceHealth(
  facts: SystemFactsInput,
  findings: HealthFinding[],
  locale: SupportedLocale = 'it'
): void {
  if (facts.networkAdapter) {
    const adapter = facts.networkAdapter;
    const isEthernet = adapter.adapterType === 'ethernet';
    const isConnected = adapter.status === 'connected';

    if (isConnected && isEthernet) {
      const isDowngraded =
        adapter.isLinkSpeedDowngraded ||
        (adapter.linkSpeedMbps > 0 &&
          adapter.linkSpeedMbps <= 100 &&
          (adapter.maxSpeedMbps ?? 0) >= 1000);

      if (isDowngraded) {
        const nominal = adapter.maxSpeedMbps ? `${adapter.maxSpeedMbps} Mbps` : '1000+ Mbps';
        findings.push(
          buildLocalizedFinding(
            locale,
            {
              id: 'network-ethernet-link-downgraded',
              severity: 'WARNING',
              area: 'system',
              confidence: 'HIGH',
              recommendedActionId: 'opt-network-verify-ethernet-cable',
              metadata: {
                adapterName: adapter.adapterName,
                description: adapter.description,
                linkSpeedMbps: adapter.linkSpeedMbps,
                maxSpeedMbps: adapter.maxSpeedMbps ?? 1000,
              },
            },
            {
              title: {
                key: 'health_finding_ethernet_link_downgraded_title',
                params: { speed: adapter.linkSpeedMbps },
              },
              evidence: {
                key: 'hf_eth_downgrade_ev',
                params: { speed: adapter.linkSpeedMbps, nominal },
              },
              explanation: {
                key: 'health_finding_ethernet_link_downgraded_explanation',
                params: {
                  adapter: adapter.adapterName || adapter.description,
                  speed: adapter.linkSpeedMbps,
                },
              },
            }
          )
        );
      }
    }
  }

  if (facts.wifiSignal?.isConnected) {
    const wifi = facts.wifiSignal;
    if (wifi.signalQualityPercent > 0 && wifi.signalQualityPercent < 45) {
      const isCritical = wifi.signalQualityPercent < 30;
      findings.push(
        buildLocalizedFinding(
          locale,
          {
            id: 'network-wifi-weak-signal',
            severity: isCritical ? 'WARNING' : 'ATTENTION',
            area: 'system',
            confidence: 'HIGH',
            recommendedActionId: 'opt-network-optimize-wifi-reception',
            metadata: {
              ssid: wifi.ssid || '',
              signalQualityPercent: wifi.signalQualityPercent,
              rssiDbm: wifi.rssiDbm,
              band: wifi.band,
              standard: wifi.standard,
            },
          },
          {
            title: {
              key: 'health_finding_wifi_weak_signal_title',
              params: { percent: wifi.signalQualityPercent },
            },
            evidence: {
              raw: `${wifi.signalQualityPercent}% (${wifi.rssiDbm} dBm, ${wifi.band} - ${wifi.standard})`,
            },
            explanation: {
              key: 'health_finding_wifi_weak_signal_explanation',
              params: {
                ssid: wifi.ssid || 'Wi-Fi',
                percent: wifi.signalQualityPercent,
                rssi: wifi.rssiDbm,
              },
            },
          }
        )
      );
    }
  }
}


// ---------------------------------------------------------------------------
// 5b. EVENT LOG HARDWARE & KERNEL HEALTH EVALUATION (TRANCHE 8D-1)
// ---------------------------------------------------------------------------

/**
 * Costanti di soglia per la severità degli eventi (PRODUCT_SEVERITY_POLICY).
 * Definite specificamente come policy deterministica di prodotto di PC Tracker, non standard Microsoft.
 */
export const WHEA_17_ATTENTION_THRESHOLD = 5;
export const WHEA_18_CRITICAL_THRESHOLD = 2;
export const WHEA_19_WARNING_THRESHOLD = 3;
export const WHEA_47_WARNING_THRESHOLD = 3;
export const DISK_7_REPEATED_THRESHOLD = 3;
export const DISPLAY_4101_FREQUENT_THRESHOLD = 3;

/**
 * Valutazione pura dei fatti del Registro Eventi di Windows (Tranche 8D-1).
 * 
 * Regole architetturali:
 * - Funzione pura: riceve facts e restituisce SEMPRE un nuovo array di HealthFinding[].
 * - Nessuna mutazione degli input.
 * - Nessun uso di Date.now() o stato globale.
 * - Availability Gate: se availability !== 'available', restituisce [].
 *   events: [] con availability !== 'available' NON indica registro pulito.
 * - Truncation Safety: se truncated === true, usa "nel campione limitato di diagnostica".
 * - Divieto categorico di parole causali non dimostrate (es. "CPU guasta", "alimentatore guasto", ecc.).
 */
export function evaluateEventLogHealth(
  facts: SystemFactsInput,
  locale: SupportedLocale = 'it'
): HealthFinding[] {
  const eventLog = facts.diagnostics?.eventLog;
  if (!eventLog || eventLog.availability !== 'available') {
    return [];
  }

  const rawEvents = eventLog.events;
  if (!rawEvents || rawEvents.length === 0) {
    return [];
  }

  const isTruncated = eventLog.truncated ?? false;
  const findings: HealthFinding[] = [];

  const buildEvSpec = (
    count: number,
    descKey: TranslationKey,
    descParams?: TranslationParams
  ): LocalizedFieldSpec => ({
    key: isTruncated ? 'diag_ev_truncated' : 'diag_ev_full',
    params: { count, description: translate(locale, descKey, descParams) },
  });

  // A. WHEA 17 (PCIe Corrected)
  const whea17Events = rawEvents.filter(
    (e) => e.provider.toLowerCase().includes('whea') && e.eventId === 17
  );
  if (whea17Events.length > 0) {
    const count = whea17Events.length;
    const isRepeated = count >= WHEA_17_ATTENTION_THRESHOLD;
    findings.push(
      buildLocalizedFinding(
        locale,
        {
          id: isRepeated ? 'event-whea-17-repeated' : 'event-whea-17-isolated',
          severity: isRepeated ? 'ATTENTION' : 'INFO',
          area: 'system',
          confidence: 'HIGH',
          metadata: { eventId: 17, count, isTruncated },
        },
        {
          title: { key: isRepeated ? 'hf_ev_whea17_rep_title' : 'hf_ev_whea17_iso_title' },
          evidence: buildEvSpec(count, 'hf_ev_whea17_desc'),
          explanation: { key: isRepeated ? 'hf_ev_whea17_rep_expl' : 'hf_ev_whea17_iso_expl' },
        }
      )
    );
  }

  // B. WHEA 18 (Uncorrected Hardware MCE)
  const whea18Events = rawEvents.filter(
    (e) => e.provider.toLowerCase().includes('whea') && e.eventId === 18
  );
  if (whea18Events.length > 0) {
    const count = whea18Events.length;
    const isRepeated = count >= WHEA_18_CRITICAL_THRESHOLD;
    findings.push(
      buildLocalizedFinding(
        locale,
        {
          id: isRepeated ? 'event-whea-18-repeated' : 'event-whea-18-single',
          severity: isRepeated ? 'CRITICAL' : 'WARNING',
          area: 'cpu',
          confidence: 'HIGH',
          metadata: { eventId: 18, count, isTruncated },
        },
        {
          title: { key: isRepeated ? 'hf_ev_whea18_rep_title' : 'hf_ev_whea18_iso_title' },
          evidence: buildEvSpec(count, 'hf_ev_whea18_desc'),
          explanation: { key: isRepeated ? 'hf_ev_whea18_rep_expl' : 'hf_ev_whea18_iso_expl' },
        }
      )
    );
  }

  // C. WHEA 19 (Corrected Hardware MCE)
  const whea19Events = rawEvents.filter(
    (e) => e.provider.toLowerCase().includes('whea') && e.eventId === 19
  );
  if (whea19Events.length > 0) {
    const count = whea19Events.length;
    const isRepeated = count >= WHEA_19_WARNING_THRESHOLD;
    findings.push(
      buildLocalizedFinding(
        locale,
        {
          id: isRepeated ? 'event-whea-19-repeated' : 'event-whea-19-isolated',
          severity: isRepeated ? 'WARNING' : 'ATTENTION',
          area: 'cpu',
          confidence: 'HIGH',
          metadata: { eventId: 19, count, isTruncated },
        },
        {
          title: { key: isRepeated ? 'hf_ev_whea19_rep_title' : 'hf_ev_whea19_iso_title' },
          evidence: buildEvSpec(count, 'hf_ev_whea19_desc'),
          explanation: { key: isRepeated ? 'hf_ev_whea19_rep_expl' : 'hf_ev_whea19_iso_expl' },
        }
      )
    );
  }

  // D. WHEA 47 (Corrected Memory)
  const whea47Events = rawEvents.filter(
    (e) => e.provider.toLowerCase().includes('whea') && e.eventId === 47
  );
  if (whea47Events.length > 0) {
    const count = whea47Events.length;
    const isRepeated = count >= WHEA_47_WARNING_THRESHOLD;
    findings.push(
      buildLocalizedFinding(
        locale,
        {
          id: isRepeated ? 'event-whea-47-repeated' : 'event-whea-47-isolated',
          severity: isRepeated ? 'WARNING' : 'ATTENTION',
          area: 'ram',
          confidence: 'HIGH',
          metadata: { eventId: 47, count, isTruncated },
        },
        {
          title: { key: isRepeated ? 'hf_ev_whea47_rep_title' : 'hf_ev_whea47_iso_title' },
          evidence: buildEvSpec(count, 'hf_ev_whea47_desc'),
          explanation: { key: isRepeated ? 'hf_ev_whea47_rep_expl' : 'hf_ev_whea47_iso_expl' },
        }
      )
    );
  }

  // E. Kernel-Power 41 (Unclean Reboot / Bugcheck)
  const kp41Events = rawEvents.filter(
    (e) => e.provider.toLowerCase().includes('kernel-power') && e.eventId === 41
  );
  if (kp41Events.length > 0) {
    const getValidBugcheckCode = (e: EventLogNativeFact): number | null => {
      if (e.payload?.type !== 'kernelPower') return null;
      const code = e.payload.bugcheckCode;
      return typeof code === 'number' && Number.isFinite(code) && code !== 0 ? code : null;
    };

    const bugcheckEvents = kp41Events.filter((e) => getValidBugcheckCode(e) !== null);
    const nonBugcheckEvents = kp41Events.filter((e) => getValidBugcheckCode(e) === null);

    if (nonBugcheckEvents.length > 0) {
      const count = nonBugcheckEvents.length;
      findings.push(
        buildLocalizedFinding(
          locale,
          {
            id: 'event-kp41-unclean-reboot',
            severity: 'ATTENTION',
            area: 'system',
            confidence: 'HIGH',
            metadata: { eventId: 41, bugcheckCode: 0, count, isTruncated },
          },
          {
            title: { key: 'hf_ev_kp41_unclean_title' },
            evidence: buildEvSpec(count, 'hf_ev_kp41_unclean_desc'),
            explanation: { key: 'hf_ev_kp41_unclean_expl' },
          }
        )
      );
    }

    if (bugcheckEvents.length > 0) {
      const count = bugcheckEvents.length;
      const sampleBugcheck = getValidBugcheckCode(bugcheckEvents[0])!;
      const hexCode = `0x${sampleBugcheck.toString(16).toUpperCase()}`;
      findings.push(
        buildLocalizedFinding(
          locale,
          {
            id: 'event-kp41-bugcheck',
            severity: 'WARNING',
            area: 'system',
            confidence: 'HIGH',
            metadata: { eventId: 41, bugcheckCode: sampleBugcheck, count, isTruncated },
          },
          {
            title: { key: 'hf_ev_kp41_bug_title' },
            evidence: buildEvSpec(count, 'hf_ev_kp41_bug_desc', { hexCode }),
            explanation: { key: 'hf_ev_kp41_bug_expl', params: { hexCode } },
          }
        )
      );
    }
  }

  // F. Disk 7 (Bad Block)
  const disk7Events = rawEvents.filter(
    (e) => e.provider.toLowerCase() === 'disk' && e.eventId === 7
  );
  if (disk7Events.length > 0) {
    const count = disk7Events.length;
    const hasCorroboratedSmart = (facts.smartDisks || []).some(
      (d) => d.readErrorsTotal > 0 || d.writeErrorsTotal > 0
    );
    const hasCorroboratedDevFault = (facts.diagnostics?.deviceProblems?.devicesWithProblems || []).some(
      (d) => (d.severity === 'critical' || d.severity === 'warning') && d.deviceId.toLowerCase().includes('disk')
    );
    const isRepeatedOrCorroborated =
      count >= DISK_7_REPEATED_THRESHOLD || hasCorroboratedSmart || hasCorroboratedDevFault;
    const target =
      disk7Events[0].targetContext || translate(locale, 'hf_ev_disk7_target_fallback');

    findings.push(
      buildLocalizedFinding(
        locale,
        {
          id: isRepeatedOrCorroborated ? 'event-disk-7-repeated' : 'event-disk-7-isolated',
          severity: isRepeatedOrCorroborated ? 'WARNING' : 'ATTENTION',
          area: 'storage',
          confidence: 'HIGH',
          recommendedActionId: 'chkdsk-scan',
          metadata: { eventId: 7, count, isTruncated },
        },
        {
          title: { key: isRepeatedOrCorroborated ? 'hf_ev_disk7_rep_title' : 'hf_ev_disk7_iso_title' },
          evidence: buildEvSpec(count, 'hf_ev_disk7_desc', { target }),
          explanation: { key: isRepeatedOrCorroborated ? 'hf_ev_disk7_rep_expl' : 'hf_ev_disk7_iso_expl' },
        }
      )
    );
  }

  // G. Disk 11 (Controller Communication Error)
  const disk11Events = rawEvents.filter(
    (e) => e.provider.toLowerCase() === 'disk' && e.eventId === 11
  );
  if (disk11Events.length > 0) {
    const count = disk11Events.length;
    const target =
      disk11Events[0].targetContext || translate(locale, 'hf_ev_disk11_target_fallback');
    findings.push(
      buildLocalizedFinding(
        locale,
        {
          id: 'event-disk-11-communication',
          severity: 'ATTENTION',
          area: 'storage',
          confidence: 'MEDIUM',
          metadata: { eventId: 11, count, isTruncated },
        },
        {
          title: { key: 'hf_ev_disk11_title' },
          evidence: buildEvSpec(count, 'hf_ev_disk11_desc', { target }),
          explanation: { key: 'hf_ev_disk11_expl' },
        }
      )
    );
  }

  // H. Disk 51 (Paging Operation Error)
  const disk51Events = rawEvents.filter(
    (e) => e.provider.toLowerCase() === 'disk' && e.eventId === 51
  );
  if (disk51Events.length > 0) {
    const count = disk51Events.length;
    const target =
      disk51Events[0].targetContext || translate(locale, 'hf_ev_disk51_target_fallback');
    findings.push(
      buildLocalizedFinding(
        locale,
        {
          id: 'event-disk-51-paging',
          severity: 'ATTENTION',
          area: 'storage',
          confidence: 'MEDIUM',
          metadata: { eventId: 51, count, isTruncated },
        },
        {
          title: { key: 'hf_ev_disk51_title' },
          evidence: buildEvSpec(count, 'hf_ev_disk51_desc', { target }),
          explanation: { key: 'hf_ev_disk51_expl' },
        }
      )
    );
  }

  // I. NTFS 55 (Filesystem Structure Corrupted)
  const ntfs55Events = rawEvents.filter(
    (e) => e.provider.toLowerCase() === 'ntfs' && e.eventId === 55
  );
  if (ntfs55Events.length > 0) {
    const count = ntfs55Events.length;
    const target =
      ntfs55Events[0].targetContext || translate(locale, 'hf_ev_ntfs_target_fallback');
    findings.push(
      buildLocalizedFinding(
        locale,
        {
          id: 'event-ntfs-55-corruption',
          severity: 'WARNING',
          area: 'storage',
          confidence: 'HIGH',
          recommendedActionId: 'chkdsk-scan',
          metadata: { eventId: 55, count, isTruncated },
        },
        {
          title: { key: 'hf_ev_ntfs55_title' },
          evidence: buildEvSpec(count, 'hf_ev_ntfs55_desc', { target }),
          explanation: { key: 'hf_ev_ntfs55_expl' },
        }
      )
    );
  }

  // J. NTFS 98 (Filesystem Check / Verification Signal)
  const ntfs98Events = rawEvents.filter(
    (e) => e.provider.toLowerCase() === 'ntfs' && e.eventId === 98
  );
  if (ntfs98Events.length > 0) {
    const count = ntfs98Events.length;
    const target =
      ntfs98Events[0].targetContext || translate(locale, 'hf_ev_ntfs_target_fallback');
    const isCheckRequired = ntfs98Events.some(
      (e) =>
        e.level === 3 ||
        (e.payload?.type === 'ntfs' &&
          e.payload.repairHint &&
          /check|scan|repair|corrupt|chkdsk/i.test(e.payload.repairHint)) ||
        (e.targetContext && /check|repair|scan|corrupt|required/i.test(e.targetContext))
    );

    if (isCheckRequired) {
      findings.push(
        buildLocalizedFinding(
          locale,
          {
            id: 'event-ntfs-98-check-required',
            severity: 'ATTENTION',
            area: 'storage',
            confidence: 'HIGH',
            recommendedActionId: 'chkdsk-scan',
            metadata: { eventId: 98, count, checkRequired: true, isTruncated },
          },
          {
            title: { key: 'hf_ev_ntfs98_req_title' },
            evidence: buildEvSpec(count, 'hf_ev_ntfs98_req_desc', { target }),
            explanation: { key: 'hf_ev_ntfs98_req_expl' },
          }
        )
      );
    } else {
      findings.push(
        buildLocalizedFinding(
          locale,
          {
            id: 'event-ntfs-98-verified',
            severity: 'INFO',
            area: 'storage',
            confidence: 'HIGH',
            metadata: { eventId: 98, count, checkRequired: false, isTruncated },
          },
          {
            title: { key: 'hf_ev_ntfs98_ok_title' },
            evidence: buildEvSpec(count, 'hf_ev_ntfs98_ok_desc', { target }),
            explanation: { key: 'hf_ev_ntfs98_ok_expl' },
          }
        )
      );
    }
  }

  // K. Display 4101 (TDR Driver Reset)
  const display4101Events = rawEvents.filter(
    (e) => e.provider.toLowerCase() === 'display' && e.eventId === 4101
  );
  if (display4101Events.length > 0) {
    const count = display4101Events.length;
    const isFrequent = count >= DISPLAY_4101_FREQUENT_THRESHOLD;
    const driverName =
      (display4101Events[0].payload?.type === 'display' && display4101Events[0].payload.driverName) ||
      display4101Events[0].targetContext ||
      translate(locale, 'hf_ev_tdr_driver_fallback');

    findings.push(
      buildLocalizedFinding(
        locale,
        {
          id: isFrequent ? 'event-display-tdr-frequent' : 'event-display-tdr-isolated',
          severity: isFrequent ? 'WARNING' : 'ATTENTION',
          area: 'gpu',
          confidence: 'HIGH',
          recommendedActionId: 'clean-shader-cache',
          metadata: { eventId: 4101, count, isTruncated },
        },
        {
          title: { key: isFrequent ? 'hf_ev_tdr_freq_title' : 'hf_ev_tdr_iso_title' },
          evidence: buildEvSpec(count, 'hf_ev_tdr_desc', { driver: driverName }),
          explanation: { key: isFrequent ? 'hf_ev_tdr_freq_expl' : 'hf_ev_tdr_iso_expl' },
        }
      )
    );
  }

  return findings;
}

// ---------------------------------------------------------------------------
// 5c. WINDOWS SERVICES HEALTH EVALUATION (TRANCHE 8D-2)
// ---------------------------------------------------------------------------

export function evaluateWindowsServicesHealth(
  facts: SystemFactsInput,
  locale: SupportedLocale = 'it'
): HealthFinding[] {
  const systemServices = facts.diagnostics?.systemServices;
  if (!systemServices || systemServices.availability !== 'available') {
    return [];
  }

  const rawServices = systemServices.services;
  if (!rawServices || rawServices.length === 0) {
    return [];
  }

  const serviceMap = new Map<string, WindowsServiceNativeFact>();
  for (const s of rawServices) {
    if (!serviceMap.has(s.serviceName)) {
      serviceMap.set(s.serviceName, s);
    }
  }

  const findings: HealthFinding[] = [];

  const formatExitDetail = (win32ExitCode: number, serviceSpecificExitCode?: number | null): string => {
    if (win32ExitCode === 0) return '';
    return serviceSpecificExitCode != null
      ? translate(locale, 'hf_svc_exit_detail_spec', {
          exitCode: win32ExitCode,
          specificCode: serviceSpecificExitCode,
        })
      : translate(locale, 'hf_svc_exit_detail', { exitCode: win32ExitCode });
  };

  const formatSpecSuffix = (serviceSpecificExitCode?: number | null): string =>
    serviceSpecificExitCode != null
      ? translate(locale, 'hf_svc_spec_suffix', { specificCode: serviceSpecificExitCode })
      : '';

  for (const item of WINDOWS_SERVICES_CATALOG) {
    const service = serviceMap.get(item.serviceName);
    if (!service) continue;

    const { serviceName, currentState, startType, win32ExitCode, serviceSpecificExitCode } = service;
    const specSuffix = formatSpecSuffix(serviceSpecificExitCode);

    if (serviceName === 'EventLog') {
      if (currentState === 'stopped') {
        const exitDetail = formatExitDetail(win32ExitCode, serviceSpecificExitCode);
        findings.push(
          buildLocalizedFinding(
            locale,
            {
              id: 'service-eventlog-stopped',
              severity: 'CRITICAL',
              area: 'system',
              confidence: 'HIGH',
              metadata: {
                serviceName: 'EventLog',
                currentState,
                win32ExitCode,
                ...(serviceSpecificExitCode != null ? { serviceSpecificExitCode } : {}),
              },
            },
            {
              title: { key: 'hf_svc_eventlog_stop_title' },
              evidence: { key: 'hf_svc_eventlog_stop_ev', params: { exitDetail } },
              explanation: { key: 'hf_svc_eventlog_stop_expl' },
            }
          )
        );
      } else if (win32ExitCode !== 0) {
        findings.push(
          buildLocalizedFinding(
            locale,
            {
              id: 'service-eventlog-abnormal-exit',
              severity: 'WARNING',
              area: 'system',
              confidence: 'HIGH',
              metadata: {
                serviceName: 'EventLog',
                win32ExitCode,
                ...(serviceSpecificExitCode != null ? { serviceSpecificExitCode } : {}),
              },
            },
            {
              title: { key: 'hf_svc_eventlog_err_title' },
              evidence: {
                key: 'hf_svc_err_ev_generic',
                params: { serviceName: 'EventLog', exitCode: win32ExitCode, specSuffix },
              },
              explanation: {
                key: 'hf_svc_err_expl_named',
                params: { serviceName: 'EventLog', exitCode: win32ExitCode },
              },
            }
          )
        );
      }
    } else if (serviceName === 'Winmgmt') {
      if (currentState === 'stopped') {
        const exitDetail = formatExitDetail(win32ExitCode, serviceSpecificExitCode);
        findings.push(
          buildLocalizedFinding(
            locale,
            {
              id: 'service-winmgmt-stopped',
              severity: 'WARNING',
              area: 'system',
              confidence: 'HIGH',
              metadata: {
                serviceName: 'Winmgmt',
                currentState,
                win32ExitCode,
                ...(serviceSpecificExitCode != null ? { serviceSpecificExitCode } : {}),
              },
            },
            {
              title: { key: 'hf_svc_winmgmt_stop_title' },
              evidence: { key: 'hf_svc_winmgmt_stop_ev', params: { exitDetail } },
              explanation: { key: 'hf_svc_winmgmt_stop_expl' },
            }
          )
        );
      } else if (win32ExitCode !== 0) {
        findings.push(
          buildLocalizedFinding(
            locale,
            {
              id: 'service-winmgmt-abnormal-exit',
              severity: 'WARNING',
              area: 'system',
              confidence: 'HIGH',
              metadata: {
                serviceName: 'Winmgmt',
                win32ExitCode,
                ...(serviceSpecificExitCode != null ? { serviceSpecificExitCode } : {}),
              },
            },
            {
              title: { key: 'hf_svc_winmgmt_err_title' },
              evidence: {
                key: 'hf_svc_err_ev_generic',
                params: { serviceName: 'Winmgmt', exitCode: win32ExitCode, specSuffix },
              },
              explanation: {
                key: 'hf_svc_err_expl_named',
                params: { serviceName: 'Winmgmt', exitCode: win32ExitCode },
              },
            }
          )
        );
      }
    } else if (serviceName === 'VSS') {
      if (startType === 'disabled') {
        findings.push(
          buildLocalizedFinding(
            locale,
            {
              id: 'service-vss-disabled',
              severity: 'ATTENTION',
              area: 'system',
              confidence: 'HIGH',
              metadata: { serviceName: 'VSS', startType: 'disabled' },
            },
            {
              title: { key: 'hf_svc_vss_dis_title' },
              evidence: { key: 'hf_svc_vss_dis_ev' },
              explanation: { key: 'hf_svc_vss_dis_expl' },
            }
          )
        );
      }
      if (win32ExitCode !== 0) {
        findings.push(
          buildLocalizedFinding(
            locale,
            {
              id: 'service-vss-abnormal-exit',
              severity: 'WARNING',
              area: 'system',
              confidence: 'HIGH',
              metadata: {
                serviceName: 'VSS',
                win32ExitCode,
                ...(serviceSpecificExitCode != null ? { serviceSpecificExitCode } : {}),
              },
            },
            {
              title: { key: 'hf_svc_vss_err_title' },
              evidence: {
                key: 'hf_svc_term_ev_generic',
                params: { serviceName: 'VSS', exitCode: win32ExitCode, specSuffix },
              },
              explanation: {
                key: 'hf_svc_vss_err_expl',
                params: { exitCode: win32ExitCode },
              },
            }
          )
        );
      }
    } else if (serviceName === 'wuauserv' || serviceName === 'TrustedInstaller') {
      if (win32ExitCode !== 0) {
        findings.push(
          buildLocalizedFinding(
            locale,
            {
              id: `service-${serviceName.toLowerCase()}-abnormal-exit`,
              severity: 'WARNING',
              area: 'system',
              confidence: 'HIGH',
              metadata: {
                serviceName,
                win32ExitCode,
                ...(serviceSpecificExitCode != null ? { serviceSpecificExitCode } : {}),
              },
            },
            {
              title: {
                key: 'hf_svc_generic_err_title',
                params: { displayName: service.displayName || serviceName },
              },
              evidence: {
                key: 'hf_svc_term_ev_generic',
                params: { serviceName, exitCode: win32ExitCode, specSuffix },
              },
              explanation: {
                key: 'hf_svc_generic_err_expl',
                params: { exitCode: win32ExitCode },
              },
            }
          )
        );
      }
    } else if (serviceName === 'WinDefend') {
      if (win32ExitCode !== 0) {
        findings.push(
          buildLocalizedFinding(
            locale,
            {
              id: 'service-windefend-abnormal-exit',
              severity: 'WARNING',
              area: 'system',
              confidence: 'HIGH',
              metadata: {
                serviceName: 'WinDefend',
                win32ExitCode,
                ...(serviceSpecificExitCode != null ? { serviceSpecificExitCode } : {}),
              },
            },
            {
              title: { key: 'hf_svc_windefend_err_title' },
              evidence: {
                key: 'hf_svc_term_ev_generic',
                params: { serviceName: 'WinDefend', exitCode: win32ExitCode, specSuffix },
              },
              explanation: {
                key: 'hf_svc_windefend_err_expl',
                params: { exitCode: win32ExitCode },
              },
            }
          )
        );
      }
    }
  }

  return findings;
}

// ---------------------------------------------------------------------------
// 5b. CORRELATION ENRICHMENT & ANTI-DOUBLE-PENALTY ENGINE (Tranche 8D-3)
// ---------------------------------------------------------------------------

/**
 * Rango semantico deterministico per la selezione dell'Anchor Finding (Tranche 8D-3).
 * Precedenza hardware-first oggettiva:
 * Rank 1: Device node faults fisici (device-fault-*)
 * Rank 2: Telemetria diretta e SMART (smart-*, gpu-temp-*, ram-available-*, etc.)
 * Rank 3: Event Log del sistema operativo (event-*)
 * Rank 4: Servizi di sistema Windows (service-*)
 * Rank 5: Manutenzione / Integrità file / Sicurezza (maintenance-*, sysfiles-*, etc.)
 */
export function getFindingSemanticRank(finding: HealthFinding): number {
  const id = finding.id.toLowerCase();
  if (id.startsWith('device-fault-')) return 1;
  if (
    id.startsWith('smart-') ||
    id.startsWith('storage-') ||
    id.startsWith('gpu-temp-') ||
    id.startsWith('gpu-load-') ||
    id.startsWith('gpu-baseline-') ||
    id.startsWith('gpu-hotspot-') ||
    id.startsWith('gpu-vram-saturation-') ||
    id.startsWith('cpu-temp-') ||
    id.startsWith('cpu-load-') ||
    id.startsWith('ram-') ||
    id.startsWith('memory-commit-') ||
    id.startsWith('drive-low-space-') ||
    id.startsWith('display-') ||
    id.startsWith('audio-') ||
    id.startsWith('network-')
  ) {
    return 2;
  }
  if (id.startsWith('event-')) return 3;
  if (id.startsWith('service-')) return 4;
  if (
    id.startsWith('maint-') ||
    id.startsWith('maintenance-') ||
    id.startsWith('system-sfc-') ||
    id.startsWith('system-reboot-pending') ||
    id.startsWith('startup-apps-') ||
    id.startsWith('sysfiles-') ||
    id.startsWith('sec-') ||
    id.startsWith('security-') ||
    id.startsWith('recycle-bin-') ||
    id.startsWith('winget-')
  ) {
    return 5;
  }
  return 99;
}

/**
 * Normalizza il wording di evidenze e spiegazioni per garantire anti-causalità assoluta (FASE 8).
 * Sostituisce espressioni categoriche temporali non dimostrate con formule neutre in tutte e 6 le lingue.
 */
export function sanitizeCorrelationWording(
  text?: string | null,
  locale: SupportedLocale = 'it'
): string {
  if (!text) return '';
  const cpuTuningNeutral = translate(locale, 'health_sanitize_cpu_tuning');
  const coexistenceNeutral = translate(locale, 'health_sanitize_coexistence');
  return text
    .replace(/profilo\s+di\s+undervolt\s+attivo/gi, cpuTuningNeutral)
    .replace(/profilo\s+undervolt\s+attivo/gi, cpuTuningNeutral)
    .replace(/undervolt\s+attivo/gi, cpuTuningNeutral)
    .replace(/active\s+undervolt\s+profile/gi, cpuTuningNeutral)
    .replace(/active\s+undervolt/gi, cpuTuningNeutral)
    .replace(/perfil\s+de\s+undervolt\s+activo/gi, cpuTuningNeutral)
    .replace(/profil\s+d['’]undervolt\s+actif/gi, cpuTuningNeutral)
    .replace(/aktives\s+undervolt(?:ing)?-?profil/gi, cpuTuningNeutral)
    .replace(/启用中的降压配置|活跃降压配置/g, cpuTuningNeutral)
    .replace(/coincidenza\s+temporale/gi, coexistenceNeutral)
    .replace(/temporal\s+coincidence/gi, coexistenceNeutral)
    .replace(/coincidencia\s+temporal/gi, coexistenceNeutral)
    .replace(/coïncidence\s+temporelle/gi, coexistenceNeutral)
    .replace(/zeitlicher\s+zusammenhang/gi, coexistenceNeutral)
    .replace(/时间巧合/g, coexistenceNeutral);
}

const STRENGTH_SORT_ORDER: Record<CorrelationStrength, number> = {
  DIRECT_MATCH: 0,
  RELATED_SIGNAL: 1,
  WEAK_CONTEXT: 2,
  NO_CORRELATION: 3,
};

/**
 * Ordina deterministicamente le correlazioni associate a un finding:
 * DIRECT_MATCH > RELATED_SIGNAL > WEAK_CONTEXT > NO_CORRELATION
 * A parità di forza: ordine alfabetico per correlationId (FASE 9).
 */
export function sortCorrelationEvidence(
  items: HealthFindingCorrelationEvidence[]
): HealthFindingCorrelationEvidence[] {
  return [...items].sort((a, b) => {
    const sDiff = (STRENGTH_SORT_ORDER[a.strength] ?? 3) - (STRENGTH_SORT_ORDER[b.strength] ?? 3);
    if (sDiff !== 0) return sDiff;
    return a.correlationId.localeCompare(b.correlationId);
  });
}

/**
 * Verifica deterministica se un finding primario è compatibile con una correlazione diagnostica.
 */
export function isFindingCompatibleWithCorrelation(
  finding: HealthFinding,
  correlation: DiagnosticCorrelation
): boolean {
  const cId = correlation.id.toLowerCase();
  const fId = finding.id.toLowerCase();

  // Se la correlazione targetizza esplicitamente questo finding ID
  if (cId.includes(fId)) {
    return true;
  }

  // 1. GPU & DISPLAY TDR
  if (cId.startsWith('correlation:gpu:')) {
    if (fId.startsWith('event-display-tdr-')) return true;
    if (fId.startsWith('device-fault-')) {
      if (finding.area === 'gpu') return true;
      if (cId.includes('device_driver_match') || cId.includes('tdr_hardware_signal')) {
        const devId = (finding.metadata?.deviceId as string)?.toLowerCase() || '';
        if (
          devId.includes('pci\\ven_10de') ||
          devId.includes('pci\\ven_1002') ||
          devId.includes('pci\\ven_8086')
        ) return true;
        if (
          finding.title.toLowerCase().includes('gpu') ||
          finding.title.toLowerCase().includes('video') ||
          finding.title.toLowerCase().includes('grafic')
        ) return true;
        if (finding.area === 'system') return true;
      }
    }
    if (fId.startsWith('gpu-temp-') || fId.startsWith('gpu-load-')) return true;
    if (finding.area === 'gpu') return true;
  }

  // 2. STORAGE (Bad blocks, controller, paging, NTFS)
  if (cId.startsWith('correlation:storage:')) {
    if (cId.includes('bad_blocks')) {
      if (fId.startsWith('event-disk-7-')) return true;
      if (fId.startsWith('smart-')) return true;
      if (
        fId.startsWith('device-fault-') &&
        (finding.area === 'storage' ||
          finding.title.toLowerCase().includes('disk') ||
          finding.title.toLowerCase().includes('disco'))
      ) return true;
    }
    if (cId.includes('controller')) {
      if (fId.startsWith('event-disk-11-')) return true;
      if (fId.startsWith('smart-')) return true;
      if (
        fId.startsWith('device-fault-') &&
        (finding.area === 'storage' ||
          finding.title.toLowerCase().includes('disk') ||
          finding.title.toLowerCase().includes('disco'))
      ) return true;
    }
    if (cId.includes('paging_io')) {
      if (fId.startsWith('event-disk-51-')) return true;
      if (fId.startsWith('memory-commit-')) return true;
    }
    if (cId.includes('ntfs_filesystem_corruption')) {
      if (fId === 'event-ntfs-55-corruption') return true;
    }
    if (cId.includes('ntfs_maintenance_check')) {
      if (fId === 'event-ntfs-98-check-required') return true;
    }
    if (cId.includes('ntfs_verified_healthy')) {
      if (fId === 'event-ntfs-98-verified') return true;
    }
    if (finding.area === 'storage') return true;
  }

  // 3. WHEA / CPU / TUNING
  if (cId.includes('whea_17') || cId.includes('whea_signal_17')) {
    if (fId.startsWith('event-whea-17-')) return true;
  }
  if (cId.includes('whea_18') || cId.includes('whea_signal_18')) {
    if (fId.startsWith('event-whea-18-')) return true;
  }
  if (cId.includes('whea_19') || cId.includes('whea_signal_19')) {
    if (fId.startsWith('event-whea-19-')) return true;
  }
  if (cId.includes('whea_47') || cId.includes('whea_signal_47')) {
    if (fId.startsWith('event-whea-47-')) return true;
  }
  if (cId.includes('whea_') && fId.startsWith('event-whea-')) {
    return true;
  }

  // 4. KERNEL-POWER 41
  if (cId.startsWith('correlation:system:kernel_power_bugcheck:')) {
    if (fId === 'event-kp41-bugcheck' || fId.startsWith('event-kp41-')) return true;
  }

  // 5. WINDOWS SERVICES
  if (cId.startsWith('correlation:system:service_exit_error:')) {
    if (fId.startsWith('service-')) {
      const parts = cId.split(':');
      const servName = parts[parts.length - 1];
      if (servName && fId.includes(servName)) return true;
      const metaServ = (finding.metadata?.serviceName as string)?.toLowerCase();
      if (metaServ && servName && metaServ === servName) return true;
    }
  }

  // Fallback semantico per mock o test custom con stessa area
  if (correlation.affectedArea === finding.area) {
    return true;
  }

  return false;
}

/**
 * Associa un'evidenza di correlazione a un finding primario.
 * Deduplica per correlationId e preserva eventuali dati di assorbimento.
 */
function attachCorrelationToFinding(
  finding: HealthFinding,
  evidence: HealthFindingCorrelationEvidence
): void {
  if (!finding.correlations) {
    finding.correlations = [];
  }
  const existingIdx = finding.correlations.findIndex((c) => c.correlationId === evidence.correlationId);
  if (existingIdx >= 0) {
    if (evidence.absorbedFinding && !finding.correlations[existingIdx].absorbedFinding) {
      finding.correlations[existingIdx] = evidence;
    }
  } else {
    finding.correlations.push(evidence);
  }
}

/**
 * Seleziona deterministicamente il miglior finding primario per una correlazione (RELATED_SIGNAL / WEAK_CONTEXT).
 */
function selectBestFindingForCorrelation(
  candidates: HealthFinding[],
  correlation: DiagnosticCorrelation
): HealthFinding | undefined {
  if (candidates.length === 0) return undefined;
  if (candidates.length === 1) return candidates[0];

  const cId = correlation.id.toLowerCase();
  for (const f of candidates) {
    if (cId.includes(f.id.toLowerCase())) {
      return f;
    }
  }

  // Ordina per rango semantico crescente (priorità hardware/telemetria)
  const sorted = [...candidates].sort(
    (a, b) => getFindingSemanticRank(a) - getFindingSemanticRank(b)
  );
  return sorted[0];
}

/**
 * Motore Puro di Arricchimento Correlazioni e Anti-Doppia Penalità (Tranche 8D-3).
 *
 * Riceve i finding primari (8D-1 / 8D-2) e le correlazioni diagnostiche pure (8C),
 * e produce un nuovo array di finding arricchiti senza mutazioni degli input.
 *
 * REGOLE ASSOLUTE:
 * 1. Severity dell'Anchor RIGOROSAMENTE IMMUTABILE.
 * 2. Precedenza semantica hardware-first per la selezione dell'Anchor (Rank 1 > Rank 2 > Rank 3 > Rank 4 > Rank 5).
 * 3. Safe-fail: Se non esiste anchor univoco o i candidati hanno lo stesso rango -> NESSUN assorbimento.
 * 4. Zero perdita dati: tutti i dati del secondario assorbito confluiscono in absorbedFinding.
 * 5. Zero double penalty: il secondario assorbito è escluso dall'array finale.
 * 6. Preservazione dell'ordine canonico dei finding primari.
 * 7. Ordinamento deterministico di correlations[]: DIRECT_MATCH > RELATED_SIGNAL > WEAK_CONTEXT > NO_CORRELATION, poi alfabetico.
 * 8. Wording anti-causale garantito.
 */
export function enrichFindingsWithCorrelations(
  primaryFindings: HealthFinding[],
  correlations: DiagnosticCorrelation[],
  locale: SupportedLocale = 'it'
): HealthFinding[] {
  if (!primaryFindings || primaryFindings.length === 0) {
    return [];
  }

  // Deep clone preliminare per garantire assoluta immutabilità degli input (P8)
  const workingFindings: HealthFinding[] = primaryFindings.map((f) => ({
    ...f,
    metadata: f.metadata ? { ...f.metadata } : undefined,
    correlations: f.correlations
      ? f.correlations.map((c) => ({
          ...c,
          absorbedFinding: c.absorbedFinding
            ? {
                ...c.absorbedFinding,
                metadata: c.absorbedFinding.metadata
                  ? { ...c.absorbedFinding.metadata }
                  : undefined,
              }
            : undefined,
        }))
      : undefined,
  }));

  if (!correlations || correlations.length === 0) {
    return workingFindings;
  }

  // Deduplicazione delle correlazioni in input preservando il primo riscontro
  const uniqueCorrelations: DiagnosticCorrelation[] = [];
  const seenCorrelationIds = new Set<string>();
  for (const c of correlations) {
    if (!seenCorrelationIds.has(c.id)) {
      seenCorrelationIds.add(c.id);
      uniqueCorrelations.push(c);
    }
  }

  const absorbedFindingIds = new Set<string>();

  for (const correlation of uniqueCorrelations) {
    if (correlation.strength === 'NO_CORRELATION') {
      continue;
    }

    // Trova i finding compatibili non ancora assorbiti
    const compatible = workingFindings.filter(
      (f) => !absorbedFindingIds.has(f.id) && isFindingCompatibleWithCorrelation(f, correlation)
    );

    if (compatible.length === 0) {
      // Nessun finding primario compatibile: correlation ignorata nel Health output
      continue;
    }

    const sanitizedTitle = sanitizeCorrelationWording(correlation.title, locale);
    const sanitizedHardwareEvidence = sanitizeCorrelationWording(correlation.hardwareEvidence, locale);
    const sanitizedEventEvidence = sanitizeCorrelationWording(correlation.eventEvidence, locale);
    const sanitizedExplanation = sanitizeCorrelationWording(correlation.explanation, locale);

    if (correlation.strength === 'DIRECT_MATCH') {
      if (compatible.length >= 2) {
        // Calcola rank semantico
        const ranked = compatible.map((f) => ({
          finding: f,
          rank: getFindingSemanticRank(f),
        }));

        ranked.sort((a, b) => a.rank - b.rank);
        const minRank = ranked[0].rank;
        const topCandidates = ranked.filter((r) => r.rank === minRank);

        // Safe-Fail: se più candidati condividono il rank minimo, ambiguità di anchor -> NESSUN assorbimento
        if (topCandidates.length > 1) {
          const target = topCandidates[0].finding;
          attachCorrelationToFinding(target, {
            correlationId: correlation.id,
            strength: 'DIRECT_MATCH',
            title: sanitizedTitle,
            hardwareEvidence: sanitizedHardwareEvidence,
            eventEvidence: sanitizedEventEvidence,
            explanation: sanitizedExplanation,
            ...(correlation.descriptors ? { descriptors: correlation.descriptors } : {}),
          });
          continue;
        }

        const anchor = topCandidates[0].finding;
        const secondaryCandidates = ranked.filter((r) => r.rank > minRank);

        // Safe-Fail: se non ci sono candidati secondari con rank inferiore
        if (secondaryCandidates.length === 0) {
          attachCorrelationToFinding(anchor, {
            correlationId: correlation.id,
            strength: 'DIRECT_MATCH',
            title: sanitizedTitle,
            hardwareEvidence: sanitizedHardwareEvidence,
            eventEvidence: sanitizedEventEvidence,
            explanation: sanitizedExplanation,
            ...(correlation.descriptors ? { descriptors: correlation.descriptors } : {}),
          });
          continue;
        }

        // Seleziona il secondario da assorbire
        const secondary = secondaryCandidates[0].finding;

        absorbedFindingIds.add(secondary.id);

        const absorbedData: AbsorbedFindingEvidence = {
          subsumedFindingId: secondary.id,
          originalSeverity: secondary.severity,
          area: secondary.area,
          title: secondary.title,
          evidence: secondary.evidence,
          explanation: secondary.explanation,
          ...(secondary.recommendedActionId ? { recommendedActionId: secondary.recommendedActionId } : {}),
          ...(secondary.metadata ? { metadata: { ...secondary.metadata } } : {}),
          ...(secondary.descriptors ? { descriptors: secondary.descriptors } : {}),
        };

        // Eredita recommendedActionId se l'anchor non ne possiede uno
        if (!anchor.recommendedActionId && secondary.recommendedActionId) {
          anchor.recommendedActionId = secondary.recommendedActionId;
        }

        // L'anchor mantiene TASSATIVAMENTE la propria severity originale (SEVERITY PRESERVATION)
        attachCorrelationToFinding(anchor, {
          correlationId: correlation.id,
          strength: 'DIRECT_MATCH',
          title: sanitizedTitle,
          hardwareEvidence: sanitizedHardwareEvidence,
          eventEvidence: sanitizedEventEvidence,
          explanation: sanitizedExplanation,
          absorbedFinding: absorbedData,
          ...(correlation.descriptors ? { descriptors: correlation.descriptors } : {}),
        });
      } else {
        // compatible.length === 1: Anchor unico senza secondario da assorbire
        const anchor = compatible[0];
        attachCorrelationToFinding(anchor, {
          correlationId: correlation.id,
          strength: 'DIRECT_MATCH',
          title: sanitizedTitle,
          hardwareEvidence: sanitizedHardwareEvidence,
          eventEvidence: sanitizedEventEvidence,
          explanation: sanitizedExplanation,
          ...(correlation.descriptors ? { descriptors: correlation.descriptors } : {}),
        });
      }
    } else {
      // RELATED_SIGNAL o WEAK_CONTEXT:
      // NON assorbono mai. Arricchiscono il miglior candidato primario compatibile.
      const target = selectBestFindingForCorrelation(compatible, correlation);
      if (target) {
        attachCorrelationToFinding(target, {
          correlationId: correlation.id,
          strength: correlation.strength,
          title: sanitizedTitle,
          hardwareEvidence: sanitizedHardwareEvidence,
          eventEvidence: sanitizedEventEvidence,
          explanation: sanitizedExplanation,
          ...(correlation.descriptors ? { descriptors: correlation.descriptors } : {}),
        });
      }
    }
  }

  // Ordina le correlazioni su ciascun finding sopravvissuto e filtra i secondari assorbiti
  const finalFindings: HealthFinding[] = [];
  for (const f of workingFindings) {
    if (!absorbedFindingIds.has(f.id)) {
      if (f.correlations && f.correlations.length > 0) {
        f.correlations = sortCorrelationEvidence(f.correlations);
      } else {
        delete f.correlations;
      }
      finalFindings.push(f);
    }
  }

  return finalFindings;
}

// ---------------------------------------------------------------------------
// 6. HEALTH REPORT & SCORE CALCULATION
// ---------------------------------------------------------------------------

function buildHealthReport(findings: HealthFinding[], evaluatedAt: string): SystemHealthReport {
  let criticalCount = 0;
  let warningCount = 0;
  let attentionCount = 0;
  let goodCount = 0;
  let infoCount = 0;

  const areaMap: Record<HealthAffectedArea, { critical: number; warning: number; attention: number; total: number }> = {
    cpu: { critical: 0, warning: 0, attention: 0, total: 0 },
    gpu: { critical: 0, warning: 0, attention: 0, total: 0 },
    ram: { critical: 0, warning: 0, attention: 0, total: 0 },
    storage: { critical: 0, warning: 0, attention: 0, total: 0 },
    thermal: { critical: 0, warning: 0, attention: 0, total: 0 },
    maintenance: { critical: 0, warning: 0, attention: 0, total: 0 },
    system: { critical: 0, warning: 0, attention: 0, total: 0 },
    security: { critical: 0, warning: 0, attention: 0, total: 0 },
  };

  for (const f of findings) {
    areaMap[f.area].total += 1;
    switch (f.severity) {
      case 'CRITICAL':
        criticalCount++;
        areaMap[f.area].critical += 1;
        break;
      case 'WARNING':
        warningCount++;
        areaMap[f.area].warning += 1;
        break;
      case 'ATTENTION':
        attentionCount++;
        areaMap[f.area].attention += 1;
        break;
      case 'GOOD':
        goodCount++;
        break;
      case 'INFO':
        infoCount++;
        break;
    }
  }

  // Calcolo del punteggio sintetico:
  // Base 100
  // -25 per ogni CRITICAL
  // -12 per ogni WARNING
  // -4 per ogni ATTENTION
  const penalty = criticalCount * 25 + warningCount * 12 + attentionCount * 4;
  const healthScore = Math.max(0, Math.min(100, 100 - penalty));

  // Stato generale deterministico
  let overallStatus: SystemHealthReport['overallStatus'] = 'healthy';
  if (criticalCount > 0 || healthScore < 50) {
    overallStatus = 'critical';
  } else if (warningCount > 0 || healthScore < 75) {
    overallStatus = 'warning';
  } else if (attentionCount > 0 || healthScore < 90) {
    overallStatus = 'attention';
  }

  // Ripartizione per area
  const areaBreakdown = Object.entries(areaMap).reduce(
    (acc, [areaKey, counts]) => {
      const area = areaKey as HealthAffectedArea;
      let status: AreaHealthSummary['status'] = 'healthy';
      if (counts.critical > 0) status = 'critical';
      else if (counts.warning > 0) status = 'warning';
      else if (counts.attention > 0) status = 'attention';

      acc[area] = {
        status,
        findingsCount: counts.total,
      };
      return acc;
    },
    {} as Record<HealthAffectedArea, AreaHealthSummary>
  );

  return {
    evaluatedAt,
    overallStatus,
    healthScore,
    summary: {
      criticalCount,
      warningCount,
      attentionCount,
      goodCount,
      infoCount,
    },
    findings,
    areaBreakdown,
  };
}

// ---------------------------------------------------------------------------
// 7. DIAGNOSTIC COVERAGE CALCULATION (PURE FUNCTION)
// ---------------------------------------------------------------------------

/**
 * Calcola obiettivamente la Copertura Diagnostica del sistema esaminando la disponibilità
 * dei singoli canali telemetrici e diagnostici.
 * 
 * REGOLA FONDAMENTALE:
 * Le metriche 'unavailable' o 'unsupported' NON penalizzano lo Health Score.
 * "Nessuna anomalia rilevata" NON implica che tutti i sensori siano presenti o disponibili.
 */
export function computeDiagnosticCoverage(
  facts: SystemFactsInput,
  locale: SupportedLocale = 'it'
): DiagnosticCoverage {
  const channels: DiagnosticChannel[] = [];
  const mon = facts.monitoring;

  const pushChannel = (
    id: string,
    labelKey: TranslationKey,
    area: HealthAffectedArea,
    status: DiagnosticChannelStatus,
    options?: {
      source?: string;
      detailsSpec?: LocalizedFieldSpec;
    }
  ) => {
    const label = localizedText(locale, labelKey);
    const details = options?.detailsSpec ? resolveField(locale, options.detailsSpec) : undefined;
    channels.push({
      id,
      label: label.text,
      area,
      status,
      ...(options?.source ? { source: options.source } : {}),
      ...(details ? { details: details.text } : {}),
      descriptors: {
        label: label.descriptor,
        ...(details?.descriptor ? { details: details.descriptor } : {}),
      },
    });
  };

  // 1. CPU Load
  if (mon && isMetricAvailable(mon.cpu.utilizationPercent)) {
    pushChannel('cpu_load', 'dc_ch_cpu_load_label', 'cpu', 'available', {
      source: mon.cpu.utilizationPercent.source || 'Win32_Perf',
    });
  } else {
    const avail = mon?.cpu.utilizationPercent.availability;
    pushChannel(
      'cpu_load',
      'dc_ch_cpu_load_label',
      'cpu',
      (avail as DiagnosticChannelStatus) || 'unavailable',
      { detailsSpec: { key: mon ? 'dc_ch_cpu_load_unavail' : 'dc_ch_no_telemetry' } }
    );
  }

  // 2. CPU Package Temperature
  if (mon && isMetricAvailable(mon.cpu.packageTemperatureCelsius)) {
    pushChannel('cpu_temp', 'dc_ch_cpu_temp_label', 'thermal', 'available', {
      source: mon.cpu.packageTemperatureCelsius.source || 'ACPI',
    });
  } else {
    const avail = mon?.cpu.packageTemperatureCelsius.availability;
    pushChannel(
      'cpu_temp',
      'dc_ch_cpu_temp_label',
      'thermal',
      avail === 'unsupported' ? 'unsupported' : (avail as DiagnosticChannelStatus) || 'unavailable',
      { detailsSpec: { key: avail === 'unsupported' ? 'dc_ch_cpu_temp_unsup' : 'dc_ch_cpu_temp_unavail' } }
    );
  }

  // 3. CPU Package Power
  if (mon && isMetricAvailable(mon.cpu.packagePowerWatts)) {
    pushChannel('cpu_power', 'dc_ch_cpu_power_label', 'cpu', 'available', {
      source: mon.cpu.packagePowerWatts.source || 'RAPL',
    });
  } else {
    const avail = mon?.cpu.packagePowerWatts.availability;
    pushChannel(
      'cpu_power',
      'dc_ch_cpu_power_label',
      'cpu',
      avail === 'unsupported' ? 'unsupported' : (avail as DiagnosticChannelStatus) || 'unavailable',
      { detailsSpec: { key: avail === 'unsupported' ? 'dc_ch_cpu_power_unsup' : 'dc_ch_cpu_power_unavail' } }
    );
  }

  // 4. System Memory (RAM)
  if (mon && mon.memory && mon.memory.totalBytes > 0) {
    pushChannel('ram_usage', 'dc_ch_ram_label', 'ram', 'available', {
      source: 'GlobalMemoryStatusEx',
    });
  } else {
    pushChannel('ram_usage', 'dc_ch_ram_label', 'ram', 'unavailable', {
      detailsSpec: { key: 'dc_ch_ram_unavail' },
    });
  }

  // 5. GPU Telemetry & Load
  const gpus = mon?.gpus || [];
  const primaryGpu = gpus.find((g) => g.isDiscrete) || gpus[0];
  if (primaryGpu) {
    if (isMetricAvailable(primaryGpu.utilizationPercent)) {
      pushChannel('gpu_telemetry', 'dc_ch_gpu_tel_label', 'gpu', 'available', {
        source: primaryGpu.utilizationPercent.source || 'NVML',
      });
    } else {
      const avail = primaryGpu.utilizationPercent.availability;
      pushChannel(
        'gpu_telemetry',
        'dc_ch_gpu_tel_label',
        'gpu',
        (avail as DiagnosticChannelStatus) || 'unavailable',
        { detailsSpec: { key: 'dc_ch_gpu_tel_unavail' } }
      );
    }
  } else {
    const hasGpuInRig = (facts.currentRigComponents || []).some((c) => c.category === 'gpu');
    pushChannel(
      'gpu_telemetry',
      'dc_ch_gpu_tel_label',
      'gpu',
      hasGpuInRig ? 'unavailable' : 'not_detected',
      { detailsSpec: { key: hasGpuInRig ? 'dc_ch_gpu_tel_rig' : 'dc_ch_gpu_none' } }
    );
  }

  // 6. GPU Core Temperature
  if (primaryGpu) {
    if (isMetricAvailable(primaryGpu.coreTemperatureCelsius)) {
      pushChannel('gpu_temp', 'dc_ch_gpu_temp_label', 'thermal', 'available', {
        source: primaryGpu.coreTemperatureCelsius.source || 'NVML',
      });
    } else {
      const avail = primaryGpu.coreTemperatureCelsius.availability;
      pushChannel(
        'gpu_temp',
        'dc_ch_gpu_temp_label',
        'thermal',
        (avail as DiagnosticChannelStatus) || 'unavailable',
        { detailsSpec: { key: 'dc_ch_gpu_temp_unavail' } }
      );
    }
  } else {
    const hasGpuInRig = (facts.currentRigComponents || []).some((c) => c.category === 'gpu');
    pushChannel(
      'gpu_temp',
      'dc_ch_gpu_temp_label',
      'thermal',
      hasGpuInRig ? 'unavailable' : 'not_detected',
      { detailsSpec: { key: hasGpuInRig ? 'dc_ch_gpu_temp_rig' : 'dc_ch_gpu_none' } }
    );
  }

  // 7. Drive S.M.A.R.T. Reliability
  if (facts.smartDisks && facts.smartDisks.length > 0) {
    const hasPermissionIssue = facts.smartDisks.some((d) => d.smartStatus === 'permission_required');
    const isAllUnsupported = facts.smartDisks.every((d) => d.smartStatus === 'unsupported');
    const isAllNotDetected = facts.smartDisks.every((d) => d.smartStatus === 'not_detected');
    const isAllUnavailable = facts.smartDisks.every((d) => d.smartStatus === 'unavailable');
    const hasError = facts.smartDisks.some((d) => d.smartStatus === 'error');
    if (hasPermissionIssue) {
      pushChannel('storage_smart', 'dc_ch_smart_label', 'storage', 'permission_required', {
        detailsSpec: { key: 'dc_ch_smart_perm' },
      });
    } else if (isAllUnsupported) {
      pushChannel('storage_smart', 'dc_ch_smart_label', 'storage', 'unsupported', {
        detailsSpec: { key: 'dc_ch_smart_unsup' },
      });
    } else if (isAllNotDetected) {
      pushChannel('storage_smart', 'dc_ch_smart_label', 'storage', 'not_detected', {
        detailsSpec: { key: 'dc_ch_smart_notdet' },
      });
    } else if (isAllUnavailable) {
      pushChannel('storage_smart', 'dc_ch_smart_label', 'storage', 'unavailable', {
        detailsSpec: { key: 'dc_ch_smart_unavail' },
      });
    } else if (hasError) {
      pushChannel('storage_smart', 'dc_ch_smart_label', 'storage', 'error', {
        detailsSpec: { key: 'dc_ch_smart_err' },
      });
    } else {
      pushChannel('storage_smart', 'dc_ch_smart_label', 'storage', 'available', {
        source: 'StorageReliabilityCounters',
      });
    }
  } else {
    pushChannel('storage_smart', 'dc_ch_smart_label', 'storage', 'unavailable', {
      detailsSpec: { key: 'dc_ch_smart_none' },
    });
  }

  // 8. Volume Space & File Systems
  const drives = facts.drives || [];
  const monStorage = mon?.storage || [];
  if (drives.length > 0 || monStorage.length > 0) {
    pushChannel('storage_volumes', 'dc_ch_vol_label', 'storage', 'available', {
      source: 'Win32_Volume',
    });
  } else {
    pushChannel('storage_volumes', 'dc_ch_vol_label', 'storage', 'unavailable', {
      detailsSpec: { key: 'dc_ch_vol_none' },
    });
  }

  // 9. Hardware & Kernel Security Audit
  if (facts.securityAudit) {
    pushChannel('system_security', 'dc_ch_sec_label', 'security', 'available', {
      source: 'WMI_Security',
    });
  } else {
    pushChannel('system_security', 'dc_ch_sec_label', 'security', 'unavailable', {
      detailsSpec: { key: 'dc_ch_sec_none' },
    });
  }

  // 10. Windows System File Integrity (SFC)
  if (facts.systemFilesStatus === 'clean' || facts.systemFilesStatus === 'corrupted') {
    pushChannel('system_files', 'dc_ch_sfc_label', 'system', 'available', {
      source: 'SFC_Verify',
    });
  } else if (facts.systemFilesStatus === 'requires_elevation') {
    pushChannel('system_files', 'dc_ch_sfc_label', 'system', 'permission_required', {
      detailsSpec: { key: 'dc_ch_sfc_perm' },
    });
  } else {
    pushChannel('system_files', 'dc_ch_sfc_label', 'system', 'unavailable', {
      detailsSpec: { key: 'dc_ch_sfc_none' },
    });
  }

  // 11. Hardware Devices & Driver Status
  const devFacts = facts.diagnostics?.deviceProblems;
  if (devFacts && devFacts.availability === 'available') {
    pushChannel('device_faults', 'dc_ch_dev_label', 'system', 'available', {
      source: devFacts.source || 'CM_Get_DevNode_Status',
      detailsSpec: {
        key: 'dc_ch_dev_ok',
        params: { scanned: devFacts.totalDevicesScanned, problems: devFacts.problemCount },
      },
    });
  } else {
    const status = (devFacts?.availability as DiagnosticChannelStatus) || 'unavailable';
    pushChannel('device_faults', 'dc_ch_dev_label', 'system', status, {
      detailsSpec: devFacts?.errorDetails
        ? { raw: devFacts.errorDetails }
        : { key: 'dc_ch_dev_none' },
    });
  }

  // 12. Virtual Memory Commit Space
  const memCommit = facts.diagnostics?.memoryCommit;
  if (memCommit && memCommit.availability === 'available' && memCommit.commitLimitBytes > 0) {
    pushChannel('memory_commit', 'dc_ch_commit_label', 'ram', 'available', {
      source: memCommit.source || 'GetPerformanceInfo',
      detailsSpec: {
        key: 'dc_ch_commit_ok',
        params: {
          pct: memCommit.commitUtilizationPercent,
          totalGb: toGb(memCommit.commitTotalBytes),
          limitGb: toGb(memCommit.commitLimitBytes),
        },
      },
    });
  } else {
    const status = (memCommit?.availability as DiagnosticChannelStatus) || 'unavailable';
    pushChannel('memory_commit', 'dc_ch_commit_label', 'ram', status, {
      detailsSpec: memCommit?.errorDetails
        ? { raw: memCommit.errorDetails }
        : { key: 'dc_ch_commit_none' },
    });
  }

  // 13. Power Architecture & Supply
  const pwrStatus = facts.diagnostics?.powerStatus;
  if (pwrStatus && pwrStatus.availability === 'available') {
    const detailsSpec: LocalizedFieldSpec =
      pwrStatus.powerArchitecture === 'desktop_like'
        ? { key: 'dc_ch_pwr_desktop' }
        : pwrStatus.isOnBattery
        ? { key: 'dc_ch_pwr_battery', params: { pct: pwrStatus.batteryLifePercent ?? 'N/D' } }
        : { key: 'dc_ch_pwr_ac' };
    pushChannel('power_architecture', 'dc_ch_pwr_label', 'system', 'available', {
      source: pwrStatus.source || 'GetSystemPowerStatus',
      detailsSpec,
    });
  } else {
    const status = (pwrStatus?.availability as DiagnosticChannelStatus) || 'unavailable';
    pushChannel('power_architecture', 'dc_ch_pwr_label', 'system', status, {
      detailsSpec: pwrStatus?.errorDetails
        ? { raw: pwrStatus.errorDetails }
        : { key: 'dc_ch_pwr_none' },
    });
  }

  // 14. Hardware & Kernel Event Log
  const evtLog = facts.diagnostics?.eventLog;
  if (evtLog && evtLog.availability === 'available') {
    const count = evtLog.returnedEventCount ?? evtLog.events?.length ?? 0;
    pushChannel('system_events', 'dc_ch_ev_label', 'system', 'available', {
      source: evtLog.source || 'Wevtapi_SystemLog',
      detailsSpec: {
        key: evtLog.truncated ? 'dc_ch_ev_ok_trunc' : 'dc_ch_ev_ok',
        params: { count },
      },
    });
  } else {
    const status = (evtLog?.availability as DiagnosticChannelStatus) || 'unavailable';
    pushChannel('system_events', 'dc_ch_ev_label', 'system', status, {
      source: evtLog?.source || 'Wevtapi_SystemLog',
      detailsSpec: evtLog?.errorDetails
        ? { raw: evtLog.errorDetails }
        : { key: 'dc_ch_ev_none' },
    });
  }

  // 15. Critical System Services (Advapi32 SCM)
  const sysServices = facts.diagnostics?.systemServices;
  if (sysServices && sysServices.availability === 'available') {
    pushChannel('system_services', 'dc_ch_svc_label', 'system', 'available', {
      source: sysServices.source || 'Advapi32_SCM',
      detailsSpec: {
        key: 'dc_ch_svc_ok',
        params: {
          checked: sysServices.services?.length ?? 0,
          catalog: sysServices.catalogCount || 6,
        },
      },
    });
  } else {
    const status = (sysServices?.availability as DiagnosticChannelStatus) || 'unavailable';
    pushChannel('system_services', 'dc_ch_svc_label', 'system', status, {
      source: sysServices?.source || 'Advapi32_SCM',
      detailsSpec: sysServices?.errorDetails
        ? { raw: sysServices.errorDetails }
        : { key: 'dc_ch_svc_none' },
    });
  }

  const totalChannels = channels.length;
  const availableChannels = channels.filter((c) => c.status === 'available').length;
  const percentage = Math.round((availableChannels / totalChannels) * 100);
  const hasHardwareGaps = channels.some((c) => isHardwareGap(c.id, c.status));

  let level: DiagnosticCoverageLevel = 'full';
  if (percentage < 60) {
    level = 'minimal';
  } else if (percentage < 100) {
    level = 'partial';
  }

  const summaryKey: TranslationKey =
    level === 'full'
      ? 'dc_summary_full'
      : level === 'partial'
      ? 'dc_summary_partial'
      : 'dc_summary_minimal';
  const summaryRes = localizedText(locale, summaryKey, {
    available: availableChannels,
    total: totalChannels,
  });

  return {
    level,
    percentage,
    totalChannels,
    availableChannels,
    channels,
    summary: summaryRes.text,
    summaryDescriptor: summaryRes.descriptor,
    hasHardwareGaps,
  };
}
