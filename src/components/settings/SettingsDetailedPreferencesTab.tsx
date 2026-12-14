import React from 'react';
import {
  CheckCircle2,
  Coins,
  Cpu,
  Globe,
  Info,
  Layers,
  RotateCcw,
  Sliders,
  Sparkles,
  Wrench,
} from 'lucide-react';
import {
  AppSettings,
  MaintenanceSchedulerSettings,
  SchedulerLeadTimeDays,
  SchedulerNotificationMode,
  SupportedCurrency,
  SupportedLocale,
  UIModePreference,
} from '../../types';
import {
  useI18n,
  TranslationKey,
  detectSystemLocale,
  getCurrencyDefinition,
} from '../../locales';
import { formatDate } from '../../utils';

interface SettingsDetailedPreferencesTabProps {
  settings: AppSettings;
  updateSettings: (partial: Partial<AppSettings>) => Promise<void>;
  schedulerSettings: MaintenanceSchedulerSettings;
  installedCount: number;
  formRigName: string;
  onFormRigNameChange: (val: string) => void;
  formRigDescription: string;
  onFormRigDescriptionChange: (val: string) => void;
  formBuildYear: string;
  onFormBuildYearChange: (val: string) => void;
  currentYear: number;
  parsedYear: number;
  validYear: boolean;
  rigAgeYears: number | null;
  onSaveIdentity: (e: React.FormEvent) => Promise<void>;
  onSelectUIMode: (mode: UIModePreference) => Promise<void>;
  onSelectLanguage: (locale: SupportedLocale) => Promise<void>;
  onSelectCurrency: (currency: SupportedCurrency) => Promise<void>;
  onToggleScheduler: () => Promise<void>;
  onUpdateSchedulerMode: (mode: SchedulerNotificationMode) => Promise<void>;
  onUpdateLeadTime: (days: SchedulerLeadTimeDays) => Promise<void>;
  onResetSchedulerDefaults: () => Promise<void>;
  onOpenQuickSetup?: () => void;
}

