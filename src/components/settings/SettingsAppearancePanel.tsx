import { TranslationKey, useI18n } from '../../locales';
import type { EnvironmentThemePreference } from '../../types';
import { ACCENT_PALETTES, ENVIRONMENT_PRESETS, TYPOGRAPHY_PRESETS } from './settingsPresets';
import type { SettingsGroupDescriptor, SettingsUnifiedViewProps } from './SettingsTypes';

export function buildAppearanceGroups(
  props: SettingsUnifiedViewProps,
  i18n: ReturnType<typeof useI18n>
): SettingsGroupDescriptor[] {
  const { isDetailed, settings, updateSettings } = props;
  const { t } = i18n;

  const activeAccent =
    ACCENT_PALETTES.find((p) => p.id === (settings.accentColor || 'cyan')) || ACCENT_PALETTES[0];
  const activeEnv =
    ENVIRONMENT_PRESETS.find((e) => e.id === (settings.environmentTheme || 'obsidian')) ||
    ENVIRONMENT_PRESETS[0];
  const activeTypo =
    TYPOGRAPHY_PRESETS.find((p) => p.id === (settings.typographyPreset || 'default')) ||
    TYPOGRAPHY_PRESETS[0];

  return [
    {
      id: 'appearance-colors',
      title: t('settings_appearance_colors_group'),
      rows: [
        {
          id: 'accent-palette',
          searchFields: [
            t('settings_appearance_accent_title'),
            t('settings_appearance_accent_desc'),
            activeAccent.name,
          ],
          content: (
            <>
              <div className="calm-setting-info">
                <span className="calm-setting-label">{t('settings_appearance_accent_title')}</span>
                <span className="calm-setting-desc">{t('settings_appearance_accent_desc')}</span>
              </div>
              <div className="calm-setting-control" role="radiogroup" aria-label={t('settings_appearance_accent_title')}>
                <span
                  className="calm-status-pill"
                  style={{ fontSize: '11.5px', padding: '3px 9px', marginRight: '4px' }}
                >
                  {activeAccent.name}
                </span>
                {ACCENT_PALETTES.map((palette) => {
                  const isSelected = (settings.accentColor || 'cyan') === palette.id;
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
            </>
          ),
        },
        {
          id: 'environment-theme',
          searchFields: [
            t('settings_appearance_theme_title'),
            t('settings_appearance_theme_desc'),
            activeEnv.name,
          ],
          content: (
            <>
              <div className="calm-setting-info">
                <span className="calm-setting-label">{t('settings_appearance_theme_title')}</span>
                <span className="calm-setting-desc">{t('settings_appearance_theme_desc')}</span>
              </div>
              <div className="calm-setting-control">
                <span className="calm-env-swatch-inline" aria-hidden="true" title={activeEnv.name}>
                  <span className="calm-env-swatch-dot" style={{ backgroundColor: activeEnv.bgApp }} />
                  <span className="calm-env-swatch-dot" style={{ backgroundColor: activeEnv.bgSurface }} />
                </span>
                <select
                  className="calm-select"
                  value={settings.environmentTheme}
                  onChange={(e) =>
                    updateSettings({ environmentTheme: e.target.value as EnvironmentThemePreference })
                  }
                  aria-label={t('settings_appearance_theme_title')}
                >
                  {ENVIRONMENT_PRESETS.map((env) => (
                    <option key={env.id} value={env.id}>
                      {env.name}
                    </option>
                  ))}
                </select>
              </div>
            </>
          ),
        },
      ],
    },
    {
      id: 'appearance-layout',
      title: t('settings_appearance_layout_group'),
      rows: [
        {
          id: 'ui-density',
          searchFields: [
            t('settings_density_label'),
            t('settings_density_comfortable_title'),
            t('settings_density_compact_title'),
          ],
          content: (
            <>
              <div className="calm-setting-info">
                <span className="calm-setting-label">{t('settings_density_label')}</span>
                <span className="calm-setting-desc">
                  {(settings.uiDensity || 'comfortable') === 'comfortable'
                    ? t('settings_density_comfortable_desc')
                    : t('settings_density_compact_desc')}
                </span>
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
            </>
          ),
        },
        {
          id: 'reduced-motion',
          searchFields: [
            t('settings_motion_label'),
            t('settings_motion_system_title'),
            t('settings_motion_always_title'),
            t('settings_motion_never_title'),
          ],
          content: (
            <>
              <div className="calm-setting-info">
                <span className="calm-setting-label">{t('settings_motion_label')}</span>
                <span className="calm-setting-desc">
                  {settings.reducedMotion === 'always'
                    ? t('settings_motion_always_desc')
                    : settings.reducedMotion === 'never'
                      ? t('settings_motion_never_desc')
                      : t('settings_motion_system_desc')}
                </span>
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
            </>
          ),
        },
        ...(isDetailed
          ? [
              {
                id: 'typography-preset',
                searchFields: [
                  t('settings_appearance_typography_title'),
                  t('settings_appearance_typography_desc'),
                  ...TYPOGRAPHY_PRESETS.map((p) => p.title),
                ],
                content: (
                  <>
                    <div className="calm-setting-info">
                      <span className="calm-setting-label">{t('settings_appearance_typography_title')}</span>
                      <span className="calm-setting-desc">
                        {t(activeTypo.fontStackKey)} — {t(activeTypo.descriptionKey)}
                      </span>
                      <span
                        className="calm-typo-sample"
                        style={{
                          fontFamily:
                            activeTypo.id === 'system' ? 'ui-monospace, monospace' : 'var(--font-mono)',
                        }}
                      >
                        {activeTypo.sampleText}
                      </span>
                    </div>
                    <div className="calm-setting-control">
                      <div
                        className="mode-segmented-control"
                        role="radiogroup"
                        aria-label={t('settings_appearance_typography_title')}
                      >
                        {TYPOGRAPHY_PRESETS.map((preset) => {
                          const isSelected = (settings.typographyPreset || 'default') === preset.id;
                          return (
                            <button
                              key={preset.id}
                              type="button"
                              role="radio"
                              aria-checked={isSelected}
                              className={`mode-segment-btn micro-press ${isSelected ? 'active' : ''}`}
                              onClick={() => updateSettings({ typographyPreset: preset.id })}
                            >
                              {t(`settings_typo_${preset.id}_title` as TranslationKey) || preset.title}
                            </button>
                          );
                        })}
                      </div>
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
