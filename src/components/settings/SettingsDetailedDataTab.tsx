import React from 'react';
import { AlertTriangle, Database, RotateCcw, Sparkles, Trash2 } from 'lucide-react';
import { useI18n } from '../../locales';

interface SettingsDetailedDataTabProps {
  counts: {
    components: number;
    events: number;
    upgrades: number;
    checkpoints: number;
  };
  onRequestResetSettings: () => void;
  onRequestResetDb: () => void;
}

export const SettingsDetailedDataTab: React.FC<SettingsDetailedDataTabProps> = ({
  counts,
  onRequestResetSettings,
  onRequestResetDb,
}) => {
  const { t } = useI18n();

  return (
    <section id="panel-data" role="tabpanel" aria-labelledby="tab-data" className="settings-section">
      {/* Group 1: Local DB Status */}
      <div className="settings-group">
        <div className="settings-group-header">
          <h2 className="settings-group-title">
            <Database size={18} color="var(--accent-primary)" />
            <span>{t('settings_data_group_title')}</span>
          </h2>
          <p className="settings-group-desc">{t('settings_data_group_desc')}</p>
        </div>

        <div className="settings-stat-grid">
          <div className="settings-stat-box">
            <span className="settings-stat-label">{t('settings_data_stat_components')}</span>
            <span className="settings-stat-val">{counts.components}</span>
          </div>
          <div className="settings-stat-box">
            <span className="settings-stat-label">{t('settings_data_stat_events')}</span>
            <span className="settings-stat-val">{counts.events}</span>
          </div>
          <div className="settings-stat-box">
            <span className="settings-stat-label">{t('settings_data_stat_upgrades')}</span>
            <span className="settings-stat-val">{counts.upgrades}</span>
          </div>
          <div className="settings-stat-box">
            <span className="settings-stat-label">{t('settings_data_stat_checkpoints')}</span>
            <span className="settings-stat-val">{counts.checkpoints}</span>
          </div>
          <div className="settings-stat-box">
            <span className="settings-stat-label">{t('settings_data_stat_schema')}</span>
            <span className="settings-stat-val" style={{ fontSize: '13px', color: 'var(--accent-primary)' }}>
              JSON Schema v1
            </span>
          </div>
        </div>
      </div>

      {/* Group 2: Maintenance & Reset */}
      <div className="settings-group">
        <div className="settings-group-header">
          <h2 className="settings-group-title">
            <Sparkles size={18} color="var(--accent-primary)" />
            <span>{t('settings_data_maintenance_title')}</span>
          </h2>
          <p className="settings-group-desc">{t('settings_data_maintenance_desc')}</p>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: '1fr', gap: '16px' }}>
          <div
            style={{
              padding: '18px 20px',
              backgroundColor: 'var(--bg-surface-elevated)',
              borderRadius: 'var(--radius-md)',
              border: '1px solid var(--border-subtle)',
              display: 'flex',
              flexDirection: 'column',
              justifyContent: 'space-between',
              gap: '16px',
            }}
          >
            <div>
              <h3 style={{ fontSize: '14.5px', fontWeight: 600, color: 'var(--text-primary)', margin: '0 0 6px 0', display: 'flex', alignItems: 'center', gap: '8px' }}>
                <RotateCcw size={16} color="var(--accent-amber)" />
                <span>{t('settings_data_reset_settings_title')}</span>
              </h3>
              <p style={{ fontSize: '12.5px', color: 'var(--text-secondary)', margin: 0, lineHeight: 1.45 }}>
                {t('settings_data_reset_settings_desc')}
                <br />
                <strong style={{ color: 'var(--accent-emerald)' }}>{t('settings_data_reset_settings_safe_notice')}</strong>
              </p>
            </div>

            <button
              type="button"
              onClick={onRequestResetSettings}
              className="btn btn-secondary"
              style={{ alignSelf: 'flex-start', fontSize: '13px' }}
              id="btn-reset-settings"
            >
              <RotateCcw size={15} />
              <span>{t('settings_data_reset_settings_btn')}</span>
            </button>
          </div>
        </div>
      </div>

      {/* Group 3: Danger Zone */}
      <div className="settings-group settings-danger-group" style={{ backgroundColor: 'rgba(244, 63, 94, 0.02)' }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '16px' }}>
          <div>
            <h2 className="settings-group-title" style={{ color: 'var(--accent-ruby)', marginBottom: '4px' }}>
              <AlertTriangle size={18} color="var(--accent-ruby)" />
              <span>{t('settings_data_danger_title')}</span>
            </h2>
            <p className="settings-group-desc" style={{ color: 'var(--text-muted)' }}>
              {t('settings_data_danger_desc')}
            </p>
          </div>

          <button
            type="button"
            onClick={onRequestResetDb}
            className="btn btn-ghost"
            style={{ color: 'var(--accent-ruby)', border: '1px solid rgba(244, 63, 94, 0.4)', backgroundColor: 'rgba(244, 63, 94, 0.05)' }}
            id="btn-reset-db"
          >
            <Trash2 size={15} />
            <span>{t('settings_data_danger_btn')}</span>
          </button>
        </div>
      </div>
    </section>
  );
};
