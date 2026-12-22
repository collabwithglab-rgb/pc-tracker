/**
 * Motore di Correlazione Diagnostica Pura (Tranche 8C)
 *
 * PRINCIPI ARCHITETTURALI E DI DOMINIO:
 * 1. PUREZZA E DETERMINISMO:
 *    - Nessun I/O, nessun DB, nessun IPC, nessun framework UI
 *    - Nessun utilizzo di orologio di sistema non deterministico o date senza input esplicito
 *    - Risultato identico a parità di input indipendentemente dall'ordine (Permutation Invariance)
 * 2. CORRELAZIONE, MAI CAUSALITÀ:
 *    - Rileva esclusivamente evidenze convergenti, segnali correlati, coincidenze temporali
 *    - Vietato affermare: "X ha causato Y", "PSU guasto", "GPU rotta", "l'undervolt ha causato il WHEA"
 * 3. CONTRATTO DI FORZA:
 *    - DIRECT_MATCH: riscontro tecnico concreto (stesso hardware ID, driver accertato, controller)
 *    - RELATED_SIGNAL: legame tecnico plausibile nello stesso sottosistema ma non dimostrato
 *    - WEAK_CONTEXT: contesto compatibile senza legame dimostrato
 *    - NO_CORRELATION: nessun legame (default operativo: omissione del record)
 * 4. EVENTI SUPPORTATI ESCLUSIVI:
 *    - WHEA: 17, 18, 19, 47
 *    - Kernel-Power: 41
 *    - disk: 7, 11, 51
 *    - Ntfs: 55, 98
 *    - Display: 4101
 * 5. TRUNCATION SAFETY:
 *    - Se snapshot.truncated === true, mai dichiarare "totali" o dedurre frequenze complessive
 * 6. PII PROTECTION:
 *    - Nessun username, SID, percorso utente o XML grezzo nei risultati
 */

import {
  DiagnosticCorrelation,
  CorrelationStrength,
  DiagnosticCorrelationInput,
  EventLogNativeFact,
  DeviceProblemFact,
  WindowsServiceNativeFact,
} from '../types/diagnostics';
import { HealthAffectedArea } from '../types/health';
import { WINDOWS_SERVICES_CATALOG } from '../types/diagnostics';
import type { LocalizedTextDescriptor, SupportedLocale } from '../types';
import { translate } from '../locales/translator';
import { localizedText } from '../locales/descriptor';
import type { TranslationKey, TranslationParams } from '../locales/translator';

export interface DiagnosticEventGroup {
  groupKey: string;
  provider: string;
  eventId: number;
  targetContext?: string;
  occurrenceCount: number;
  firstSeen: string;
  lastSeen: string;
  isTruncatedSample: boolean;
  events: EventLogNativeFact[];
}

/**
 * Priorità per l'ordinamento deterministico delle correlazioni per forza
 */
const STRENGTH_ORDER: Record<CorrelationStrength, number> = {
  DIRECT_MATCH: 0,
  RELATED_SIGNAL: 1,
  WEAK_CONTEXT: 2,
  NO_CORRELATION: 3,
};

/**
 * Utility per la sanificazione deterministica delle chiavi di evidenza degli ID
 */
export function sanitizeEvidenceKey(str?: string | null): string {
  if (!str) return 'general';
  const clean = str
    .replace(/[^a-zA-Z0-9_-]/g, '_')
    .replace(/_+/g, '_')
    .toLowerCase()
    .trim()
    .replace(/^_+|_+$/g, '');
  return clean.slice(0, 48) || 'general';
}

/**
 * Verifica deterministica se un timestamp ricade nella finestra temporale stabilita.
 * Non fa uso di orologi di sistema dinamici.
 *
 * @param eventTimestamp Timestamp ISO 8601 dell'evento
 * @param referenceDate Timestamp ISO 8601 della data di riferimento
 * @param hours Ampiezza della finestra in ore (positiva)
 * @returns true se l'evento è entro [referenceDate - hours, referenceDate], false altrimenti
 */
export function isWithinWindow(
  eventTimestamp: string,
  referenceDate: string,
  hours: number
): boolean {
  if (!eventTimestamp || typeof eventTimestamp !== 'string') return false;
  if (!referenceDate || typeof referenceDate !== 'string') return false;
  if (typeof hours !== 'number' || isNaN(hours) || hours <= 0) return false;

  const evTime = Date.parse(eventTimestamp);
  const refTime = Date.parse(referenceDate);

  if (isNaN(evTime) || isNaN(refTime)) return false;

  // Se l'evento è nel futuro rispetto alla data di riferimento, è fuori finestra
  if (evTime > refTime) return false;

  const diffMs = refTime - evTime;
  const windowMs = hours * 60 * 60 * 1000;

  // Boundary esatto compreso: [0, windowMs]
  return diffMs >= 0 && diffMs <= windowMs;
}

/**
 * Verifica se un provider ed eventId rientrano nella lista tassativa degli eventi supportati
 */
export function isSupportedDiagnosticEvent(provider: string, eventId: number): boolean {
  const normProv = provider.trim().toLowerCase();

  // WHEA: 17, 18, 19, 47
  if (normProv === 'microsoft-windows-whea-logger' || normProv.includes('whea')) {
    return eventId === 17 || eventId === 18 || eventId === 19 || eventId === 47;
  }

  // Kernel-Power: 41
  if (normProv === 'microsoft-windows-kernel-power' || normProv.includes('kernel-power')) {
    return eventId === 41;
  }

  // disk: 7, 11, 51
  if (normProv === 'disk') {
    return eventId === 7 || eventId === 11 || eventId === 51;
  }

  // Ntfs: 55, 98
  if (normProv === 'ntfs') {
    return eventId === 55 || eventId === 98;
  }

  // Display: 4101
  if (normProv === 'display') {
    return eventId === 4101;
  }

  return false;
}

