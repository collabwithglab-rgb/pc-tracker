import React from 'react';
import {
  Database,
  Download,
  Palette,
  RefreshCw,
  RotateCcw,
  Search,
  Sliders,
  SlidersHorizontal,
  Sparkles,
  Trash2,
  Upload,
} from 'lucide-react';
import {
  AppSettings,
  EnvironmentThemePreference,
  SettingsTab,
  SupportedCurrency,
  SupportedLocale,
  UIModePreference,
} from '../../types';
import { AppUpdateInfo, APP_VERSION } from '../../services/updaterService';
import { isDesktopApp } from '../../services/desktopService';
import { useI18n, getBcp47 } from '../../locales';
import { formatDate } from '../../utils';
import type { AiAssistantTab } from '../ai';
import { ACCENT_PALETTES, ENVIRONMENT_PRESETS } from './settingsPresets';

export interface SettingsUpdateState {
  checking: boolean;
  downloading: boolean;
  percent: number;
  info: AppUpdateInfo | null;
  error?: string | null;
}

interface SettingsOverviewViewProps {
  activeTab: SettingsTab;
  onTabChange: (tab: SettingsTab) => void;
  settings: AppSettings;
  updateSettings: (partial: Partial<AppSettings>) => Promise<void>;
  settingsSearch: string;
  onSettingsSearchChange: (val: string) => void;
  formRigName: string;
  onFormRigNameChange: (val: string) => void;
  formRigDescription: string;
  onFormRigDescriptionChange: (val: string) => void;
  formBuildYear: string;
  onFormBuildYearChange: (val: string) => void;
  currentYear: number;
  onSaveIdentity: (e: React.FormEvent) => Promise<void>;
  onSelectUIMode: (mode: UIModePreference) => Promise<void>;
  onSelectLanguage: (locale: SupportedLocale) => Promise<void>;
  onSelectCurrency: (currency: SupportedCurrency) => Promise<void>;
  onOpenQuickSetup?: () => void;
  onOpenAiAssistant?: (tab?: AiAssistantTab) => void;
  onToggleMcpBridge?: (enabled: boolean) => Promise<void>;
  onOpenWhatsNew?: () => void;
  hasUpdateAvailable: boolean;
  updateState: SettingsUpdateState;
  lastExportedAt: string | null;
  onExport: () => Promise<void>;
  onImportClick: () => void;
  onCheckForUpdates: () => Promise<void>;
  onInstallUpdate: () => Promise<void>;
  onRequestResetSettings: () => void;
  onRequestResetDb: () => void;
  counts: {
    components: number;
    events: number;
    upgrades: number;
    checkpoints: number;
  };
}

