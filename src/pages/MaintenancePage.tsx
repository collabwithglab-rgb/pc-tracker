import React, { useState, useEffect, useMemo, useCallback } from 'react';
import { usePCStore } from '../store';
import { useTranslation } from '../locales';
import {
  MaintenanceEntry,
  MaintenanceEntryInput,
  MaintenanceType,
  TuningProfile,
  TuningStability,
  ComponentCategory,
  WindowsToolResult,
  VolumeDriveInfo,
  RecycleBinInfo,
  HibernateStatus,
  TrimConfigStatus,
  ScanNowResult,
  SecurityAuditData,
  DiskSmartHealth,
  WinGetUpdateItem,
  SystemFactsInput,
  MonitoringSnapshot,
  SystemDiagnosticsSnapshot,
  EventLogDiagnosticsSnapshot,
  WindowsServicesSnapshot,
  StartupAppsSnapshot,
  NetworkDiagnosticsResult,
  WindowsUpdateStatus,
  DisplayDiagnosticsSnapshot,
  AudioDiagnosticsSnapshot,
  NetworkAdapterSnapshot,
  WifiSignalSnapshot,
} from '../types';
import {
  sortMaintenanceEntriesChronologically,
  filterMaintenanceEntries,
  sortTuningProfiles,
  filterTuningProfiles,
  getLocalDateISO,
  computeMaintenanceConditionSummary,
} from '../domain';
import {
  scanStorageVolumes,
  queryTrimConfiguration,
  runSsdTrim,
  queryRecycleBin,
  emptyRecycleBin,
  getHibernateStatus,
  setHibernateEnabled,
  openDiskCleanup,
  verifySystemFiles,
  checkDiskReadonly,
  executeDiagnosticScanNow,
  createRestorePoint,
  querySecurityAudit,
  getStorageSmartHealth,
  enableUltimatePerformance,
  cleanGpuShaderCache,
  cleanComponentStore,
  rebootToUefi,
  checkWinGetUpdates,
  queryStartupApps,
  openStartupSettings,
  runNetworkDiagnostics,
  queryWindowsUpdateStatus,
  queryDisplayDiagnostics,
  detectAudioGlitchesOrStatus,
  openDisplaySettings,
  openSoundSettings,
  queryNetworkAdapterDetails,
  queryWifiSignalMetrics,
} from '../services/windowsToolsService';
import { getMonitoringSnapshot } from '../services/monitoringService';
import { getSystemDiagnosticsSnapshot } from '../services/diagnosticsService';
import {
  MaintenanceEntryModal,
  TuningProfileModal,
  RecycleBinConfirmModal,
  ToolResultModal,
  BiosParameterCardModal,
  CareOverviewTab,
  CareLiveTab,
  CareLogTab,
  CareWindowsToolsTab,
  CareTuningTab,
  EventLogInspectionModal,
  WindowsServicesInspectionModal,
  StartupAppsInspectionModal,
} from '../components/maintenance';
import { Modal } from '../components/common/Modal';
import { ConfirmModal } from '../components/common/ConfirmModal';
import {
  Wrench,
  Activity,
  Sliders,
  Terminal,
  AlertTriangle,
  ShieldCheck,
  BookOpen,
} from 'lucide-react';


import {
  MaintenanceTab,
  LegacyMaintenanceTab,
  normalizeMaintenanceTab,
} from '../types';
export type { MaintenanceTab };

interface WindowsToolsSessionSnapshot {
  volumes: VolumeDriveInfo[];
  trimStatus: TrimConfigStatus | null;
  recycleBin: RecycleBinInfo | null;
  hibernate: HibernateStatus | null;
  smartHealthList: DiskSmartHealth[];
  securityAudit: SecurityAuditData | null;
  monitoringSnapshot: MonitoringSnapshot | null;
  diagnosticsSnapshot: SystemDiagnosticsSnapshot | null;
  startupAppsSnapshot: StartupAppsSnapshot | null;
  windowsUpdateStatus: WindowsUpdateStatus | null;
  displayDiagnostics: DisplayDiagnosticsSnapshot | null;
  audioDiagnostics: AudioDiagnosticsSnapshot | null;
  networkAdapter: NetworkAdapterSnapshot | null;
  wifiSignal: WifiSignalSnapshot | null;
  cachedAt: string;
}

let windowsToolsSessionCache: WindowsToolsSessionSnapshot | null = null;

export function clearWindowsToolsSessionCache(): void {
  windowsToolsSessionCache = null;
}

export function getWindowsToolsSessionCache(): WindowsToolsSessionSnapshot | null {
  return windowsToolsSessionCache;
}

interface MaintenancePageProps {
  onOpenWikiArticle?: (articleId: string) => void;
  requestedTab?: MaintenanceTab | LegacyMaintenanceTab;
  onTabChange?: (tab: MaintenanceTab) => void;
}