export const SettingsDetailedPreferencesTab: React.FC<SettingsDetailedPreferencesTabProps> = ({
  settings,
  updateSettings,
  schedulerSettings,
  installedCount,
  formRigName,
  onFormRigNameChange,
  formRigDescription,
  onFormRigDescriptionChange,
  formBuildYear,
  onFormBuildYearChange,
  currentYear,
  parsedYear,
  validYear,
  rigAgeYears,
  onSaveIdentity,
  onSelectUIMode,
  onSelectLanguage,
  onSelectCurrency,
  onToggleScheduler,
  onUpdateSchedulerMode,
  onUpdateLeadTime,
  onResetSchedulerDefaults,
  onOpenQuickSetup,
}) => {
  const {
    t,
    currentLocale,
    availableLocales,
    currentCurrency,
    currentCurrencySymbol,
    availableCurrencies,
    formatCurrency,
  } = useI18n();

  return (
    <section id="panel-preferences" role="tabpanel" aria-labelledby="tab-preferences" className="settings-section">
      {/* Group 0: UI Mode (Overview / Detailed) */}
      <div className="strata-settings-card" style={{ marginBottom: '4px' }}>
        <div className="strata-setting-row">
          <div className="strata-setting-info">
            <span className="strata-setting-label">{t('ui_mode_label')}</span>
            <span className="strata-setting-desc">{t('ui_mode_desc')}</span>
          </div>
          <div className="strata-setting-control">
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
      </div>

      {/* Group 1: Setup & PC Identity */}
      <div className="settings-group">
        <div className="settings-group-header">
          <h2 className="settings-group-title">
            <Cpu size={18} color="var(--accent-primary)" />
            <span>{t('settings_identity_title')}</span>
          </h2>
          <p className="settings-group-desc">{t('settings_identity_desc')}</p>
        </div>

        <div className="settings-identity-chip">
          <div style={{ display: 'flex', alignItems: 'center', gap: '12px', minWidth: 0 }}>
            <div
              style={{
                width: '36px',
                height: '36px',
                borderRadius: 'var(--radius-md)',
                backgroundColor: 'var(--accent-primary-subtle)',
                border: '1px solid var(--accent-primary-border)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                flexShrink: 0,
              }}
            >
              <Cpu size={20} color="var(--accent-primary)" />
            </div>
            <div style={{ minWidth: 0 }}>
              <span style={{ fontSize: '14px', fontWeight: 600, color: 'var(--text-primary)', display: 'block' }}>
                {formRigName.trim() || t('settings_identity_default_name')}
              </span>
              <span style={{ fontSize: '12px', color: 'var(--text-secondary)', display: 'block', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                {formRigDescription.trim() || t('settings_identity_no_desc')}
              </span>
            </div>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexShrink: 0 }}>
            <span className="badge badge-in-use" style={{ fontSize: '11px' }}>
              {t('settings_identity_in_use_count', { count: installedCount })}
            </span>
            {validYear && (
              <span
                style={{
                  fontSize: '11px',
                  color: 'var(--accent-primary)',
                  backgroundColor: 'var(--bg-surface)',
                  padding: '3px 8px',
                  borderRadius: 'var(--radius-xs)',
                  border: '1px solid var(--border-subtle)',
                  fontFamily: 'var(--font-mono)',
                }}
              >
                {t('settings_identity_build_year_badge', {
                  year: parsedYear,
                  age: rigAgeYears !== null ? (rigAgeYears === 0 ? t('settings_identity_age_under_year') : t('settings_identity_age_years', { years: rigAgeYears })) : '',
                })}
              </span>
            )}
          </div>
        </div>

        <form onSubmit={onSaveIdentity} style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))', gap: '16px' }}>
            <div>
              <label className="form-label" htmlFor="rigName">
                {t('settings_identity_name_label')}
              </label>
              <input
                id="rigName"
                type="text"
                maxLength={60}
                className="form-input"
                placeholder={t('settings_identity_name_placeholder')}
                value={formRigName}
                onChange={(e) => onFormRigNameChange(e.target.value)}
              />
              <span style={{ fontSize: '11.5px', color: 'var(--text-muted)', marginTop: '4px', display: 'block' }}>
                {t('settings_identity_name_hint')}
              </span>
            </div>

            <div>
              <label className="form-label" htmlFor="buildYear">
                {t('settings_identity_year_label')}
              </label>
              <input
                id="buildYear"
                type="number"
                min={1990}
                max={currentYear}
                className="form-input"
                placeholder={t('settings_build_year_placeholder', { year: currentYear - 1 })}
                value={formBuildYear}
                onChange={(e) => onFormBuildYearChange(e.target.value)}
              />
              <span style={{ fontSize: '11.5px', color: 'var(--text-muted)', marginTop: '4px', display: 'block' }}>
                {t('settings_identity_year_hint')}
              </span>
            </div>
          </div>

          <div>
            <label className="form-label" htmlFor="rigDescription">
              {t('settings_identity_desc_label')}
            </label>
            <input
              id="rigDescription"
              type="text"
              maxLength={100}
              className="form-input"
              placeholder={t('settings_identity_desc_placeholder')}
              value={formRigDescription}
              onChange={(e) => onFormRigDescriptionChange(e.target.value)}
            />
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginTop: '4px' }}>
            <button type="submit" className="btn btn-primary" style={{ padding: '8px 18px' }}>
              <CheckCircle2 size={15} />
              <span>{t('settings_identity_save_btn')}</span>
            </button>

            {onOpenQuickSetup && (
              <button
                type="button"
                onClick={onOpenQuickSetup}
                className="btn btn-secondary"
                style={{ padding: '8px 16px', display: 'inline-flex', alignItems: 'center', gap: '6px' }}
                title={t('settings_identity_detect_tooltip')}
              >
                <Sparkles size={14} color="var(--accent-primary)" />
                <span>{t('settings_identity_detect_btn')}</span>
              </button>
            )}
          </div>
        </form>
      </div>

      {/* Group: Interface Language */}
      <div className="settings-group" id="settings-group-language">
        <div className="settings-group-header">
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '12px', flexWrap: 'wrap' }}>
            <h2 className="settings-group-title">
              <Globe size={18} color="var(--accent-primary)" />
              <span>{t('settings_language_title')}</span>
            </h2>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
              <span
                style={{
                  fontSize: '11.5px',
                  color: 'var(--text-muted)',
                  backgroundColor: 'var(--bg-surface-elevated)',
                  padding: '3px 8px',
                  borderRadius: 'var(--radius-xs)',
                  border: '1px solid var(--border-subtle)',
                  fontFamily: 'var(--font-mono)',
                }}
              >
                {t('settings_language_detected', { lang: detectSystemLocale().toUpperCase() })}
              </span>
            </div>
          </div>
          <p className="settings-group-desc">{t('settings_language_desc')}</p>
        </div>

        <div className="settings-option-grid" role="radiogroup" aria-label={t('settings_language_title')}>
          {availableLocales
            .map((locale) => ({
              code: locale.code,
              name: locale.nativeName,
              flag: locale.flag,
              desc: t(`settings_language_${locale.code}_desc` as TranslationKey),
              bcp47: locale.bcp47,
            }))
            .map((lang) => {
              const isActive = (settings.language || currentLocale) === lang.code;
              return (
                <button
                  key={lang.code}
                  type="button"
                  role="radio"
                  aria-checked={isActive}
                  onClick={() => onSelectLanguage(lang.code)}
                  className={`settings-option-btn ${isActive ? 'is-active' : ''}`}
                  id={`btn-lang-${lang.code}`}
                >
                  <div className="settings-option-top">
                    <span className="settings-option-title" style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                      <span style={{ fontSize: '18px', lineHeight: 1 }}>{lang.flag}</span>
                      <span>{lang.name}</span>
                    </span>
                    {isActive && <span className="settings-option-badge">{t('settings_language_active')}</span>}
                  </div>
                  <p className="settings-option-desc">{lang.desc}</p>
                  <div
                    style={{
                      marginTop: '8px',
                      fontSize: '11px',
                      fontFamily: 'var(--font-mono)',
                      color: isActive ? 'var(--accent-primary)' : 'var(--text-muted)',
                    }}
                  >
                    {lang.bcp47}
                  </div>
                </button>
              );
            })}
        </div>
      </div>

      {/* Group: Currency */}
      <div className="settings-group" id="settings-group-currency">
        <div className="settings-group-header">
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '12px', flexWrap: 'wrap' }}>
            <h2 className="settings-group-title">
              <Coins size={18} color="var(--accent-primary)" />
              <span>{t('settings_currency_title')}</span>
            </h2>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
              <span
                style={{
                  fontSize: '11.5px',
                  color: 'var(--accent-primary)',
                  backgroundColor: 'var(--bg-surface-elevated)',
                  padding: '3px 8px',
                  borderRadius: 'var(--radius-xs)',
                  border: '1px solid var(--border-subtle)',
                  fontFamily: 'var(--font-mono)',
                  fontWeight: 600,
                }}
              >
                {currentCurrency} ({currentCurrencySymbol})
              </span>
            </div>
          </div>
          <p className="settings-group-desc">{t('settings_currency_desc')}</p>
        </div>

        <div className="settings-option-grid" role="radiogroup" aria-label={t('settings_currency_title')}>
          {availableCurrencies.map((curr) => {
            const isActive = (settings.currency || currentCurrency) === curr.code;
            return (
              <button
                key={curr.code}
                type="button"
                role="radio"
                aria-checked={isActive}
                onClick={() => onSelectCurrency(curr.code)}
                className={`settings-option-btn ${isActive ? 'is-active' : ''}`}
                id={`btn-curr-${curr.code}`}
              >
                <div className="settings-option-top">
                  <span className="settings-option-title" style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                    <span style={{ fontSize: '18px', lineHeight: 1 }}>{curr.flag}</span>
                    <span>
                      {curr.code} ({curr.symbol})
                    </span>
                  </span>
                  {isActive && <span className="settings-option-badge">{t('settings_language_active')}</span>}
                </div>
                <p className="settings-option-desc">{curr.nativeName}</p>
                <div
                  style={{
                    marginTop: '8px',
                    fontSize: '11px',
                    fontFamily: 'var(--font-mono)',
                    color: isActive ? 'var(--accent-primary)' : 'var(--text-muted)',
                  }}
                >
                  {t('settings_currency_decimals_label')}: {curr.fractionDigits}
                </div>
              </button>
            );
          })}
        </div>

        <div
          style={{
            marginTop: '16px',
            padding: '12px 16px',
            backgroundColor: 'var(--bg-surface-elevated)',
            borderRadius: 'var(--radius-md)',
            border: '1px solid var(--border-subtle)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            flexWrap: 'wrap',
            gap: '12px',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <span style={{ fontSize: '12.5px', color: 'var(--text-muted)' }}>
              {t('settings_currency_preview_label')}:
            </span>
            <span
              className="font-mono"
              style={{
                fontSize: '14px',
                fontWeight: 600,
                color: 'var(--accent-emerald)',
                backgroundColor: 'var(--bg-canvas)',
                padding: '4px 10px',
                borderRadius: 'var(--radius-xs)',
                border: '1px solid var(--border-subtle)',
              }}
            >
              {formatCurrency(1249.99)}
            </span>
          </div>
          <span style={{ fontSize: '11.5px', color: 'var(--text-muted)', fontFamily: 'var(--font-mono)' }}>
            {currentCurrency} • {getCurrencyDefinition(currentCurrency).symbol}
          </span>
        </div>
      </div>

      {/* Group 2: UI Behavior */}
      <div className="settings-group">
        <div className="settings-group-header">
          <h2 className="settings-group-title">
            <Sliders size={18} color="var(--accent-primary)" />
            <span>{t('settings_ui_behavior_title')}</span>
          </h2>
          <p className="settings-group-desc">{t('settings_ui_behavior_desc')}</p>
        </div>

        <div>
          <label className="form-label" style={{ marginBottom: '8px', display: 'block' }}>
            {t('settings_default_screen_label')}
          </label>
          <div className="settings-option-grid" role="radiogroup" aria-label={t('settings_default_screen_label')}>
            {[
              { id: 'dashboard' as const, title: t('settings_screen_dashboard_title'), desc: t('settings_screen_dashboard_desc') },
              { id: 'current-rig' as const, title: t('settings_screen_rig_title'), desc: t('settings_screen_rig_desc') },
              { id: 'archive' as const, title: t('settings_screen_archive_title'), desc: t('settings_screen_archive_desc') },
            ].map((opt) => {
              const isActive = (settings.defaultStartSection || 'dashboard') === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  role="radio"
                  aria-checked={isActive}
                  onClick={() => updateSettings({ defaultStartSection: opt.id })}
                  className={`settings-option-btn ${isActive ? 'is-active' : ''}`}
                >
                  <div className="settings-option-top">
                    <span className="settings-option-title">{opt.title}</span>
                    {isActive && <span className="settings-option-badge">{t('settings_badge_active')}</span>}
                  </div>
                  <p className="settings-option-desc">{opt.desc}</p>
                </button>
              );
            })}
          </div>
        </div>

        <div style={{ borderTop: '1px solid var(--border-subtle)', paddingTop: '16px' }}>
          <label className="form-label" style={{ marginBottom: '8px', display: 'block' }}>
            {t('settings_date_format_label')}
          </label>
          <div className="settings-option-grid" role="radiogroup" aria-label={t('settings_date_format_label')}>
            {[
              { id: 'DD/MM/YYYY' as const, title: t('settings_date_format_it_title'), desc: t('settings_date_format_example', { example: formatDate(new Date().toISOString(), 'DD/MM/YYYY') }) },
              { id: 'YYYY-MM-DD' as const, title: t('settings_date_format_iso_title'), desc: t('settings_date_format_example', { example: formatDate(new Date().toISOString(), 'YYYY-MM-DD') }) },
            ].map((opt) => {
              const isActive = (settings.dateFormat || 'DD/MM/YYYY') === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  role="radio"
                  aria-checked={isActive}
                  onClick={() => updateSettings({ dateFormat: opt.id })}
                  className={`settings-option-btn ${isActive ? 'is-active' : ''}`}
                >
                  <div className="settings-option-top">
                    <span className="settings-option-title">{opt.title}</span>
                    {isActive && <span className="settings-option-badge">{t('settings_badge_active_m')}</span>}
                  </div>
                  <p className="settings-option-desc" style={{ fontFamily: 'var(--font-mono)', color: 'var(--accent-primary)' }}>
                    {opt.desc}
                  </p>
                </button>
              );
            })}
          </div>
        </div>

        <div style={{ borderTop: '1px solid var(--border-subtle)', paddingTop: '16px' }}>
          <label className="form-label" style={{ marginBottom: '8px', display: 'block' }}>
            {t('settings_density_label')}
          </label>
          <div className="settings-option-grid" role="radiogroup" aria-label={t('settings_density_label')}>
            {[
              { id: 'comfortable' as const, title: t('settings_density_comfortable_title'), desc: t('settings_density_comfortable_desc') },
              { id: 'compact' as const, title: t('settings_density_compact_title'), desc: t('settings_density_compact_desc') },
            ].map((opt) => {
              const isActive = (settings.uiDensity || 'comfortable') === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  role="radio"
                  aria-checked={isActive}
                  onClick={() => updateSettings({ uiDensity: opt.id })}
                  className={`settings-option-btn ${isActive ? 'is-active' : ''}`}
                >
                  <div className="settings-option-top">
                    <span className="settings-option-title">{opt.title}</span>
                    {isActive && <span className="settings-option-badge">{t('settings_badge_active')}</span>}
                  </div>
                  <p className="settings-option-desc">{opt.desc}</p>
                </button>
              );
            })}
          </div>
        </div>

        <div style={{ borderTop: '1px solid var(--border-subtle)', paddingTop: '16px' }}>
          <label className="form-label" style={{ marginBottom: '8px', display: 'block' }}>
            {t('settings_motion_label')}
          </label>
          <div className="settings-option-grid" role="radiogroup" aria-label={t('settings_motion_label')}>
            {[
              { id: 'system' as const, title: t('settings_motion_system_title'), desc: t('settings_motion_system_desc') },
              { id: 'always' as const, title: t('settings_motion_always_title'), desc: t('settings_motion_always_desc') },
              { id: 'never' as const, title: t('settings_motion_never_title'), desc: t('settings_motion_never_desc') },
            ].map((opt) => {
              const isActive = (settings.reducedMotion || 'system') === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  role="radio"
                  aria-checked={isActive}
                  onClick={() => updateSettings({ reducedMotion: opt.id })}
                  className={`settings-option-btn ${isActive ? 'is-active' : ''}`}
                >
                  <div className="settings-option-top">
                    <span className="settings-option-title">{opt.title}</span>
                    {isActive && <span className="settings-option-badge">{t('settings_badge_active')}</span>}
                  </div>
                  <p className="settings-option-desc">{opt.desc}</p>
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Group 3: View Preferences */}
      <div className="settings-group">
        <div className="settings-group-header">
          <h2 className="settings-group-title">
            <Layers size={18} color="var(--accent-primary)" />
            <span>{t('settings_views_title')}</span>
          </h2>
          <p className="settings-group-desc">{t('settings_views_desc')}</p>
        </div>

        <div>
          <label className="form-label" style={{ marginBottom: '8px', display: 'block' }}>
            {t('settings_widget_rig_label')}
          </label>
          <div className="settings-option-grid" role="radiogroup" aria-label={t('settings_widget_rig_label')}>
            {[
              { val: true, title: t('settings_widget_rig_show_title'), desc: t('settings_widget_rig_show_desc') },
              { val: false, title: t('settings_widget_rig_hide_title'), desc: t('settings_widget_rig_hide_desc') },
            ].map((opt) => {
              const isActive = (settings.showRigSynthesis !== false) === opt.val;
              return (
                <button
                  key={String(opt.val)}
                  type="button"
                  role="radio"
                  aria-checked={isActive}
                  onClick={() => updateSettings({ showRigSynthesis: opt.val })}
                  className={`settings-option-btn ${isActive ? 'is-active' : ''}`}
                >
                  <div className="settings-option-top">
                    <span className="settings-option-title">{opt.title}</span>
                    {isActive && <span className="settings-option-badge">{t('settings_badge_active_m')}</span>}
                  </div>
                  <p className="settings-option-desc">{opt.desc}</p>
                </button>
              );
            })}
          </div>
        </div>

        <div style={{ borderTop: '1px solid var(--border-subtle)', paddingTop: '16px' }}>
          <label className="form-label" style={{ marginBottom: '8px', display: 'block' }}>
            {t('settings_recent_count_label')}
          </label>
          <div className="settings-option-grid-compact" role="radiogroup" aria-label={t('settings_recent_count_label')}>
            {[5, 7, 10, 15].map((count) => {
              const isActive = (settings.dashboardRecentCount || 7) === count;
              return (
                <button
                  key={count}
                  type="button"
                  role="radio"
                  aria-checked={isActive}
                  onClick={() => updateSettings({ dashboardRecentCount: count })}
                  className={`settings-option-btn ${isActive ? 'is-active' : ''}`}
                  style={{ textAlign: 'center', alignItems: 'center' }}
                >
                  <span style={{ fontSize: '17px', fontWeight: 700, fontFamily: 'var(--font-mono)', color: 'var(--text-primary)' }}>
                    {count}
                  </span>
                  <span style={{ fontSize: '11px', color: 'var(--text-secondary)' }}>
                    {count === 7 ? t('settings_badge_default') : t('settings_recent_count_events', { count })}
                  </span>
                  {isActive && <span className="settings-option-badge" style={{ marginTop: '2px' }}>{t('settings_badge_active_m')}</span>}
                </button>
              );
            })}
          </div>
        </div>

        <div style={{ borderTop: '1px solid var(--border-subtle)', paddingTop: '16px' }}>
          <label className="form-label" style={{ marginBottom: '8px', display: 'block' }}>
            {t('settings_archive_view_label')}
          </label>
          <div className="settings-option-grid" role="radiogroup" aria-label={t('settings_archive_view_label')}>
            {[
              { id: 'cards' as const, title: t('settings_archive_view_cards_title'), desc: t('settings_archive_view_cards_desc') },
              { id: 'table' as const, title: t('settings_archive_view_table_title'), desc: t('settings_archive_view_table_desc') },
            ].map((opt) => {
              const isActive = (settings.archiveDefaultView || 'cards') === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  role="radio"
                  aria-checked={isActive}
                  onClick={() => updateSettings({ archiveDefaultView: opt.id })}
                  className={`settings-option-btn ${isActive ? 'is-active' : ''}`}
                >
                  <div className="settings-option-top">
                    <span className="settings-option-title">{opt.title}</span>
                    {isActive && <span className="settings-option-badge">{t('settings_badge_active')}</span>}
                  </div>
                  <p className="settings-option-desc">{opt.desc}</p>
                </button>
              );
            })}
          </div>
        </div>

        <div style={{ borderTop: '1px solid var(--border-subtle)', paddingTop: '16px' }}>
          <label className="form-label" style={{ marginBottom: '8px', display: 'block' }}>
            {t('settings_archive_sort_label')}
          </label>
          <div className="settings-option-grid" role="radiogroup" aria-label={t('settings_archive_sort_label')}>
            {[
              { id: 'purchase_date_desc' as const, title: t('settings_archive_sort_recent_title'), desc: t('settings_archive_sort_recent_desc') },
              { id: 'name_asc' as const, title: t('settings_archive_sort_name_title'), desc: t('settings_archive_sort_name_desc') },
              { id: 'cost_desc' as const, title: t('settings_archive_sort_cost_title'), desc: t('settings_archive_sort_cost_desc') },
            ].map((opt) => {
              const isActive = (settings.archiveDefaultSort || 'purchase_date_desc') === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  role="radio"
                  aria-checked={isActive}
                  onClick={() => updateSettings({ archiveDefaultSort: opt.id })}
                  className={`settings-option-btn ${isActive ? 'is-active' : ''}`}
                >
                  <div className="settings-option-top">
                    <span className="settings-option-title">{opt.title}</span>
                    {isActive && <span className="settings-option-badge">{t('settings_badge_active_m')}</span>}
                  </div>
                  <p className="settings-option-desc">{opt.desc}</p>
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Group 4: Care Center Reminders */}
      <div className="settings-group" id="settings-group-care">
        <div className="settings-group-header">
          <h2 className="settings-group-title">
            <Wrench size={18} color="var(--accent-primary)" />
            <span>{t('settings_care_title')}</span>
          </h2>
          <p className="settings-group-desc">{t('settings_care_desc')}</p>
        </div>

        <div className="settings-switch-row">
          <div style={{ minWidth: 0 }}>
            <span id="scheduler-toggle-label" style={{ fontSize: '14px', fontWeight: 600, color: 'var(--text-primary)', display: 'block' }}>
              {t('settings_care_reminders_label')}
            </span>
            <span id="scheduler-toggle-desc" style={{ fontSize: '12px', color: 'var(--text-secondary)', display: 'block', marginTop: '2px' }}>
              {t('settings_care_reminders_desc')}
            </span>
          </div>
          <button
            type="button"
            role="switch"
            id="scheduler-master-toggle"
            aria-checked={schedulerSettings.enabled}
            aria-labelledby="scheduler-toggle-label"
            aria-describedby="scheduler-toggle-desc"
            className="settings-switch-btn"
            onClick={onToggleScheduler}
          >
            <span className="settings-switch-track" aria-hidden="true">
              <span className="settings-switch-thumb" />
            </span>
            <span>{schedulerSettings.enabled ? 'ON' : 'OFF'}</span>
          </button>
        </div>

        {!schedulerSettings.enabled && (
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '8px',
              padding: '10px 14px',
              borderRadius: 'var(--radius-md)',
              backgroundColor: 'var(--bg-app)',
              border: '1px solid var(--border-subtle)',
              color: 'var(--text-secondary)',
              fontSize: '12.5px',
            }}
          >
            <Info size={15} color="var(--text-muted)" style={{ flexShrink: 0 }} />
            <span>{t('settings_care_reminders_off_notice')}</span>
          </div>
        )}

        <div
          className={!schedulerSettings.enabled ? 'settings-subgroup-disabled' : ''}
          aria-disabled={!schedulerSettings.enabled}
          style={{ borderTop: '1px solid var(--border-subtle)', paddingTop: '16px' }}
        >
          <div style={{ marginBottom: '8px' }}>
            <label id="scheduler-notification-mode-label" className="form-label" style={{ marginBottom: '2px', display: 'block' }}>
              {t('settings_care_notif_mode_label')}
            </label>
            <span style={{ fontSize: '11.5px', color: 'var(--text-muted)', display: 'block' }}>
              {t('settings_care_notif_mode_sub')}
            </span>
          </div>

          <div className="settings-option-grid" role="radiogroup" aria-labelledby="scheduler-notification-mode-label">
            {[
              { id: 'important_only' as const, title: t('settings_care_notif_important_title'), badge: t('settings_recommended_badge'), desc: t('settings_care_notif_important_desc') },
              { id: 'all' as const, title: t('settings_care_notif_all_title'), desc: t('settings_care_notif_all_desc') },
              { id: 'verification_only' as const, title: t('settings_care_notif_verification_title'), desc: t('settings_care_notif_verification_desc') },
              { id: 'none' as const, title: t('settings_care_notif_silent_title'), desc: t('settings_care_notif_silent_desc') },
            ].map((opt) => {
              const isActive = schedulerSettings.notificationMode === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  role="radio"
                  disabled={!schedulerSettings.enabled}
                  aria-checked={isActive}
                  onClick={() => onUpdateSchedulerMode(opt.id)}
                  className={`settings-option-btn ${isActive ? 'is-active' : ''}`}
                >
                  <div className="settings-option-top">
                    <span className="settings-option-title">{opt.title}</span>
                    {isActive ? (
                      <span className="settings-option-badge">{t('settings_badge_active')}</span>
                    ) : opt.badge ? (
                      <span
                        style={{
                          fontSize: '10px',
                          padding: '1px 6px',
                          borderRadius: 'var(--radius-xs)',
                          backgroundColor: 'var(--accent-primary-subtle)',
                          color: 'var(--accent-primary)',
                          border: '1px solid var(--accent-primary-border)',
                          fontFamily: 'var(--font-mono)',
                        }}
                      >
                        {opt.badge}
                      </span>
                    ) : null}
                  </div>
                  <p className="settings-option-desc">{opt.desc}</p>
                </button>
              );
            })}
          </div>
        </div>

        <div
          className={!schedulerSettings.enabled ? 'settings-subgroup-disabled' : ''}
          aria-disabled={!schedulerSettings.enabled}
          style={{ borderTop: '1px solid var(--border-subtle)', paddingTop: '16px' }}
        >
          <div style={{ marginBottom: '8px' }}>
            <label htmlFor="scheduler-lead-time-select" className="form-label" style={{ marginBottom: '2px', display: 'block' }}>
              {t('settings_care_lead_time_label')}
            </label>
            <span id="scheduler-lead-time-desc" style={{ fontSize: '11.5px', color: 'var(--text-muted)', display: 'block' }}>
              {t('settings_care_lead_time_sub')}
            </span>
          </div>

          <div style={{ maxWidth: '320px' }}>
            <select
              id="scheduler-lead-time-select"
              disabled={!schedulerSettings.enabled}
              aria-describedby="scheduler-lead-time-desc"
              className="form-select"
              value={schedulerSettings.leadTimeDays}
              onChange={(e) => onUpdateLeadTime(Number(e.target.value) as SchedulerLeadTimeDays)}
            >
              <option value={0}>{t('settings_care_lead_time_0')}</option>
              <option value={1}>{t('settings_care_lead_time_1')}</option>
              <option value={3}>{t('settings_care_lead_time_3')}</option>
              <option value={7}>{t('settings_care_lead_time_7')}</option>
            </select>
          </div>
        </div>

        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            flexWrap: 'wrap',
            gap: '12px',
            borderTop: '1px solid var(--border-subtle)',
            paddingTop: '16px',
          }}
        >
          <button
            type="button"
            onClick={onResetSchedulerDefaults}
            className="btn btn-secondary"
            style={{ fontSize: '12.5px', padding: '6px 14px', gap: '6px' }}
            title={t('settings_care_reset_defaults_title')}
          >
            <RotateCcw size={13} />
            <span>{t('settings_care_reset_defaults')}</span>
          </button>
        </div>
      </div>
    </section>
  );
};