export const SettingsOverviewView: React.FC<SettingsOverviewViewProps> = ({
  activeTab,
  onTabChange,
  settings,
  updateSettings,
  settingsSearch,
  onSettingsSearchChange,
  formRigName,
  onFormRigNameChange,
  formRigDescription,
  onFormRigDescriptionChange,
  formBuildYear,
  onFormBuildYearChange,
  currentYear,
  onSaveIdentity,
  onSelectUIMode,
  onSelectLanguage,
  onSelectCurrency,
  onOpenQuickSetup,
  onOpenAiAssistant,
  onToggleMcpBridge,
  onOpenWhatsNew,
  hasUpdateAvailable,
  updateState,
  lastExportedAt,
  onExport,
  onImportClick,
  onCheckForUpdates,
  onInstallUpdate,
  onRequestResetSettings,
  onRequestResetDb,
  counts,
}) => {
  const { t, currentLocale, availableLocales, currentCurrency, availableCurrencies, formatCurrency } = useI18n();

  const normalizedSearch = settingsSearch.trim().toLowerCase();
  const matchesSearch = (...fields: string[]) => {
    if (!normalizedSearch) return true;
    return fields.some((f) => f.toLowerCase().includes(normalizedSearch));
  };

  return (
    <div className="calm-settings-shell animate-slide-up">
      <nav className="calm-settings-rail" role="tablist" aria-label={t('settings_tab_preferences')}>
        {(
          [
            { id: 'preferences' as SettingsTab, label: t('settings_section_general'), icon: Sliders },
            { id: 'appearance' as SettingsTab, label: t('settings_section_appearance'), icon: Palette },
            { id: 'backup' as SettingsTab, label: t('settings_section_backup'), icon: Download },
            { id: 'data' as SettingsTab, label: t('settings_section_data'), icon: Database },
          ]
        ).map((tab) => {
          const Icon = tab.icon;
          const isActive = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              role="tab"
              id={`tab-${tab.id}`}
              aria-selected={isActive}
              aria-controls={`panel-${tab.id}`}
              onClick={() => onTabChange(tab.id)}
              className={`calm-nav-item ${isActive ? 'active' : ''}`}
            >
              <Icon size={16} color={isActive ? 'var(--text-primary)' : 'var(--text-muted)'} />
              <span>{tab.label}</span>
              {tab.id === 'backup' && (hasUpdateAvailable || updateState.info?.available) && (
                <span className="sidebar-update-dot" style={{ marginLeft: 'auto' }} />
              )}
            </button>
          );
        })}
      </nav>

      <div>
        <div className="calm-settings-search">
          <Search
            size={15}
            color="var(--text-muted)"
            style={{ position: 'absolute', left: '14px', top: '50%', transform: 'translateY(-50%)', pointerEvents: 'none' }}
          />
          <input
            type="text"
            className="calm-settings-search-input"
            placeholder={t('settings_search_placeholder')}
            value={settingsSearch}
            onChange={(e) => onSettingsSearchChange(e.target.value)}
            aria-label={t('settings_search_placeholder')}
            id="input-settings-search"
          />
        </div>

        {/* TAB 1: GENERAL */}
        {activeTab === 'preferences' && (
          <section id="panel-preferences" role="tabpanel" aria-labelledby="tab-preferences">
            {(() => {
              const showMode = matchesSearch(t('ui_mode_label'), t('ui_mode_desc'), t('ui_mode_overview'), t('ui_mode_detailed'));
              const showLang = matchesSearch(t('settings_language_title'), t('settings_language_desc'), currentLocale);
              const showCurr = matchesSearch(t('settings_currency_title'), t('settings_currency_desc'), currentCurrency);
              const showDate = matchesSearch(t('settings_date_format_label'), 'DD/MM/YYYY', 'YYYY-MM-DD');
              const showIdentity = matchesSearch(t('settings_identity_title'), t('settings_identity_desc'), formRigName);
              const hasCoreRows = showMode || showLang || showCurr || showDate;

              if (!hasCoreRows && !showIdentity) {
                return (
                  <div className="calm-card" style={{ textAlign: 'center', color: 'var(--text-muted)', fontSize: '13px' }}>
                    {t('settings_no_search_results')}
                  </div>
                );
              }

              return (
                <>
                  {hasCoreRows && (
                    <>
                      <h2 className="calm-settings-group-title">{t('settings_section_general')}</h2>
                      <div className="calm-settings-card">
                        {showMode && (
                          <div className="calm-setting-row">
                            <div className="calm-setting-info">
                              <span className="calm-setting-label">{t('ui_mode_label')}</span>
                              <span className="calm-setting-desc">{t('ui_mode_desc')}</span>
                            </div>
                            <div className="calm-setting-control">
                              <div className="mode-segmented-control" role="radiogroup" aria-label={t('ui_mode_label')}>
                                <button
                                  type="button"
                                  role="radio"
                                  aria-checked={settings.uiMode !== 'detailed'}
                                  className={`mode-segment-btn micro-press ${settings.uiMode !== 'detailed' ? 'active' : ''}`}
                                  onClick={() => onSelectUIMode('overview')}
                                  id="btn-settings-mode-overview"
                                >
                                  {t('ui_mode_overview')}
                                </button>
                                <button
                                  type="button"
                                  role="radio"
                                  aria-checked={settings.uiMode === 'detailed'}
                                  className={`mode-segment-btn micro-press ${settings.uiMode === 'detailed' ? 'active' : ''}`}
                                  onClick={() => onSelectUIMode('detailed')}
                                  id="btn-settings-mode-detailed"
                                >
                                  {t('ui_mode_detailed')}
                                </button>
                              </div>
                            </div>
                          </div>
                        )}

                        {showLang && (
                          <div className="calm-setting-row">
                            <div className="calm-setting-info">
                              <span className="calm-setting-label">{t('settings_language_title')}</span>
                              <span className="calm-setting-desc">{t('settings_language_desc')}</span>
                            </div>
                            <div className="calm-setting-control">
                              <select
                                className="calm-select"
                                value={currentLocale}
                                onChange={(e) => onSelectLanguage(e.target.value as SupportedLocale)}
                                aria-label={t('settings_language_title')}
                                id="select-settings-language"
                              >
                                {availableLocales.map((loc) => (
                                  <option key={loc.code} value={loc.code}>
                                    {loc.nativeName}
                                  </option>
                                ))}
                              </select>
                            </div>
                          </div>
                        )}

                        {showCurr && (
                          <div className="calm-setting-row">
                            <div className="calm-setting-info">
                              <span className="calm-setting-label">{t('settings_currency_title')}</span>
                              <span className="calm-setting-desc">
                                {t('settings_currency_preview_label')} {formatCurrency(1299.99)}
                              </span>
                            </div>
                            <div className="calm-setting-control">
                              <select
                                className="calm-select"
                                value={currentCurrency}
                                onChange={(e) => onSelectCurrency(e.target.value as SupportedCurrency)}
                                aria-label={t('settings_currency_title')}
                                id="select-settings-currency"
                              >
                                {availableCurrencies.map((curr) => (
                                  <option key={curr.code} value={curr.code}>
                                    {curr.code} ({curr.symbol}) — {curr.nativeName}
                                  </option>
                                ))}
                              </select>
                            </div>
                          </div>
                        )}

                        {showDate && (
                          <div className="calm-setting-row">
                            <div className="calm-setting-info">
                              <span className="calm-setting-label">{t('settings_date_format_label')}</span>
                              <span className="calm-setting-desc">
                                {t('settings_date_format_example', { example: formatDate('2026-09-14', settings.dateFormat) })}
                              </span>
                            </div>
                            <div className="calm-setting-control">
                              <div className="mode-segmented-control" role="radiogroup" aria-label={t('settings_date_format_label')}>
                                <button
                                  type="button"
                                  role="radio"
                                  aria-checked={settings.dateFormat === 'DD/MM/YYYY'}
                                  className={`mode-segment-btn micro-press ${settings.dateFormat === 'DD/MM/YYYY' ? 'active' : ''}`}
                                  onClick={() => updateSettings({ dateFormat: 'DD/MM/YYYY' })}
                                >
                                  DD/MM/YYYY
                                </button>
                                <button
                                  type="button"
                                  role="radio"
                                  aria-checked={settings.dateFormat === 'YYYY-MM-DD'}
                                  className={`mode-segment-btn micro-press ${settings.dateFormat === 'YYYY-MM-DD' ? 'active' : ''}`}
                                  onClick={() => updateSettings({ dateFormat: 'YYYY-MM-DD' })}
                                >
                                  YYYY-MM-DD
                                </button>
                              </div>
                            </div>
                          </div>
                        )}
                      </div>
                    </>
                  )}

                  {showIdentity && (
                    <>
                      <h2 className="calm-settings-group-title">{t('settings_identity_title')}</h2>
                      <form onSubmit={onSaveIdentity} className="calm-settings-card">
                        <div className="calm-setting-row">
                          <div className="calm-setting-info">
                            <label htmlFor="overview-rig-name" className="calm-setting-label">
                              {t('settings_identity_name_label')}
                            </label>
                            <span className="calm-setting-desc">{t('settings_identity_desc')}</span>
                          </div>
                          <div className="calm-setting-control calm-setting-control-wide">
                            <input
                              id="overview-rig-name"
                              type="text"
                              className="form-input"
                              value={formRigName}
                              onChange={(e) => onFormRigNameChange(e.target.value)}
                              placeholder={t('settings_identity_name_placeholder')}
                              style={{ borderRadius: 'var(--radius-full)', height: '36px' }}
                            />
                          </div>
                        </div>

                        <div className="calm-setting-row">
                          <div className="calm-setting-info">
                            <label htmlFor="overview-rig-desc" className="calm-setting-label">
                              {t('settings_identity_desc_label')}
                            </label>
                          </div>
                          <div className="calm-setting-control calm-setting-control-wide">
                            <input
                              id="overview-rig-desc"
                              type="text"
                              className="form-input"
                              value={formRigDescription}
                              onChange={(e) => onFormRigDescriptionChange(e.target.value)}
                              placeholder={t('settings_identity_desc_placeholder')}
                              style={{ borderRadius: 'var(--radius-full)', height: '36px' }}
                            />
                          </div>
                        </div>

                        <div className="calm-setting-row">
                          <div className="calm-setting-info">
                            <label htmlFor="overview-rig-year" className="calm-setting-label">
                              {t('settings_identity_year_label')}
                            </label>
                          </div>
                          <div className="calm-setting-control">
                            <input
                              id="overview-rig-year"
                              type="number"
                              min={1990}
                              max={currentYear}
                              className="form-input font-mono"
                              value={formBuildYear}
                              onChange={(e) => onFormBuildYearChange(e.target.value)}
                              placeholder="2024"
                              style={{ width: '110px', borderRadius: 'var(--radius-full)', height: '36px' }}
                            />
                            <button type="submit" className="calm-pill-btn-primary micro-press">
                              {t('settings_identity_save_btn')}
                            </button>
                          </div>
                        </div>

                        {onOpenQuickSetup && (
                          <div className="calm-setting-row">
                            <div className="calm-setting-info">
                              <span className="calm-setting-label">{t('settings_identity_detect_btn')}</span>
                              <span className="calm-setting-desc">{t('settings_identity_detect_tooltip')}</span>
                            </div>
                            <div className="calm-setting-control">
                              <button type="button" onClick={onOpenQuickSetup} className="calm-pill-btn micro-press">
                                <Sparkles size={14} color="var(--accent-primary)" />
                                <span>{t('header_quick_setup')}</span>
                              </button>
                            </div>
                          </div>
                        )}
                      </form>
                    </>
                  )}

                  <div className="calm-inline-notice">
                    <span style={{ display: 'inline-flex', alignItems: 'center', gap: '8px' }}>
                      <SlidersHorizontal size={14} color="var(--text-muted)" />
                      <span>{t('settings_overview_advanced_notice')}</span>
                    </span>
                    <button
                      type="button"
                      className="calm-pill-btn micro-press"
                      style={{ padding: '5px 12px', fontSize: '12px' }}
                      onClick={() => onSelectUIMode('detailed')}
                    >
                      {t('ui_mode_switch_to_detailed')}
                    </button>
                  </div>
                </>
              );
            })()}
          </section>
        )}

        {/* TAB 2: APPEARANCE */}
        {activeTab === 'appearance' && (
          <section id="panel-appearance" role="tabpanel" aria-labelledby="tab-appearance">
            <h2 className="calm-settings-group-title">{t('settings_section_appearance')}</h2>
            <div className="calm-settings-card">
              {matchesSearch(t('settings_appearance_accent_title'), t('settings_appearance_accent_desc')) && (
                <div className="calm-setting-row">
                  <div className="calm-setting-info">
                    <span className="calm-setting-label">{t('settings_appearance_accent_title')}</span>
                    <span className="calm-setting-desc">{t('settings_appearance_accent_desc')}</span>
                  </div>
                  <div className="calm-setting-control" role="radiogroup" aria-label={t('settings_appearance_accent_title')}>
                    {ACCENT_PALETTES.map((palette) => {
                      const isSelected = settings.accentColor === palette.id;
                      return (
                        <button
                          key={palette.id}
                          type="button"
                          role="radio"
                          aria-checked={isSelected}
                          aria-label={palette.name}
                          title={palette.name}
                          onClick={() => updateSettings({ accentColor: palette.id })}
                          className="micro-press"
                          style={{
                            width: '26px',
                            height: '26px',
                            borderRadius: '50%',
                            backgroundColor: palette.color,
                            border: isSelected ? '2px solid var(--text-primary)' : '2px solid transparent',
                            outline: isSelected ? '2px solid var(--border-default)' : 'none',
                            cursor: 'pointer',
                            padding: 0,
                          }}
                        />
                      );
                    })}
                  </div>
                </div>
              )}

              {matchesSearch(t('settings_appearance_theme_title'), t('settings_appearance_theme_desc')) && (
                <div className="calm-setting-row">
                  <div className="calm-setting-info">
                    <span className="calm-setting-label">{t('settings_appearance_theme_title')}</span>
                    <span className="calm-setting-desc">{t('settings_appearance_theme_desc')}</span>
                  </div>
                  <div className="calm-setting-control">
                    <select
                      className="calm-select"
                      value={settings.environmentTheme}
                      onChange={(e) => updateSettings({ environmentTheme: e.target.value as EnvironmentThemePreference })}
                      aria-label={t('settings_appearance_theme_title')}
                    >
                      {ENVIRONMENT_PRESETS.map((env) => (
                        <option key={env.id} value={env.id}>
                          {env.name}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>
              )}

              {matchesSearch(t('settings_density_label'), t('settings_density_comfortable_title'), t('settings_density_compact_title')) && (
                <div className="calm-setting-row">
                  <div className="calm-setting-info">
                    <span className="calm-setting-label">{t('settings_density_label')}</span>
                    <span className="calm-setting-desc">{t('settings_density_comfortable_desc')}</span>
                  </div>
                  <div className="calm-setting-control">
                    <div className="mode-segmented-control" role="radiogroup" aria-label={t('settings_density_label')}>
                      <button
                        type="button"
                        role="radio"
                        aria-checked={settings.uiDensity === 'comfortable'}
                        className={`mode-segment-btn micro-press ${settings.uiDensity === 'comfortable' ? 'active' : ''}`}
                        onClick={() => updateSettings({ uiDensity: 'comfortable' })}
                      >
                        {t('settings_density_comfortable_title')}
                      </button>
                      <button
                        type="button"
                        role="radio"
                        aria-checked={settings.uiDensity === 'compact'}
                        className={`mode-segment-btn micro-press ${settings.uiDensity === 'compact' ? 'active' : ''}`}
                        onClick={() => updateSettings({ uiDensity: 'compact' })}
                      >
                        {t('settings_density_compact_title')}
                      </button>
                    </div>
                  </div>
                </div>
              )}

              {matchesSearch(t('settings_motion_label'), t('settings_motion_system_title')) && (
                <div className="calm-setting-row">
                  <div className="calm-setting-info">
                    <span className="calm-setting-label">{t('settings_motion_label')}</span>
                    <span className="calm-setting-desc">{t('settings_motion_system_desc')}</span>
                  </div>
                  <div className="calm-setting-control">
                    <div className="mode-segmented-control" role="radiogroup" aria-label={t('settings_motion_label')}>
                      <button
                        type="button"
                        role="radio"
                        aria-checked={settings.reducedMotion === 'system'}
                        className={`mode-segment-btn micro-press ${settings.reducedMotion === 'system' ? 'active' : ''}`}
                        onClick={() => updateSettings({ reducedMotion: 'system' })}
                      >
                        {t('settings_motion_system_title')}
                      </button>
                      <button
                        type="button"
                        role="radio"
                        aria-checked={settings.reducedMotion === 'always'}
                        className={`mode-segment-btn micro-press ${settings.reducedMotion === 'always' ? 'active' : ''}`}
                        onClick={() => updateSettings({ reducedMotion: 'always' })}
                      >
                        {t('settings_motion_always_title')}
                      </button>
                      <button
                        type="button"
                        role="radio"
                        aria-checked={settings.reducedMotion === 'never'}
                        className={`mode-segment-btn micro-press ${settings.reducedMotion === 'never' ? 'active' : ''}`}
                        onClick={() => updateSettings({ reducedMotion: 'never' })}
                      >
                        {t('settings_motion_never_title')}
                      </button>
                    </div>
                  </div>
                </div>
              )}
            </div>
          </section>
        )}

        {/* TAB 3: BACKUP */}
        {activeTab === 'backup' && (
          <section id="panel-backup" role="tabpanel" aria-labelledby="tab-backup">
            <h2 className="calm-settings-group-title">{t('settings_section_backup')}</h2>
            <div className="calm-settings-card">
              <div className="calm-setting-row">
                <div className="calm-setting-info">
                  <span className="calm-setting-label">{t('settings_backup_export_btn')}</span>
                  <span className="calm-setting-desc">
                    {lastExportedAt
                      ? `${t('settings_backup_last_export_label')}: ${new Date(lastExportedAt).toLocaleString(getBcp47(currentLocale), { dateStyle: 'short', timeStyle: 'short' })}`
                      : t('settings_backup_last_export_none')}
                  </span>
                </div>
                <div className="calm-setting-control">
                  <button type="button" onClick={onExport} className="calm-pill-btn-primary micro-press" id="btn-export-json">
                    <Download size={14} />
                    <span>{t('header_backup_short')}</span>
                  </button>
                </div>
              </div>

              <div className="calm-setting-row">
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
              </div>

              {onOpenAiAssistant && (
                <>
                  <div className="calm-setting-row">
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
                  </div>

                  <div className="calm-setting-row">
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
                  </div>
                </>
              )}

              <div className="calm-setting-row">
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
                    <span className="calm-setting-desc">
                      {t('settings_updater_web_hint')}
                    </span>
                  ) : updateState.info?.checked ? (
                    <span className="calm-setting-desc">
                      {t('settings_updater_up_to_date')}
                    </span>
                  ) : (
                    <span className="calm-setting-desc">
                      {t('settings_updater_idle_hint')}
                    </span>
                  )}

                  {updateState.downloading && (
                    <div className="calm-updater-progress" style={{ marginTop: '8px', maxWidth: '320px' }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '11.5px', color: 'var(--text-muted)', marginBottom: '4px' }}>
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
                    <button type="button" onClick={onOpenWhatsNew} className="calm-pill-btn micro-press">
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
                      <span>{updateState.checking ? t('settings_updater_checking_btn') : t('settings_updater_check_btn')}</span>
                    </button>
                  )}
                </div>
              </div>
            </div>
          </section>
        )}

        {/* TAB 4: DATA */}
        {activeTab === 'data' && (
          <section id="panel-data" role="tabpanel" aria-labelledby="tab-data">
            <h2 className="calm-settings-group-title">{t('settings_section_data')}</h2>
            <div className="calm-settings-card">
              <div className="calm-setting-row">
                <div className="calm-setting-info">
                  <span className="calm-setting-label">{t('settings_data_group_title')}</span>
                  <span className="calm-setting-desc font-mono">
                    {counts.components} {t('settings_data_stat_components')} • {counts.events} {t('settings_data_stat_events')} • {counts.upgrades} {t('settings_data_stat_upgrades')} • {counts.checkpoints} {t('settings_data_stat_checkpoints')}
                  </span>
                </div>
                <span className="calm-status-pill">
                  <span className="calm-status-dot" />
                  <span>IndexedDB</span>
                </span>
              </div>

              <div className="calm-setting-row">
                <div className="calm-setting-info">
                  <span className="calm-setting-label">{t('settings_data_reset_settings_title')}</span>
                  <span className="calm-setting-desc">{t('settings_data_reset_settings_desc')}</span>
                </div>
                <div className="calm-setting-control">
                  <button
                    type="button"
                    onClick={onRequestResetSettings}
                    className="calm-pill-btn micro-press"
                  >
                    <RotateCcw size={14} />
                    <span>{t('settings_data_reset_settings_btn')}</span>
                  </button>
                </div>
              </div>

              <div className="calm-setting-row">
                <div className="calm-setting-info">
                  <span className="calm-setting-label" style={{ color: 'var(--accent-ruby)' }}>
                    {t('settings_data_danger_title')}
                  </span>
                  <span className="calm-setting-desc">{t('settings_data_danger_desc')}</span>
                </div>
                <div className="calm-setting-control">
                  <button
                    type="button"
                    onClick={onRequestResetDb}
                    className="calm-pill-btn micro-press"
                    style={{ color: 'var(--accent-ruby)', borderColor: 'var(--accent-ruby-border)' }}
                  >
                    <Trash2 size={14} />
                    <span>{t('settings_data_danger_btn')}</span>
                  </button>
                </div>
              </div>
            </div>
          </section>
        )}
      </div>
    </div>
  );
};