export const MaintenancePage: React.FC<MaintenancePageProps> = ({
  onOpenWikiArticle,
  requestedTab,
  onTabChange,
}) => {
  const {
    maintenanceEntries,
    tuningProfiles,
    components,
    deleteMaintenanceEntry,
    deleteTuningProfile,
    settings,
    showNotification,
  } = usePCStore();
  const { t, currentLocale, formatCurrency } = useTranslation();

  const [activeTab, setActiveTab] = useState<MaintenanceTab>(
    requestedTab ? normalizeMaintenanceTab(requestedTab) : 'panoramica'
  );

  useEffect(() => {
    if (requestedTab) {
      setActiveTab(normalizeMaintenanceTab(requestedTab));
    }
  }, [requestedTab]);

  const handleTabChange = (tab: MaintenanceTab) => {
    setActiveTab(tab);
    onTabChange?.(tab);
  };

  // Modali
  const [isEntryModalOpen, setIsEntryModalOpen] = useState(false);
  const [entryToEdit, setEntryToEdit] = useState<MaintenanceEntry | null>(null);
  const [entryInitialValues, setEntryInitialValues] = useState<Partial<MaintenanceEntryInput> | undefined>(undefined);

  const [isTuningModalOpen, setIsTuningModalOpen] = useState(false);
  const [profileToEdit, setProfileToEdit] = useState<TuningProfile | null>(null);

  const [isBiosCardModalOpen, setIsBiosCardModalOpen] = useState(false);
  const [biosCardProfile, setBiosCardProfile] = useState<TuningProfile | null>(null);
  const [pendingConfirm, setPendingConfirm] = useState<{
    message: string;
    onConfirm: () => Promise<void>;
  } | null>(null);

  const [isRecycleBinModalOpen, setIsRecycleBinModalOpen] = useState(false);

  const [isEmptyingBin, setIsEmptyingBin] = useState(false);

  const [toolResult, setToolResult] = useState<WindowsToolResult | null>(null);
  const [toolResultTitle, setToolResultTitle] = useState<string>('');
  const [isToolResultOpen, setIsToolResultOpen] = useState(false);

  // Filtri Registro
  const [maintSearch, setMaintSearch] = useState('');
  const [maintTypeFilter, setMaintTypeFilter] = useState<string>('all');

  // Filtri Tuning
  const [tuningSearch, setTuningSearch] = useState('');
  const [tuningCatFilter, setTuningCatFilter] = useState<string>('all');
  const [tuningStabFilter, setTuningStabFilter] = useState<string>('all');

  // Stato Scan Now
  const [scanResult, setScanResult] = useState<ScanNowResult | null>(null);
  const [isScanning, setIsScanning] = useState(false);

  // Stato Strumenti Windows (idratato dalla cache di sessione se disponibile)
  const [volumes, setVolumes] = useState<VolumeDriveInfo[]>(() => windowsToolsSessionCache?.volumes ?? []);
  const [trimStatus, setTrimStatus] = useState<TrimConfigStatus | null>(() => windowsToolsSessionCache?.trimStatus ?? null);
  const [recycleBin, setRecycleBin] = useState<RecycleBinInfo | null>(() => windowsToolsSessionCache?.recycleBin ?? null);
  const [hibernate, setHibernate] = useState<HibernateStatus | null>(() => windowsToolsSessionCache?.hibernate ?? null);
  const [selectedTrimDrive, setSelectedTrimDrive] = useState<string>(() => windowsToolsSessionCache?.volumes[0]?.driveLetter ?? 'C:');
  const [selectedChkdskDrive, setSelectedChkdskDrive] = useState<string>(() => windowsToolsSessionCache?.volumes[0]?.driveLetter ?? 'C:');
  const [runningTool, setRunningTool] = useState<string | null>(null);
  const [isRefreshingWindowsData, setIsRefreshingWindowsData] = useState(false);
  const [lastWindowsScanAt, setLastWindowsScanAt] = useState<string | null>(() => windowsToolsSessionCache?.cachedAt ?? null);

  // Nuovi stati Tranche 3: Sicurezza, S.M.A.R.T., WinGet & Modali di sicurezza
  const [securityAudit, setSecurityAudit] = useState<SecurityAuditData | null>(() => windowsToolsSessionCache?.securityAudit ?? null);
  const [isLoadingSecurityAudit, setIsLoadingSecurityAudit] = useState(false);
  const [smartHealthList, setSmartHealthList] = useState<DiskSmartHealth[]>(() => windowsToolsSessionCache?.smartHealthList ?? []);
  const [isLoadingSmartHealth, setIsLoadingSmartHealth] = useState(false);
  const [wingetUpdates, setWingetUpdates] = useState<WinGetUpdateItem[] | null>(null);
  const [isLoadingWinGet, setIsLoadingWinGet] = useState(false);

  const [isUefiConfirmModalOpen, setIsUefiConfirmModalOpen] = useState(false);
  const [isRestorePointModalOpen, setIsRestorePointModalOpen] = useState(false);
  const [restorePointDesc, setRestorePointDesc] = useState('PC Tracker Safety Point');
  const [monitoringSnapshot, setMonitoringSnapshot] = useState<MonitoringSnapshot | null>(() => windowsToolsSessionCache?.monitoringSnapshot ?? null);
  const [diagnosticsSnapshot, setDiagnosticsSnapshot] = useState<SystemDiagnosticsSnapshot | null>(() => windowsToolsSessionCache?.diagnosticsSnapshot ?? null);
  const [isEventLogModalOpen, setIsEventLogModalOpen] = useState(false);
  const [eventLogOverride, setEventLogOverride] = useState<{
    snapshot?: EventLogDiagnosticsSnapshot;
    referenceDate?: string;
  } | null>(null);
  const [isServicesModalOpen, setIsServicesModalOpen] = useState(false);
  const [servicesOverride, setServicesOverride] = useState<WindowsServicesSnapshot | undefined>(undefined);

  // Stati Tranche 10: Startup Apps, Windows Update & Network Diagnostics
  const [startupAppsSnapshot, setStartupAppsSnapshot] = useState<StartupAppsSnapshot | null>(() => windowsToolsSessionCache?.startupAppsSnapshot ?? null);
  const [isStartupModalOpen, setIsStartupModalOpen] = useState(false);
  const [windowsUpdateStatus, setWindowsUpdateStatus] = useState<WindowsUpdateStatus | null>(() => windowsToolsSessionCache?.windowsUpdateStatus ?? null);
  const [networkTarget, setNetworkTarget] = useState('1.1.1.1');
  const [networkResult, setNetworkResult] = useState<NetworkDiagnosticsResult | null>(null);
  const [isRunningNetworkTest, setIsRunningNetworkTest] = useState(false);

  // Stati Tranche 11: Display Diagnostics & Audio Latency
  const [displayDiagnostics, setDisplayDiagnostics] = useState<DisplayDiagnosticsSnapshot | null>(() => windowsToolsSessionCache?.displayDiagnostics ?? null);
  const [audioDiagnostics, setAudioDiagnostics] = useState<AudioDiagnosticsSnapshot | null>(() => windowsToolsSessionCache?.audioDiagnostics ?? null);

  // Stati Tranche 12: Network Adapter Link Speed & Wi-Fi Signal Intelligence
  const [networkAdapter, setNetworkAdapter] = useState<NetworkAdapterSnapshot | null>(() => windowsToolsSessionCache?.networkAdapter ?? null);
  const [wifiSignal, setWifiSignal] = useState<WifiSignalSnapshot | null>(() => windowsToolsSessionCache?.wifiSignal ?? null);
  const [isRefreshingNetworkAdapter, setIsRefreshingNetworkAdapter] = useState(false);

  // Caricamento dati per la tab Strumenti e Panoramica con cache di sessione (UX-02)
  const loadWindowsToolsData = useCallback(async (forceRefresh = false) => {
    if (!forceRefresh && windowsToolsSessionCache) {
      return;
    }

    setIsRefreshingWindowsData(true);
    try {
      const [vols, trim, bin, hiber, smart, sec, snap, diag, startup, update, display, audio, netAdapter, wifi] = await Promise.all([
        scanStorageVolumes(currentLocale),
        queryTrimConfiguration(currentLocale),
        queryRecycleBin(currentLocale),
        getHibernateStatus(currentLocale),
        getStorageSmartHealth(false, currentLocale),
        querySecurityAudit(currentLocale),
        getMonitoringSnapshot(),
        getSystemDiagnosticsSnapshot(),
        queryStartupApps(),
        queryWindowsUpdateStatus(),
        queryDisplayDiagnostics(),
        detectAudioGlitchesOrStatus(),
        queryNetworkAdapterDetails(),
        queryWifiSignalMetrics(),
      ]);

      const nextVolumes = vols.data && vols.data.length > 0 ? vols.data : [];
      if (nextVolumes.length > 0) {
        setVolumes(nextVolumes);
        setSelectedTrimDrive(nextVolumes[0].driveLetter);
        setSelectedChkdskDrive(nextVolumes[0].driveLetter);
      }
      if (trim.data) setTrimStatus(trim.data);
      if (bin.data) setRecycleBin(bin.data);
      if (hiber.data) setHibernate(hiber.data);
      if (smart.data) setSmartHealthList(smart.data);
      if (sec.data) setSecurityAudit(sec.data);
      if (snap) setMonitoringSnapshot(snap);
      if (diag) setDiagnosticsSnapshot(diag);
      if (startup) setStartupAppsSnapshot(startup);
      if (update) setWindowsUpdateStatus(update);
      if (display) setDisplayDiagnostics(display);
      if (audio) setAudioDiagnostics(audio);
      if (netAdapter) setNetworkAdapter(netAdapter);
      if (wifi) setWifiSignal(wifi);

      const nowIso = new Date().toISOString();
      windowsToolsSessionCache = {
        volumes: nextVolumes,
        trimStatus: trim.data ?? null,
        recycleBin: bin.data ?? null,
        hibernate: hiber.data ?? null,
        smartHealthList: smart.data ?? [],
        securityAudit: sec.data ?? null,
        monitoringSnapshot: snap ?? null,
        diagnosticsSnapshot: diag ?? null,
        startupAppsSnapshot: startup ?? null,
        windowsUpdateStatus: update ?? null,
        displayDiagnostics: display ?? null,
        audioDiagnostics: audio ?? null,
        networkAdapter: netAdapter ?? null,
        wifiSignal: wifi ?? null,
        cachedAt: nowIso,
      };
      setLastWindowsScanAt(nowIso);
    } catch (err) {
      console.warn('Errore caricamento dati strumenti Windows:', err);
    } finally {
      setIsRefreshingWindowsData(false);
    }
  }, []);

  useEffect(() => {
    if (activeTab === 'windows' || activeTab === 'panoramica') {
      loadWindowsToolsData(false);
    }
  }, [activeTab, loadWindowsToolsData]);

  const careFacts: SystemFactsInput = useMemo(() => {
    return {
      monitoring: monitoringSnapshot,
      drives: volumes,
      smartDisks: smartHealthList,
      securityAudit: securityAudit,
      systemFilesStatus: scanResult?.systemFilesStatus || 'not_tested',
      maintenanceEntries: maintenanceEntries,
      tuningProfiles: tuningProfiles,
      currentRigComponents: components,
      recycleBin: recycleBin,
      wingetUpdates: wingetUpdates,
      diagnostics: diagnosticsSnapshot,
      startupApps: startupAppsSnapshot,
      windowsUpdate: windowsUpdateStatus,
      networkDiagnostics: networkResult,
      displayDiagnostics: displayDiagnostics,
      audioDiagnostics: audioDiagnostics,
      networkAdapter: networkAdapter,
      wifiSignal: wifiSignal,
    };
  }, [
    monitoringSnapshot,
    volumes,
    smartHealthList,
    securityAudit,
    scanResult,
    maintenanceEntries,
    tuningProfiles,
    components,
    recycleBin,
    wingetUpdates,
    diagnosticsSnapshot,
    startupAppsSnapshot,
    windowsUpdateStatus,
    networkResult,
    displayDiagnostics,
    audioDiagnostics,
    networkAdapter,
    wifiSignal,
  ]);

  const handleOpenDisplaySettings = async () => {
    try {
      await openDisplaySettings();
    } catch (err) {
      showNotification('error', t('care_maint_err_display', { error: (err as Error).message }));
    }
  };

  const handleOpenSoundSettings = async () => {
    try {
      await openSoundSettings();
    } catch (err) {
      showNotification('error', t('care_maint_err_sound', { error: (err as Error).message }));
    }
  };

  const handleRefreshNetworkAdapter = async () => {
    setIsRefreshingNetworkAdapter(true);
    try {
      const [netAdapter, wifi] = await Promise.all([
        queryNetworkAdapterDetails(),
        queryWifiSignalMetrics(),
      ]);
      if (netAdapter) setNetworkAdapter(netAdapter);
      if (wifi) setWifiSignal(wifi);
    } catch (err) {
      showNotification('error', t('care_network_refresh_error', { error: (err as Error).message }));
    } finally {
      setIsRefreshingNetworkAdapter(false);
    }
  };

  const handleRunNetworkDiagnostics = async () => {
    setIsRunningNetworkTest(true);
    try {
      const host = networkTarget.trim() || '1.1.1.1';
      const res = await runNetworkDiagnostics(host);
      setNetworkResult(res);
      if (res.status === 'error') {
        showNotification('error', res.errorDetails || 'Network diagnostics error');
      }
    } catch (err) {
      showNotification('error', (err as Error).message);
    } finally {
      setIsRunningNetworkTest(false);
    }
  };

  const handleOpenStartupSettings = async () => {
    try {
      await openStartupSettings();
    } catch (err) {
      showNotification('error', t('care_maint_err_startup', { error: (err as Error).message }));
    }
  };

  // Esecuzione Scan Now
  const handleRunScanNow = async () => {
    setIsScanning(true);
    try {
      const res = await executeDiagnosticScanNow(currentLocale);
      setScanResult(res);
      if (res.drives.length > 0) {
        setVolumes(res.drives);
      }
      if (res.recycleBin) setRecycleBin(res.recycleBin);
      if (res.hibernate) setHibernate(res.hibernate);
      if (res.trimConfiguration) setTrimStatus(res.trimConfiguration);
    } catch (err) {
      showNotification('error', t('care_maint_err_scan', { error: (err as Error).message }));
    } finally {
      setIsScanning(false);
    }
  };

  // Esecuzione TRIM
  const handleExecuteTrim = async () => {
    setRunningTool('trim');
    try {
      const res = await runSsdTrim(selectedTrimDrive, currentLocale);
      setToolResult(res);
      setToolResultTitle(t('care_maint_tool_trim', { drive: selectedTrimDrive }));
      setIsToolResultOpen(true);
    } catch (err) {
      showNotification('error', t('care_maint_err_trim', { error: (err as Error).message }));
    } finally {
      setRunningTool(null);
    }
  };

  // Esecuzione Svuotamento Cestino
  const handleConfirmEmptyBin = async () => {
    setIsEmptyingBin(true);
    try {
      const res = await emptyRecycleBin(undefined, currentLocale);
      setIsRecycleBinModalOpen(false);
      setToolResult(res);
      setToolResultTitle(t('care_maint_tool_bin'));
      setIsToolResultOpen(true);
      // Ricarica info Cestino
      const updated = await queryRecycleBin(currentLocale);
      if (updated.data) setRecycleBin(updated.data);
    } catch (err) {
      showNotification('error', t('care_maint_err_bin', { error: (err as Error).message }));
    } finally {
      setIsEmptyingBin(false);
    }
  };

  // Switch Ibernazione
  const handleToggleHibernate = async (enable: boolean) => {
    setRunningTool('hibernate');
    try {
      const res = await setHibernateEnabled(enable, currentLocale);
      setToolResult(res);
      setToolResultTitle(enable ? t('care_maint_tool_hiber_on') : t('care_maint_tool_hiber_off'));
      setIsToolResultOpen(true);
      const updated = await getHibernateStatus(currentLocale);
      if (updated.data) setHibernate(updated.data);
    } catch (err) {
      showNotification('error', t('care_maint_err_hiber', { error: (err as Error).message }));
    } finally {
      setRunningTool(null);
    }
  };

  // Pulizia Disco cleanmgr
  const handleOpenCleanmgr = async () => {
    setRunningTool('cleanmgr');
    try {
      const res = await openDiskCleanup(currentLocale);
      setToolResult(res);
      setToolResultTitle(t('care_maint_tool_cleanmgr'));
      setIsToolResultOpen(true);
    } catch (err) {
      showNotification('error', t('care_maint_err_cleanmgr', { error: (err as Error).message }));
    } finally {
      setRunningTool(null);
    }
  };

  // Esecuzione SFC /verifyonly
  const handleRunSfc = async () => {
    setRunningTool('sfc');
    try {
      const res = await verifySystemFiles(currentLocale);
      setToolResult(res);
      setToolResultTitle(t('care_maint_tool_sfc'));
      setIsToolResultOpen(true);
    } catch (err) {
      showNotification('error', t('care_maint_err_sfc', { error: (err as Error).message }));
    } finally {
      setRunningTool(null);
    }
  };

  // Esecuzione CHKDSK /scan
  const handleRunChkdsk = async () => {
    setRunningTool('chkdsk');
    try {
      const res = await checkDiskReadonly(selectedChkdskDrive, currentLocale);
      setToolResult(res);
      setToolResultTitle(t('care_maint_tool_chkdsk', { drive: selectedChkdskDrive }));
      setIsToolResultOpen(true);
    } catch (err) {
      showNotification('error', t('care_maint_err_chkdsk', { error: (err as Error).message }));
    } finally {
      setRunningTool(null);
    }
  };

  // Punto di Ripristino di Sicurezza
  const handleCreateRestorePoint = async () => {
    setIsRestorePointModalOpen(false);
    setRunningTool('restore_point');
    try {
      const res = await createRestorePoint(restorePointDesc, currentLocale);
      setToolResult(res);
      setToolResultTitle(t('care_maint_tool_rp'));
      setIsToolResultOpen(true);
    } catch (err) {
      showNotification('error', t('care_maint_err_rp', { error: (err as Error).message }));
    } finally {
      setRunningTool(null);
    }
  };

  // Ricarica Audit Sicurezza
  const handleRunSecurityAudit = async () => {
    setIsLoadingSecurityAudit(true);
    try {
      const res = await querySecurityAudit(currentLocale);
      if (res.data) setSecurityAudit(res.data);
      setToolResult(res);
      setToolResultTitle(t('care_maint_tool_sec'));
      setIsToolResultOpen(true);
    } catch (err) {
      showNotification('error', t('care_maint_err_sec', { error: (err as Error).message }));
    } finally {
      setIsLoadingSecurityAudit(false);
    }
  };

  // Ricarica S.M.A.R.T. Dischi (con opzione elevazione esplicita su richiesta dell'utente)
  const handleRefreshSmartHealth = async (elevate = false) => {
    setIsLoadingSmartHealth(true);
    try {
      const res = await getStorageSmartHealth(elevate, currentLocale);
      if (res.status === 'cancelled') {
        return;
      }
      if (res.data) setSmartHealthList(res.data);
      if (elevate) {
        showNotification('success', t('care_maint_smart_ok_uac'));
      } else {
        showNotification('success', t('care_maint_smart_ok'));
      }
    } catch (err) {
      showNotification('error', t('care_maint_err_smart', { error: (err as Error).message }));
    } finally {
      setIsLoadingSmartHealth(false);
    }
  };

  // Ultimate Performance
  const handleEnableUltimatePerformance = async () => {
    setRunningTool('ultimate_perf');
    try {
      const res = await enableUltimatePerformance(currentLocale);
      setToolResult(res);
      setToolResultTitle(t('care_maint_tool_power'));
      setIsToolResultOpen(true);
    } catch (err) {
      showNotification('error', t('care_maint_err_power', { error: (err as Error).message }));
    } finally {
      setRunningTool(null);
    }
  };

  // Pulizia Shader Cache GPU
  const handleCleanGpuShaderCache = async () => {
    setRunningTool('shader_cache');
    try {
      const res = await cleanGpuShaderCache(currentLocale);
      setToolResult(res);
      setToolResultTitle(t('care_maint_tool_shader'));
      setIsToolResultOpen(true);
    } catch (err) {
      showNotification('error', t('care_maint_err_shader', { error: (err as Error).message }));
    } finally {
      setRunningTool(null);
    }
  };

  // Pulizia WinSxS Component Store
  const handleCleanComponentStore = async () => {
    setRunningTool('component_store');
    try {
      const res = await cleanComponentStore(currentLocale);
      setToolResult(res);
      setToolResultTitle(t('care_maint_tool_dism'));
      setIsToolResultOpen(true);
    } catch (err) {
      showNotification('error', t('care_maint_err_dism', { error: (err as Error).message }));
    } finally {
      setRunningTool(null);
    }
  };

  // Riavvio Diretto BIOS/UEFI
  const handleConfirmRebootUefi = async () => {
    setIsUefiConfirmModalOpen(false);
    setRunningTool('reboot_uefi');
    try {
      const res = await rebootToUefi(currentLocale);
      setToolResult(res);
      setToolResultTitle(t('care_maint_tool_uefi'));
      setIsToolResultOpen(true);
    } catch (err) {
      showNotification('error', t('care_maint_err_uefi', { error: (err as Error).message }));
    } finally {
      setRunningTool(null);
    }
  };

  // Controllo Aggiornamenti WinGet
  const handleCheckWinGetUpdates = async () => {
    setIsLoadingWinGet(true);
    try {
      const res = await checkWinGetUpdates(currentLocale);
      if (res.data) setWingetUpdates(res.data);
      setToolResult(res);
      setToolResultTitle(t('care_maint_tool_winget'));
      setIsToolResultOpen(true);
    } catch (err) {
      showNotification('error', t('care_maint_err_winget', { error: (err as Error).message }));
    } finally {
      setIsLoadingWinGet(false);
    }
  };

  // Scorciatoie Applet di Sistema (copia comando Win+R)
  const handleOpenApplet = (appletCmd: string) => {
    if (navigator.clipboard) {
      navigator.clipboard.writeText(appletCmd);
    }
    showNotification('success', t('maintenance_applet_copied', { cmd: appletCmd }));
  };

  // Handler "Registra nel Registro Manutenzione" dal ToolResultModal
  const handleRegisterFromToolResult = (res: WindowsToolResult) => {
    setIsToolResultOpen(false);
    let type: MaintenanceType = 'system_maintenance';
    let title = toolResultTitle || t('care_maint_tool_default');

    if (toolResultTitle.toLowerCase().includes('trim')) {
      type = 'storage_maintenance';
      title = t('care_maint_tool_trim', { drive: selectedTrimDrive });
    } else if (toolResultTitle.toLowerCase().includes('sfc')) {
      type = 'system_maintenance';
      title = t('care_maint_tool_sfc');
    } else if (toolResultTitle.toLowerCase().includes('chkdsk')) {
      type = 'system_maintenance';
      title = t('care_maint_tool_chkdsk', { drive: selectedChkdskDrive });
    } else if (toolResultTitle === t('care_maint_tool_bin')) {
      type = 'system_maintenance';
      title = t('care_maint_tool_bin');
    }

    setEntryToEdit(null);
    setEntryInitialValues({
      date: getLocalDateISO(),
      type,
      title,
      description: res.message + (res.details ? `\n\n${res.details}` : ''),
      source: 'tool',
    });
    setIsEntryModalOpen(true);
  };

  // Statistiche Registro Manutenzione
  const sortedEntries = useMemo(() => {
    return sortMaintenanceEntriesChronologically(maintenanceEntries, 'desc');
  }, [maintenanceEntries]);

  const filteredEntries = useMemo(() => {
    return filterMaintenanceEntries(sortedEntries, {
      type: maintTypeFilter !== 'all' ? (maintTypeFilter as MaintenanceType) : undefined,
      searchQuery: maintSearch,
    });
  }, [sortedEntries, maintTypeFilter, maintSearch]);



  const conditionSummary = useMemo(() => {
    return computeMaintenanceConditionSummary(maintenanceEntries, components, undefined, currentLocale);
  }, [maintenanceEntries, components, currentLocale]);


  // Statistiche Tuning Journal
  const sortedTuningProfiles = useMemo(() => {
    return sortTuningProfiles(tuningProfiles);
  }, [tuningProfiles]);

  const filteredTuningProfiles = useMemo(() => {
    return filterTuningProfiles(sortedTuningProfiles, {
      category: tuningCatFilter !== 'all' ? (tuningCatFilter as ComponentCategory) : undefined,
      stability: tuningStabFilter !== 'all' ? (tuningStabFilter as TuningStability) : undefined,
      searchQuery: tuningSearch,
    });
  }, [sortedTuningProfiles, tuningCatFilter, tuningStabFilter, tuningSearch]);

  const getDaysAgo = (dateStr: string) => {
    const diff = Math.floor(
      (new Date().getTime() - new Date(dateStr).getTime()) / (1000 * 60 * 60 * 24)
    );
    if (diff === 0) return t('care_maint_days_today');
    if (diff === 1) return t('care_maint_days_yesterday');
    return t('care_maint_days_ago', { days: diff });
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '22px' }}>
      {/* Tablist orizzontale */}
      <nav className="settings-tablist care-tablist" role="tablist" aria-label={t('maintenance_tablist_aria')}>
        <button
          type="button"
          role="tab"
          id="tab-panoramica"
          aria-selected={activeTab === 'panoramica'}
          onClick={() => handleTabChange('panoramica')}
          className={`settings-tab-btn ${activeTab === 'panoramica' ? 'is-active' : ''}`}
        >
          <ShieldCheck size={15} />
          <span>{t('maintenance_tab_overview')}</span>
        </button>

        <button
          type="button"
          role="tab"
          id="tab-live"
          aria-selected={activeTab === 'live'}
          onClick={() => handleTabChange('live')}
          className={`settings-tab-btn ${activeTab === 'live' ? 'is-active' : ''}`}
        >
          <Activity size={15} />
          <span>{t('maintenance_tab_live')}</span>
        </button>

        <button
          type="button"
          role="tab"
          id="tab-registro"
          aria-selected={activeTab === 'registro'}
          onClick={() => handleTabChange('registro')}
          className={`settings-tab-btn ${activeTab === 'registro' ? 'is-active' : ''}`}
        >
          <Wrench size={15} />
          <span>{t('maintenance_tab_log_label')}</span>
          {maintenanceEntries.length > 0 && (
            <span
              style={{
                marginLeft: '6px',
                padding: '1px 6px',
                borderRadius: '10px',
                fontSize: '0.72rem',
                background: 'rgba(56, 189, 248, 0.15)',
                color: 'var(--accent-primary)',
              }}
            >
              {maintenanceEntries.length}
            </span>
          )}
        </button>

        <button
          type="button"
          role="tab"
          id="tab-windows"
          aria-selected={activeTab === 'windows'}
          onClick={() => handleTabChange('windows')}
          className={`settings-tab-btn ${activeTab === 'windows' ? 'is-active' : ''}`}
        >
          <Terminal size={15} />
          <span>{t('maintenance_tab_tools')}</span>
        </button>

        <button
          type="button"
          role="tab"
          id="tab-tuning"
          aria-selected={activeTab === 'tuning'}
          onClick={() => handleTabChange('tuning')}
          className={`settings-tab-btn ${activeTab === 'tuning' ? 'is-active' : ''}`}
        >
          <Sliders size={15} />
          <span>{t('maintenance_tab_tuning_label')}</span>
          {tuningProfiles.length > 0 && (
            <span
              style={{
                marginLeft: '6px',
                padding: '1px 6px',
                borderRadius: '10px',
                fontSize: '0.72rem',
                background: 'rgba(16, 185, 129, 0.15)',
                color: 'var(--accent-emerald)',
              }}
            >
              {tuningProfiles.length}
            </span>
          )}
        </button>

        {onOpenWikiArticle && (
          <button
            type="button"
            className="contextual-help-pill micro-press"
            style={{ marginLeft: 'auto', alignSelf: 'center' }}
            onClick={() => onOpenWikiArticle('windows-tools-explained')}
            title={t('maintenance_wiki_tooltip')}
          >
            <BookOpen size={13} color="var(--accent-primary)" />
            <span>{t('maintenance_wiki_btn')}</span>
          </button>
        )}
      </nav>

      {/* ========================================================================= */}
      {/* TAB 0: PANORAMICA & SALUTE */}
      {/* ========================================================================= */}
      {activeTab === 'panoramica' && (
        <CareOverviewTab
          facts={careFacts}
          onRefreshFacts={() => loadWindowsToolsData(true)}
          onSwitchTab={(tab) => handleTabChange(tab)}
          onOpenWikiArticle={onOpenWikiArticle}
          onShowNotification={showNotification}
          onOpenEventLog={(snapshot, referenceDate) => {
            setEventLogOverride({ snapshot, referenceDate });
            setIsEventLogModalOpen(true);
          }}
          onOpenServices={(snapshot) => {
            setServicesOverride(snapshot);
            setIsServicesModalOpen(true);
          }}
        />
      )}

      {/* ========================================================================= */}
      {/* TAB 0.5: MONITORAGGIO LIVE */}
      {/* ========================================================================= */}
      {activeTab === 'live' && <CareLiveTab />}

      {/* ========================================================================= */}
      {/* TAB 1: REGISTRO MANUTENZIONE */}
      {/* ========================================================================= */}
      {activeTab === 'registro' && (
        <CareLogTab
          conditionSummary={conditionSummary}
          filteredEntries={filteredEntries}
          components={components}
          dateFormat={settings.dateFormat}
          maintSearch={maintSearch}
          maintTypeFilter={maintTypeFilter}
          onMaintSearchChange={setMaintSearch}
          onMaintTypeFilterChange={setMaintTypeFilter}
          onNewEntry={() => {
            setEntryToEdit(null);
            setEntryInitialValues(undefined);
            setIsEntryModalOpen(true);
          }}
          onEditEntry={(entry) => {
            setEntryToEdit(entry);
            setIsEntryModalOpen(true);
          }}
          onRequestDeleteEntry={(entry) => {
            setPendingConfirm({
              message: t('maintenance_entry_delete_confirm', { title: entry.title }),
              onConfirm: async () => {
                await deleteMaintenanceEntry(entry.id);
              },
            });
          }}
          getDaysAgo={getDaysAgo}
          formatCurrency={formatCurrency}
        />
      )}

      {/* ========================================================================= */}
      {/* TAB 2: SISTEMA WINDOWS (DIAGNOSTICA SCAN NOW & STRUMENTI) */}
      {/* ========================================================================= */}
      {activeTab === 'windows' && (
        <CareWindowsToolsTab
          volumes={volumes}
          recycleBin={recycleBin}
          hibernate={hibernate}
          trimStatus={trimStatus}
          scanResult={scanResult}
          securityAudit={securityAudit}
          smartHealthList={smartHealthList}
          wingetUpdates={wingetUpdates}
          startupAppsSnapshot={startupAppsSnapshot}
          networkTarget={networkTarget}
          onNetworkTargetChange={setNetworkTarget}
          networkResult={networkResult}
          windowsUpdateStatus={windowsUpdateStatus}
          displayDiagnostics={displayDiagnostics}
          audioDiagnostics={audioDiagnostics}
          networkAdapter={networkAdapter}
          wifiSignal={wifiSignal}
          selectedTrimDrive={selectedTrimDrive}
          onSelectedTrimDriveChange={setSelectedTrimDrive}
          selectedChkdskDrive={selectedChkdskDrive}
          onSelectedChkdskDriveChange={setSelectedChkdskDrive}
          isScanning={isScanning}
          isRefreshingWindowsData={isRefreshingWindowsData}
          lastWindowsScanAt={lastWindowsScanAt}
          isLoadingSmartHealth={isLoadingSmartHealth}
          isLoadingSecurityAudit={isLoadingSecurityAudit}
          isLoadingWinGet={isLoadingWinGet}
          isRunningNetworkTest={isRunningNetworkTest}
          isRefreshingNetworkAdapter={isRefreshingNetworkAdapter}
          runningTool={runningTool}
          onRefreshAllWindowsData={() => loadWindowsToolsData(true)}
          onRunScanNow={handleRunScanNow}
          onOpenRestorePointModal={() => setIsRestorePointModalOpen(true)}
          onRefreshSmartHealth={handleRefreshSmartHealth}
          onRunSecurityAudit={handleRunSecurityAudit}
          onRunSfc={handleRunSfc}
          onRunChkdsk={handleRunChkdsk}
          onOpenEventLogModal={() => {
            setEventLogOverride(null);
            setIsEventLogModalOpen(true);
          }}
          onOpenServicesModal={() => {
            setServicesOverride(undefined);
            setIsServicesModalOpen(true);
          }}
          onRefreshWindowsUpdate={async () => {
            const res = await queryWindowsUpdateStatus();
            if (res) setWindowsUpdateStatus(res);
          }}
          onCleanComponentStore={handleCleanComponentStore}
          onCleanGpuShaderCache={handleCleanGpuShaderCache}
          onToggleHibernate={handleToggleHibernate}
          onRefreshRecycleBin={async () => {
            const b = await queryRecycleBin();
            if (b.data) setRecycleBin(b.data);
          }}
          onOpenRecycleBinModal={() => setIsRecycleBinModalOpen(true)}
          onOpenCleanmgr={handleOpenCleanmgr}
          onEnableUltimatePerformance={handleEnableUltimatePerformance}
          onExecuteTrim={handleExecuteTrim}
          onOpenDisplaySettings={handleOpenDisplaySettings}
          onOpenSoundSettings={handleOpenSoundSettings}
          onRefreshNetworkAdapter={handleRefreshNetworkAdapter}
          onOpenUefiConfirmModal={() => setIsUefiConfirmModalOpen(true)}
          onCheckWinGetUpdates={handleCheckWinGetUpdates}
          onOpenStartupModal={() => setIsStartupModalOpen(true)}
          onOpenStartupSettings={handleOpenStartupSettings}
          onRunNetworkDiagnostics={handleRunNetworkDiagnostics}
          onOpenApplet={handleOpenApplet}
        />
      )}

      {/* ========================================================================= */}
      {/* TAB 3: TUNING JOURNAL (PROFILI HARDWARE) */}
      {/* ========================================================================= */}
      {activeTab === 'tuning' && (
        <CareTuningTab
          filteredTuningProfiles={filteredTuningProfiles}
          components={components}
          dateFormat={settings.dateFormat}
          tuningSearch={tuningSearch}
          tuningCatFilter={tuningCatFilter}
          tuningStabFilter={tuningStabFilter}
          onTuningSearchChange={setTuningSearch}
          onTuningCatFilterChange={setTuningCatFilter}
          onTuningStabFilterChange={setTuningStabFilter}
          onNewProfile={() => {
            setProfileToEdit(null);
            setIsTuningModalOpen(true);
          }}
          onEditProfile={(prof) => {
            setProfileToEdit(prof);
            setIsTuningModalOpen(true);
          }}
          onExportBiosCard={(prof) => {
            setBiosCardProfile(prof);
            setIsBiosCardModalOpen(true);
          }}
          onRequestDeleteProfile={(prof) => {
            setPendingConfirm({
              message: t('maintenance_tuning_delete_confirm', { name: prof.name }),
              onConfirm: async () => {
                await deleteTuningProfile(prof.id);
              },
            });
          }}
        />
      )}

      {/* ========================================================================= */}
      {/* MODALI CONDIVISE */}
      {/* ========================================================================= */}

      {/* Modale Inserimento/Modifica Intervento Manutenzione */}
      <MaintenanceEntryModal
        isOpen={isEntryModalOpen}
        onClose={() => {
          setIsEntryModalOpen(false);
          setEntryToEdit(null);
          setEntryInitialValues(undefined);
        }}
        entryToEdit={entryToEdit}
        initialValues={entryInitialValues}
      />

      {/* Modale Inserimento/Modifica Profilo di Tuning */}
      <TuningProfileModal
        isOpen={isTuningModalOpen}
        onClose={() => {
          setIsTuningModalOpen(false);
          setProfileToEdit(null);
        }}
        profileToEdit={profileToEdit}
      />

      {/* Modale Esportazione Scheda Parametri BIOS */}
      <BiosParameterCardModal
        isOpen={isBiosCardModalOpen}
        onClose={() => {
          setIsBiosCardModalOpen(false);
          setBiosCardProfile(null);
        }}
        profile={biosCardProfile}
        componentName={
          biosCardProfile?.componentId
            ? components.find((c) => c.id === biosCardProfile.componentId)?.name
            : undefined
        }
      />

      {/* Modale Conferma Svuotamento Cestino */}
      <RecycleBinConfirmModal
        isOpen={isRecycleBinModalOpen}
        onClose={() => setIsRecycleBinModalOpen(false)}
        onConfirm={handleConfirmEmptyBin}
        binInfo={recycleBin}
        isLoading={isEmptyingBin}
      />

      {/* Modale Risultato Strumento Windows */}
      <ToolResultModal
        isOpen={isToolResultOpen}
        onClose={() => {
          setIsToolResultOpen(false);
          setToolResult(null);
        }}
        result={toolResult}
        toolTitle={toolResultTitle}
        onRegisterInMaintenance={handleRegisterFromToolResult}
      />

      {/* Modale Conferma Riavvio Diretto BIOS/UEFI */}
      <Modal
        isOpen={isUefiConfirmModalOpen}
        onClose={() => setIsUefiConfirmModalOpen(false)}
        title={t('care_maint_uefi_title')}
        maxWidth="480px"
      >
        <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
          <div style={{ display: 'flex', alignItems: 'flex-start', gap: '12px' }}>
            <AlertTriangle size={24} color="var(--accent-amber)" style={{ flexShrink: 0, marginTop: '2px' }} />
            <div style={{ fontSize: '13.5px', color: 'var(--text-secondary)', lineHeight: 1.5 }}>
              {t('care_maint_uefi_modal_body')}
            </div>
          </div>
          <div
            style={{
              padding: '10px 14px',
              borderRadius: '6px',
              background: 'rgba(245, 158, 11, 0.08)',
              border: '1px solid rgba(245, 158, 11, 0.25)',
              fontSize: '12px',
              color: 'var(--text-primary)',
              display: 'flex',
              alignItems: 'center',
              gap: '8px',
            }}
          >
            <AlertTriangle size={14} color="var(--accent-amber)" style={{ flexShrink: 0 }} />
            <span>{t('care_maint_uefi_modal_warn')}</span>
          </div>
          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px', marginTop: '8px' }}>
            <button
              type="button"
              className="btn btn-secondary"
              onClick={() => setIsUefiConfirmModalOpen(false)}
            >
              {t('action_cancel')}
            </button>
            <button
              type="button"
              className="btn btn-warning"
              onClick={handleConfirmRebootUefi}
              style={{ backgroundColor: 'var(--accent-amber)', color: '#000', fontWeight: 600 }}
            >
              {t('care_maint_uefi_modal_confirm')}
            </button>
          </div>
        </div>
      </Modal>

      {/* Modale Creazione Punto di Ripristino */}
      <Modal
        isOpen={isRestorePointModalOpen}
        onClose={() => setIsRestorePointModalOpen(false)}
        title={t('care_maint_rp_modal_title')}
        maxWidth="480px"
      >
        <form
          onSubmit={(e) => {
            e.preventDefault();
            handleCreateRestorePoint();
          }}
          style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}
        >
          <div style={{ fontSize: '13px', color: 'var(--text-secondary)', lineHeight: 1.45 }}>
            {t('care_maint_rp_modal_desc')}
          </div>
          <div>
            <label className="form-label" style={{ fontSize: '12px' }}>
              {t('care_maint_rp_modal_label')}
            </label>
            <input
              type="text"
              className="input-field"
              value={restorePointDesc}
              onChange={(e) => setRestorePointDesc(e.target.value)}
              placeholder={t('care_maint_rp_modal_ph')}
              required
            />
          </div>
          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px', marginTop: '8px' }}>
            <button
              type="button"
              className="btn btn-secondary"
              onClick={() => setIsRestorePointModalOpen(false)}
            >
              {t('action_cancel')}
            </button>
            <button
              type="submit"
              className="btn btn-primary"
              disabled={runningTool !== null || !restorePointDesc.trim()}
            >
              {t('care_maint_rp_modal_submit')}
            </button>
          </div>
        </form>
      </Modal>

      {/* Modale Ispezione Event Log Windows (single shared mount across Care Center) */}
      <EventLogInspectionModal
        isOpen={isEventLogModalOpen}
        onClose={() => {
          setIsEventLogModalOpen(false);
          setEventLogOverride(null);
        }}
        eventLogSnapshot={eventLogOverride?.snapshot ?? diagnosticsSnapshot?.eventLog}
        referenceDate={eventLogOverride?.referenceDate}
      />

      {/* Modale Stato Servizi Windows SCM (single shared mount across Care Center) */}
      <WindowsServicesInspectionModal
        isOpen={isServicesModalOpen}
        onClose={() => {
          setIsServicesModalOpen(false);
          setServicesOverride(undefined);
        }}
        servicesSnapshot={servicesOverride ?? diagnosticsSnapshot?.systemServices}
      />

      {/* Modale Ispezione Applicazioni di Avvio */}
      <StartupAppsInspectionModal
        isOpen={isStartupModalOpen}
        onClose={() => setIsStartupModalOpen(false)}
        snapshot={startupAppsSnapshot}
        onOpenSettings={handleOpenStartupSettings}
      />

      {/* Modale Conferma Eliminazione (UX-06) */}
      <ConfirmModal
        isOpen={Boolean(pendingConfirm)}
        message={pendingConfirm?.message || ''}
        variant="danger"
        onCancel={() => setPendingConfirm(null)}
        onConfirm={async () => {
          const action = pendingConfirm?.onConfirm;
          setPendingConfirm(null);
          if (action) await action();
        }}
      />
    </div>
  );
};
