/**
 * Tipi e contratti per la Diagnostica Hardware Nativa Avanzata (Tranche 7)
 * - Device / Driver Fault Detection (CM_Get_DevNode_Status)
 * - Memory Commit Diagnostics (GetPerformanceInfo)
 * - Power Architecture Detection (GetSystemPowerStatus)
 */

import { MetricAvailability } from './monitoring';
import type { HealthAffectedArea } from './health';
import type { TuningProfile } from './tuning';
import type { DiskSmartHealth } from './windowsTools';
import type { LocalizedTextDescriptor } from './i18n';

export type DeviceProblemSeverity = 'info' | 'attention' | 'warning' | 'critical';

export interface DeviceProblemFact {
  deviceId: string;
  friendlyName?: string | null;
  problemCode: number;
  problemLabel: string;
  problemDescription: string;
  statusFlags: number;
  severity: DeviceProblemSeverity;
}

export interface DeviceProblemsFact {
  availability: MetricAvailability;
  source: string;
  totalDevicesScanned: number;
  problemCount: number;
  devicesWithProblems: DeviceProblemFact[];
  errorDetails?: string | null;
}

export interface MemoryCommitSnapshot {
  availability: MetricAvailability;
  source: string;
  commitTotalBytes: number;
  commitLimitBytes: number;
  commitPeakBytes: number;
  physicalTotalBytes: number;
  physicalAvailableBytes: number;
  systemCacheBytes: number;
  kernelPagedBytes: number;
  kernelNonpagedBytes: number;
  processCount: number;
  threadCount: number;
  commitUtilizationPercent: number;
  physicalUtilizationPercent: number;
  errorDetails?: string | null;
}

export type PowerArchitecture = 'desktop_like' | 'battery_capable' | 'unknown';

export interface PowerStatusSnapshot {
  availability: MetricAvailability;
  source: string;
  acLineStatus: number; // 0 = offline (battery), 1 = online (AC), 255 = unknown
  batteryFlag: number;  // 1=High, 2=Low, 4=Critical, 8=Charging, 128=No battery, 255=Unknown
  batteryLifePercent: number | null;
  batterySaverActive: boolean;
  hasSystemBattery: boolean;
  isOnAC: boolean | null;
  isOnBattery: boolean | null;
  powerArchitecture: PowerArchitecture;
  errorDetails?: string | null;
}

/**
 * Tipi e contratti per Native Event Log Facts (Tranche 8A)
 * - Provider allowlist: Microsoft-Windows-WHEA-Logger, Microsoft-Windows-Kernel-Power, disk, Ntfs, Display
 * - Query server-side con wevtapi.dll (System Channel, 168h default, cap 50 con sentinel probe)
 * - Solo Native Facts minimizzati senza classificazione diagnostica/severity preventiva
 */

export type EventLogChannel = 'System' | 'Application';

export type EventLogPayload =
  | {
      type: 'kernelPower';
      bugcheckCode: number;
      bugcheckParameter1?: string | null;
      powerButtonTimestamp: number;
      sleepInProgress?: number | null;
      connectedStandbyInProgress?: boolean | null;
    }
  | {
      type: 'whea';
      errorSource?: number | null;
      mcaBank?: number | null;
      mcaStatus?: string | null;
      errorType?: number | null;
      rawDataLength?: number | null;
    }
  | {
      type: 'disk';
      deviceName?: string | null;
      ioStatus?: string | null;
    }
  | {
      type: 'ntfs';
      volumeId?: string | null;
      volumeName?: string | null;
      repairHint?: string | null;
    }
  | {
      type: 'display';
      driverName?: string | null;
    }
  | {
      type: 'generic';
      dataSummary?: string | null;
    };

export interface EventLogNativeFact {
  channel: string;
  provider: string;
  eventId: number;
  level: number;                 // Livello nativo Windows (1=Crit, 2=Err, 3=Warn, 4=Info)
  timestamp: string;             // ISO 8601
  recordId: number;              // ID progressivo per deduplicazione
  targetContext?: string | null; // Contesto minimizzato (dispositivo, volume, driver)
  payload?: EventLogPayload | null;
}

export interface EventLogDiagnosticsSnapshot {
  availability: MetricAvailability;
  source: string;                // "Wevtapi_SystemLog"
  queryTimeWindowHours: number;  // Default: 168 (7 giorni)
  maxEventsCap: number;          // Default: 50
  returnedEventCount: number;    // Numero effettivo eventi estratti
  truncated: boolean;            // true = hit del cap con sentinel (campionamento parziale)
  events: EventLogNativeFact[];
  errorDetails?: string | null;
}

