import { RotateCcw } from 'lucide-react';
import { useI18n } from '../../locales';
import type {
  ArchiveSortPreference,
  SchedulerLeadTimeDays,
  SchedulerNotificationMode,
} from '../../types';
import type { SettingsGroupDescriptor, SettingsUnifiedViewProps } from './SettingsTypes';

export function buildViewsGroups(
  props: SettingsUnifiedViewProps,
  i18n: ReturnType<typeof useI18n>
): SettingsGroupDescriptor[] {
  const { settings, updateSettings } = props;
  const { t } = i18n;

  return [
    {
      id: 'views-navigation',
      title: t('settings_views_navigation_group'),
      rows: [
        {
          id: 'default-start-section',
          searchFields: [
            t('settings_default_screen_label'),
            t('settings_screen_dashboard_title'),
            t('settings_screen_rig_title'),
            t('settings_screen_archive_title'),
          ],
          content: (
            <>
              <div className="calm-setting-info">
                <span className="calm-setting-label">{t('settings_default_screen_label')}</span>
                <span className="calm-setting-desc">{t('settings_ui_behavior_desc')}</span>
              </div>
              <div className="calm-setting-control">
                <div className="mode-segmented-control" role="radiogroup" aria-label={t('settings_default_screen_label')}>
                  {(
                    [
                      { id: 'dashboard' as const, label: t('settings_screen_dashboard_title') },
                      { id: 'current-rig' as const, label: t('settings_screen_rig_title') },
                      { id: 'archive' as const, label: t('settings_screen_archive_title') },
                    ]
                  ).map((opt) => {
                    const isActive = (settings.defaultStartSection || 'dashboard') === opt.id;
                    return (
                      <button
                        key={opt.id}
                        type="button"
                        role="radio"
                        aria-checked={isActive}
                        className={`mode-segment-btn micro-press ${isActive ? 'active' : ''}`}
                        onClick={() => updateSettings({ defaultStartSection: opt.id })}
                      >
                        {opt.label}
                      </button>
                    );
                  })}
                </div>
              </div>
            </>
          ),
        },
        {
          id: 'rig-synthesis-widget',
          searchFields: [
            t('settings_widget_rig_label'),
            t('settings_widget_rig_show_desc'),
            t('settings_widget_rig_hide_desc'),
          ],
          content: (
            <>
              <div className="calm-setting-info">
                <span id="settings-rig-synthesis-label" className="calm-setting-label">
                  {t('settings_widget_rig_label')}
                </span>
                <span className="calm-setting-desc">
                  {settings.showRigSynthesis !== false
                    ? t('settings_widget_rig_show_desc')
                    : t('settings_widget_rig_hide_desc')}
                </span>
              </div>
              <div className="calm-setting-control">
                <button
                  type="button"
                  role="switch"
                  aria-checked={settings.showRigSynthesis !== false}
                  aria-labelledby="settings-rig-synthesis-label"
                  className="settings-switch-btn"
                  onClick={() => updateSettings({ showRigSynthesis: settings.showRigSynthesis === false })}
                >
                  <span className="settings-switch-track" aria-hidden="true">
                    <span className="settings-switch-thumb" />
                  </span>
                  <span>{settings.showRigSynthesis !== false ? 'ON' : 'OFF'}</span>
                </button>
              </div>
            </>
          ),
        },
        {
          id: 'dashboard-recent-count',
          searchFields: [t('settings_recent_count_label'), '5', '7', '10', '15'],
          content: (
            <>
              <div className="calm-setting-info">
                <span className="calm-setting-label">{t('settings_recent_count_label')}</span>
                <span className="calm-setting-desc">
                  {t('settings_recent_count_events', { count: settings.dashboardRecentCount || 7 })}
                </span>
              </div>
              <div className="calm-setting-control">
                <div className="mode-segmented-control" role="radiogroup" aria-label={t('settings_recent_count_label')}>
                  {[5, 7, 10, 15].map((count) => {
                    const isActive = (settings.dashboardRecentCount || 7) === count;
                    return (
                      <button
                        key={count}
                        type="button"
                        role="radio"
                        aria-checked={isActive}
                        className={`mode-segment-btn micro-press font-mono ${isActive ? 'active' : ''}`}
                        onClick={() => updateSettings({ dashboardRecentCount: count })}
                      >
                        {count}
                      </button>
                    );
                  })}
                </div>
              </div>
            </>
          ),
        },
      ],
    },
    {
      id: 'views-archive',
      title: t('settings_views_archive_group'),
      rows: [
        {
          id: 'archive-default-view',
          searchFields: [
            t('settings_archive_view_label'),
            t('settings_archive_view_cards_title'),
            t('settings_archive_view_table_title'),
          ],
          content: (
            <>
              <div className="calm-setting-info">
                <span className="calm-setting-label">{t('settings_archive_view_label')}</span>
                <span className="calm-setting-desc">
                  {(settings.archiveDefaultView || 'cards') === 'cards'
                    ? t('settings_archive_view_cards_desc')
                    : t('settings_archive_view_table_desc')}
                </span>
              </div>
              <div className="calm-setting-control">
                <div className="mode-segmented-control" role="radiogroup" aria-label={t('settings_archive_view_label')}>
                  <button
                    type="button"
                    role="radio"
                    aria-checked={(settings.archiveDefaultView || 'cards') === 'cards'}
                    className={`mode-segment-btn micro-press ${(settings.archiveDefaultView || 'cards') === 'cards' ? 'active' : ''}`}
                    onClick={() => updateSettings({ archiveDefaultView: 'cards' })}
                  >
                    {t('settings_archive_view_cards_title')}
                  </button>
                  <button
                    type="button"
                    role="radio"
                    aria-checked={settings.archiveDefaultView === 'table'}
                    className={`mode-segment-btn micro-press ${settings.archiveDefaultView === 'table' ? 'active' : ''}`}
                    onClick={() => updateSettings({ archiveDefaultView: 'table' })}
                  >
                    {t('settings_archive_view_table_title')}
                  </button>
                </div>
              </div>
            </>
          ),
        },
        {
          id: 'archive-default-sort',
          searchFields: [
            t('settings_archive_sort_label'),
            t('settings_archive_sort_recent_title'),
            t('settings_archive_sort_name_title'),
            t('settings_archive_sort_cost_title'),
          ],
          content: (
            <>
              <div className="calm-setting-info">
                <span className="calm-setting-label">{t('settings_archive_sort_label')}</span>
                <span className="calm-setting-desc">
                  {(settings.archiveDefaultSort || 'purchase_date_desc') === 'purchase_date_desc'
                    ? t('settings_archive_sort_recent_desc')
                    : settings.archiveDefaultSort === 'name_asc'
                      ? t('settings_archive_sort_name_desc')
                      : t('settings_archive_sort_cost_desc')}
                </span>
              </div>
              <div className="calm-setting-control">
                <select
                  className="calm-select"
                  value={settings.archiveDefaultSort || 'purchase_date_desc'}
                  onChange={(e) => updateSettings({ archiveDefaultSort: e.target.value as ArchiveSortPreference })}
                  aria-label={t('settings_archive_sort_label')}
                >
                  <option value="purchase_date_desc">{t('settings_archive_sort_recent_title')}</option>
                  <option value="name_asc">{t('settings_archive_sort_name_title')}</option>
                  <option value="cost_desc">{t('settings_archive_sort_cost_title')}</option>
                </select>
              </div>
            </>
          ),
        },
      ],
    },
  ];
}

