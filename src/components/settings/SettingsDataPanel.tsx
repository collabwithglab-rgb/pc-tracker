import { RotateCcw, Trash2 } from 'lucide-react';
import { useI18n } from '../../locales';
import type { SettingsGroupDescriptor, SettingsUnifiedViewProps } from './SettingsTypes';

export function buildDataGroups(
  props: SettingsUnifiedViewProps,
  i18n: ReturnType<typeof useI18n>
): SettingsGroupDescriptor[] {
  const { isDetailed, counts, onRequestResetSettings, onRequestResetDb } = props;
  const { t } = i18n;

  return [
    {
      id: 'data-db-status',
      title: t('settings_section_data'),
      rows: [
        {
          id: 'data-indexeddb-summary',
          searchFields: [
            t('settings_data_group_title'),
            t('settings_data_stat_components'),
            t('settings_data_stat_events'),
            t('settings_data_stat_upgrades'),
            t('settings_data_stat_checkpoints'),
            'IndexedDB',
            'JSON Schema v1',
          ],
          content: (
            <>
              <div className="calm-setting-info">
                <span className="calm-setting-label">{t('settings_data_group_title')}</span>
                <span className="calm-setting-desc font-mono">
                  {counts.components} {t('settings_data_stat_components')} • {counts.events}{' '}
                  {t('settings_data_stat_events')} • {counts.upgrades} {t('settings_data_stat_upgrades')} •{' '}
                  {counts.checkpoints} {t('settings_data_stat_checkpoints')}
                </span>
              </div>
              <div className="calm-setting-control">
                {isDetailed && (
                  <span className="calm-status-pill font-mono" style={{ fontSize: '11px' }}>
                    JSON Schema v1
                  </span>
                )}
                <span className="calm-status-pill">
                  <span className="calm-status-dot" />
                  <span>IndexedDB</span>
                </span>
              </div>
            </>
          ),
        },
      ],
    },
    {
      id: 'data-maintenance',
      title: t('settings_data_maintenance_title'),
      rows: [
        {
          id: 'data-reset-settings',
          searchFields: [
            t('settings_data_reset_settings_title'),
            t('settings_data_reset_settings_desc'),
            t('settings_data_reset_settings_btn'),
          ],
          content: (
            <>
              <div className="calm-setting-info">
                <span className="calm-setting-label">{t('settings_data_reset_settings_title')}</span>
                <span className="calm-setting-desc">
                  {t('settings_data_reset_settings_desc')}{' '}
                  {isDetailed && (
                    <strong style={{ color: 'var(--accent-emerald)' }}>
                      {t('settings_data_reset_settings_safe_notice')}
                    </strong>
                  )}
                </span>
              </div>
              <div className="calm-setting-control">
                <button
                  type="button"
                  onClick={onRequestResetSettings}
                  className="calm-pill-btn micro-press"
                  id="btn-reset-settings"
                >
                  <RotateCcw size={14} />
                  <span>{t('settings_data_reset_settings_btn')}</span>
                </button>
              </div>
            </>
          ),
        },
        {
          id: 'data-reset-db',
          searchFields: [
            t('settings_data_danger_title'),
            t('settings_data_danger_desc'),
            t('settings_data_danger_btn'),
          ],
          content: (
            <>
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
                  id="btn-reset-db"
                >
                  <Trash2 size={14} />
                  <span>{t('settings_data_danger_btn')}</span>
                </button>
              </div>
            </>
          ),
        },
      ],
    },
  ];
}