/**
 * Tipi e contratti per Native Windows Service Facts (Tranche 8B)
 * - Interrogazione FFI mirata su SCM via advapi32.dll
 * - Catalogo esatto di 6 servizi: EventLog, Winmgmt, wuauserv, TrustedInstaller, VSS, WinDefend
 * - Fatti nativi puri senza interpretazione preventiva di health o anomalie
 */

export type WindowsServiceOperationalModel = 'always_running' | 'on_demand' | 'contextual';

export type WindowsServiceState =
  | 'running'
  | 'stopped'
  | 'paused'
  | 'start_pending'
  | 'stop_pending'
  | 'continue_pending'
  | 'pause_pending'
  | 'unknown';

export type WindowsServiceStartType =
  | 'auto'
  | 'auto_delayed'
  | 'demand'
  | 'disabled'
  | 'boot'
  | 'system'
  | 'unknown';

export interface WindowsServiceNativeFact {
  serviceName: string;
  displayName: string;
  operationalModel: WindowsServiceOperationalModel;
  currentState: WindowsServiceState;
  startType: WindowsServiceStartType;
  win32ExitCode: number;
  serviceSpecificExitCode?: number | null;
  processId?: number | null;
}

export interface WindowsServicesSnapshot {
  availability: MetricAvailability;
  source: string;                // "Advapi32_SCM"
  scannedAt: string;             // ISO 8601
  catalogCount: number;          // 6
  services: WindowsServiceNativeFact[];
  errorDetails?: string | null;
}

export type DiagnosticsSnapshotStatus = 'success' | 'partial' | 'unsupported' | 'error';

export interface SystemDiagnosticsSnapshot {
  timestamp: string;
  status: DiagnosticsSnapshotStatus;
  deviceProblems: DeviceProblemsFact;
  memoryCommit: MemoryCommitSnapshot;
  powerStatus: PowerStatusSnapshot;
  eventLog?: EventLogDiagnosticsSnapshot;
  systemServices?: WindowsServicesSnapshot;
  collectionDurationMs: number;
}

/**
 * Logica di capping e sentinel probe per Event Log (Rule Tranche 8A.3).
 * Se raccolti == maxCap e il sentinel esiste, truncated = true e il sentinel viene scartato.
 */
export function applyEventCapAndSentinel<T>(
  collected: T[],
  hasSentinel: boolean,
  maxCap = 50
): {
  events: T[];
  returnedEventCount: number;
  truncated: boolean;
} {
  if (collected.length > maxCap) {
    const events = collected.slice(0, maxCap);
    return {
      events,
      returnedEventCount: events.length,
      truncated: true,
    };
  }

  if (collected.length === maxCap && hasSentinel) {
    return {
      events: collected,
      returnedEventCount: collected.length,
      truncated: true,
    };
  }

  return {
    events: collected,
    returnedEventCount: collected.length,
    truncated: false,
  };
}

export interface CommitPressureAssessment {
  level: 'NORMAL' | 'ELEVATED' | 'SUSTAINED_PRESSURE';
  averageCommitUtilization: number;
  averagePhysicalUtilization: number;
  sampleCount: number;
  isSustained: boolean;
  details: string;
}

/**
 * Catalogo mirato di 6 servizi Windows chiave per la salute di sistema (Tranche 8B)
 */
export interface WindowsServiceCatalogItem {
  serviceName: string;
  fallbackDisplayName: string;
  operationalModel: WindowsServiceOperationalModel;
}

export const WINDOWS_SERVICES_CATALOG: readonly WindowsServiceCatalogItem[] = [
  {
    serviceName: 'EventLog',
    fallbackDisplayName: 'Windows Event Log',
    operationalModel: 'always_running',
  },
  {
    serviceName: 'Winmgmt',
    fallbackDisplayName: 'Windows Management Instrumentation',
    operationalModel: 'always_running',
  },
  {
    serviceName: 'wuauserv',
    fallbackDisplayName: 'Windows Update',
    operationalModel: 'on_demand',
  },
  {
    serviceName: 'TrustedInstaller',
    fallbackDisplayName: 'Windows Modules Installer',
    operationalModel: 'on_demand',
  },
  {
    serviceName: 'VSS',
    fallbackDisplayName: 'Volume Shadow Copy',
    operationalModel: 'on_demand',
  },
  {
    serviceName: 'WinDefend',
    fallbackDisplayName: 'Microsoft Defender Antivirus Service',
    operationalModel: 'contextual',
  },
] as const;