/**
 * Aggregazione e deduplicazione deterministica degli eventi.
 * GroupKey: provider + eventId + (targetContext || 'general').
 * Non include mai il timestamp nella chiave.
 * Risultato 100% indipendente dall'ordine di input (Permutation Invariant).
 */
export function groupAndDeduplicateEvents(
  events: EventLogNativeFact[],
  referenceDate: string,
  windowHours = 168,
  isTruncatedSample = false
): DiagnosticEventGroup[] {
  if (!events || events.length === 0) return [];

  // 1. Filtra eventi supportati e compresi nella finestra temporale
  const validEvents = events.filter((e) => {
    if (!isSupportedDiagnosticEvent(e.provider, e.eventId)) return false;
    return isWithinWindow(e.timestamp, referenceDate, windowHours);
  });

  if (validEvents.length === 0) return [];

  // 2. Raggruppa per chiave deterministica normalizzata
  const groupsMap = new Map<string, {
    provider: string;
    eventId: number;
    targetContext?: string;
    events: EventLogNativeFact[];
  }>();

  for (const ev of validEvents) {
    const normProvider = ev.provider.trim();
    const rawTarget = ev.targetContext?.trim();
    const targetKey = rawTarget ? rawTarget.toLowerCase() : 'general';
    const key = `${normProvider}:${ev.eventId}:${targetKey}`;

    const existing = groupsMap.get(key);
    if (existing) {
      existing.events.push(ev);
    } else {
      groupsMap.set(key, {
        provider: normProvider,
        eventId: ev.eventId,
        targetContext: rawTarget || undefined,
        events: [ev],
      });
    }
  }

  // 3. Costruisci i gruppi con ordinamento cronologico per firstSeen/lastSeen
  const result: DiagnosticEventGroup[] = [];

  for (const [groupKey, data] of groupsMap.entries()) {
    // Ordina eventi del gruppo per timestamp (e recordId come tie-breaker deterministico)
    const sorted = [...data.events].sort((a, b) => {
      const timeDiff = Date.parse(a.timestamp) - Date.parse(b.timestamp);
      if (timeDiff !== 0) return timeDiff;
      return (a.recordId || 0) - (b.recordId || 0);
    });

    result.push({
      groupKey,
      provider: data.provider,
      eventId: data.eventId,
      targetContext: data.targetContext,
      occurrenceCount: sorted.length,
      firstSeen: sorted[0].timestamp,
      lastSeen: sorted[sorted.length - 1].timestamp,
      isTruncatedSample,
      events: sorted,
    });
  }

  // 4. Ordina i gruppi risultanti per groupKey in modo deterministico
  result.sort((a, b) => a.groupKey.localeCompare(b.groupKey));

  return result;
}

/**
 * Controlled event count formatting complying with Truncation Safety.
 * Never emit totals when isTruncatedSample is true.
 */
function buildEventEvidence(
  locale: SupportedLocale,
  count: number,
  isTruncated: boolean,
  descriptionKey: TranslationKey,
  descriptionParams?: TranslationParams
): { text: string; descriptor: LocalizedTextDescriptor } {
  const description = translate(locale, descriptionKey, descriptionParams);
  const key: TranslationKey = isTruncated ? 'diag_ev_truncated' : 'diag_ev_full';
  return localizedText(locale, key, { count, description });
}

// ---------------------------------------------------------------------------
// HELPER HARDWARE & DISPOSITIVI
// ---------------------------------------------------------------------------

function isGpuDevice(dev: DeviceProblemFact): boolean {
  const idUpper = dev.deviceId.toUpperCase();
  const nameLower = (dev.friendlyName || '').toLowerCase();

  return (
    idUpper.includes('VEN_10DE') || // NVIDIA
    idUpper.includes('VEN_1002') || // AMD
    idUpper.includes('VEN_8086') && (nameLower.includes('graphics') || nameLower.includes('arc') || nameLower.includes('iris') || nameLower.includes('uhd')) ||
    nameLower.includes('geforce') ||
    nameLower.includes('radeon') ||
    nameLower.includes('rtx') ||
    nameLower.includes('gtx') ||
    nameLower.includes('graphics') ||
    nameLower.includes('gpu')
  );
}

type HardwareVendor = 'nvidia' | 'amd' | 'intel' | 'unknown';

function getGpuVendor(deviceId: string, friendlyName?: string | null): HardwareVendor {
  const idUpper = deviceId.toUpperCase();
  const nameLower = (friendlyName || '').toLowerCase();

  if (idUpper.includes('VEN_10DE') || nameLower.includes('nvidia') || nameLower.includes('geforce') || nameLower.includes('rtx') || nameLower.includes('gtx')) {
    return 'nvidia';
  }
  if (idUpper.includes('VEN_1002') || nameLower.includes('amd') || nameLower.includes('radeon') || nameLower.includes('rx ')) {
    return 'amd';
  }
  if (idUpper.includes('VEN_8086') || nameLower.includes('intel') || nameLower.includes('arc')) {
    return 'intel';
  }
  return 'unknown';
}

