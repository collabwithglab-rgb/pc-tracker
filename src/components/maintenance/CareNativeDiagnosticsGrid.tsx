import React from 'react';
import {
  Activity,
  Battery,
  Cpu,
  FileText,
  Info,
  Layers,
  Terminal,
  Zap,
} from 'lucide-react';
import { SystemDiagnosticsSnapshot } from '../../types';
import { useTranslation } from '../../locales';

interface CareNativeDiagnosticsGridProps {
  activeDiagnostics: SystemDiagnosticsSnapshot | undefined;
  showDemoDiagnostics: boolean;
  onShowDemoDiagnosticsChange: (show: boolean) => void;
  onInspectEventLog: () => void;
  onInspectServices: () => void;
}

export const CareNativeDiagnosticsGrid: React.FC<CareNativeDiagnosticsGridProps> = ({
  activeDiagnostics,
  showDemoDiagnostics,
  onShowDemoDiagnosticsChange,
  onInspectEventLog,
  onInspectServices,
}) => {
  const { t } = useTranslation();

  if (!activeDiagnostics) {
    return (
      <div
        className="card"
        style={{
          padding: 'var(--space-md)',
          background: 'var(--bg-surface-elevated)',
          border: '1px solid var(--border-subtle)',
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          flexWrap: 'wrap',
          gap: 'var(--space-sm)',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-sm)' }}>
          <Terminal size={18} color="var(--accent-primary)" />
          <div>
            <div style={{ fontSize: '0.88rem', fontWeight: 600, color: 'var(--text-primary)' }}>
              {t('care_ov_native_title')}
            </div>
            <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>
              {t('care_ov_native_desc')}
            </div>
          </div>
        </div>
        <button
          type="button"
          className="btn btn-secondary btn-xs"
          onClick={() => onShowDemoDiagnosticsChange(true)}
          style={{ fontSize: '0.75rem' }}
        >
          {t('care_ov_native_demo_btn')}
        </button>
      </div>
    );
  }

  const problematicServices = activeDiagnostics.systemServices?.services?.filter((s) => {
    if (s.operationalModel === 'always_running' && s.currentState !== 'running') return true;
    if (s.startType === 'disabled' && s.operationalModel !== 'contextual') return true;
    if (s.win32ExitCode !== 0) return true;
    return false;
  }) ?? [];

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-sm)' }}>
      {showDemoDiagnostics && (
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            padding: '6px 12px',
            borderRadius: 'var(--radius-sm)',
            backgroundColor: 'rgba(56, 189, 248, 0.08)',
            border: '1px solid rgba(56, 189, 248, 0.25)',
            fontSize: '0.78rem',
          }}
        >
          <span style={{ color: 'var(--accent-cyan)', display: 'inline-flex', alignItems: 'center', gap: '6px' }}>
            <Info size={13} />
            <span>{t('care_ov_demo_banner')}</span>
          </span>
          <button
            type="button"
            className="btn btn-ghost btn-xs"
            onClick={() => onShowDemoDiagnosticsChange(false)}
            style={{ fontSize: '0.72rem', padding: '1px 6px' }}
          >
            {t('care_ov_demo_hide')}
          </button>
        </div>
      )}

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: 'var(--space-md)' }}>
        {/* Card 1: Devices & Drivers */}
        <div className="card" style={{ padding: 'var(--space-md)', display: 'flex', flexDirection: 'column', justifyContent: 'space-between', gap: '8px' }}>
          <div>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '6px' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                <Cpu size={16} color="var(--accent-primary)" />
                <span style={{ fontSize: '0.85rem', fontWeight: 600, color: 'var(--text-primary)' }}>
                  {t('care_ov_card_devices')}
                </span>
              </div>
              <span
                className={`badge ${activeDiagnostics.deviceProblems.problemCount === 0 ? 'badge-emerald' : 'badge-amber'}`}
                style={{ fontSize: '0.7rem' }}
              >
                {activeDiagnostics.deviceProblems.problemCount === 0
                  ? t('care_ov_card_devices_ok')
                  : t('care_ov_card_devices_err', { count: activeDiagnostics.deviceProblems.problemCount })}
              </span>
            </div>
            <div style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', lineHeight: 1.4 }}>
              {activeDiagnostics.deviceProblems.problemCount === 0 ? (
                <span>{t('care_ov_card_devices_ok_desc', { total: activeDiagnostics.deviceProblems.totalDevicesScanned })}</span>
              ) : (
                <span>
                  {t('care_ov_card_devices_err_desc', {
                    count: activeDiagnostics.deviceProblems.problemCount,
                    total: activeDiagnostics.deviceProblems.totalDevicesScanned,
                  })}
                </span>
              )}
            </div>
          </div>
          <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)', borderTop: '1px solid var(--border-subtle)', paddingTop: '6px' }}>
            CM_Get_DevNode_Status • Windows CfgMgr
          </div>
        </div>

        {/* Card 2: Memory Commit */}
        <div className="card" style={{ padding: 'var(--space-md)', display: 'flex', flexDirection: 'column', justifyContent: 'space-between', gap: '8px' }}>
          <div>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '6px' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                <Layers size={16} color="var(--accent-primary)" />
                <span style={{ fontSize: '0.85rem', fontWeight: 600, color: 'var(--text-primary)' }}>
                  {t('care_ov_card_commit')}
                </span>
              </div>
              <span
                className={`badge ${activeDiagnostics.memoryCommit.commitUtilizationPercent >= 88 ? 'badge-amber' : 'badge-emerald'}`}
                style={{ fontSize: '0.7rem' }}
              >
                {t('care_ov_card_commit_alloc', { pct: activeDiagnostics.memoryCommit.commitUtilizationPercent })}
              </span>
            </div>
            <div style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', lineHeight: 1.4 }}>
              <div>
                <strong style={{ color: 'var(--text-primary)', fontFamily: 'var(--font-mono)' }}>
                  {(activeDiagnostics.memoryCommit.commitTotalBytes / (1024 * 1024 * 1024)).toFixed(1)} GB
                </strong>{' '}
                {t('care_ov_card_commit_limit', { gb: (activeDiagnostics.memoryCommit.commitLimitBytes / (1024 * 1024 * 1024)).toFixed(1) })}
              </div>
              <div style={{ fontSize: '0.74rem', color: 'var(--text-muted)', marginTop: '2px' }}>
                {t('care_ov_card_commit_meta', {
                  free: (activeDiagnostics.memoryCommit.physicalAvailableBytes / (1024 * 1024 * 1024)).toFixed(1),
                  cache: (activeDiagnostics.memoryCommit.systemCacheBytes / (1024 * 1024 * 1024)).toFixed(1),
                })}
              </div>
            </div>
          </div>
          <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)', borderTop: '1px solid var(--border-subtle)', paddingTop: '6px' }}>
            {t('care_ov_card_commit_src')}
          </div>
        </div>

        {/* Card 3: Power */}
        <div className="card" style={{ padding: 'var(--space-md)', display: 'flex', flexDirection: 'column', justifyContent: 'space-between', gap: '8px' }}>
          <div>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '6px' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                {activeDiagnostics.powerStatus.hasSystemBattery ? (
                  <Battery size={16} color="var(--accent-primary)" />
                ) : (
                  <Zap size={16} color="var(--accent-primary)" />
                )}
                <span style={{ fontSize: '0.85rem', fontWeight: 600, color: 'var(--text-primary)' }}>
                  {t('care_ov_card_power')}
                </span>
              </div>
              <span
                className={`badge ${activeDiagnostics.powerStatus.isOnBattery ? 'badge-amber' : 'badge-cyan'}`}
                style={{ fontSize: '0.7rem' }}
              >
                {activeDiagnostics.powerStatus.isOnBattery ? t('care_ov_card_power_batt') : t('care_ov_card_power_ac')}
              </span>
            </div>
            <div style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', lineHeight: 1.4 }}>
              <div>
                {activeDiagnostics.powerStatus.powerArchitecture === 'desktop_like'
                  ? t('care_ov_card_power_desktop')
                  : activeDiagnostics.powerStatus.isOnBattery
                  ? t('care_ov_card_power_laptop_batt', { pct: activeDiagnostics.powerStatus.batteryLifePercent ?? 'N/D' })
                  : t('care_ov_card_power_laptop_ac')}
              </div>
              <div style={{ fontSize: '0.74rem', color: 'var(--text-muted)', marginTop: '2px' }}>
                {activeDiagnostics.powerStatus.batterySaverActive
                  ? t('care_ov_card_power_saver_on')
                  : t('care_ov_card_power_standard')}
              </div>
            </div>
          </div>
          <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)', borderTop: '1px solid var(--border-subtle)', paddingTop: '6px' }}>
            GetSystemPowerStatus • Win32
          </div>
        </div>

        {/* Card 4: Event Log */}
        <div className="card" style={{ padding: 'var(--space-md)', display: 'flex', flexDirection: 'column', justifyContent: 'space-between', gap: '8px' }}>
          <div>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '6px' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                <FileText size={16} color="var(--accent-primary)" />
                <span style={{ fontSize: '0.85rem', fontWeight: 600, color: 'var(--text-primary)' }}>
                  {t('care_ov_card_events')}
                </span>
              </div>
              <span
                className={`badge ${
                  !activeDiagnostics.eventLog || activeDiagnostics.eventLog.returnedEventCount === 0
                    ? 'badge-emerald'
                    : activeDiagnostics.eventLog.truncated
                    ? 'badge-amber'
                    : 'badge-cyan'
                }`}
                style={{ fontSize: '0.7rem' }}
              >
                {!activeDiagnostics.eventLog || activeDiagnostics.eventLog.returnedEventCount === 0
                  ? t('care_ov_card_events_zero')
                  : activeDiagnostics.eventLog.truncated
                  ? t('care_ov_card_events_cap')
                  : t('care_ov_card_events_count', { count: activeDiagnostics.eventLog.returnedEventCount })}
              </span>
            </div>
            <div style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', lineHeight: 1.4 }}>
              {activeDiagnostics.eventLog?.truncated ? (
                <span style={{ color: 'var(--accent-amber)' }}>
                  {t('care_ov_card_events_trunc')}
                </span>
              ) : !activeDiagnostics.eventLog || activeDiagnostics.eventLog.returnedEventCount === 0 ? (
                <span>{t('care_ov_card_events_clean')}</span>
              ) : (
                <span>{t('care_ov_card_events_found', { count: activeDiagnostics.eventLog.returnedEventCount })}</span>
              )}
            </div>
          </div>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderTop: '1px solid var(--border-subtle)', paddingTop: '6px' }}>
            <span style={{ fontSize: '0.72rem', color: 'var(--text-muted)' }}>
              Wevtapi_SystemLog • System (168h)
            </span>
            {activeDiagnostics.eventLog && (
              <button
                type="button"
                className="btn btn-ghost btn-xs"
                onClick={onInspectEventLog}
                style={{ fontSize: '0.72rem', padding: '1px 6px', color: 'var(--accent-primary)' }}
              >
                {t('care_ov_inspect_log_btn')}
              </button>
            )}
          </div>
        </div>

        {/* Card 5: SCM Services */}
        <div className="card" style={{ padding: 'var(--space-md)', display: 'flex', flexDirection: 'column', justifyContent: 'space-between', gap: '8px' }}>
          <div>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '6px' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                <Activity size={16} color="var(--accent-primary)" />
                <span style={{ fontSize: '0.85rem', fontWeight: 600, color: 'var(--text-primary)' }}>
                  {t('care_ov_card_scm')}
                </span>
              </div>
              <span
                className={`badge ${problematicServices.length === 0 ? 'badge-emerald' : 'badge-amber'}`}
                style={{ fontSize: '0.7rem' }}
              >
                {problematicServices.length === 0
                  ? t('care_ov_card_scm_ok')
                  : t('care_ov_card_scm_err', { count: problematicServices.length })}
              </span>
            </div>
            <div style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', lineHeight: 1.4 }}>
              {problematicServices.length === 0 ? (
                <span>{t('care_ov_card_scm_ok_desc')}</span>
              ) : (
                <span>
                  {t('care_ov_card_scm_err_desc', { names: problematicServices.map((p) => p.displayName).join(', ') })}
                </span>
              )}
            </div>
          </div>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderTop: '1px solid var(--border-subtle)', paddingTop: '6px' }}>
            <span style={{ fontSize: '0.72rem', color: 'var(--text-muted)' }}>
              Advapi32_SCM • 6 Services
            </span>
            {activeDiagnostics.systemServices && (
              <button
                type="button"
                className="btn btn-ghost btn-xs"
                onClick={onInspectServices}
                style={{ fontSize: '0.72rem', padding: '1px 6px', color: 'var(--accent-primary)' }}
              >
                {t('care_ov_scm_btn')}
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
