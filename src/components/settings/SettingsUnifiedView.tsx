import React, { useMemo } from 'react';
import {
  Database,
  Download,
  Info,
  Layers,
  Palette,
  Search,
  Sliders,
  SlidersHorizontal,
  Wrench,
  type LucideIcon,
} from 'lucide-react';
import { useI18n } from '../../locales';
import { APP_VERSION } from '../../services/updaterService';
import { CreatorSocialBadge } from '../common/CreatorSocialBadge';
import { buildAppearanceGroups } from './SettingsAppearancePanel';
import { buildBackupGroups } from './SettingsBackupPanel';
import { buildDataGroups } from './SettingsDataPanel';
import { buildGeneralGroups } from './SettingsGeneralPanel';
import { SettingsGroupList } from './SettingsGroupCard';
import {
  filterGroupsBySearch,
  type SettingsGroupDescriptor,
  type SettingsRailTab,
  type SettingsUnifiedViewProps,
} from './SettingsTypes';
import { buildCareGroups, buildViewsGroups } from './SettingsViewsAndCarePanels';

export const SettingsUnifiedView: React.FC<SettingsUnifiedViewProps> = (props) => {
  const {
    isDetailed,
    activeTab,
    onTabChange,
    settingsSearch,
    onSettingsSearchChange,
    onSelectUIMode,
    hasUpdateAvailable,
    updateState,
  } = props;

  const i18n = useI18n();
  const { t } = i18n;

  const railTabs = useMemo(() => {
    const base: Array<{ id: SettingsRailTab; label: string; icon: LucideIcon }> = [
      { id: 'preferences', label: t('settings_section_general'), icon: Sliders },
    ];
    if (isDetailed) {
      base.push(
        { id: 'views', label: t('settings_section_views'), icon: Layers },
        { id: 'care', label: t('settings_section_care'), icon: Wrench }
      );
    }
    base.push(
      { id: 'appearance', label: t('settings_section_appearance'), icon: Palette },
      { id: 'backup', label: t('settings_section_backup'), icon: Download },
      { id: 'data', label: t('settings_section_data'), icon: Database }
    );
    return base;
  }, [isDetailed, t]);

  const groupsByTab = useMemo<Record<SettingsRailTab, SettingsGroupDescriptor[]>>(() => {
    return {
      preferences: buildGeneralGroups(props, i18n),
      views: isDetailed ? buildViewsGroups(props, i18n) : [],
      care: isDetailed ? buildCareGroups(props, i18n) : [],
      appearance: buildAppearanceGroups(props, i18n),
      backup: buildBackupGroups(props, i18n),
      data: buildDataGroups(props, i18n),
    };
  }, [props, i18n, isDetailed]);

  const normalizedSearch = settingsSearch.trim().toLowerCase();

  const searchMatchingGroups = useMemo(() => {
    if (!normalizedSearch) return [];
    const orderedGroups: SettingsGroupDescriptor[] = [];
    for (const tab of railTabs) {
      orderedGroups.push(...filterGroupsBySearch(groupsByTab[tab.id], normalizedSearch));
    }
    return orderedGroups;
  }, [normalizedSearch, railTabs, groupsByTab]);

  const totalSearchMatches = useMemo(
    () => searchMatchingGroups.reduce((sum, g) => sum + g.rows.length, 0),
    [searchMatchingGroups]
  );

  const resolvedActiveTab: SettingsRailTab =
    !isDetailed && (activeTab === 'views' || activeTab === 'care') ? 'preferences' : activeTab;

  return (
    <div className="calm-settings-shell animate-slide-up">
      <nav className="calm-settings-rail" role="tablist" aria-label={t('settings_tab_preferences')}>
        {railTabs.map((tab) => {
          const Icon = tab.icon;
          const isActive = !normalizedSearch && resolvedActiveTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              role="tab"
              id={`tab-${tab.id}`}
              aria-selected={isActive}
              aria-controls={`panel-${tab.id}`}
              onClick={() => {
                if (normalizedSearch) {
                  onSettingsSearchChange('');
                }
                onTabChange(tab.id);
              }}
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
            style={{
              position: 'absolute',
              left: '14px',
              top: '50%',
              transform: 'translateY(-50%)',
              pointerEvents: 'none',
            }}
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

        {normalizedSearch ? (
          <section aria-live="polite">
            {totalSearchMatches === 0 ? (
              <div className="calm-card" style={{ textAlign: 'center', color: 'var(--text-muted)', fontSize: '13px' }}>
                {t('settings_no_search_results')}
              </div>
            ) : (
              <>
                <p
                  style={{
                    fontSize: '12px',
                    color: 'var(--text-muted)',
                    margin: '0 0 14px 2px',
                  }}
                >
                  {t('settings_search_results_heading', { count: totalSearchMatches })}
                </p>
                <SettingsGroupList groups={searchMatchingGroups} />
              </>
            )}
          </section>
        ) : (
          <section
            id={`panel-${resolvedActiveTab}`}
            role="tabpanel"
            aria-labelledby={`tab-${resolvedActiveTab}`}
          >
            <SettingsGroupList groups={groupsByTab[resolvedActiveTab]} />

            {!isDetailed && resolvedActiveTab === 'preferences' && (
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
            )}
          </section>
        )}

        <footer className="calm-settings-footer">
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <Info size={14} color="var(--accent-primary)" />
            <div style={{ fontSize: '12px', color: 'var(--text-secondary)' }}>
              <strong style={{ color: 'var(--text-primary)' }}>PC Tracker</strong> • v{APP_VERSION} •{' '}
              {t('settings_footer_local_db')}
            </div>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '12px' }}>
            <span style={{ color: 'var(--text-muted)' }}>{t('sidebar_made_by')}</span>
            <CreatorSocialBadge align="right" triggerId="btn-settings-creator-social" />
          </div>
        </footer>
      </div>
    </div>
  );
};
