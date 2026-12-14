import React from 'react';
import { Moon, Palette, Type } from 'lucide-react';
import { AppSettings } from '../../types';
import { useI18n, TranslationKey } from '../../locales';
import { ACCENT_PALETTES, ENVIRONMENT_PRESETS, TYPOGRAPHY_PRESETS } from './settingsPresets';

interface SettingsDetailedAppearanceTabProps {
  settings: AppSettings;
  updateSettings: (partial: Partial<AppSettings>) => Promise<void>;
}

export const SettingsDetailedAppearanceTab: React.FC<SettingsDetailedAppearanceTabProps> = ({
  settings,
  updateSettings,
}) => {
  const { t } = useI18n();

  return (
    <section id="panel-appearance" role="tabpanel" aria-labelledby="tab-appearance" className="settings-section">
      {/* Group 1: Accent Palette */}
      <div className="settings-group">
        <div className="settings-group-header">
          <h2 className="settings-group-title">
            <Palette size={18} color="var(--accent-primary)" />
            <span>{t('settings_appearance_accent_title')}</span>
          </h2>
          <p className="settings-group-desc">{t('settings_appearance_accent_desc')}</p>
        </div>

        <div className="settings-option-grid" role="radiogroup" aria-label={t('settings_appearance_accent_title')}>
          {ACCENT_PALETTES.map((preset) => {
            const isActive = (settings.accentColor || 'cyan') === preset.id;
            return (
              <button
                key={preset.id}
                type="button"
                role="radio"
                aria-checked={isActive}
                onClick={() => updateSettings({ accentColor: preset.id })}
                className={`settings-palette-btn ${isActive ? 'is-active' : ''}`}
              >
                <div className="settings-option-top">
                  <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                    <span className="settings-palette-dot" style={{ backgroundColor: preset.color }} />
                    <span className="settings-option-title">{preset.name}</span>
                  </div>
                  {isActive && <span className="settings-option-badge">{t('settings_badge_active')}</span>}
                  {!isActive && preset.isDefault && (
                    <span style={{ fontSize: '10.5px', color: 'var(--text-muted)' }}>{t('settings_badge_default')}</span>
                  )}
                </div>
                <p className="settings-option-desc">{t(preset.taglineKey)}</p>
              </button>
            );
          })}
        </div>
      </div>

      {/* Group 2: Environment Dark Theme */}
      <div className="settings-group">
        <div className="settings-group-header">
          <h2 className="settings-group-title">
            <Moon size={18} color="var(--accent-primary)" />
            <span>{t('settings_appearance_theme_title')}</span>
          </h2>
          <p className="settings-group-desc">{t('settings_appearance_theme_desc')}</p>
        </div>

        <div className="settings-option-grid" role="radiogroup" aria-label={t('settings_appearance_theme_title')}>
          {ENVIRONMENT_PRESETS.map((preset) => {
            const isActive = (settings.environmentTheme || 'obsidian') === preset.id;
            return (
              <button
                key={preset.id}
                type="button"
                role="radio"
                aria-checked={isActive}
                onClick={() => updateSettings({ environmentTheme: preset.id })}
                className={`settings-palette-btn ${isActive ? 'is-active' : ''}`}
              >
                <div className="settings-option-top">
                  <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                    <div className="settings-env-swatch">
                      <span className="settings-env-swatch-app" style={{ backgroundColor: preset.bgApp }} />
                      <span className="settings-env-swatch-surface" style={{ backgroundColor: preset.bgSurface }} />
                    </div>
                    <span className="settings-option-title">{preset.name}</span>
                  </div>
                  {isActive && <span className="settings-option-badge">{t('settings_badge_active_m')}</span>}
                  {!isActive && preset.isDefault && (
                    <span style={{ fontSize: '10.5px', color: 'var(--text-muted)' }}>{t('settings_badge_default')}</span>
                  )}
                </div>
                <p className="settings-option-desc">{t(preset.taglineKey)}</p>
              </button>
            );
          })}
        </div>
      </div>

      {/* Group 3: Offline Typography */}
      <div className="settings-group">
        <div className="settings-group-header">
          <h2 className="settings-group-title">
            <Type size={18} color="var(--accent-primary)" />
            <span>{t('settings_appearance_typography_title')}</span>
          </h2>
          <p className="settings-group-desc">{t('settings_appearance_typography_desc')}</p>
        </div>

        <div className="settings-option-grid" role="radiogroup" aria-label={t('settings_appearance_typography_title')}>
          {TYPOGRAPHY_PRESETS.map((preset) => {
            const isActive = (settings.typographyPreset || 'default') === preset.id;
            return (
              <button
                key={preset.id}
                type="button"
                role="radio"
                aria-checked={isActive}
                onClick={() => updateSettings({ typographyPreset: preset.id })}
                className={`settings-palette-btn ${isActive ? 'is-active' : ''}`}
              >
                <div className="settings-option-top">
                  <span className="settings-option-title">
                    {t(`settings_typo_${preset.id}_title` as TranslationKey) || preset.title}
                  </span>
                  {isActive && <span className="settings-option-badge">{t('settings_badge_active_m')}</span>}
                  {!isActive && preset.isDefault && (
                    <span style={{ fontSize: '10.5px', color: 'var(--text-muted)' }}>{t('settings_badge_default')}</span>
                  )}
                </div>
                <div style={{ fontSize: '11.5px', color: 'var(--accent-primary)', fontWeight: 500 }}>
                  {t(preset.fontStackKey)}
                </div>
                <p className="settings-option-desc">{t(preset.descriptionKey)}</p>
                <div
                  style={{
                    padding: '6px 10px',
                    borderRadius: 'var(--radius-xs)',
                    backgroundColor: 'var(--bg-app)',
                    border: '1px solid var(--border-subtle)',
                    fontSize: '11px',
                    color: 'var(--text-muted)',
                    fontFamily: preset.id === 'system' ? 'ui-monospace, monospace' : 'var(--font-mono)',
                  }}
                >
                  {preset.sampleText}
                </div>
              </button>
            );
          })}
        </div>
      </div>
    </section>
  );
};