function getDriverVendor(driverOrTarget?: string | null): HardwareVendor {
  if (!driverOrTarget) return 'unknown';
  const norm = driverOrTarget.toLowerCase();

  if (norm.includes('nvlddmkm') || norm.includes('nvidia')) return 'nvidia';
  if (norm.includes('amdkmdag') || norm.includes('atikmdag') || norm.includes('amd')) return 'amd';
  if (norm.includes('igfx') || norm.includes('intel')) return 'intel';
  return 'unknown';
}

/**
 * Valuta la corrispondenza tecnica tra un guasto dispositivo e un evento Display 4101.
 * Regola Tranche 8C.1:
 * DIRECT_MATCH richiede una vera identità hardware condivisa (es. targetContext o payload
 * contiene il deviceId, device instance path o identificatore hardware univoco).
 * La sola compatibilità di vendor o nome driver (es. NVIDIA + nvlddmkm, AMD + amdkmdag)
 * NON è sufficiente per DIRECT_MATCH e produce esclusivamente RELATED_SIGNAL.
 */
function evaluateGpuMatch(
  dev: DeviceProblemFact,
  driverName?: string | null,
  targetContext?: string | null
): { matches: boolean; isDirectMatch: boolean } {
  const devVendor = getGpuVendor(dev.deviceId, dev.friendlyName);
  const evVendor = getDriverVendor(driverName || targetContext);

  // Se entrambi i vendor sono noti ma diversi (es. GPU NVIDIA vs driver AMD) -> conflitto: nessuna corrispondenza
  if (devVendor !== 'unknown' && evVendor !== 'unknown' && devVendor !== evVendor) {
    return { matches: false, isDirectMatch: false };
  }

  // Verifica se esiste una VERA identità hardware condivisa (DIRECT_MATCH)
  if (targetContext) {
    const tLower = targetContext.toLowerCase();
    const idLower = dev.deviceId.toLowerCase();
    const nameLower = (dev.friendlyName || '').toLowerCase();

    // Match se targetContext contiene l'identificatore hardware specifico PCI/VEN/DEV
    if (
      (tLower.includes('pci\\') || tLower.includes('ven_') || tLower.includes('dev_')) &&
      (idLower.includes(tLower) || tLower.includes(idLower))
    ) {
      return { matches: true, isDirectMatch: true };
    }

    // Match se targetContext contiene il nome specifico del modello (escludendo generici nomi driver)
    const genericDrivers = ['nvlddmkm', 'amdkmdag', 'atikmdag', 'igfx', 'display', 'graphics'];
    if (!genericDrivers.includes(tLower) && nameLower.length > 5 && (tLower.includes(nameLower) || nameLower.includes(tLower))) {
      return { matches: true, isDirectMatch: true };
    }
  }

  // Compatibilità generica di vendor/driver (es. NVIDIA dev + nvlddmkm) -> solo RELATED_SIGNAL (Regola 8C.1)
  if (devVendor !== 'unknown' && evVendor !== 'unknown' && devVendor === evVendor) {
    return { matches: true, isDirectMatch: false };
  }

  // Dispositivo GPU senza mapping vendor o contesto noto
  return { matches: false, isDirectMatch: false };
}

function isStorageDevice(dev: DeviceProblemFact): boolean {
  const idUpper = dev.deviceId.toUpperCase();
  const nameLower = (dev.friendlyName || '').toLowerCase();

  return (
    idUpper.includes('DISK') ||
    idUpper.includes('NVME') ||
    idUpper.includes('SCSI') ||
    idUpper.includes('IDE') ||
    idUpper.includes('SATA') ||
    nameLower.includes('ssd') ||
    nameLower.includes('hdd') ||
    nameLower.includes('harddisk') ||
    nameLower.includes('drive') ||
    nameLower.includes('disk') ||
    nameLower.includes('samsung') ||
    nameLower.includes('wd') ||
    nameLower.includes('crucial') ||
    nameLower.includes('kingston')
  );
}

/**
 * Verifica corrispondenza tra target I/O o volume e hardware di archiviazione
 */
function matchesStorageTarget(
  devOrSmartId: string,
  devOrSmartName: string,
  eventTarget?: string | null
): boolean {
  if (!eventTarget) return false;

  const targetLower = eventTarget.toLowerCase();
  const idLower = devOrSmartId.toLowerCase();
  const nameLower = devOrSmartName.toLowerCase();

  // Match diretto su stringhe
  if (idLower.includes(targetLower) || targetLower.includes(idLower)) return true;
  if (nameLower.length > 3 && (targetLower.includes(nameLower) || nameLower.includes(targetLower))) return true;

  // Estrai numero disco da target (es. Harddisk0, DR0, PhysicalDrive0)
  const targetHdMatch = targetLower.match(/harddisk(\d+)/);
  const targetDrMatch = targetLower.match(/dr(\d+)/);
  const targetPdMatch = targetLower.match(/physicaldrive(\d+)/);
  const targetNum = targetHdMatch
    ? targetHdMatch[1]
    : targetPdMatch
      ? targetPdMatch[1]
      : targetDrMatch
        ? targetDrMatch[1]
        : null;

  if (targetNum !== null) {
    // Verifica se idLower o nameLower contiene harddiskX, physicaldriveX, o drX
    const devHd = idLower.match(/harddisk(\d+)/) || nameLower.match(/harddisk(\d+)/);
    const devPd = idLower.match(/physicaldrive(\d+)/) || nameLower.match(/physicaldrive(\d+)/);
    const devDisk = idLower.match(/disk(\d+)/) || nameLower.match(/disk(\d+)/);
    const devDr = idLower.match(/dr(\d+)/) || nameLower.match(/dr(\d+)/);

    if (
      (devHd && devHd[1] === targetNum) ||
      (devPd && devPd[1] === targetNum) ||
      (devDisk && devDisk[1] === targetNum) ||
      (devDr && devDr[1] === targetNum)
    ) {
      return true;
    }
  }

  return false;
}

