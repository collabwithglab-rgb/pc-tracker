import { Sparkles } from 'lucide-react';
import { detectSystemLocale, useI18n } from '../../locales';
import type { SupportedCurrency, SupportedLocale } from '../../types';
import { formatDate } from '../../utils';
import type { SettingsGroupDescriptor, SettingsUnifiedViewProps } from './SettingsTypes';

export function buildGeneralGroups(
  props: SettingsUnifiedViewProps,
  i18n: ReturnType<typeof useI18n>
): SettingsGroupDescriptor[] {
  const {
    isDetailed,
    settings,
    updateSettings,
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
    onOpenQuickSetup,
  } = props;
  const { t, currentLocale, availableLocales, currentCurrency, availableCurrencies, formatCurrency } = i18n;

  const detectedLocaleBadge = isDetailed
    ? ` • ${t('settings_language_detected', { lang: detectSystemLocale().toUpperCase() })}`
    : '';

  const identityHeaderExtra = isDetailed ? (
    <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
      <span className="badge badge-in-use" style={{ fontSize: '11px' }}>
        {t('settings_identity_in_use_count', { count: installedCount })}
      </span>
      {validYear && (
        <span className="calm-status-pill font-mono" style={{ fontSize: '11px', padding: '3px 9px' }}>
          {t('settings_identity_build_year_badge', {
            year: parsedYear,
            age:
              rigAgeYears !== null
                ? rigAgeYears === 0
                  ? t('settings_identity_age_under_year')
                  : t('settings_identity_age_years', { years: rigAgeYears })
                : '',
          })}
        </span>
      )}
    </div>
  ) : undefined;

  return [
    {
      id: 'general-core',
      title: t('settings_section_general'),
      rows: [
        {
          id: 'ui-mode',
          searchFields: [t('ui_mode_label'), t('ui_mode_desc'), t('ui_mode_overview'), t('ui_mode_detailed')],
          content: (
            <>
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
            </>
          ),
        },
        {
          id: 'language',
          searchFields: [
            t('settings_language_title'),
            t('settings_language_desc'),
            currentLocale,
            ...availableLocales.map((l) => l.nativeName),
          ],
          content: (
            <>
              <div className="calm-setting-info">
                <span className="calm-setting-label">{t('settings_language_title')}</span>
                <span className="calm-setting-desc">
                  {t('settings_language_desc')}
                  {detectedLocaleBadge}
                </span>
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
            </>
          ),
        },
        {
          id: 'currency',
          searchFields: [
            t('settings_currency_title'),
            t('settings_currency_desc'),
            currentCurrency,
            ...availableCurrencies.map((c) => `${c.code} ${c.nativeName}`),
          ],
          content: (
            <>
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
            </>
          ),
        },
        {
          id: 'date-format',
          searchFields: [t('settings_date_format_label'), 'DD/MM/YYYY', 'YYYY-MM-DD'],
          content: (
            <>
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
            </>
          ),
        },
      ],
    },
    {
      id: 'general-identity',
      title: t('settings_identity_title'),
      headerExtra: identityHeaderExtra,
      onSubmit: onSaveIdentity,
      rows: [
        {
          id: 'rig-name',
          searchFields: [
            t('settings_identity_title'),
            t('settings_identity_name_label'),
            t('settings_identity_desc'),
            formRigName,
          ],
          content: (
            <>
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
                  maxLength={60}
                  className="form-input"
                  value={formRigName}
                  onChange={(e) => onFormRigNameChange(e.target.value)}
                  placeholder={t('settings_identity_name_placeholder')}
                  style={{ borderRadius: 'var(--radius-full)', height: '36px' }}
                />
              </div>
            </>
          ),
        },
        {
          id: 'rig-desc',
          searchFields: [t('settings_identity_desc_label'), formRigDescription],
          content: (
            <>
              <div className="calm-setting-info">
                <label htmlFor="overview-rig-desc" className="calm-setting-label">
                  {t('settings_identity_desc_label')}
                </label>
              </div>
              <div className="calm-setting-control calm-setting-control-wide">
                <input
                  id="overview-rig-desc"
                  type="text"
                  maxLength={100}
                  className="form-input"
                  value={formRigDescription}
                  onChange={(e) => onFormRigDescriptionChange(e.target.value)}
                  placeholder={t('settings_identity_desc_placeholder')}
                  style={{ borderRadius: 'var(--radius-full)', height: '36px' }}
                />
              </div>
            </>
          ),
        },
        {
          id: 'rig-year',
          searchFields: [t('settings_identity_year_label'), t('settings_identity_save_btn'), formBuildYear],
          content: (
            <>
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
            </>
          ),
        },
        ...(onOpenQuickSetup
          ? [
              {
                id: 'quick-setup',
                searchFields: [t('settings_identity_detect_btn'), t('settings_identity_detect_tooltip'), t('header_quick_setup')],
                content: (
                  <>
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
                  </>
                ),
              },
            ]
          : []),
      ],
    },
  ];
}
