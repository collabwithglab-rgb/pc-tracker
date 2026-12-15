import React from 'react';
import {
  Activity,
  AlertTriangle,
  CheckCircle,
  ChevronRight,
  Copy,
  Cpu,
  Download,
  ExternalLink,
  FileText,
  Gauge,
  HardDrive,
  Monitor,
  Moon,
  Network,
  Power,
  RefreshCw,
  RotateCcw,
  Shield,
  ShieldAlert,
  ShieldCheck,
  Sliders,
  Sparkles,
  Terminal,
  Trash2,
  Volume2,
  Wifi,
  Zap,
} from 'lucide-react';
import {
  AudioDiagnosticsSnapshot,
  DiskSmartHealth,
  DisplayDiagnosticsSnapshot,
  HibernateStatus,
  NetworkAdapterSnapshot,
  NetworkDiagnosticsResult,
  RecycleBinInfo,
  ScanNowResult,
  SecurityAuditData,
  StartupAppsSnapshot,
  TrimConfigStatus,
  VolumeDriveInfo,
  WifiSignalSnapshot,
  WinGetUpdateItem,
  WindowsUpdateStatus,
} from '../../types';
import {
  classifyDiskHealth,
  evaluateSecurityAuditStatus,
  formatBytes,
  formatLatencyMs,
  formatTemperatureCelsius,
  formatWearPercentage,
  getNetworkQualityMeta,
} from '../../domain';
import { useTranslation } from '../../locales';
import { StorageVolumesList } from './StorageVolumesList';

export interface CareWindowsToolsTabProps {
  volumes: VolumeDriveInfo[];
  recycleBin: RecycleBinInfo | null;
  hibernate: HibernateStatus | null;
  trimStatus: TrimConfigStatus | null;
  scanResult: ScanNowResult | null;
  securityAudit: SecurityAuditData | null;
  smartHealthList: DiskSmartHealth[];
  wingetUpdates: WinGetUpdateItem[] | null;
  startupAppsSnapshot: StartupAppsSnapshot | null;
  networkTarget: string;
  onNetworkTargetChange: (value: string) => void;
  networkResult: NetworkDiagnosticsResult | null;
  windowsUpdateStatus: WindowsUpdateStatus | null;
  displayDiagnostics: DisplayDiagnosticsSnapshot | null;
  audioDiagnostics: AudioDiagnosticsSnapshot | null;
  networkAdapter: NetworkAdapterSnapshot | null;
  wifiSignal: WifiSignalSnapshot | null;
  selectedTrimDrive: string;
  onSelectedTrimDriveChange: (value: string) => void;
  selectedChkdskDrive: string;
  onSelectedChkdskDriveChange: (value: string) => void;
  isScanning: boolean;
  isRefreshingWindowsData: boolean;
  lastWindowsScanAt: string | null;
  isLoadingSmartHealth: boolean;
  isLoadingSecurityAudit: boolean;
  isLoadingWinGet: boolean;
  isRunningNetworkTest: boolean;
  isRefreshingNetworkAdapter: boolean;
  runningTool: string | null;
  onRefreshAllWindowsData: () => void;
  onRunScanNow: () => void;
  onOpenRestorePointModal: () => void;
  onRefreshSmartHealth: (elevated: boolean) => void;
  onRunSecurityAudit: () => void;
  onRunSfc: () => void;
  onRunChkdsk: () => void;
  onOpenEventLogModal: () => void;
  onOpenServicesModal: () => void;
  onRefreshWindowsUpdate: () => void;
  onCleanComponentStore: () => void;
  onCleanGpuShaderCache: () => void;
  onToggleHibernate: (enable: boolean) => void;
  onRefreshRecycleBin: () => void;
  onOpenRecycleBinModal: () => void;
  onOpenCleanmgr: () => void;
  onEnableUltimatePerformance: () => void;
  onExecuteTrim: () => void;
  onOpenDisplaySettings: () => void;
  onOpenSoundSettings: () => void;
  onRefreshNetworkAdapter: () => void;
  onOpenUefiConfirmModal: () => void;
  onCheckWinGetUpdates: () => void;
  onOpenStartupModal: () => void;
  onOpenStartupSettings: () => void;
  onRunNetworkDiagnostics: () => void;
  onOpenApplet: (cmd: string) => void;
}

const WINDOWS_APPLETS = ['perfmon /rel', 'devmgmt.msc', 'dxdiag', 'mrt.exe', 'msconfig'] as const;

