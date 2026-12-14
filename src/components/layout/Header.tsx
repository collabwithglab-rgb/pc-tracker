import React from 'react';
import { Plus, Download, Search, PanelLeft } from 'lucide-react';
import { exportDatabaseToJSON } from '../../storage';
import { saveBackupFileWithDialog } from '../../services';
import { useTranslation } from '../../locales';
import { UIModePreference } from '../../types';

export interface HeaderProps {
  title: string;
  subtitle?: string;
  uiMode?: UIModePreference;
  onChangeUIMode?: (mode: UIModePreference) => void;
  onNewMovement?: () => void;
  onQuickBackup?: () => void;
  onImportBackup?: () => void;
  onOpenWiki?: () => void;
  onOpenSearch?: () => void;
  onQuickSetup?: () => void;
  onOpenWhatsNew?: () => void;
  hasUpdateAvailable?: boolean;
  isSidebarCollapsed?: boolean;
  onExpandSidebar?: () => void;
}

export const Header: React.FC<HeaderProps> = ({
  title,
  subtitle,
  uiMode = 'overview',
  onChangeUIMode,
  onNewMovement,
  onQuickBackup,
  onOpenSearch,
  isSidebarCollapsed = false,
  onExpandSidebar,
}) => {
  const { t } = useTranslation();

  const handleFallbackBackup = async () => {
    try {
      const jsonString = await exportDatabaseToJSON();
      const today = new Date().toISOString().split('T')[0];
      const filename = `pc-tracker-backup-${today}.json`;
      await saveBackupFileWithDialog(filename, jsonString);
    } catch (err) {
      console.error('[Header] Backup error:', err);
    }
  };

  return (
    <header className="strata-header">
      <div className="strata-header-left">
        {isSidebarCollapsed && onExpandSidebar && (
          <button
            type="button"
            onClick={onExpandSidebar}
            className="strata-sidebar-toggle-btn micro-press"
            title={t('sidebar_expand_tooltip')}
            aria-label={t('sidebar_expand_tooltip')}
            aria-expanded={false}
            id="btn-header-expand-sidebar"
          >
            <PanelLeft size={16} />
          </button>
        )}
        <h1 className="strata-header-title">{title}</h1>
        {subtitle && <span className="strata-header-subtitle">{subtitle}</span>}
      </div>

      <div className="strata-header-actions">
        {onOpenSearch && (
          <button
            type="button"
            onClick={onOpenSearch}
            className="strata-pill-btn micro-press"
            title={`${t('header_search_placeholder')} (Ctrl+K)`}
            id="btn-header-search"
            aria-label={t('header_search_short')}
          >
            <Search size={14} style={{ color: 'var(--text-muted)' }} />
            <span className="strata-header-search-label">{t('header_search_short')}</span>
            <kbd className="strata-kbd strata-header-search-kbd">Ctrl+K</kbd>
          </button>
        )}

        {onChangeUIMode && (
          <div
            className="mode-segmented-control"
            role="radiogroup"
            aria-label={t('header_mode_switch_aria')}
            id="ui-mode-switch"
          >
            <button
              type="button"
              role="radio"
              aria-checked={uiMode === 'overview'}
              onClick={() => onChangeUIMode('overview')}
              className={`mode-segment-btn micro-press ${uiMode === 'overview' ? 'active' : ''}`}
              title={t('ui_mode_overview_desc')}
              id="btn-mode-overview"
            >
              {t('ui_mode_overview')}
            </button>
            <button
              type="button"
              role="radio"
              aria-checked={uiMode === 'detailed'}
              onClick={() => onChangeUIMode('detailed')}
              className={`mode-segment-btn micro-press ${uiMode === 'detailed' ? 'active' : ''}`}
              title={t('ui_mode_detailed_desc')}
              id="btn-mode-detailed"
            >
              {t('ui_mode_detailed')}
            </button>
          </div>
        )}

        <button
          type="button"
          onClick={onQuickBackup || handleFallbackBackup}
          className="strata-pill-btn micro-press"
          title={t('header_tooltip_quick_backup')}
          id="btn-header-backup-json"
        >
          <Download size={14} />
          <span className="strata-header-backup-label">{t('header_backup_short')}</span>
        </button>

        {onNewMovement && (
          <button
            type="button"
            className="strata-pill-btn-primary micro-press"
            onClick={onNewMovement}
            title={t('header_tooltip_new_movement')}
            id="btn-header-new-movement"
          >
            <Plus size={14} strokeWidth={2.4} />
            <span>{t('header_new_movement').replace(/^\+\s*/, '')}</span>
          </button>
        )}
      </div>
    </header>
  );
};
