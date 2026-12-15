import {
  BookOpen,
  Download,
  ExternalLink,
  FileSpreadsheet,
  RefreshCw,
  Sparkles,
  Upload,
} from 'lucide-react';
import { getBcp47, useI18n } from '../../locales';
import { isDesktopApp } from '../../services/desktopService';
import { APP_VERSION } from '../../services/updaterService';
import type { SettingsGroupDescriptor, SettingsUnifiedViewProps } from './SettingsTypes';

export function buildBackupGroups(
  props: SettingsUnifiedViewProps,
  i18n: ReturnType<typeof useI18n>
): SettingsGroupDescriptor[] {
  const {
    isDetailed,
    settings,
    updateSettings,
    onOpenAiAssistant,
    onToggleMcpBridge,
    onOpenWhatsNew,
    onOpenWikiArticle,
    hasUpdateAvailable,
    updateState,
    lastExportedAt,
    onExport,
    onImportClick,
    onExportComponentsCSV,
    onExportEventsCSV,
    onCheckForUpdates,
    onInstallUpdate,
  } = props;
  const { t, currentLocale } = i18n;

  const isUpdateReady = Boolean(hasUpdateAvailable || updateState.info?.available);

  const groups: SettingsGroupDescriptor[] = [
    {
      id: 'backup-json',
      title: t('settings_section_backup'),
      rows: [
        {
          id: 'backup-export-json',
          searchFields: [t('settings_backup_export_btn'), t('settings_backup_last_export_label'), t('header_backup_short')],
          content: (
            <>
              <div className="calm-setting-info">
                <span className="calm-setting-label">{t('settings_backup_export_btn')}</span>
                <span className="calm-setting-desc">
                  {lastExportedAt
                    ? `${t('settings_backup_last_export_label')}: ${new Date(lastExportedAt).toLocaleString(
                        getBcp47(currentLocale),
                        { dateStyle: 'short', timeStyle: 'short' }
                      )}`
                    : t('settings_backup_last_export_none')}
                </span>
              </div>
              <div className="calm-setting-control">
                <button type="button" onClick={onExport} className="calm-pill-btn-primary micro-press" id="btn-export-json">
                  <Download size={14} />
                  <span>{t('header_backup_short')}</span>
                </button>
              </div>
            </>
          ),
        },
        {
          id: 'backup-import-json',
          searchFields: [t('settings_backup_import_btn'), t('settings_backup_group_desc'), t('header_import_json')],
          content: (
            <>
              <div className="calm-setting-info">
                <span className="calm-setting-label">{t('settings_backup_import_btn')}</span>
                <span className="calm-setting-desc">{t('settings_backup_group_desc')}</span>
              </div>
              <div className="calm-setting-control">
                <button type="button" onClick={onImportClick} className="calm-pill-btn micro-press" id="btn-import-json">
                  <Upload size={14} />
                  <span>{t('header_import_json')}</span>
                </button>
              </div>
            </>
          ),
        },
        ...(isDetailed && onOpenWikiArticle
          ? [
              {
                id: 'backup-wiki-guide',
                searchFields: [t('settings_backup_wiki_btn'), t('settings_backup_wiki_title')],
                content: (
                  <>
                    <div className="calm-setting-info">
                      <span className="calm-setting-label">{t('settings_backup_wiki_btn')}</span>
                      <span className="calm-setting-desc">{t('settings_backup_wiki_title')}</span>
                    </div>
                    <div className="calm-setting-control">
                      <button
                        type="button"
                        onClick={() => onOpenWikiArticle('backup-restore-safeguards')}
                        className="calm-pill-btn micro-press"
                      >
                        <BookOpen size={14} color="var(--accent-primary)" />
                        <span>{t('settings_backup_wiki_btn')}</span>
                      </button>
                    </div>
                  </>
                ),
              },
            ]
          : []),
      ],
    },
  ];

  if (isDetailed) {
    groups.push({
      id: 'backup-csv',
      title: t('settings_backup_csv_title'),
      rows: [
        {
          id: 'csv-export-components',
          searchFields: [
            t('settings_backup_csv_title'),
            t('settings_backup_csv_comps_btn'),
            t('settings_backup_csv_desc'),
            'CSV',
          ],
          content: (
            <>
              <div className="calm-setting-info">
                <span className="calm-setting-label">{t('settings_backup_csv_comps_btn')}</span>
                <span className="calm-setting-desc">{t('settings_backup_csv_purpose_desc')}</span>
              </div>
              <div className="calm-setting-control">
                <button
                  type="button"
                  onClick={onExportComponentsCSV}
                  className="calm-pill-btn micro-press"
                  id="btn-export-components-csv"
                >
                  <FileSpreadsheet size={14} />
                  <span>{t('settings_backup_csv_comps_btn')}</span>
                </button>
              </div>
            </>
          ),
        },
        {
          id: 'csv-export-events',
          searchFields: [t('settings_backup_csv_events_btn'), t('settings_backup_csv_desc'), 'CSV'],
          content: (
            <>
              <div className="calm-setting-info">
                <span className="calm-setting-label">{t('settings_backup_csv_events_btn')}</span>
                <span className="calm-setting-desc">{t('settings_backup_csv_desc')}</span>
              </div>
              <div className="calm-setting-control">
                <button
                  type="button"
                  onClick={onExportEventsCSV}
                  className="calm-pill-btn micro-press"
                  id="btn-export-events-csv"
                >
                  <FileSpreadsheet size={14} />
                  <span>{t('settings_backup_csv_events_btn')}</span>
                </button>
              </div>
            </>
          ),
        },
      ],
    });
  }

  if (onOpenAiAssistant) {
    groups.push({
      id: 'backup-ai',
      title: t('settings_section_ai'),
      rows: [
        {
          id: 'ai-hub-open',
          searchFields: [t('ai_settings_title'), t('ai_settings_desc'), t('ai_settings_open_btn')],
          content: (
            <>
              <div className="calm-setting-info">
                <span className="calm-setting-label">{t('ai_settings_title')}</span>
                <span className="calm-setting-desc">{t('ai_settings_desc')}</span>
              </div>
              <div className="calm-setting-control">
                <button
                  type="button"
                  onClick={() => onOpenAiAssistant('ask')}
                  className="calm-pill-btn micro-press"
                  id="btn-settings-open-ai-hub"
                >
                  <Sparkles size={14} color="var(--accent-primary)" />
                  <span>{t('ai_settings_open_btn')}</span>
                </button>
              </div>
            </>
          ),
        },
        {
          id: 'ai-mcp-bridge',
          searchFields: [t('ai_settings_mcp_title'), t('ai_settings_mcp_desc'), t('ai_settings_mcp_open_btn'), 'MCP'],
          content: (
            <>
              <div className="calm-setting-info">
                <span className="calm-setting-label">{t('ai_settings_mcp_title')}</span>
                <span className="calm-setting-desc">{t('ai_settings_mcp_desc')}</span>
              </div>
              <div className="calm-setting-control">
                <button
                  type="button"
                  role="switch"
                  aria-checked={settings.mcpBridgeEnabled !== false}
                  aria-label={t('ai_settings_mcp_title')}
                  className="settings-switch-btn"
                  onClick={async () => {
                    const next = settings.mcpBridgeEnabled === false;
                    if (onToggleMcpBridge) {
                      await onToggleMcpBridge(next);
                    } else {
                      await updateSettings({ mcpBridgeEnabled: next });
                    }
                  }}
                  id="switch-settings-overview-mcp"
                >
                  <span className="settings-switch-track" aria-hidden="true">
                    <span className="settings-switch-thumb" />
                  </span>
                  <span>{settings.mcpBridgeEnabled !== false ? 'ON' : 'OFF'}</span>
                </button>
                <button
                  type="button"
                  onClick={() => onOpenAiAssistant('mcp')}
                  className="calm-pill-btn micro-press"
                  id="btn-settings-open-mcp-overview"
                >
                  <span>{t('ai_settings_mcp_open_btn')}</span>
                </button>
              </div>
            </>
          ),
        },
      ],
    });
  }

  groups.push({
    id: 'backup-updates',
    title: t('settings_section_updates'),
    highlight: isUpdateReady,
    headerExtra: isUpdateReady ? (
      <span className="settings-update-badge" title={t('settings_updater_ready_tooltip')}>
        <span className="sidebar-update-dot" style={{ width: '6px', height: '6px', margin: 0 }} />
        <span>{t('settings_updater_ready_badge')}</span>
      </span>
    ) : undefined,
    rows: [
      {
        id: 'software-updates-main',
        searchFields: [
          t('settings_updater_title'),
          t('settings_updater_desc'),
          t('settings_updater_check_btn'),
          t('header_whats_new'),
          APP_VERSION,
        ],
        content: (
          <>
            <div className="calm-setting-info">
              <span className="calm-setting-label">
                {t('settings_updater_title')} • <span className="font-mono">v{APP_VERSION}</span>
              </span>
              {updateState.error ? (
                <span className="calm-setting-desc" style={{ color: 'var(--accent-ruby)' }}>
                  {updateState.error}
                </span>
              ) : updateState.info?.available && updateState.info.newVersion ? (
                <span className="calm-setting-desc" style={{ color: 'var(--accent-emerald)' }}>
                  {t('settings_updater_new_version_available', { version: String(updateState.info.newVersion) })}
                </span>
              ) : !isDesktopApp() || updateState.info?.environment === 'web' ? (
                <span className="calm-setting-desc">{t('settings_updater_web_hint')}</span>
              ) : updateState.info?.checked ? (
                <span className="calm-setting-desc">{t('settings_updater_up_to_date')}</span>
              ) : (
                <span className="calm-setting-desc">{t('settings_updater_idle_hint')}</span>
              )}

              {updateState.downloading && (
                <div className="calm-updater-progress" style={{ marginTop: '8px', maxWidth: '320px' }}>
                  <div
                    style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      fontSize: '11.5px',
                      color: 'var(--text-muted)',
                      marginBottom: '4px',
                    }}
                  >
                    <span>{t('settings_updater_downloading')}</span>
                    <span className="font-mono">{updateState.percent}%</span>
                  </div>
                  <div className="calm-kpi-bar" style={{ height: '4px' }}>
                    <div
                      className="calm-kpi-bar-fill"
                      style={{ width: `${updateState.percent}%`, backgroundColor: 'var(--accent-primary)' }}
                    />
                  </div>
                </div>
              )}
            </div>
            <div className="calm-setting-control">
              {onOpenWhatsNew && (
                <button
                  type="button"
                  onClick={onOpenWhatsNew}
                  className="calm-pill-btn micro-press"
                  id="btn-settings-whatsnew"
                  title={t('settings_updater_changelog_tooltip')}
                >
                  <span>{t('header_whats_new')}</span>
                </button>
              )}
              {updateState.info?.available && updateState.info.newVersion ? (
                <button
                  type="button"
                  onClick={onInstallUpdate}
                  disabled={updateState.downloading}
                  className="calm-pill-btn-primary micro-press"
                  id="btn-install-update"
                >
                  <RefreshCw size={14} className={updateState.downloading ? 'spin' : ''} />
                  <span>
                    {updateState.downloading
                      ? `${updateState.percent}%`
                      : t('settings_updater_install_btn', { version: String(updateState.info.newVersion) })}
                  </span>
                </button>
              ) : (
                <button
                  type="button"
                  onClick={onCheckForUpdates}
                  disabled={updateState.checking || updateState.downloading}
                  className="calm-pill-btn micro-press"
                  id="btn-check-updates"
                >
                  <RefreshCw size={14} className={updateState.checking ? 'spin' : ''} />
                  <span>
                    {updateState.checking ? t('settings_updater_checking_btn') : t('settings_updater_check_btn')}
                  </span>
                </button>
              )}
            </div>
          </>
        ),
      },
      ...(isDetailed && updateState.info?.available && updateState.info.releaseNotes
        ? [
            {
              id: 'software-updates-notes',
              searchFields: [updateState.info.releaseNotes, t('settings_updater_changelog_btn')],
              content: (
                <div className="calm-setting-info">
                  <span className="calm-setting-label">{t('settings_updater_changelog_btn')}</span>
                  <span className="calm-setting-desc" style={{ whiteSpace: 'pre-line' }}>
                    {updateState.info.releaseNotes}
                  </span>
                </div>
              ),
            },
          ]
        : []),
      ...(isDetailed
        ? [
            {
              id: 'software-updates-channel',
              searchFields: [
                t('settings_updater_env_label'),
                t('settings_updater_channel_label'),
                'collabwithglab-rgb/pc-tracker',
              ],
              content: (
                <>
                  <div className="calm-setting-info">
                    <span className="calm-setting-label">{t('settings_updater_channel_label')}</span>
                    <span className="calm-setting-desc">
                      {t('settings_updater_env_label')}:{' '}
                      {isDesktopApp() ? t('settings_updater_env_desktop') : t('settings_updater_env_web')}
                    </span>
                  </div>
                  <div className="calm-setting-control">
                    <a
                      href="https://github.com/collabwithglab-rgb/pc-tracker/releases"
                      target="_blank"
                      rel="noopener noreferrer"
                      className="calm-pill-btn micro-press"
                      style={{ textDecoration: 'none' }}
                    >
                      <span>collabwithglab-rgb/pc-tracker</span>
                      <ExternalLink size={12} />
                    </a>
                  </div>
                </>
              ),
            },
          ]
        : []),
    ],
  });

  return groups;
}
