import React from 'react';
import {
  AlertTriangle,
  BookOpen,
  CheckCircle2,
  Download,
  ExternalLink,
  FileSpreadsheet,
  RefreshCw,
  Sparkles,
  Upload,
} from 'lucide-react';
import { APP_VERSION } from '../../services/updaterService';
import { isDesktopApp } from '../../services/desktopService';
import { useI18n, getBcp47 } from '../../locales';
import type { AiAssistantTab } from '../ai';
import { SettingsUpdateState } from './SettingsOverviewView';

interface SettingsDetailedBackupTabProps {
  lastExportedAt: string | null;
  hasUpdateAvailable: boolean;
  updateState: SettingsUpdateState;
  onExport: () => Promise<void>;
  onImportClick: () => void;
  onExportComponentsCSV: () => void;
  onExportEventsCSV: () => void;
  onCheckForUpdates: () => Promise<void>;
  onInstallUpdate: () => Promise<void>;
  onOpenWikiArticle?: (articleId: string) => void;
  onOpenWhatsNew?: () => void;
  onOpenAiAssistant?: (tab?: AiAssistantTab) => void;
  mcpBridgeEnabled?: boolean;
  onToggleMcpBridge?: (enabled: boolean) => Promise<void>;
}

export const SettingsDetailedBackupTab: React.FC<SettingsDetailedBackupTabProps> = ({
  lastExportedAt,
  hasUpdateAvailable,
  updateState,
  onExport,
  onImportClick,
  onExportComponentsCSV,
  onExportEventsCSV,
  onCheckForUpdates,
  onInstallUpdate,
  onOpenWikiArticle,
  onOpenWhatsNew,
  onOpenAiAssistant,
  mcpBridgeEnabled = true,
  onToggleMcpBridge,
}) => {
  const { t, currentLocale } = useI18n();

  return (
    <section id="panel-backup" role="tabpanel" aria-labelledby="tab-backup" className="settings-section">
      {onOpenWikiArticle && (
        <div style={{ display: 'flex', justifyContent: 'flex-end', marginBottom: '14px' }}>
          <button
            type="button"
            className="contextual-help-pill"
            onClick={() => onOpenWikiArticle('backup-restore-safeguards')}
            title={t('settings_backup_wiki_title')}
          >
            <BookOpen size={13} />
            <span>{t('settings_backup_wiki_btn')}</span>
          </button>
        </div>
      )}

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(420px, 1fr))', gap: '20px' }}>
        {/* Group 1: JSON Backup */}
        <div className="settings-group" style={{ display: 'flex', flexDirection: 'column', justifyContent: 'space-between' }}>
          <div>
            <div className="settings-group-header">
              <h2 className="settings-group-title">
                <Download size={18} color="var(--accent-primary)" />
                <span>{t('settings_backup_group_title')}</span>
              </h2>
              <p className="settings-group-desc">{t('settings_backup_group_desc')}</p>
            </div>

            <div style={{ marginTop: '16px', padding: '12px 14px', backgroundColor: 'var(--bg-surface-elevated)', borderRadius: 'var(--radius-sm)', border: '1px solid var(--border-subtle)' }}>
              <span style={{ fontSize: '11px', color: 'var(--text-muted)', display: 'block', textTransform: 'uppercase', letterSpacing: '0.04em' }}>
                {t('settings_backup_last_export_label')}
              </span>
              <strong style={{ fontSize: '13px', color: 'var(--text-primary)', fontFamily: 'var(--font-mono)' }}>
                {lastExportedAt
                  ? new Date(lastExportedAt).toLocaleString(getBcp47(currentLocale), { dateStyle: 'short', timeStyle: 'short' })
                  : t('settings_backup_last_export_none')}
              </strong>
            </div>
          </div>

          <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap', marginTop: '16px' }}>
            <button type="button" onClick={onExport} className="btn btn-primary" id="btn-export-json">
              <Download size={15} />
              <span>{t('settings_backup_export_btn')}</span>
            </button>

            <button type="button" onClick={onImportClick} className="btn btn-secondary" id="btn-import-json">
              <Upload size={15} />
              <span>{t('settings_backup_import_btn')}</span>
            </button>
          </div>
        </div>

        {/* Group 2: CSV Export */}
        <div className="settings-group" style={{ display: 'flex', flexDirection: 'column', justifyContent: 'space-between' }}>
          <div>
            <div className="settings-group-header">
              <h2 className="settings-group-title">
                <FileSpreadsheet size={18} color="var(--accent-primary)" />
                <span>{t('settings_backup_csv_title')}</span>
              </h2>
              <p className="settings-group-desc">{t('settings_backup_csv_desc')}</p>
            </div>

            <div style={{ marginTop: '16px', padding: '12px 14px', backgroundColor: 'var(--bg-surface-elevated)', borderRadius: 'var(--radius-sm)', border: '1px solid var(--border-subtle)' }}>
              <span style={{ fontSize: '11px', color: 'var(--text-muted)', display: 'block', textTransform: 'uppercase', letterSpacing: '0.04em' }}>
                {t('settings_backup_csv_purpose_label')}
              </span>
              <span style={{ fontSize: '12.5px', color: 'var(--text-secondary)' }}>
                {t('settings_backup_csv_purpose_desc')}
              </span>
            </div>
          </div>

          <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap', marginTop: '16px' }}>
            <button type="button" onClick={onExportComponentsCSV} className="btn btn-secondary" id="btn-export-components-csv">
              <Download size={15} />
              <span>{t('settings_backup_csv_comps_btn')}</span>
            </button>

            <button type="button" onClick={onExportEventsCSV} className="btn btn-secondary" id="btn-export-events-csv">
              <Download size={15} />
              <span>{t('settings_backup_csv_events_btn')}</span>
            </button>
          </div>
        </div>

        {/* Group 2B: AI Assistant & Coding Agents */}
        {onOpenAiAssistant && (
          <div className="settings-group" style={{ display: 'flex', flexDirection: 'column', justifyContent: 'space-between', gridColumn: '1 / -1' }}>
            <div className="settings-group-header">
              <h2 className="settings-group-title">
                <Sparkles size={18} color="var(--accent-primary)" />
                <span>{t('ai_settings_title')}</span>
              </h2>
              <p className="settings-group-desc">{t('ai_settings_desc')}</p>
            </div>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '12px', flexWrap: 'wrap', marginTop: '14px' }}>
              <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap' }}>
                <button
                  type="button"
                  onClick={() => onOpenAiAssistant('ask')}
                  className="btn btn-primary micro-press"
                  id="btn-settings-open-ai-hub-detailed"
                >
                  <Sparkles size={15} />
                  <span>{t('ai_settings_open_btn')}</span>
                </button>
                <button
                  type="button"
                  onClick={() => onOpenAiAssistant('mcp')}
                  className="btn btn-secondary micro-press"
                  id="btn-settings-open-mcp-detailed"
                >
                  <span>{t('ai_settings_mcp_open_btn')}</span>
                </button>
              </div>

              {onToggleMcpBridge && (
                <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                  <span style={{ fontSize: '12.5px', color: 'var(--text-secondary)' }}>
                    {t('ai_settings_mcp_title')}
                  </span>
                  <button
                    type="button"
                    role="switch"
                    aria-checked={mcpBridgeEnabled}
                    aria-label={t('ai_settings_mcp_title')}
                    className="settings-switch-btn"
                    onClick={() => onToggleMcpBridge(!mcpBridgeEnabled)}
                    id="switch-settings-detailed-mcp"
                  >
                    <span className="settings-switch-track" aria-hidden="true">
                      <span className="settings-switch-thumb" />
                    </span>
                    <span>{mcpBridgeEnabled ? 'ON' : 'OFF'}</span>
                  </button>
                </div>
              )}
            </div>
          </div>
        )}

        {/* Group 3: Software Updates */}
        <div
          className={`settings-group ${(hasUpdateAvailable || updateState.info?.available) ? 'settings-group-update-ready' : ''}`}
          style={{ display: 'flex', flexDirection: 'column', justifyContent: 'space-between', gridColumn: '1 / -1' }}
        >
          <div>
            <div className="settings-group-header">
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '10px', flexWrap: 'wrap' }}>
                <h2 className="settings-group-title">
                  <RefreshCw size={18} color="var(--accent-primary)" className={updateState.checking ? 'spin' : ''} />
                  <span>{t('settings_updater_title')}</span>
                </h2>
                {(hasUpdateAvailable || updateState.info?.available) && (
                  <span className="settings-update-badge" title={t('settings_updater_ready_tooltip')}>
                    <span className="sidebar-update-dot" style={{ width: '6px', height: '6px', margin: 0 }} />
                    <span>{t('settings_updater_ready_badge')}</span>
                  </span>
                )}
              </div>
              <p className="settings-group-desc">{t('settings_updater_desc')}</p>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '12px', marginTop: '16px' }}>
              <div style={{ padding: '12px 14px', backgroundColor: 'var(--bg-surface-elevated)', borderRadius: 'var(--radius-sm)', border: '1px solid var(--border-subtle)', display: 'flex', flexDirection: 'column', justifyContent: 'space-between', gap: '8px' }}>
                <div>
                  <span style={{ fontSize: '11px', color: 'var(--text-muted)', display: 'block', textTransform: 'uppercase', letterSpacing: '0.04em' }}>
                    {t('settings_updater_current_ver')}
                  </span>
                  <strong style={{ fontSize: '13px', color: 'var(--text-primary)', fontFamily: 'var(--font-mono)' }}>
                    v{APP_VERSION}
                  </strong>
                </div>
                {onOpenWhatsNew && (
                  <button
                    type="button"
                    onClick={onOpenWhatsNew}
                    className="btn btn-secondary micro-press"
                    style={{ fontSize: '11.5px', padding: '3px 8px', gap: '5px', alignSelf: 'flex-start' }}
                    id="btn-settings-whatsnew"
                    title={t('settings_updater_changelog_tooltip')}
                  >
                    <Sparkles size={12} color="var(--accent-primary)" />
                    <span>{t('settings_updater_changelog_btn')}</span>
                  </button>
                )}
              </div>

              <div style={{ padding: '12px 14px', backgroundColor: 'var(--bg-surface-elevated)', borderRadius: 'var(--radius-sm)', border: '1px solid var(--border-subtle)' }}>
                <span style={{ fontSize: '11px', color: 'var(--text-muted)', display: 'block', textTransform: 'uppercase', letterSpacing: '0.04em' }}>
                  {t('settings_updater_env_label')}
                </span>
                <strong style={{ fontSize: '13px', color: isDesktopApp() ? 'var(--accent-primary)' : 'var(--text-secondary)' }}>
                  {isDesktopApp() ? t('settings_updater_env_desktop') : t('settings_updater_env_web')}
                </strong>
              </div>

              <div style={{ padding: '12px 14px', backgroundColor: 'var(--bg-surface-elevated)', borderRadius: 'var(--radius-sm)', border: '1px solid var(--border-subtle)' }}>
                <span style={{ fontSize: '11px', color: 'var(--text-muted)', display: 'block', textTransform: 'uppercase', letterSpacing: '0.04em' }}>
                  {t('settings_updater_channel_label')}
                </span>
                <a
                  href="https://github.com/collabwithglab-rgb/pc-tracker/releases"
                  target="_blank"
                  rel="noopener noreferrer"
                  style={{ fontSize: '13px', color: 'var(--accent-primary)', textDecoration: 'none', display: 'flex', alignItems: 'center', gap: '4px' }}
                >
                  <span>collabwithglab-rgb/pc-tracker</span>
                  <ExternalLink size={12} />
                </a>
              </div>
            </div>

            {updateState.info?.available && (
              <div className="settings-updater-banner-available">
                <div className="settings-updater-banner-header">
                  <Sparkles size={16} />
                  <span>{t('settings_updater_new_version_available', { version: updateState.info.newVersion || '' })}</span>
                </div>
                {updateState.info.releaseNotes && (
                  <p className="settings-updater-notes-body">{updateState.info.releaseNotes}</p>
                )}
              </div>
            )}

            {updateState.info && !updateState.info.available && !updateState.error && (
              <div className="settings-updater-banner-uptodate">
                <CheckCircle2
                  size={16}
                  color={updateState.info.environment === 'web' ? 'var(--accent-primary)' : 'var(--accent-emerald)'}
                />
                <span>
                  {updateState.info.environment === 'web'
                    ? t('settings_updater_web_hint')
                    : updateState.info.checked
                      ? t('settings_updater_up_to_date')
                      : t('settings_updater_idle_hint')}
                </span>
              </div>
            )}

            {updateState.error && (
              <div className="settings-updater-banner-error">
                <AlertTriangle size={16} />
                <span>{updateState.error}</span>
              </div>
            )}

            {updateState.downloading && (
              <div style={{ marginTop: '16px' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '12px', color: 'var(--text-muted)', marginBottom: '6px' }}>
                  <span>{t('settings_updater_downloading')}</span>
                  <span>{updateState.percent}%</span>
                </div>
                <div style={{ height: '6px', backgroundColor: 'var(--bg-surface-elevated)', borderRadius: '3px', overflow: 'hidden' }}>
                  <div style={{ height: '100%', width: `${updateState.percent}%`, backgroundColor: 'var(--accent-primary)', transition: 'width 0.2s ease' }} />
                </div>
              </div>
            )}
          </div>

          <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap', marginTop: '18px' }}>
            <button
              type="button"
              onClick={onCheckForUpdates}
              disabled={updateState.checking || updateState.downloading}
              className="btn btn-secondary"
              id="btn-check-updates"
            >
              <RefreshCw size={15} className={updateState.checking ? 'spin' : ''} />
              <span>{updateState.checking ? t('settings_updater_checking_btn') : t('settings_updater_check_btn')}</span>
            </button>

            {updateState.info?.available && !updateState.downloading && (
              <button type="button" onClick={onInstallUpdate} className="btn btn-primary" id="btn-install-update">
                <Download size={15} />
                <span>{t('settings_updater_install_btn', { version: updateState.info.newVersion || '' })}</span>
              </button>
            )}
          </div>
        </div>
      </div>
    </section>
  );
};