/**
 * Mappatura pura dello stato del servizio Windows (SERVICE_STATUS.dwCurrentState)
 */
export function mapServiceState(stateCode: number): WindowsServiceState {
  switch (stateCode) {
    case 1:
      return 'stopped';
    case 2:
      return 'start_pending';
    case 3:
      return 'stop_pending';
    case 4:
      return 'running';
    case 5:
      return 'continue_pending';
    case 6:
      return 'pause_pending';
    case 7:
      return 'paused';
    default:
      return 'unknown';
  }
}

/**
 * Mappatura pura del tipo di avvio (QUERY_SERVICE_CONFIG.dwStartType)
 */
export function mapServiceStartType(startTypeCode: number, isDelayed = false): WindowsServiceStartType {
  switch (startTypeCode) {
    case 0:
      return 'boot';
    case 1:
      return 'system';
    case 2:
      return isDelayed ? 'auto_delayed' : 'auto';
    case 3:
      return 'demand';
    case 4:
      return 'disabled';
    default:
      return 'unknown';
  }
}

/**
 * Costruttore puro del Native Fact per un servizio Windows.
 * Applica rigorosamente le regole:
 * - processId è valorizzato SOLO se currentState === 'running' e rawProcessId > 0 (Rule 3 & Test J)
 * - serviceSpecificExitCode è valorizzato se win32ExitCode === 1066 o se rawSpecificExitCode !== 0
 */
export function createServiceFact(params: {
  serviceName: string;
  displayName: string;
  operationalModel: WindowsServiceOperationalModel;
  rawState: number;
  rawStartType: number;
  isDelayed?: boolean;
  win32ExitCode: number;
  rawSpecificExitCode?: number;
  rawProcessId?: number;
}): WindowsServiceNativeFact {
  const currentState = mapServiceState(params.rawState);
  const startType = mapServiceStartType(params.rawStartType, params.isDelayed ?? false);

  const processId =
    currentState === 'running' && (params.rawProcessId ?? 0) > 0
      ? params.rawProcessId!
      : null;

  const serviceSpecificExitCode =
    params.win32ExitCode === 1066 || (params.rawSpecificExitCode ?? 0) !== 0
      ? (params.rawSpecificExitCode ?? null)
      : null;

  return {
    serviceName: params.serviceName,
    displayName: params.displayName,
    operationalModel: params.operationalModel,
    currentState,
    startType,
    win32ExitCode: params.win32ExitCode,
    serviceSpecificExitCode,
    processId,
  };
}

/**
 * Tipi e contratti per la Correlazione Diagnostica Pura (Tranche 8C)
 * - Rilevamento correlazioni pure e deterministiche tra Native Facts
 * - Zero causalità dichiarata ("evidenze convergenti", "segnali correlati", "coincidenza temporale")
 * - Distinzione rigorosa tra DIRECT_MATCH, RELATED_SIGNAL e WEAK_CONTEXT
 */

export type CorrelationStrength =
  | 'DIRECT_MATCH'     // Stesso hardware id, stesso driver, stesso failure code
  | 'RELATED_SIGNAL'   // Stesso sottosistema o tuning profile correlato nel lasso temporale
  | 'WEAK_CONTEXT'     // Segnale compatibile ma privo di legame provato
  | 'NO_CORRELATION';  // Eventi indipendenti

export interface DiagnosticCorrelation {
  id: string;
  strength: CorrelationStrength;
  affectedArea: HealthAffectedArea;
  title: string;
  hardwareEvidence: string;
  eventEvidence: string;
  explanation: string;            // Formula trasparente e non causale
  recommendedActionId?: string;
  descriptors?: {
    title?: LocalizedTextDescriptor;
    hardwareEvidence?: LocalizedTextDescriptor;
    eventEvidence?: LocalizedTextDescriptor;
    explanation?: LocalizedTextDescriptor;
  };
}

export interface DiagnosticCorrelationInput {
  deviceProblems?: DeviceProblemsFact | null;
  deviceFaults?: DeviceProblemFact[] | null;
  eventLog?: EventLogDiagnosticsSnapshot | null;
  events?: EventLogNativeFact[] | null;
  services?: WindowsServicesSnapshot | null;
  serviceFacts?: WindowsServiceNativeFact[] | null;
  tuningProfiles?: TuningProfile[] | null;
  smartDisks?: DiskSmartHealth[] | null;
  powerStatus?: PowerStatusSnapshot | null;
}