export function buildCareGroups(
  props: SettingsUnifiedViewProps,
  i18n: ReturnType<typeof useI18n>
): SettingsGroupDescriptor[] {
  const {
    schedulerSettings,
    onToggleScheduler,
    onUpdateSchedulerMode,
    onUpdateLeadTime,
    onResetSchedulerDefaults,
  } = props;
  const { t } = i18n;

  return [
    {
      id: 'care-reminders',
      title: t('settings_care_title'),
      rows: [
        {
          id: 'care-master-toggle',
          searchFields: [
            t('settings_care_title'),
            t('settings_care_reminders_label'),
            t('settings_care_reminders_desc'),
          ],
          content: (
            <>
              <div className="calm-setting-info">
                <span id="scheduler-toggle-label" className="calm-setting-label">
                  {t('settings_care_reminders_label')}
                </span>
                <span id="scheduler-toggle-desc" className="calm-setting-desc">
                  {schedulerSettings.enabled
                    ? t('settings_care_reminders_desc')
                    : t('settings_care_reminders_off_notice')}
                </span>
              </div>
              <div className="calm-setting-control">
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
            </>
          ),
        },
        {
          id: 'care-notif-mode',
          disabled: !schedulerSettings.enabled,
          searchFields: [
            t('settings_care_notif_mode_label'),
            t('settings_care_notif_mode_sub'),
            t('settings_care_notif_important_title'),
            t('settings_care_notif_all_title'),
            t('settings_care_notif_verification_title'),
            t('settings_care_notif_silent_title'),
          ],
          content: (
            <>
              <div className="calm-setting-info">
                <label id="scheduler-notification-mode-label" className="calm-setting-label">
                  {t('settings_care_notif_mode_label')}
                </label>
                <span className="calm-setting-desc">{t('settings_care_notif_mode_sub')}</span>
              </div>
              <div className="calm-setting-control">
                <select
                  className="calm-select"
                  disabled={!schedulerSettings.enabled}
                  aria-labelledby="scheduler-notification-mode-label"
                  value={schedulerSettings.notificationMode}
                  onChange={(e) => onUpdateSchedulerMode(e.target.value as SchedulerNotificationMode)}
                >
                  <option value="important_only">
                    {t('settings_care_notif_important_title')} ({t('settings_recommended_badge')})
                  </option>
                  <option value="all">{t('settings_care_notif_all_title')}</option>
                  <option value="verification_only">{t('settings_care_notif_verification_title')}</option>
                  <option value="none">{t('settings_care_notif_silent_title')}</option>
                </select>
              </div>
            </>
          ),
        },
        {
          id: 'care-lead-time',
          disabled: !schedulerSettings.enabled,
          searchFields: [
            t('settings_care_lead_time_label'),
            t('settings_care_lead_time_sub'),
            t('settings_care_lead_time_0'),
            t('settings_care_lead_time_1'),
            t('settings_care_lead_time_3'),
            t('settings_care_lead_time_7'),
          ],
          content: (
            <>
              <div className="calm-setting-info">
                <label htmlFor="scheduler-lead-time-select" className="calm-setting-label">
                  {t('settings_care_lead_time_label')}
                </label>
                <span id="scheduler-lead-time-desc" className="calm-setting-desc">
                  {t('settings_care_lead_time_sub')}
                </span>
              </div>
              <div className="calm-setting-control">
                <select
                  id="scheduler-lead-time-select"
                  disabled={!schedulerSettings.enabled}
                  aria-describedby="scheduler-lead-time-desc"
                  className="calm-select"
                  value={schedulerSettings.leadTimeDays}
                  onChange={(e) => onUpdateLeadTime(Number(e.target.value) as SchedulerLeadTimeDays)}
                >
                  <option value={0}>{t('settings_care_lead_time_0')}</option>
                  <option value={1}>{t('settings_care_lead_time_1')}</option>
                  <option value={3}>{t('settings_care_lead_time_3')}</option>
                  <option value={7}>{t('settings_care_lead_time_7')}</option>
                </select>
              </div>
            </>
          ),
        },
        {
          id: 'care-reset',
          searchFields: [t('settings_care_reset_defaults'), t('settings_care_reset_defaults_title')],
          content: (
            <>
              <div className="calm-setting-info">
                <span className="calm-setting-label">{t('settings_care_reset_defaults')}</span>
                <span className="calm-setting-desc">{t('settings_care_reset_defaults_title')}</span>
              </div>
              <div className="calm-setting-control">
                <button
                  type="button"
                  onClick={onResetSchedulerDefaults}
                  className="calm-pill-btn micro-press"
                  title={t('settings_care_reset_defaults_title')}
                >
                  <RotateCcw size={14} />
                  <span>{t('settings_care_reset_defaults')}</span>
                </button>
              </div>
            </>
          ),
        },
      ],
    },
  ];
}