// ---------------------------------------------------------------------------
// MOTORE PRINCIPALE DI CORRELAZIONE DIAGNOSTICA PURA
// ---------------------------------------------------------------------------

/**
 * Calcola in modo deterministico e puro le correlazioni diagnostiche di sistema.
 *
 * @param input Fatti nativi di input (Device Problems, Event Log, Servizi, Tuning, SMART)
 * @param referenceDate Data di riferimento esplicita (ISO 8601) per le finestre temporali
 * @returns Array ordinato e deterministico di DiagnosticCorrelation
 */
export function computeDiagnosticCorrelations(
  input: DiagnosticCorrelationInput,
  referenceDate: string,
  locale: SupportedLocale = 'it'
): DiagnosticCorrelation[] {
  if (!input || !referenceDate || typeof referenceDate !== 'string') {
    return [];
  }

  // Valida che referenceDate sia parsabile
  if (isNaN(Date.parse(referenceDate))) {
    return [];
  }

  const correlationsMap = new Map<string, DiagnosticCorrelation>();

  // Normalizza gli input dei device problems
  const deviceProblemsList: DeviceProblemFact[] = [
    ...(input.deviceProblems?.devicesWithProblems || []),
    ...(input.deviceFaults || []),
  ];

  // Normalizza gli eventi nativi
  const rawEvents: EventLogNativeFact[] = [
    ...(input.eventLog?.events || []),
    ...(input.events || []),
  ];
  const isTruncated = input.eventLog?.truncated ?? false;
  const timeWindowHours = input.eventLog?.queryTimeWindowHours || 168;

  // Aggrega e deduplica gli eventi
  const eventGroups = groupAndDeduplicateEvents(
    rawEvents,
    referenceDate,
    timeWindowHours,
    isTruncated
  );

  // Normalizza i fatti dei servizi Windows
  const serviceFacts: WindowsServiceNativeFact[] = [
    ...(input.services?.services || []),
    ...(input.serviceFacts || []),
  ];

  // -------------------------------------------------------------------------
  // REGOLA 1: GPU & DISPLAY DRIVER TDR (EVENTO 4101)
  // -------------------------------------------------------------------------
  const displayGroups = eventGroups.filter(
    (g) => g.provider.toLowerCase() === 'display' && g.eventId === 4101
  );

  for (const group of displayGroups) {
    const sampleEvent = group.events[0];
    const driverName =
      sampleEvent.payload?.type === 'display' ? sampleEvent.payload.driverName : undefined;
    const target =
      group.targetContext ||
      driverName ||
      translate(locale, 'diag_corr_target_video_subsystem');

    const gpuFaults = deviceProblemsList.filter(isGpuDevice);

    if (gpuFaults.length > 0) {
      let matchedAnyDirect = false;

      for (const dev of gpuFaults) {
        const matchResult = evaluateGpuMatch(dev, driverName, group.targetContext);

        if (matchResult.isDirectMatch) {
          matchedAnyDirect = true;
          const safeKey = sanitizeEvidenceKey(dev.deviceId);
          const id = `correlation:gpu:device_driver_match:${safeKey}`;
          const driverLabel = driverName || target;
          const title = localizedText(locale, 'diag_corr_gpu_direct_title');
          const hw = localizedText(locale, 'diag_corr_gpu_direct_hw', {
            device: dev.friendlyName || dev.deviceId,
            code: dev.problemCode,
            label: dev.problemLabel,
          });
          const ev = buildEventEvidence(
            locale,
            group.occurrenceCount,
            isTruncated,
            'diag_corr_gpu_direct_ev_desc',
            { driver: driverLabel }
          );
          const expl = localizedText(locale, 'diag_corr_gpu_direct_expl', {
            code: dev.problemCode,
            driver: driverLabel,
          });

          correlationsMap.set(id, {
            id,
            strength: 'DIRECT_MATCH',
            affectedArea: 'gpu',
            title: title.text,
            hardwareEvidence: hw.text,
            eventEvidence: ev.text,
            explanation: expl.text,
            recommendedActionId: 'reinstall-gpu-driver',
            descriptors: {
              title: title.descriptor,
              hardwareEvidence: hw.descriptor,
              eventEvidence: ev.descriptor,
              explanation: expl.descriptor,
            },
          });
        }
      }

      if (!matchedAnyDirect) {
        for (const dev of gpuFaults) {
          const matchResult = evaluateGpuMatch(dev, driverName, group.targetContext);
          if (matchResult.matches && !matchResult.isDirectMatch) {
            const safeKey = sanitizeEvidenceKey(dev.deviceId);
            const id = `correlation:gpu:tdr_hardware_signal:${safeKey}`;
            const title = localizedText(locale, 'diag_corr_gpu_signal_title');
            const hw = localizedText(locale, 'diag_corr_gpu_signal_hw', {
              device: dev.friendlyName || dev.deviceId,
              code: dev.problemCode,
            });
            const ev = buildEventEvidence(
              locale,
              group.occurrenceCount,
              isTruncated,
              'diag_corr_gpu_signal_ev_desc'
            );
            const expl = localizedText(locale, 'diag_corr_gpu_signal_expl');

            correlationsMap.set(id, {
              id,
              strength: 'RELATED_SIGNAL',
              affectedArea: 'gpu',
              title: title.text,
              hardwareEvidence: hw.text,
              eventEvidence: ev.text,
              explanation: expl.text,
              descriptors: {
                title: title.descriptor,
                hardwareEvidence: hw.descriptor,
                eventEvidence: ev.descriptor,
                explanation: expl.descriptor,
              },
            });
          }
        }
      }
    } else {
      const safeKey = sanitizeEvidenceKey(target);
      const id = `correlation:gpu:display_tdr:${safeKey}`;
      const driverLabel = driverName || target;
      const title = localizedText(locale, 'diag_corr_gpu_tdr_title');
      const hw = localizedText(locale, 'diag_corr_gpu_tdr_hw', { driver: driverLabel });
      const ev = buildEventEvidence(
        locale,
        group.occurrenceCount,
        isTruncated,
        'diag_corr_gpu_tdr_ev_desc',
        { driver: driverLabel }
      );
      const expl = localizedText(locale, 'diag_corr_gpu_tdr_expl');

      correlationsMap.set(id, {
        id,
        strength: 'RELATED_SIGNAL',
        affectedArea: 'gpu',
        title: title.text,
        hardwareEvidence: hw.text,
        eventEvidence: ev.text,
        explanation: expl.text,
        recommendedActionId: 'clean-shader-cache',
        descriptors: {
          title: title.descriptor,
          hardwareEvidence: hw.descriptor,
          eventEvidence: ev.descriptor,
          explanation: expl.descriptor,
        },
      });
    }
  }

  // -------------------------------------------------------------------------
  // RULE 2: STORAGE ERRORS & STORAGE FAULTS / S.M.A.R.T.
  // Events: disk (7, 11, 51), Ntfs (55, 98)
  // -------------------------------------------------------------------------
  const storageGroups = eventGroups.filter((g) => {
    const p = g.provider.toLowerCase();
    return (
      (p === 'disk' && (g.eventId === 7 || g.eventId === 11 || g.eventId === 51)) ||
      (p === 'ntfs' && (g.eventId === 55 || g.eventId === 98))
    );
  });

  const storageFaults = deviceProblemsList.filter(isStorageDevice);
  const smartDisksWithAnomalies = (input.smartDisks || []).filter(
    (d) =>
      d.readErrorsTotal > 0 ||
      d.writeErrorsTotal > 0 ||
      (d.healthStatus && d.healthStatus.toUpperCase() !== 'OK' && d.healthStatus.toUpperCase() !== 'HEALTHY')
  );

  for (const group of storageGroups) {
    const target =
      group.targetContext || translate(locale, 'diag_corr_target_system_disk');
    const safeTargetKey = sanitizeEvidenceKey(target);

    if (group.provider.toLowerCase() === 'disk' && group.eventId === 7) {
      const matchingFault = storageFaults.find((f) =>
        matchesStorageTarget(f.deviceId, f.friendlyName || '', target)
      );
      const matchingSmart = (input.smartDisks || []).find((d) =>
        matchesStorageTarget(d.deviceId, d.friendlyName || '', target)
      );

      if (matchingFault || (matchingSmart && (matchingSmart.readErrorsTotal > 0 || matchingSmart.writeErrorsTotal > 0))) {
        const matchedName = matchingFault?.friendlyName || matchingSmart?.friendlyName || target;
        const id = `correlation:storage:disk_bad_block:${safeTargetKey}`;
        const title = localizedText(locale, 'diag_corr_disk7_direct_title');
        const hw = localizedText(locale, 'diag_corr_disk7_direct_hw', { drive: matchedName });
        const ev = buildEventEvidence(
          locale,
          group.occurrenceCount,
          isTruncated,
          'diag_corr_disk7_direct_ev_desc',
          { target }
        );
        const expl = localizedText(locale, 'diag_corr_disk7_direct_expl');

        correlationsMap.set(id, {
          id,
          strength: 'DIRECT_MATCH',
          affectedArea: 'storage',
          title: title.text,
          hardwareEvidence: hw.text,
          eventEvidence: ev.text,
          explanation: expl.text,
          recommendedActionId: 'backup-disk',
          descriptors: {
            title: title.descriptor,
            hardwareEvidence: hw.descriptor,
            eventEvidence: ev.descriptor,
            explanation: expl.descriptor,
          },
        });
      } else if (storageFaults.length > 0 || smartDisksWithAnomalies.length > 0) {
        const id = `correlation:storage:disk_bad_block_subsystem:${safeTargetKey}`;
        const title = localizedText(locale, 'diag_corr_disk7_subsys_title');
        const hw = localizedText(locale, 'diag_corr_disk7_subsys_hw');
        const ev = buildEventEvidence(
          locale,
          group.occurrenceCount,
          isTruncated,
          'diag_corr_disk7_subsys_ev_desc',
          { target }
        );
        const expl = localizedText(locale, 'diag_corr_disk7_subsys_expl');

        correlationsMap.set(id, {
          id,
          strength: 'RELATED_SIGNAL',
          affectedArea: 'storage',
          title: title.text,
          hardwareEvidence: hw.text,
          eventEvidence: ev.text,
          explanation: expl.text,
          recommendedActionId: 'check-disk',
          descriptors: {
            title: title.descriptor,
            hardwareEvidence: hw.descriptor,
            eventEvidence: ev.descriptor,
            explanation: expl.descriptor,
          },
        });
      } else {
        const id = `correlation:storage:disk_bad_block_standalone:${safeTargetKey}`;
        const title = localizedText(locale, 'diag_corr_disk7_standalone_title');
        const hw = localizedText(locale, 'diag_corr_disk7_standalone_hw', { target });
        const ev = buildEventEvidence(
          locale,
          group.occurrenceCount,
          isTruncated,
          'diag_corr_disk7_standalone_ev_desc',
          { target }
        );
        const expl = localizedText(locale, 'diag_corr_disk7_standalone_expl');

        correlationsMap.set(id, {
          id,
          strength: 'RELATED_SIGNAL',
          affectedArea: 'storage',
          title: title.text,
          hardwareEvidence: hw.text,
          eventEvidence: ev.text,
          explanation: expl.text,
          recommendedActionId: 'check-disk',
          descriptors: {
            title: title.descriptor,
            hardwareEvidence: hw.descriptor,
            eventEvidence: ev.descriptor,
            explanation: expl.descriptor,
          },
        });
      }
    } else if (group.provider.toLowerCase() === 'disk' && group.eventId === 11) {
      const matchingControllerFault = storageFaults.find(
        (f) =>
          f.deviceId.toUpperCase().includes('AHCI') ||
          f.deviceId.toUpperCase().includes('RAID') ||
          f.deviceId.toUpperCase().includes('NVME') ||
          f.deviceId.toUpperCase().includes('CONTROLLER')
      );

      const strength: CorrelationStrength = matchingControllerFault ? 'DIRECT_MATCH' : 'RELATED_SIGNAL';
      const id = `correlation:storage:disk_controller_error:${safeTargetKey}`;
      const title = localizedText(locale, 'diag_corr_disk11_title');
      const hw = matchingControllerFault
        ? localizedText(locale, 'diag_corr_disk11_hw_fault', {
            controller: matchingControllerFault.friendlyName || matchingControllerFault.deviceId,
            code: matchingControllerFault.problemCode,
          })
        : localizedText(locale, 'diag_corr_disk11_hw_generic');
      const ev = buildEventEvidence(
        locale,
        group.occurrenceCount,
        isTruncated,
        'diag_corr_disk11_ev_desc',
        { target }
      );
      const expl = localizedText(locale, 'diag_corr_disk11_expl');

      correlationsMap.set(id, {
        id,
        strength,
        affectedArea: 'storage',
        title: title.text,
        hardwareEvidence: hw.text,
        eventEvidence: ev.text,
        explanation: expl.text,
        descriptors: {
          title: title.descriptor,
          hardwareEvidence: hw.descriptor,
          eventEvidence: ev.descriptor,
          explanation: expl.descriptor,
        },
      });
    } else if (group.provider.toLowerCase() === 'disk' && group.eventId === 51) {
      if (smartDisksWithAnomalies.length > 0) {
        const smartDisk = smartDisksWithAnomalies[0];
        const id = `correlation:storage:disk_paging_smart_anomaly:${safeTargetKey}`;
        const title = localizedText(locale, 'diag_corr_disk51_smart_title');
        const hw = localizedText(locale, 'diag_corr_disk51_smart_hw', {
          drive: smartDisk.friendlyName,
          readErrors: smartDisk.readErrorsTotal,
          writeErrors: smartDisk.writeErrorsTotal,
        });
        const ev = buildEventEvidence(
          locale,
          group.occurrenceCount,
          isTruncated,
          'diag_corr_disk51_ev_desc',
          { target }
        );
        const expl = localizedText(locale, 'diag_corr_disk51_smart_expl');

        correlationsMap.set(id, {
          id,
          strength: 'RELATED_SIGNAL',
          affectedArea: 'storage',
          title: title.text,
          hardwareEvidence: hw.text,
          eventEvidence: ev.text,
          explanation: expl.text,
          recommendedActionId: 'check-disk',
          descriptors: {
            title: title.descriptor,
            hardwareEvidence: hw.descriptor,
            eventEvidence: ev.descriptor,
            explanation: expl.descriptor,
          },
        });
      } else {
        const id = `correlation:storage:disk_paging_error:${safeTargetKey}`;
        const title = localizedText(locale, 'diag_corr_disk51_title');
        const hw = localizedText(locale, 'diag_corr_disk51_hw', { target });
        const ev = buildEventEvidence(
          locale,
          group.occurrenceCount,
          isTruncated,
          'diag_corr_disk51_ev_desc',
          { target }
        );
        const expl = localizedText(locale, 'diag_corr_disk51_expl');

        correlationsMap.set(id, {
          id,
          strength: 'RELATED_SIGNAL',
          affectedArea: 'storage',
          title: title.text,
          hardwareEvidence: hw.text,
          eventEvidence: ev.text,
          explanation: expl.text,
          descriptors: {
            title: title.descriptor,
            hardwareEvidence: hw.descriptor,
            eventEvidence: ev.descriptor,
            explanation: expl.descriptor,
          },
        });
      }
    } else if (group.provider.toLowerCase() === 'ntfs' && group.eventId === 55) {
      const id = `correlation:storage:ntfs_integrity:${safeTargetKey}`;
      const title = localizedText(locale, 'diag_corr_ntfs55_title');
      const hw = localizedText(locale, 'diag_corr_ntfs_hw', { target });
      const ev = buildEventEvidence(
        locale,
        group.occurrenceCount,
        isTruncated,
        'diag_corr_ntfs55_ev_desc',
        { target }
      );
      const expl = localizedText(locale, 'diag_corr_ntfs55_expl');

      correlationsMap.set(id, {
        id,
        strength: 'RELATED_SIGNAL',
        affectedArea: 'storage',
        title: title.text,
        hardwareEvidence: hw.text,
        eventEvidence: ev.text,
        explanation: expl.text,
        recommendedActionId: 'run-chkdsk',
        descriptors: {
          title: title.descriptor,
          hardwareEvidence: hw.descriptor,
          eventEvidence: ev.descriptor,
          explanation: expl.descriptor,
        },
      });
    } else if (group.provider.toLowerCase() === 'ntfs' && group.eventId === 98) {
      const id = `correlation:storage:ntfs_scan:${safeTargetKey}`;
      const title = localizedText(locale, 'diag_corr_ntfs98_title');
      const hw = localizedText(locale, 'diag_corr_ntfs_hw', { target });
      const ev = buildEventEvidence(
        locale,
        group.occurrenceCount,
        isTruncated,
        'diag_corr_ntfs98_ev_desc',
        { target }
      );
      const expl = localizedText(locale, 'diag_corr_ntfs98_expl');

      correlationsMap.set(id, {
        id,
        strength: 'RELATED_SIGNAL',
        affectedArea: 'storage',
        title: title.text,
        hardwareEvidence: hw.text,
        eventEvidence: ev.text,
        explanation: expl.text,
        descriptors: {
          title: title.descriptor,
          hardwareEvidence: hw.descriptor,
          eventEvidence: ev.descriptor,
          explanation: expl.descriptor,
        },
      });
    }
  }

  // -------------------------------------------------------------------------
  // RULE 3: CPU UNDERVOLT / CURVE OPTIMIZER & WHEA (17, 18, 19, 47)
  // -------------------------------------------------------------------------
  const wheaGroups = eventGroups.filter((g) => {
    const p = g.provider.toLowerCase();
    return (
      (p === 'microsoft-windows-whea-logger' || p.includes('whea')) &&
      (g.eventId === 17 || g.eventId === 18 || g.eventId === 19 || g.eventId === 47)
    );
  });

  const cpuTuningProfiles = (input.tuningProfiles || []).filter(
    (p) =>
      p.category === 'cpu' ||
      p.type === 'cpu_undervolt' ||
      p.type === 'curve_optimizer'
  );

  for (const group of wheaGroups) {
    let affectedArea: HealthAffectedArea = 'cpu';
    let wheaDescKey: TranslationKey = 'diag_corr_whea_desc_default';

    if (group.eventId === 17) {
      affectedArea = 'system';
      wheaDescKey = 'diag_corr_whea_desc_17';
    } else if (group.eventId === 18) {
      affectedArea = 'cpu';
      wheaDescKey = 'diag_corr_whea_desc_18';
    } else if (group.eventId === 19) {
      affectedArea = 'cpu';
      wheaDescKey = 'diag_corr_whea_desc_19';
    } else if (group.eventId === 47) {
      affectedArea = 'ram';
      wheaDescKey = 'diag_corr_whea_desc_47';
    }

    const wheaDesc = translate(locale, wheaDescKey);

    if (cpuTuningProfiles.length > 0) {
      const profile = cpuTuningProfiles[0];
      const safeProfKey = sanitizeEvidenceKey(profile.id);
      const id = `correlation:${affectedArea}:undervolt_whea_${group.eventId}:${safeProfKey}`;
      const title = localizedText(locale, 'diag_corr_whea_undervolt_title', {
        eventId: group.eventId,
      });
      const hw = localizedText(locale, 'diag_corr_whea_undervolt_hw', {
        name: profile.name,
        type: profile.type,
        stability: profile.stability,
      });
      const ev = buildEventEvidence(
        locale,
        group.occurrenceCount,
        isTruncated,
        'diag_corr_whea_ev_desc',
        { eventId: group.eventId, wheaDesc }
      );
      const expl = localizedText(locale, 'diag_corr_whea_undervolt_expl');

      correlationsMap.set(id, {
        id,
        strength: 'RELATED_SIGNAL',
        affectedArea,
        title: title.text,
        hardwareEvidence: hw.text,
        eventEvidence: ev.text,
        explanation: expl.text,
        descriptors: {
          title: title.descriptor,
          hardwareEvidence: hw.descriptor,
          eventEvidence: ev.descriptor,
          explanation: expl.descriptor,
        },
      });
    } else {
      const safeKey = sanitizeEvidenceKey(group.targetContext || 'hardware');
      const id = `correlation:${affectedArea}:whea_signal_${group.eventId}:${safeKey}`;
      const title = localizedText(locale, 'diag_corr_whea_standalone_title', {
        eventId: group.eventId,
      });
      const hw = localizedText(locale, 'diag_corr_whea_standalone_hw');
      const ev = buildEventEvidence(
        locale,
        group.occurrenceCount,
        isTruncated,
        'diag_corr_whea_ev_desc',
        { eventId: group.eventId, wheaDesc }
      );
      const expl = localizedText(locale, 'diag_corr_whea_standalone_expl');

      correlationsMap.set(id, {
        id,
        strength: 'RELATED_SIGNAL',
        affectedArea,
        title: title.text,
        hardwareEvidence: hw.text,
        eventEvidence: ev.text,
        explanation: expl.text,
        descriptors: {
          title: title.descriptor,
          hardwareEvidence: hw.descriptor,
          eventEvidence: ev.descriptor,
          explanation: expl.descriptor,
        },
      });
    }
  }

  // -------------------------------------------------------------------------
  // RULE 4: KERNEL-POWER 41 (UNEXPECTED REBOOT)
  // -------------------------------------------------------------------------
  const kpGroups = eventGroups.filter((g) => {
    const p = g.provider.toLowerCase();
    return (
      (p === 'microsoft-windows-kernel-power' || p.includes('kernel-power')) &&
      g.eventId === 41
    );
  });

  for (const group of kpGroups) {
    let bugcheckCode = 0;
    for (const ev of group.events) {
      if (
        ev.payload?.type === 'kernelPower' &&
        typeof ev.payload.bugcheckCode === 'number' &&
        Number.isFinite(ev.payload.bugcheckCode) &&
        ev.payload.bugcheckCode !== 0
      ) {
        bugcheckCode = ev.payload.bugcheckCode;
        break;
      }
    }

    if (bugcheckCode !== 0) {
      const hexCode = `0x${bugcheckCode.toString(16).toUpperCase()}`;
      const id = `correlation:system:kernel_power_bugcheck:${sanitizeEvidenceKey(hexCode)}`;
      const title = localizedText(locale, 'diag_corr_kp41_title');
      const hw = localizedText(locale, 'diag_corr_kp41_hw', { hexCode });
      const ev = buildEventEvidence(
        locale,
        group.occurrenceCount,
        isTruncated,
        'diag_corr_kp41_ev_desc',
        { hexCode }
      );
      const expl = localizedText(locale, 'diag_corr_kp41_expl', { hexCode });

      correlationsMap.set(id, {
        id,
        strength: 'RELATED_SIGNAL',
        affectedArea: 'system',
        title: title.text,
        hardwareEvidence: hw.text,
        eventEvidence: ev.text,
        explanation: expl.text,
        descriptors: {
          title: title.descriptor,
          hardwareEvidence: hw.descriptor,
          eventEvidence: ev.descriptor,
          explanation: expl.descriptor,
        },
      });
    }
  }

  // -------------------------------------------------------------------------
  // RULE 5: WINDOWS SERVICES (crash, exit errors, catalog)
  // -------------------------------------------------------------------------
  for (const s of serviceFacts) {
    const isAlwaysRunning = s.operationalModel === 'always_running';
    const isOnDemand = s.operationalModel === 'on_demand';

    if (isOnDemand && s.currentState === 'stopped' && s.win32ExitCode === 0) {
      continue;
    }

    if (s.win32ExitCode !== 0) {
      const isCatalog = WINDOWS_SERVICES_CATALOG.some(
        (c) => c.serviceName.toLowerCase() === s.serviceName.toLowerCase()
      );

      if (isCatalog) {
        const strength: CorrelationStrength = isAlwaysRunning ? 'DIRECT_MATCH' : 'RELATED_SIGNAL';
        const safeServKey = sanitizeEvidenceKey(s.serviceName);
        const id = `correlation:system:service_exit_error:${safeServKey}`;
        const title = localizedText(locale, 'diag_corr_svc_title', {
          service: s.displayName || s.serviceName,
        });
        const hw = s.serviceSpecificExitCode
          ? localizedText(locale, 'diag_corr_svc_hw_specific', {
              serviceName: s.serviceName,
              exitCode: s.win32ExitCode,
              specificCode: s.serviceSpecificExitCode,
            })
          : localizedText(locale, 'diag_corr_svc_hw', {
              serviceName: s.serviceName,
              exitCode: s.win32ExitCode,
            });
        const ev = localizedText(locale, 'diag_corr_svc_ev', {
          state: s.currentState,
          model: s.operationalModel,
          startType: s.startType,
        });
        const expl = localizedText(locale, 'diag_corr_svc_expl', {
          serviceName: s.serviceName,
        });

        correlationsMap.set(id, {
          id,
          strength,
          affectedArea: 'system',
          title: title.text,
          hardwareEvidence: hw.text,
          eventEvidence: ev.text,
          explanation: expl.text,
          descriptors: {
            title: title.descriptor,
            hardwareEvidence: hw.descriptor,
            eventEvidence: ev.descriptor,
            explanation: expl.descriptor,
          },
        });
      }
    }
  }

  // -------------------------------------------------------------------------
  // ORDINAMENTO DETERMINISTICO DEL RISULTATO
  // 1. Forza: DIRECT_MATCH > RELATED_SIGNAL > WEAK_CONTEXT > NO_CORRELATION
  // 2. AffectedArea alfabetica
  // 3. ID alfabetico
  // -------------------------------------------------------------------------
  const correlations = Array.from(correlationsMap.values());

  correlations.sort((a, b) => {
    const strengthDiff = STRENGTH_ORDER[a.strength] - STRENGTH_ORDER[b.strength];
    if (strengthDiff !== 0) return strengthDiff;

    const areaDiff = a.affectedArea.localeCompare(b.affectedArea);
    if (areaDiff !== 0) return areaDiff;

    return a.id.localeCompare(b.id);
  });

  return correlations;
}