export const CareWindowsToolsTab: React.FC<CareWindowsToolsTabProps> = ({
  volumes,
  recycleBin,
  hibernate,
  trimStatus,
  scanResult,
  securityAudit,
  smartHealthList,
  wingetUpdates,
  startupAppsSnapshot,
  networkTarget,
  onNetworkTargetChange,
  networkResult,
  windowsUpdateStatus,
  displayDiagnostics,
  audioDiagnostics,
  networkAdapter,
  wifiSignal,
  selectedTrimDrive,
  onSelectedTrimDriveChange,
  selectedChkdskDrive,
  onSelectedChkdskDriveChange,
  isScanning,
  isRefreshingWindowsData,
  lastWindowsScanAt,
  isLoadingSmartHealth,
  isLoadingSecurityAudit,
  isLoadingWinGet,
  isRunningNetworkTest,
  isRefreshingNetworkAdapter,
  runningTool,
  onRefreshAllWindowsData,
  onRunScanNow,
  onOpenRestorePointModal,
  onRefreshSmartHealth,
  onRunSecurityAudit,
  onRunSfc,
  onRunChkdsk,
  onOpenEventLogModal,
  onOpenServicesModal,
  onRefreshWindowsUpdate,
  onCleanComponentStore,
  onCleanGpuShaderCache,
  onToggleHibernate,
  onRefreshRecycleBin,
  onOpenRecycleBinModal,
  onOpenCleanmgr,
  onEnableUltimatePerformance,
  onExecuteTrim,
  onOpenDisplaySettings,
  onOpenSoundSettings,
  onRefreshNetworkAdapter,
  onOpenUefiConfirmModal,
  onCheckWinGetUpdates,
  onOpenStartupModal,
  onOpenStartupSettings,
  onRunNetworkDiagnostics,
  onOpenApplet,
}) => {
  const { t, currentLocale } = useTranslation();

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
      {/* Scan Now Header Banner */}
      <div
        className="card"
        style={{
          display: 'flex',
          flexDirection: 'column',
          gap: '14px',
          padding: '20px',
          borderLeft: '4px solid var(--accent-primary)',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: '16px', flexWrap: 'wrap' }}>
          <div>
            <div style={{ fontSize: '1.15rem', fontWeight: 600, color: 'var(--text-primary)', display: 'flex', alignItems: 'center', gap: '8px' }}>
              <Activity size={20} color="var(--accent-primary)" />
              {t('care_maint_scan_title')}
            </div>
            <div style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', marginTop: '4px', maxWidth: '640px', lineHeight: 1.45 }}>
              {t('care_maint_scan_desc')}
            </div>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-end', gap: '8px' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
              <button
                type="button"
                className="btn btn-secondary"
                onClick={onRefreshAllWindowsData}
                disabled={isRefreshingWindowsData}
                style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}
              >
                <RefreshCw size={15} className={isRefreshingWindowsData ? 'spin' : ''} />
                <span>
                  {isRefreshingWindowsData
                    ? t('maintenance_windows_refreshing')
                    : t('maintenance_windows_refresh_btn')}
                </span>
              </button>

              <button
                type="button"
                className="btn btn-primary"
                onClick={onRunScanNow}
                disabled={isScanning}
                style={{ display: 'inline-flex', alignItems: 'center', gap: '8px', minWidth: '180px', justifyContent: 'center' }}
              >
                <RefreshCw size={16} className={isScanning ? 'spin' : ''} />
                <span>{isScanning ? t('care_maint_scan_busy') : t('care_maint_scan_btn')}</span>
              </button>
            </div>
            {lastWindowsScanAt && (
              <span style={{ fontSize: '0.74rem', color: 'var(--text-muted)' }}>
                {t('maintenance_windows_cached_hint', {
                  time: new Date(lastWindowsScanAt).toLocaleTimeString(),
                })}
              </span>
            )}
          </div>
        </div>
      </div>

      {/* Scan Results */}
      {scanResult ? (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '12px',
              padding: '14px 18px',
              borderRadius: 'var(--radius-lg)',
              background:
                scanResult.overallStatus === 'healthy'
                  ? 'rgba(16, 185, 129, 0.08)'
                  : 'rgba(245, 158, 11, 0.08)',
              border: `1px solid ${
                scanResult.overallStatus === 'healthy'
                  ? 'rgba(16, 185, 129, 0.25)'
                  : 'rgba(245, 158, 11, 0.25)'
              }`,
            }}
          >
            {scanResult.overallStatus === 'healthy' ? (
              <CheckCircle size={24} color="var(--accent-emerald)" />
            ) : (
              <AlertTriangle size={24} color="var(--accent-amber)" />
            )}
            <div style={{ flex: 1 }}>
              <div style={{ fontWeight: 600, fontSize: '0.95rem', color: 'var(--text-primary)' }}>
                {scanResult.overallStatus === 'healthy'
                  ? t('care_maint_scan_ok')
                  : t('care_maint_scan_warn')}
              </div>
              <div style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', marginTop: '2px' }}>
                {t('care_maint_scan_ts', {
                  date: new Date(scanResult.scannedAt).toLocaleDateString(),
                  time: new Date(scanResult.scannedAt).toLocaleTimeString(),
                })}
              </div>
            </div>
          </div>

          {scanResult.recommendedActions && scanResult.recommendedActions.length > 0 && (
            <div className="card" style={{ padding: '16px 20px' }}>
              <div style={{ fontSize: '0.9rem', fontWeight: 600, color: 'var(--text-primary)', marginBottom: '12px' }}>
                {t('care_maint_recs_title')}
              </div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                {scanResult.recommendedActions.map((rec) => (
                  <div
                    key={rec.id}
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      gap: '12px',
                      padding: '10px 14px',
                      borderRadius: '6px',
                      background: 'var(--bg-input)',
                      border: '1px solid var(--border-subtle)',
                    }}
                  >
                    <div>
                      <div style={{ fontSize: '0.85rem', fontWeight: 600, color: 'var(--text-primary)' }}>
                        {rec.title}
                      </div>
                      <div style={{ fontSize: '0.78rem', color: 'var(--text-secondary)', marginTop: '2px' }}>
                        {rec.description}
                      </div>
                    </div>

                    <button
                      type="button"
                      className="btn btn-secondary btn-sm"
                      onClick={() => {
                        const el = document.getElementById('windows-direct-tools');
                        if (el) {
                          el.scrollIntoView({ behavior: 'smooth' });
                        }
                      }}
                      style={{ whiteSpace: 'nowrap', fontSize: '0.75rem' }}
                    >
                      {t('care_maint_go_tools')}
                      <ChevronRight size={12} style={{ marginLeft: '4px' }} />
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Shared Storage Volumes List */}
          <StorageVolumesList drives={scanResult.drives} variant="detailed" />

          {/* KPI Grid: TRIM, Recycle Bin, Hibernation */}
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))', gap: '14px' }}>
            <div className="card" style={{ padding: '16px' }}>
              <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', textTransform: 'uppercase' }}>
                {t('care_maint_trim_cfg')}
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginTop: '6px' }}>
                <CheckCircle size={18} color="var(--accent-emerald)" />
                <span style={{ fontSize: '1rem', fontWeight: 600, color: 'var(--text-primary)' }}>
                  {scanResult.trimConfiguration.enabled ? t('care_maint_trim_on') : t('care_maint_trim_off')}
                </span>
              </div>
              <div style={{ fontSize: '0.75rem', color: 'var(--text-secondary)', marginTop: '6px' }}>
                {scanResult.trimConfiguration.details}
              </div>
            </div>

            <div className="card" style={{ padding: '16px' }}>
              <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', textTransform: 'uppercase' }}>
                {t('care_maint_bin_title')}
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginTop: '6px' }}>
                <Trash2 size={18} color="var(--accent-primary)" />
                <span style={{ fontSize: '1rem', fontWeight: 600, color: 'var(--text-primary)' }}>
                  {formatBytes(scanResult.recycleBin.totalSizeBytes)}
                </span>
              </div>
              <div style={{ fontSize: '0.75rem', color: 'var(--text-secondary)', marginTop: '6px' }}>
                {t('care_maint_bin_items', { count: scanResult.recycleBin.itemCount })}
              </div>
            </div>

            <div className="card" style={{ padding: '16px' }}>
              <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', textTransform: 'uppercase' }}>
                {t('care_maint_hiber_title')}
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginTop: '6px' }}>
                <Moon size={18} color={scanResult.hibernate.enabled ? 'var(--accent-amber)' : 'var(--text-muted)'} />
                <span style={{ fontSize: '1rem', fontWeight: 600, color: 'var(--text-primary)' }}>
                  {scanResult.hibernate.enabled ? t('care_maint_enabled') : t('care_maint_disabled')}
                </span>
              </div>
              <div style={{ fontSize: '0.75rem', color: 'var(--text-secondary)', marginTop: '6px' }}>
                {scanResult.hibernate.fileSizeGb
                  ? t('care_maint_hiber_size', { gb: scanResult.hibernate.fileSizeGb })
                  : t('care_maint_hiber_none')}
              </div>
            </div>
          </div>
        </div>
      ) : (
        <div
          className="card"
          style={{
            textAlign: 'center',
            padding: '48px 24px',
            color: 'var(--text-muted)',
          }}
        >
          <Activity size={36} style={{ opacity: 0.3, marginBottom: '10px' }} />
          <div style={{ fontSize: '0.95rem', fontWeight: 600, color: 'var(--text-secondary)' }}>
            {t('care_maint_scan_empty_title')}
          </div>
          <div style={{ fontSize: '0.82rem', marginTop: '4px' }}>
            {t('care_maint_scan_empty_desc')}
          </div>
        </div>
      )}

      {/* Windows Direct Tools Suite */}
      <div id="windows-direct-tools" style={{ display: 'flex', flexDirection: 'column', gap: '28px', marginTop: '10px' }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '12px' }}>
          <div>
            <div style={{ fontSize: '1.05rem', fontWeight: 600, color: 'var(--text-primary)', display: 'flex', alignItems: 'center', gap: '8px' }}>
              <Terminal size={18} color="var(--accent-primary)" />
              <span>{t('care_maint_suite_title')}</span>
            </div>
            <div style={{ fontSize: '0.82rem', color: 'var(--text-secondary)', marginTop: '3px' }}>
              {t('care_maint_suite_desc')}
            </div>
          </div>

          <button
            type="button"
            className="btn btn-secondary micro-press"
            onClick={onOpenRestorePointModal}
            disabled={runningTool !== null}
            style={{ borderColor: 'rgba(56, 189, 248, 0.3)', color: 'var(--accent-primary)', fontSize: '12.5px' }}
          >
            <Shield size={14} />
            <span>{t('care_maint_rp_btn')}</span>
          </button>
        </div>

        {/* AREA 1: Hardware Integrity, S.M.A.R.T. & Kernel Security */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
          <div style={{ fontSize: '0.92rem', fontWeight: 600, color: 'var(--text-primary)', display: 'flex', alignItems: 'center', gap: '8px', borderBottom: '1px solid var(--border-subtle)', paddingBottom: '8px' }}>
            <ShieldCheck size={16} color="var(--accent-emerald)" />
            <span>{t('care_maint_area1')}</span>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(340px, 1fr))', gap: '16px' }}>
            {/* S.M.A.R.T. */}
            <div className="card" style={{ display: 'flex', flexDirection: 'column', justifyContent: 'space-between', gap: '14px' }}>
              <div>
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '10px' }}>
                  <div style={{ fontWeight: 600, fontSize: '0.95rem', color: 'var(--text-primary)', display: 'flex', alignItems: 'center', gap: '8px' }}>
                    <HardDrive size={18} color="var(--accent-primary)" />
                    {t('care_maint_smart_title')}
                  </div>
                  <span className="badge badge-emerald" style={{ fontSize: '0.68rem' }}>Read-Only</span>
                </div>
                <div style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', marginTop: '8px', lineHeight: 1.4 }}>
                  {t('care_maint_smart_desc')}
                </div>

                <div style={{ marginTop: '12px', display: 'flex', flexDirection: 'column', gap: '8px' }}>
                  {smartHealthList.length === 0 ? (
                    <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)', padding: '8px', background: 'var(--bg-input)', borderRadius: '6px' }}>
                      {t('care_maint_smart_empty')}
                    </div>
                  ) : (
                    smartHealthList.map((d) => {
                      const health = classifyDiskHealth(d, currentLocale);
                      return (
                        <div
                          key={d.deviceId}
                          style={{
                            padding: '8px 10px',
                            background: 'var(--bg-input)',
                            borderRadius: '6px',
                            border: '1px solid var(--border-subtle)',
                            display: 'flex',
                            flexDirection: 'column',
                            gap: '4px',
                          }}
                        >
                          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                            <span style={{ fontSize: '0.82rem', fontWeight: 600, color: 'var(--text-primary)' }}>
                              {d.friendlyName}
                            </span>
                            <span className={`badge ${health.badgeClass}`} style={{ fontSize: '0.68rem', padding: '1px 6px' }}>
                              {health.label}
                            </span>
                          </div>
                          {d.smartStatus === 'permission_required' ? (
                            <div style={{ fontSize: '0.72rem', color: 'var(--accent-amber)', backgroundColor: 'rgba(245, 158, 11, 0.08)', padding: '4px 8px', borderRadius: '4px', display: 'flex', alignItems: 'center', gap: '6px', marginTop: '2px' }}>
                              <ShieldAlert size={12} />
                              <span>{t('care_maint_smart_perm')}</span>
                            </div>
                          ) : (
                            <div style={{ display: 'flex', gap: '12px', fontSize: '0.75rem', color: 'var(--text-muted)' }}>
                              <span>Temp: <strong style={{ color: 'var(--text-secondary)' }}>{formatTemperatureCelsius(d.temperatureCelsius, currentLocale)}</strong></span>
                              <span>{t('care_maint_smart_wear')} <strong style={{ color: 'var(--text-secondary)' }}>{formatWearPercentage(d.wearPercentage, currentLocale)}</strong></span>
                              <span>{t('care_maint_smart_errors')} <strong style={{ color: (d.readErrorsTotal + d.writeErrorsTotal > 0) ? 'var(--accent-ruby)' : 'var(--text-secondary)' }}>{d.readErrorsTotal + d.writeErrorsTotal}</strong></span>
                            </div>
                          )}
                        </div>
                      );
                    })
                  )}
                </div>
              </div>

              {smartHealthList.some((d) => d.smartStatus === 'permission_required') ? (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
                  <button
                    type="button"
                    className="btn btn-primary btn-sm"
                    disabled={isLoadingSmartHealth}
                    onClick={() => onRefreshSmartHealth(true)}
                    style={{ width: '100%', justifyContent: 'center', display: 'inline-flex', alignItems: 'center', gap: '6px' }}
                  >
                    <ShieldCheck size={13} />
                    <span>{isLoadingSmartHealth ? t('care_maint_smart_reading') : t('care_maint_smart_read_uac')}</span>
                  </button>
                  <button
                    type="button"
                    className="btn btn-secondary btn-xs"
                    disabled={isLoadingSmartHealth}
                    onClick={() => onRefreshSmartHealth(false)}
                    style={{ width: '100%', justifyContent: 'center' }}
                  >
                    <RefreshCw size={11} className={isLoadingSmartHealth ? 'spin' : ''} style={{ marginRight: '4px' }} />
                    {t('care_maint_smart_reload_basic')}
                  </button>
                </div>
              ) : (
                <button
                  type="button"
                  className="btn btn-secondary btn-sm"
                  disabled={isLoadingSmartHealth}
                  onClick={() => onRefreshSmartHealth(false)}
                  style={{ width: '100%', justifyContent: 'center' }}
                >
                  <RefreshCw size={13} className={isLoadingSmartHealth ? 'spin' : ''} style={{ marginRight: '6px' }} />
                  {isLoadingSmartHealth ? t('care_maint_smart_querying') : t('care_maint_smart_reload')}
                </button>
              )}
            </div>

            {/* Security Audit */}
            <div className="card" style={{ display: 'flex', flexDirection: 'column', justifyContent: 'space-between', gap: '14px' }}>
              <div>
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '10px' }}>
                  <div style={{ fontWeight: 600, fontSize: '0.95rem', color: 'var(--text-primary)', display: 'flex', alignItems: 'center', gap: '8px' }}>
                    <ShieldCheck size={18} color="var(--accent-emerald)" />
                    {t('care_maint_sec_title')}
                  </div>
                  <span className="badge badge-emerald" style={{ fontSize: '0.68rem' }}>Read-Only</span>
                </div>
                <div style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', marginTop: '8px', lineHeight: 1.4 }}>
                  {t('care_maint_sec_desc')}
                </div>

                {securityAudit && (() => {
                  const evalAudit = evaluateSecurityAuditStatus(securityAudit, currentLocale);
                  return (
                    <div style={{ marginTop: '10px', display: 'flex', flexDirection: 'column', gap: '6px', fontSize: '0.78rem' }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '4px' }}>
                        <span style={{ color: 'var(--text-muted)' }}>{t('care_maint_sec_score')}</span>
                        <span className={`badge ${evalAudit.isOptimal ? 'badge-emerald' : 'badge-amber'}`} style={{ fontSize: '0.68rem', padding: '1px 6px' }}>
                          {t('care_maint_sec_passed', { score: evalAudit.score, max: evalAudit.maxScore })}
                        </span>
                      </div>
                      <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                        <span style={{ color: 'var(--text-muted)' }}>Secure Boot UEFI:</span>
                        <strong style={{ color: securityAudit.secureBootEnabled ? 'var(--accent-emerald)' : 'var(--accent-amber)' }}>
                          {securityAudit.secureBootEnabled ? `✓ ${t('care_maint_sec_on')}` : `✗ ${t('care_maint_sec_off')}`}
                        </strong>
                      </div>
                      <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                        <span style={{ color: 'var(--text-muted)' }}>{t('care_maint_sec_tpm_label')}</span>
                        <strong style={{ color: (securityAudit.tpmPresent && securityAudit.tpmReady) ? 'var(--accent-emerald)' : 'var(--accent-amber)' }}>
                          {(securityAudit.tpmPresent && securityAudit.tpmReady) ? `✓ ${t('care_maint_sec_tpm_ready')}` : `✗ ${t('care_maint_sec_tpm_missing')}`}
                        </strong>
                      </div>
                      <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                        <span style={{ color: 'var(--text-muted)' }}>{t('care_maint_sec_vbs_label')}</span>
                        <strong style={{ color: securityAudit.vbsRunning ? 'var(--accent-emerald)' : 'var(--text-muted)' }}>
                          {securityAudit.vbsRunning ? `✓ ${t('care_maint_sec_on')}` : t('care_maint_sec_off')}
                        </strong>
                      </div>
                      <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                        <span style={{ color: 'var(--text-muted)' }}>{t('care_maint_sec_hosts')}</span>
                        <strong style={{ color: securityAudit.hostsFileClean ? 'var(--accent-emerald)' : 'var(--accent-ruby)' }}>
                          {securityAudit.hostsFileClean ? (
                            `✓ ${t('care_maint_sec_hosts_clean')}`
                          ) : (
                            <span style={{ display: 'inline-flex', alignItems: 'center', gap: '4px' }}>
                              <AlertTriangle size={12} />
                              {t('care_maint_sec_hosts_custom', { count: securityAudit.hostsCustomEntriesCount })}
                            </span>
                          )}
                        </strong>
                      </div>
                    </div>
                  );
                })()}
              </div>

              <button
                type="button"
                className="btn btn-secondary btn-sm"
                disabled={isLoadingSecurityAudit}
                onClick={onRunSecurityAudit}
                style={{ width: '100%', justifyContent: 'center' }}
              >
                <RefreshCw size={13} className={isLoadingSecurityAudit ? 'spin' : ''} style={{ marginRight: '6px' }} />
                {isLoadingSecurityAudit ? t('care_maint_sec_busy') : t('care_maint_sec_btn')}
              </button>
            </div>

            {/* SFC */}
            <div className="card" style={{ display: 'flex', flexDirection: 'column', justifyContent: 'space-between', gap: '14px' }}>
              <div>
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '10px' }}>
                  <div style={{ fontWeight: 600, fontSize: '0.95rem', color: 'var(--text-primary)', display: 'flex', alignItems: 'center', gap: '8px' }}>
                    <Shield size={18} color="var(--accent-cyan)" />
                    {t('care_maint_sfc_title')}
                  </div>
                  <span className="badge badge-amber" style={{ fontSize: '0.68rem' }}>{t('care_maint_badge_uac')}</span>
                </div>
                <div style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', marginTop: '8px', lineHeight: 1.4 }}>
                  {t('care_maint_sfc_desc')}
                </div>
              </div>

              <button
                type="button"
                className="btn btn-secondary"
                disabled={runningTool !== null}
                onClick={onRunSfc}
                style={{ width: '100%', justifyContent: 'center' }}
              >
                {runningTool === 'sfc' ? t('care_maint_sfc_busy') : t('care_maint_sfc_btn')}
              </button>
            </div>

            {/* CHKDSK */}
            <div className="card" style={{ display: 'flex', flexDirection: 'column', justifyContent: 'space-between', gap: '14px' }}>
              <div>
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '10px' }}>
                  <div style={{ fontWeight: 600, fontSize: '0.95rem', color: 'var(--text-primary)', display: 'flex', alignItems: 'center', gap: '8px' }}>
                    <HardDrive size={18} color="var(--accent-amber)" />
                    {t('care_maint_chkdsk_title')}
                  </div>
                  <span className="badge badge-amber" style={{ fontSize: '0.68rem' }}>{t('care_maint_badge_uac')}</span>
                </div>
                <div style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', marginTop: '8px', lineHeight: 1.4 }}>
                  {t('care_maint_chkdsk_desc')}
                </div>

                <div className="form-group" style={{ marginTop: '12px' }}>
                  <label className="form-label" style={{ fontSize: '0.75rem' }}>{t('care_maint_select_vol')}</label>
                  <select
                    className="form-select"
                    value={selectedChkdskDrive}
                    onChange={(e) => onSelectedChkdskDriveChange(e.target.value)}
                  >
                    {volumes.map((v) => (
                      <option key={v.driveLetter} value={v.driveLetter}>
                        {v.driveLetter} {v.label ? `(${v.label})` : ''} — {v.fileSystem}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <button
                type="button"
                className="btn btn-secondary"
                disabled={runningTool !== null}
                onClick={onRunChkdsk}
                style={{ width: '100%', justifyContent: 'center' }}
              >
                {runningTool === 'chkdsk' ? t('care_maint_chkdsk_busy') : t('care_maint_chkdsk_btn', { drive: selectedChkdskDrive })}
              </button>
            </div>

            {/* Event Log */}
            <div className="card" style={{ display: 'flex', flexDirection: 'column', justifyContent: 'space-between', gap: '14px' }}>
              <div>
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '10px' }}>
                  <div style={{ fontWeight: 600, fontSize: '0.95rem', color: 'var(--text-primary)', display: 'flex', alignItems: 'center', gap: '8px' }}>
                    <FileText size={18} color="var(--accent-primary)" />
                    {t('care_maint_evlog_title')}
                  </div>
                  <span className="badge badge-cyan" style={{ fontSize: '0.68rem' }}>Read-Only Win32</span>
                </div>
                <div style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', marginTop: '8px', lineHeight: 1.4 }}>
                  {t('care_maint_evlog_desc')}
                </div>
              </div>

              <button
                type="button"
                className="btn btn-secondary"
                onClick={onOpenEventLogModal}
                style={{ width: '100%', justifyContent: 'center' }}
              >
                {t('care_maint_evlog_btn')}
              </button>
            </div>

            {/* SCM Services */}
            <div className="card" style={{ display: 'flex', flexDirection: 'column', justifyContent: 'space-between', gap: '14px' }}>
              <div>
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '10px' }}>
                  <div style={{ fontWeight: 600, fontSize: '0.95rem', color: 'var(--text-primary)', display: 'flex', alignItems: 'center', gap: '8px' }}>
                    <Terminal size={18} color="var(--accent-emerald)" />
                    {t('care_maint_scm_title')}
                  </div>
                  <span className="badge badge-emerald" style={{ fontSize: '0.68rem' }}>Read-Only SCM</span>
                </div>
                <div style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', marginTop: '8px', lineHeight: 1.4 }}>
                  {t('care_maint_scm_desc')}
                </div>
              </div>

              <button
                type="button"
                className="btn btn-secondary"
                onClick={onOpenServicesModal}
                style={{ width: '100%', justifyContent: 'center' }}
              >
                {t('care_maint_scm_btn')}
              </button>
            </div>

            {/* Windows Update Status */}
            <div className="card" style={{ display: 'flex', flexDirection: 'column', justifyContent: 'space-between', gap: '14px' }}>
              <div>
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '10px' }}>
                  <div style={{ fontWeight: 600, fontSize: '0.95rem', color: 'var(--text-primary)', display: 'flex', alignItems: 'center', gap: '8px' }}>
                    <RefreshCw size={18} color="var(--accent-primary)" />
                    {t('windows_update_title')}
                  </div>
                  <span className={`badge ${windowsUpdateStatus?.rebootPending ? 'badge-amber' : 'badge-emerald'}`} style={{ fontSize: '0.68rem' }}>
                    {windowsUpdateStatus?.rebootPending ? t('windows_update_status_reboot') : t('windows_update_status_updated')}
                  </span>
                </div>
                <div style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', marginTop: '8px', lineHeight: 1.4 }}>
                  {t('windows_update_desc')}
                </div>

                {windowsUpdateStatus && (
                  <div style={{ marginTop: '10px', display: 'flex', flexDirection: 'column', gap: '6px', fontSize: '0.78rem' }}>
                    {windowsUpdateStatus.rebootPending && (
                      <div
                        style={{
                          padding: '8px 10px',
                          backgroundColor: 'rgba(245, 158, 11, 0.1)',
                          border: '1px solid rgba(245, 158, 11, 0.3)',
                          borderRadius: '4px',
                          color: 'var(--accent-amber)',
                          display: 'flex',
                          alignItems: 'center',
                          gap: '6px',
                        }}
                      >
                        <AlertTriangle size={14} style={{ flexShrink: 0 }} />
                        <span>{t('windows_update_reboot_pending')}</span>
                      </div>
                    )}
                    <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                      <span style={{ color: 'var(--text-muted)' }}>{t('windows_update_last_check')}</span>
                      <strong style={{ color: 'var(--text-secondary)' }}>{windowsUpdateStatus.lastCheckTime || 'N/D'}</strong>
                    </div>
                    <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                      <span style={{ color: 'var(--text-muted)' }}>{t('windows_update_last_install')}</span>
                      <strong style={{ color: 'var(--text-secondary)' }}>{windowsUpdateStatus.lastInstallTime || 'N/D'}</strong>
                    </div>
                    {windowsUpdateStatus.pendingFileRenameCount > 0 && (
                      <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                        <span style={{ color: 'var(--text-muted)' }}>{t('windows_update_pending_files')}</span>
                        <strong style={{ color: 'var(--accent-amber)', fontFamily: 'var(--font-mono)' }}>
                          {windowsUpdateStatus.pendingFileRenameCount}
                        </strong>
                      </div>
                    )}
                  </div>
                )}
              </div>

              <button
                type="button"
                className="btn btn-secondary"
                onClick={onRefreshWindowsUpdate}
                style={{ width: '100%', justifyContent: 'center' }}
              >
                <RefreshCw size={13} style={{ marginRight: '6px' }} />
                {t('windows_update_refresh_btn')}
              </button>
            </div>
          </div>
        </div>

        {/* AREA 2: Deep Cleanup & Space Recovery */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
          <div style={{ fontSize: '0.92rem', fontWeight: 600, color: 'var(--text-primary)', display: 'flex', alignItems: 'center', gap: '8px', borderBottom: '1px solid var(--border-subtle)', paddingBottom: '8px' }}>
            <Sparkles size={16} color="var(--accent-cyan)" />
            <span>{t('care_maint_area2')}</span>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(340px, 1fr))', gap: '16px' }}>
            {/* DISM */}
            <div className="card" style={{ display: 'flex', flexDirection: 'column', justifyContent: 'space-between', gap: '14px' }}>
              <div>
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '10px' }}>
                  <div style={{ fontWeight: 600, fontSize: '0.95rem', color: 'var(--text-primary)', display: 'flex', alignItems: 'center', gap: '8px' }}>
                    <HardDrive size={18} color="var(--accent-cyan)" />
                    {t('care_maint_dism_title')}
                  </div>
                  <span className="badge badge-amber" style={{ fontSize: '0.68rem' }}>{t('care_maint_badge_uac')}</span>
                </div>
                <div style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', marginTop: '8px', lineHeight: 1.4 }}>
                  {t('care_maint_dism_desc')}
                </div>
              </div>

              <button
                type="button"
                className="btn btn-secondary"
                disabled={runningTool !== null}
                onClick={onCleanComponentStore}
                style={{ width: '100%', justifyContent: 'center' }}
              >
                {runningTool === 'component_store' ? t('care_maint_dism_busy') : t('care_maint_dism_btn')}
              </button>
            </div>

            {/* GPU Shader Cache */}
            <div className="card" style={{ display: 'flex', flexDirection: 'column', justifyContent: 'space-between', gap: '14px' }}>
              <div>
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '10px' }}>
                  <div style={{ fontWeight: 600, fontSize: '0.95rem', color: 'var(--text-primary)', display: 'flex', alignItems: 'center', gap: '8px' }}>
                    <Cpu size={18} color="var(--accent-amber)" />
                    {t('care_maint_shader_title')}
                  </div>
                  <span className="badge badge-emerald" style={{ fontSize: '0.68rem' }}>Standard</span>
                </div>
                <div style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', marginTop: '8px', lineHeight: 1.4 }}>
                  {t('care_maint_shader_desc')}
                </div>
              </div>

              <button
                type="button"
                className="btn btn-secondary"
                disabled={runningTool !== null}
                onClick={onCleanGpuShaderCache}
                style={{ width: '100%', justifyContent: 'center' }}
              >
                {runningTool === 'shader_cache' ? t('care_maint_shader_busy') : t('care_maint_shader_btn')}
              </button>
            </div>

            {/* Hibernate */}
            <div className="card" style={{ display: 'flex', flexDirection: 'column', justifyContent: 'space-between', gap: '14px' }}>
              <div>
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '10px' }}>
                  <div style={{ fontWeight: 600, fontSize: '0.95rem', color: 'var(--text-primary)', display: 'flex', alignItems: 'center', gap: '8px' }}>
                    <Moon size={18} color="var(--accent-purple, #a855f7)" />
                    {t('care_maint_hiber_title')}
                  </div>
                  <span className="badge badge-amber" style={{ fontSize: '0.68rem' }}>{t('care_maint_badge_uac')}</span>
                </div>
                <div style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', marginTop: '8px', lineHeight: 1.4 }}>
                  {t('care_maint_hiber_desc')}
                </div>

                <div
                  style={{
                    marginTop: '12px',
                    padding: '10px 12px',
                    background: 'var(--bg-input)',
                    borderRadius: '6px',
                    border: '1px solid var(--border-subtle)',
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                  }}
                >
                  <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>{t('care_maint_status_label')}</span>
                  <span
                    style={{
                      fontSize: '0.85rem',
                      fontWeight: 600,
                      color: hibernate?.enabled ? 'var(--accent-amber)' : 'var(--accent-emerald)',
                    }}
                  >
                    {hibernate?.enabled ? t('care_maint_sec_on') : t('care_maint_hiber_off_freed')}
                  </span>
                </div>
              </div>

              <div style={{ display: 'flex', gap: '8px' }}>
                <button
                  type="button"
                  className="btn btn-secondary"
                  disabled={runningTool !== null || hibernate?.enabled === false}
                  onClick={() => onToggleHibernate(false)}
                  style={{ flex: 1, justifyContent: 'center' }}
                >
                  {t('care_maint_btn_disable')}
                </button>
                <button
                  type="button"
                  className="btn btn-secondary"
                  disabled={runningTool !== null || hibernate?.enabled === true}
                  onClick={() => onToggleHibernate(true)}
                  style={{ flex: 1, justifyContent: 'center' }}
                >
                  {t('care_maint_btn_enable')}
                </button>
              </div>
            </div>

            {/* Recycle Bin */}
            <div className="card" style={{ display: 'flex', flexDirection: 'column', justifyContent: 'space-between', gap: '14px' }}>
              <div>
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '10px' }}>
                  <div style={{ fontWeight: 600, fontSize: '0.95rem', color: 'var(--text-primary)', display: 'flex', alignItems: 'center', gap: '8px' }}>
                    <Trash2 size={18} color="var(--accent-ruby)" />
                    {t('care_maint_bin_title')}
                  </div>
                  <span className="badge badge-emerald" style={{ fontSize: '0.68rem' }}>Standard</span>
                </div>
                <div style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', marginTop: '8px', lineHeight: 1.4 }}>
                  {t('care_maint_bin_desc')}
                </div>

                <div
                  style={{
                    marginTop: '12px',
                    padding: '10px 12px',
                    background: 'var(--bg-input)',
                    borderRadius: '6px',
                    border: '1px solid var(--border-subtle)',
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                  }}
                >
                  <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>{t('care_maint_current_status')}</span>
                  <span style={{ fontSize: '0.85rem', fontWeight: 600, color: 'var(--text-primary)' }}>
                    {recycleBin
                      ? t('care_maint_bin_summary', {
                          count: recycleBin.itemCount,
                          size: formatBytes(recycleBin.totalSizeBytes),
                        })
                      : t('care_maint_loading')}
                  </span>
                </div>
              </div>

              <div style={{ display: 'flex', gap: '8px' }}>
                <button
                  type="button"
                  className="btn btn-ghost"
                  onClick={onRefreshRecycleBin}
                  title={t('care_maint_bin_refresh_tip')}
                >
                  <RefreshCw size={14} />
                </button>
                <button
                  type="button"
                  className="btn btn-danger"
                  disabled={runningTool !== null || !recycleBin || recycleBin.itemCount === 0}
                  onClick={onOpenRecycleBinModal}
                  style={{ flex: 1, justifyContent: 'center' }}
                >
                  {t('care_maint_bin_empty_btn')}
                </button>
              </div>
            </div>

            {/* Disk Cleanup */}
            <div className="card" style={{ display: 'flex', flexDirection: 'column', justifyContent: 'space-between', gap: '14px' }}>
              <div>
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '10px' }}>
                  <div style={{ fontWeight: 600, fontSize: '0.95rem', color: 'var(--text-primary)', display: 'flex', alignItems: 'center', gap: '8px' }}>
                    <Sparkles size={18} color="var(--accent-cyan)" />
                    {t('care_maint_cleanmgr_title')}
                  </div>
                  <span className="badge badge-emerald" style={{ fontSize: '0.68rem' }}>Standard</span>
                </div>
                <div style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', marginTop: '8px', lineHeight: 1.4 }}>
                  {t('care_maint_cleanmgr_desc')}
                </div>
              </div>

              <button
                type="button"
                className="btn btn-secondary"
                disabled={runningTool !== null}
                onClick={onOpenCleanmgr}
                style={{ width: '100%', justifyContent: 'center' }}
              >
                <ExternalLink size={14} style={{ marginRight: '6px' }} />
                {t('care_maint_cleanmgr_btn')}
              </button>
            </div>
          </div>
        </div>

        {/* AREA 3: Performance & Gaming Tweaks */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
          <div style={{ fontSize: '0.92rem', fontWeight: 600, color: 'var(--text-primary)', display: 'flex', alignItems: 'center', gap: '8px', borderBottom: '1px solid var(--border-subtle)', paddingBottom: '8px' }}>
            <Zap size={16} color="var(--accent-amber)" />
            <span>{t('care_maint_area3')}</span>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(340px, 1fr))', gap: '16px' }}>
            {/* Ultimate Performance */}
            <div className="card" style={{ display: 'flex', flexDirection: 'column', justifyContent: 'space-between', gap: '14px' }}>
              <div>
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '10px' }}>
                  <div style={{ fontWeight: 600, fontSize: '0.95rem', color: 'var(--text-primary)', display: 'flex', alignItems: 'center', gap: '8px' }}>
                    <Zap size={18} color="var(--accent-amber)" />
                    {t('care_maint_power_title')}
                  </div>
                  <span className="badge badge-amber" style={{ fontSize: '0.68rem' }}>{t('care_maint_badge_uac')}</span>
                </div>
                <div style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', marginTop: '8px', lineHeight: 1.4 }}>
                  {t('care_maint_power_desc')}
                </div>
              </div>

              <button
                type="button"
                className="btn btn-secondary"
                disabled={runningTool !== null}
                onClick={onEnableUltimatePerformance}
                style={{ width: '100%', justifyContent: 'center' }}
              >
                {runningTool === 'ultimate_perf' ? t('care_maint_power_busy') : t('care_maint_power_btn')}
              </button>
            </div>

            {/* SSD TRIM */}
            <div className="card" style={{ display: 'flex', flexDirection: 'column', justifyContent: 'space-between', gap: '14px' }}>
              <div>
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '10px' }}>
                  <div style={{ fontWeight: 600, fontSize: '0.95rem', color: 'var(--text-primary)', display: 'flex', alignItems: 'center', gap: '8px' }}>
                    <HardDrive size={18} color="var(--accent-primary)" />
                    {t('care_maint_trim_title')}
                  </div>
                  <span className="badge badge-amber" style={{ fontSize: '0.68rem' }}>{t('care_maint_badge_uac')}</span>
                </div>
                <div style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', marginTop: '8px', lineHeight: 1.4 }}>
                  {t('care_maint_trim_desc')}
                </div>

                {trimStatus && (
                  <div style={{ marginTop: '8px', fontSize: '0.75rem', color: 'var(--text-muted)' }}>
                    TRIM Windows OS:{' '}
                    <strong style={{ color: trimStatus.enabled ? 'var(--accent-emerald)' : 'var(--accent-ruby)' }}>
                      {trimStatus.enabled ? `✓ ${t('care_maint_sec_on')}` : `✗ ${t('care_maint_trim_off')}`}
                    </strong>
                  </div>
                )}

                <div className="form-group" style={{ marginTop: '12px' }}>
                  <label className="form-label" style={{ fontSize: '0.75rem' }}>{t('care_maint_select_ssd')}</label>
                  <select
                    className="form-select"
                    value={selectedTrimDrive}
                    onChange={(e) => onSelectedTrimDriveChange(e.target.value)}
                  >
                    {volumes.map((v) => (
                      <option key={v.driveLetter} value={v.driveLetter}>
                        {v.driveLetter} {v.label ? `(${v.label})` : ''} — {v.busType || v.mediaType || t('care_maint_disk_fallback')}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <button
                type="button"
                className="btn btn-secondary"
                disabled={runningTool !== null}
                onClick={onExecuteTrim}
                style={{ width: '100%', justifyContent: 'center' }}
              >
                {runningTool === 'trim' ? t('care_maint_trim_busy') : t('care_maint_trim_btn', { drive: selectedTrimDrive })}
              </button>
            </div>

            {/* Display Diagnostics */}
            <div className="card" style={{ display: 'flex', flexDirection: 'column', justifyContent: 'space-between', gap: '14px' }}>
              <div>
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '10px' }}>
                  <div style={{ fontWeight: 600, fontSize: '0.95rem', color: 'var(--text-primary)', display: 'flex', alignItems: 'center', gap: '8px' }}>
                    <Monitor size={18} color="var(--accent-cyan)" />
                    {t('care_display_hub_title')}
                  </div>
                  {displayDiagnostics && (
                    <span
                      className={`badge ${displayDiagnostics.monitors.some(m => m.isRefreshRateLimited) ? 'badge-amber' : 'badge-emerald'}`}
                      style={{ fontSize: '0.68rem' }}
                    >
                      {displayDiagnostics.monitors.some(m => m.isRefreshRateLimited)
                        ? t('care_display_limited_badge')
                        : t('care_display_optimal_badge')}
                    </span>
                  )}
                </div>
                <div style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', marginTop: '8px', lineHeight: 1.4 }}>
                  {t('care_display_hub_desc')}
                </div>

                {displayDiagnostics && displayDiagnostics.monitors.length > 0 && (
                  <div style={{ marginTop: '12px', display: 'flex', flexDirection: 'column', gap: '10px' }}>
                    {displayDiagnostics.monitors.map((mon) => (
                      <div
                        key={mon.id}
                        style={{
                          padding: '10px 12px',
                          background: 'var(--bg-input)',
                          borderRadius: '6px',
                          border: mon.isRefreshRateLimited ? '1px solid rgba(245, 158, 11, 0.4)' : '1px solid var(--border-subtle)',
                          display: 'flex',
                          flexDirection: 'column',
                          gap: '6px',
                        }}
                      >
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                          <span style={{ fontWeight: 600, fontSize: '0.82rem', color: 'var(--text-primary)' }}>
                            {mon.monitorName || mon.adapterName}
                          </span>
                          {mon.isPrimary && (
                            <span className="badge badge-cyan" style={{ fontSize: '0.62rem' }}>
                              {t('care_display_primary_badge')}
                            </span>
                          )}
                        </div>

                        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(110px, 1fr))', gap: '6px', fontSize: '0.74rem' }}>
                          <div>
                            <span style={{ color: 'var(--text-muted)' }}>{t('care_display_res_label')} </span>
                            <strong style={{ color: 'var(--text-secondary)', fontFamily: 'var(--font-mono)' }}>
                              {mon.currentResolution.width}x{mon.currentResolution.height}
                            </strong>
                          </div>
                          <div>
                            <span style={{ color: 'var(--text-muted)' }}>{t('care_display_refresh_label')} </span>
                            <strong
                              style={{
                                color: mon.isRefreshRateLimited ? 'var(--accent-amber)' : 'var(--accent-emerald)',
                                fontFamily: 'var(--font-mono)',
                                fontWeight: 700,
                              }}
                            >
                              {mon.currentRefreshRate} Hz
                            </strong>
                          </div>
                          <div>
                            <span style={{ color: 'var(--text-muted)' }}>{t('care_display_max_label')} </span>
                            <strong style={{ color: 'var(--accent-primary)', fontFamily: 'var(--font-mono)' }}>
                              {mon.maxSupportedRefreshRate} Hz
                            </strong>
                          </div>
                          <div>
                            <span style={{ color: 'var(--text-muted)' }}>{t('care_display_dpi_label')} </span>
                            <strong style={{ color: 'var(--text-secondary)', fontFamily: 'var(--font-mono)' }}>
                              {mon.dpiScalePercent}%
                            </strong>
                          </div>
                        </div>

                        {mon.isRefreshRateLimited && (
                          <div
                            style={{
                              marginTop: '4px',
                              padding: '6px 8px',
                              background: 'rgba(245, 158, 11, 0.1)',
                              borderRadius: '4px',
                              color: 'var(--accent-amber)',
                              fontSize: '0.72rem',
                              display: 'flex',
                              alignItems: 'center',
                              gap: '6px',
                            }}
                          >
                            <AlertTriangle size={13} style={{ flexShrink: 0 }} />
                            <span>{t('care_display_limited_badge')}: {mon.currentRefreshRate} Hz &lt; {mon.maxSupportedRefreshRate} Hz</span>
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <button
                type="button"
                className="btn btn-secondary"
                onClick={onOpenDisplaySettings}
                style={{ width: '100%', justifyContent: 'center' }}
              >
                <ExternalLink size={13} style={{ marginRight: '6px' }} />
                {t('care_display_open_settings')}
              </button>
            </div>

            {/* Audio Subsystem */}
            <div className="card" style={{ display: 'flex', flexDirection: 'column', justifyContent: 'space-between', gap: '14px' }}>
              <div>
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '10px' }}>
                  <div style={{ fontWeight: 600, fontSize: '0.95rem', color: 'var(--text-primary)', display: 'flex', alignItems: 'center', gap: '8px' }}>
                    <Volume2 size={18} color="var(--accent-emerald)" />
                    {t('care_audio_hub_title')}
                  </div>
                  {audioDiagnostics && (
                    <span
                      className={`badge ${audioDiagnostics.engineStatus === 'optimal' ? 'badge-emerald' : audioDiagnostics.engineStatus === 'standard' ? 'badge-cyan' : 'badge-amber'}`}
                      style={{ fontSize: '0.68rem' }}
                    >
                      {audioDiagnostics.engineStatus.toUpperCase()}
                    </span>
                  )}
                </div>
                <div style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', marginTop: '8px', lineHeight: 1.4 }}>
                  {t('care_audio_hub_desc')}
                </div>

                {audioDiagnostics && (
                  <div style={{ marginTop: '12px', display: 'flex', flexDirection: 'column', gap: '10px' }}>
                    <div
                      style={{
                        padding: '10px 12px',
                        background: 'var(--bg-input)',
                        borderRadius: '6px',
                        border: '1px solid var(--border-subtle)',
                        display: 'flex',
                        flexDirection: 'column',
                        gap: '6px',
                      }}
                    >
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                        <span style={{ fontSize: '0.74rem', color: 'var(--text-muted)' }}>
                          {t('care_audio_default_label')}
                        </span>
                        <span
                          className={`badge ${audioDiagnostics.audioServiceRunning ? 'badge-emerald' : 'badge-ruby'}`}
                          style={{ fontSize: '0.62rem' }}
                        >
                          Audiosrv: {audioDiagnostics.audioServiceRunning ? t('care_maint_sec_on') : t('care_maint_audio_stopped')}
                        </span>
                      </div>

                      <div style={{ fontWeight: 600, fontSize: '0.82rem', color: 'var(--text-primary)' }}>
                        {audioDiagnostics.defaultDeviceName || t('care_maint_audio_default')}
                      </div>

                      {audioDiagnostics.devices && audioDiagnostics.devices.length > 0 && (
                        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(110px, 1fr))', gap: '6px', fontSize: '0.74rem', marginTop: '4px' }}>
                          <div>
                            <span style={{ color: 'var(--text-muted)' }}>{t('care_audio_sample_rate')} </span>
                            <strong style={{ color: 'var(--accent-primary)', fontFamily: 'var(--font-mono)' }}>
                              {audioDiagnostics.devices[0]?.sampleRateHz
                                ? `${(audioDiagnostics.devices[0].sampleRateHz / 1000).toFixed(1)} kHz`
                                : 'N/D'}
                            </strong>
                          </div>
                          <div>
                            <span style={{ color: 'var(--text-muted)' }}>{t('care_audio_bit_depth')} </span>
                            <strong style={{ color: 'var(--text-secondary)', fontFamily: 'var(--font-mono)' }}>
                              {audioDiagnostics.devices[0]?.bitDepth
                                ? `${audioDiagnostics.devices[0].bitDepth}-bit`
                                : 'N/D'}
                            </strong>
                          </div>
                          <div>
                            <span style={{ color: 'var(--text-muted)' }}>{t('care_audio_channels')} </span>
                            <strong style={{ color: 'var(--text-secondary)', fontFamily: 'var(--font-mono)' }}>
                              {audioDiagnostics.devices[0]?.channels === 2
                                ? 'Stereo (2.0)'
                                : audioDiagnostics.devices[0]?.channels
                                  ? `${audioDiagnostics.devices[0].channels} Ch`
                                  : 'N/D'}
                            </strong>
                          </div>
                          <div>
                            <span style={{ color: 'var(--text-muted)' }}>{t('care_audio_active_devices')} </span>
                            <strong style={{ color: 'var(--accent-emerald)', fontFamily: 'var(--font-mono)' }}>
                              {audioDiagnostics.devices.length}
                            </strong>
                          </div>
                        </div>
                      )}
                    </div>
                  </div>
                )}
              </div>

              <button
                type="button"
                className="btn btn-secondary"
                onClick={onOpenSoundSettings}
                style={{ width: '100%', justifyContent: 'center' }}
              >
                <ExternalLink size={13} style={{ marginRight: '6px' }} />
                {t('care_audio_open_settings')}
              </button>
            </div>

            {/* Network Adapter & Connectivity (BUG-01 fix preserved) */}
            <div className="card" style={{ display: 'flex', flexDirection: 'column', justifyContent: 'space-between', gap: '14px' }}>
              <div>
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '10px' }}>
                  <div style={{ fontWeight: 600, fontSize: '0.95rem', color: 'var(--text-primary)', display: 'flex', alignItems: 'center', gap: '8px' }}>
                    <Network size={18} color="var(--accent-primary)" />
                    {t('care_network_hub_title')}
                  </div>
                  {networkAdapter && (
                    <span
                      className={`badge ${networkAdapter.isLinkSpeedDowngraded ? 'badge-ruby' : networkAdapter.linkSpeedMbps && networkAdapter.linkSpeedMbps >= 1000 ? 'badge-emerald' : 'badge-cyan'}`}
                      style={{ fontSize: '0.68rem' }}
                    >
                      {networkAdapter.isLinkSpeedDowngraded
                        ? t('care_network_link_downgraded_badge')
                        : networkAdapter.linkSpeedMbps
                          ? `${networkAdapter.linkSpeedMbps} Mbps`
                          : networkAdapter.adapterType.toUpperCase()}
                    </span>
                  )}
                </div>
                <div style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', marginTop: '8px', lineHeight: 1.4 }}>
                  {t('care_network_hub_desc')}
                </div>

                {networkAdapter ? (
                  <div style={{ marginTop: '12px', display: 'flex', flexDirection: 'column', gap: '10px' }}>
                    <div
                      style={{
                        padding: '10px 12px',
                        background: 'var(--bg-input)',
                        borderRadius: '6px',
                        border: '1px solid var(--border-subtle)',
                        display: 'flex',
                        flexDirection: 'column',
                        gap: '6px',
                      }}
                    >
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                        <span style={{ fontSize: '0.74rem', color: 'var(--text-muted)' }}>
                          {t('care_network_adapter_label')}
                        </span>
                        <span
                          className={`badge ${networkAdapter.status === 'connected' ? 'badge-emerald' : 'badge-amber'}`}
                          style={{ fontSize: '0.62rem' }}
                        >
                          {networkAdapter.adapterType.toUpperCase()} • {networkAdapter.status.toUpperCase()}
                        </span>
                      </div>

                      <div style={{ fontWeight: 600, fontSize: '0.82rem', color: 'var(--text-primary)' }}>
                        {networkAdapter.adapterName}
                      </div>

                      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(130px, 1fr))', gap: '6px', fontSize: '0.74rem', marginTop: '4px' }}>
                        <div>
                          <span style={{ color: 'var(--text-muted)' }}>{t('care_network_link_speed_label')} </span>
                          <strong
                            style={{
                              color: networkAdapter.isLinkSpeedDowngraded ? 'var(--accent-ruby)' : 'var(--accent-primary)',
                              fontFamily: 'var(--font-mono)',
                            }}
                          >
                            {networkAdapter.linkSpeedMbps ? `${networkAdapter.linkSpeedMbps} Mbps` : 'N/D'}
                          </strong>
                        </div>

                        {networkAdapter.ipv4 && (
                          <div>
                            <span style={{ color: 'var(--text-muted)' }}>{t('care_network_ipv4_label')} </span>
                            <strong style={{ color: 'var(--text-secondary)', fontFamily: 'var(--font-mono)' }}>
                              {networkAdapter.ipv4}
                            </strong>
                          </div>
                        )}

                        {networkAdapter.gateway && (
                          <div>
                            <span style={{ color: 'var(--text-muted)' }}>{t('care_network_gateway_label')} </span>
                            <strong style={{ color: 'var(--text-secondary)', fontFamily: 'var(--font-mono)' }}>
                              {networkAdapter.gateway}
                            </strong>
                          </div>
                        )}

                        {networkAdapter.macAddress && (
                          <div>
                            <span style={{ color: 'var(--text-muted)' }}>{t('care_network_mac_label')} </span>
                            <strong style={{ color: 'var(--text-secondary)', fontFamily: 'var(--font-mono)' }}>
                              {networkAdapter.macAddress}
                            </strong>
                          </div>
                        )}
                      </div>

                      {wifiSignal && wifiSignal.isConnected && (
                        <div
                          style={{
                            marginTop: '8px',
                            paddingTop: '8px',
                            borderTop: '1px solid var(--border-subtle)',
                            display: 'flex',
                            flexDirection: 'column',
                            gap: '4px',
                          }}
                        >
                          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                            <span style={{ fontSize: '0.74rem', color: 'var(--text-muted)', display: 'flex', alignItems: 'center', gap: '4px' }}>
                              <Wifi size={12} color="var(--accent-cyan)" />
                              SSID: <strong style={{ color: 'var(--text-primary)' }}>{wifiSignal.ssid || 'N/D'}</strong>
                            </span>
                            <span
                              className={`badge ${wifiSignal.signalQualityPercent >= 60 ? 'badge-emerald' : wifiSignal.signalQualityPercent >= 45 ? 'badge-amber' : 'badge-ruby'}`}
                              style={{ fontSize: '0.62rem' }}
                            >
                              {wifiSignal.signalQualityPercent}% ({wifiSignal.rssiDbm} dBm)
                            </span>
                          </div>
                          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(110px, 1fr))', gap: '6px', fontSize: '0.74rem' }}>
                            <div>
                              <span style={{ color: 'var(--text-muted)' }}>{t('care_network_wifi_band_label')} </span>
                              <strong style={{ color: 'var(--accent-cyan)', fontFamily: 'var(--font-mono)' }}>
                                {wifiSignal.band}
                              </strong>
                            </div>
                            <div>
                              <span style={{ color: 'var(--text-muted)' }}>{t('care_network_wifi_standard_label')} </span>
                              <strong style={{ color: 'var(--text-secondary)' }}>
                                {wifiSignal.standard}
                              </strong>
                            </div>
                          </div>
                        </div>
                      )}
                    </div>
                  </div>
                ) : (
                  <div style={{ marginTop: '12px', fontSize: '0.8rem', color: 'var(--text-muted)', fontStyle: 'italic' }}>
                    {t('care_network_not_connected')}
                  </div>
                )}
              </div>

              <button
                type="button"
                className="btn btn-secondary"
                onClick={onRefreshNetworkAdapter}
                disabled={isRefreshingNetworkAdapter}
                style={{ width: '100%', justifyContent: 'center' }}
              >
                <RefreshCw size={13} className={isRefreshingNetworkAdapter ? 'spin' : ''} style={{ marginRight: '6px' }} />
                {isRefreshingNetworkAdapter ? t('care_network_refreshing') : t('care_network_refresh_btn')}
              </button>
            </div>
          </div>
        </div>

        {/* AREA 4: Quality of Life & Quick Tools */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
          <div style={{ fontSize: '0.92rem', fontWeight: 600, color: 'var(--text-primary)', display: 'flex', alignItems: 'center', gap: '8px', borderBottom: '1px solid var(--border-subtle)', paddingBottom: '8px' }}>
            <Gauge size={16} color="var(--accent-primary)" />
            <span>{t('care_maint_area4')}</span>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(340px, 1fr))', gap: '16px' }}>
            {/* Direct BIOS/UEFI Reboot */}
            <div className="card" style={{ display: 'flex', flexDirection: 'column', justifyContent: 'space-between', gap: '14px' }}>
              <div>
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '10px' }}>
                  <div style={{ fontWeight: 600, fontSize: '0.95rem', color: 'var(--text-primary)', display: 'flex', alignItems: 'center', gap: '8px' }}>
                    <RotateCcw size={18} color="var(--accent-amber)" />
                    {t('care_maint_uefi_title')}
                  </div>
                  <span className="badge badge-amber" style={{ fontSize: '0.68rem' }}>{t('care_maint_badge_uac')}</span>
                </div>
                <div style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', marginTop: '8px', lineHeight: 1.4 }}>
                  {t('care_maint_uefi_desc')}
                </div>
              </div>

              <button
                type="button"
                className="btn btn-secondary"
                disabled={runningTool !== null}
                onClick={onOpenUefiConfirmModal}
                style={{ width: '100%', justifyContent: 'center' }}
              >
                <Power size={14} style={{ marginRight: '6px' }} />
                {t('care_maint_uefi_btn')}
              </button>
            </div>

            {/* WinGet Updates */}
            <div className="card" style={{ display: 'flex', flexDirection: 'column', justifyContent: 'space-between', gap: '14px' }}>
              <div>
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '10px' }}>
                  <div style={{ fontWeight: 600, fontSize: '0.95rem', color: 'var(--text-primary)', display: 'flex', alignItems: 'center', gap: '8px' }}>
                    <Download size={18} color="var(--accent-emerald)" />
                    {t('care_maint_winget_title')}
                  </div>
                  <span className="badge badge-emerald" style={{ fontSize: '0.68rem' }}>Standard</span>
                </div>
                <div style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', marginTop: '8px', lineHeight: 1.4 }}>
                  {t('care_maint_winget_desc')}
                </div>

                {wingetUpdates && (
                  <div style={{ marginTop: '10px', fontSize: '0.78rem', color: 'var(--text-muted)' }}>
                    <strong style={{ color: wingetUpdates.length > 0 ? 'var(--accent-primary)' : 'var(--accent-emerald)' }}>
                      {t('care_maint_winget_found', { count: wingetUpdates.length })}
                    </strong>
                  </div>
                )}
              </div>

              <button
                type="button"
                className="btn btn-secondary"
                disabled={isLoadingWinGet}
                onClick={onCheckWinGetUpdates}
                style={{ width: '100%', justifyContent: 'center' }}
              >
                <RefreshCw size={13} className={isLoadingWinGet ? 'spin' : ''} style={{ marginRight: '6px' }} />
                {isLoadingWinGet ? t('care_maint_winget_busy') : t('care_maint_winget_btn')}
              </button>
            </div>

            {/* Startup Intelligence */}
            <div className="card" style={{ display: 'flex', flexDirection: 'column', justifyContent: 'space-between', gap: '14px' }}>
              <div>
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '10px' }}>
                  <div style={{ fontWeight: 600, fontSize: '0.95rem', color: 'var(--text-primary)', display: 'flex', alignItems: 'center', gap: '8px' }}>
                    <Sliders size={18} color="var(--accent-cyan)" />
                    {t('startup_apps_title')}
                  </div>
                  <span className="badge badge-cyan" style={{ fontSize: '0.68rem' }}>Read-Only Registry</span>
                </div>
                <div style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', marginTop: '8px', lineHeight: 1.4 }}>
                  {t('startup_apps_desc')}
                </div>

                <div
                  style={{
                    marginTop: '10px',
                    padding: '10px 12px',
                    background: 'var(--bg-input)',
                    borderRadius: '6px',
                    border: '1px solid var(--border-subtle)',
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    fontSize: '0.8rem',
                  }}
                >
                  <div style={{ display: 'flex', gap: '12px' }}>
                    <span>
                      {t('startup_apps_total')}: <strong style={{ color: 'var(--text-primary)', fontFamily: 'var(--font-mono)' }}>{startupAppsSnapshot?.totalApps ?? 0}</strong>
                    </span>
                    <span>
                      {t('startup_apps_enabled')}: <strong style={{ color: 'var(--accent-emerald)', fontFamily: 'var(--font-mono)' }}>{startupAppsSnapshot?.enabledCount ?? 0}</strong>
                    </span>
                    <span>
                      {t('startup_apps_disabled')}: <strong style={{ color: 'var(--text-muted)', fontFamily: 'var(--font-mono)' }}>{startupAppsSnapshot?.disabledCount ?? 0}</strong>
                    </span>
                  </div>
                </div>
              </div>

              <div style={{ display: 'flex', gap: '8px' }}>
                <button
                  type="button"
                  className="btn btn-secondary"
                  onClick={onOpenStartupModal}
                  style={{ flex: 1, justifyContent: 'center' }}
                >
                  {t('startup_apps_inspect_btn')}
                </button>
                <button
                  type="button"
                  className="btn btn-ghost"
                  onClick={onOpenStartupSettings}
                  title={t('startup_apps_open_settings_btn')}
                  style={{ padding: '0 10px' }}
                >
                  <ExternalLink size={14} />
                </button>
              </div>
            </div>

            {/* Network ICMP Diagnostics */}
            <div className="card" style={{ display: 'flex', flexDirection: 'column', justifyContent: 'space-between', gap: '14px' }}>
              <div>
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '10px' }}>
                  <div style={{ fontWeight: 600, fontSize: '0.95rem', color: 'var(--text-primary)', display: 'flex', alignItems: 'center', gap: '8px' }}>
                    <Wifi size={18} color="var(--accent-primary)" />
                    {t('network_diagnostics_title')}
                  </div>
                  {networkResult ? (
                    <span className={`badge ${getNetworkQualityMeta(networkResult.qualityRating).badgeClass}`} style={{ fontSize: '0.68rem' }}>
                      {getNetworkQualityMeta(networkResult.qualityRating).label}
                    </span>
                  ) : (
                    <span className="badge badge-subtle" style={{ fontSize: '0.68rem' }}>On-Demand ICMP</span>
                  )}
                </div>
                <div style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', marginTop: '8px', lineHeight: 1.4 }}>
                  {t('network_diagnostics_desc')}
                </div>

                <div style={{ marginTop: '10px', display: 'flex', flexDirection: 'column', gap: '8px' }}>
                  <div style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
                    <input
                      type="text"
                      className="form-input"
                      placeholder={t('network_diagnostics_target_placeholder')}
                      value={networkTarget}
                      onChange={(e) => onNetworkTargetChange(e.target.value)}
                      style={{ height: '32px', fontSize: '0.8rem', flex: 1 }}
                    />
                    <button
                      type="button"
                      className="btn btn-secondary btn-sm"
                      disabled={isRunningNetworkTest}
                      onClick={onRunNetworkDiagnostics}
                      style={{ whiteSpace: 'nowrap' }}
                    >
                      <RefreshCw size={12} className={isRunningNetworkTest ? 'spin' : ''} style={{ marginRight: '4px' }} />
                      {isRunningNetworkTest ? t('network_diagnostics_running') : t('network_diagnostics_run_btn')}
                    </button>
                  </div>

                  {networkResult && (
                    <div
                      style={{
                        padding: '8px 10px',
                        background: 'var(--bg-input)',
                        borderRadius: '6px',
                        border: '1px solid var(--border-subtle)',
                        display: 'grid',
                        gridTemplateColumns: 'repeat(auto-fit, minmax(80px, 1fr))',
                        gap: '8px',
                        fontSize: '0.74rem',
                      }}
                    >
                      <div>
                        <span style={{ color: 'var(--text-muted)' }}>{t('network_diagnostics_rtt_min')}:</span>
                        <div style={{ fontFamily: 'var(--font-mono)', fontWeight: 600, color: 'var(--text-primary)' }}>
                          {formatLatencyMs(networkResult.rttMinMs)}
                        </div>
                      </div>
                      <div>
                        <span style={{ color: 'var(--text-muted)' }}>{t('network_diagnostics_rtt_avg')}:</span>
                        <div style={{ fontFamily: 'var(--font-mono)', fontWeight: 600, color: 'var(--accent-primary)' }}>
                          {formatLatencyMs(networkResult.rttAvgMs)}
                        </div>
                      </div>
                      <div>
                        <span style={{ color: 'var(--text-muted)' }}>{t('network_diagnostics_rtt_max')}:</span>
                        <div style={{ fontFamily: 'var(--font-mono)', fontWeight: 600, color: 'var(--text-primary)' }}>
                          {formatLatencyMs(networkResult.rttMaxMs)}
                        </div>
                      </div>
                      <div>
                        <span style={{ color: 'var(--text-muted)' }}>{t('network_diagnostics_jitter')}:</span>
                        <div style={{ fontFamily: 'var(--font-mono)', fontWeight: 600, color: 'var(--text-secondary)' }}>
                          {formatLatencyMs(networkResult.jitterMs)}
                        </div>
                      </div>
                      <div>
                        <span style={{ color: 'var(--text-muted)' }}>{t('network_diagnostics_loss')}:</span>
                        <div style={{ fontFamily: 'var(--font-mono)', fontWeight: 600, color: networkResult.packetLossPercent > 0 ? 'var(--accent-ruby)' : 'var(--accent-emerald)' }}>
                          {networkResult.packetLossPercent}%
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>

          {/* Windows Quick Applets (UX-07 copy clarity preserved) */}
          <div
            className="card"
            style={{
              padding: '16px 20px',
              display: 'flex',
              flexDirection: 'column',
              gap: '12px',
              background: 'rgba(255, 255, 255, 0.015)',
            }}
          >
            <div style={{ fontSize: '0.85rem', fontWeight: 600, color: 'var(--text-secondary)', display: 'flex', alignItems: 'center', gap: '6px' }}>
              <Copy size={14} color="var(--accent-primary)" />
              <span>{t('maintenance_applets_title')}</span>
            </div>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px' }}>
              {WINDOWS_APPLETS.map((cmd) => (
                <button
                  key={cmd}
                  type="button"
                  className="btn btn-secondary btn-sm"
                  onClick={() => onOpenApplet(cmd)}
                  title={`${t('maintenance_applets_copy_hint')}: ${cmd}`}
                >
                  <Copy size={12} style={{ marginRight: '4px', opacity: 0.7 }} />
                  <span>{cmd}</span>
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
