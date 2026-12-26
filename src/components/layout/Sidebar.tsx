import React, { useState, useEffect, useRef } from 'react';
import {
  LayoutDashboard,
  Cpu,
  Archive,
  ArrowUpRight,
  BarChart3,
  Settings,
  Terminal,
  LucideIcon,
  History,
  Tag,
  Wrench,
  BookOpen,
  MoreHorizontal,
  Sparkles,
  Upload,
  SlidersHorizontal,
  PanelLeft,
} from 'lucide-react';
import { usePCStore } from '../../store';
import { useTranslation } from '../../locales';
import { APP_VERSION_LABEL } from '../../constants/version';
import { NavSection, UIModePreference } from '../../types';
import { CreatorSocialBadge } from '../common/CreatorSocialBadge';
import appLogoUrl from '../../assets/app-logo.png';

export type { NavSection };

interface SidebarProps {
  currentSection: NavSection;
  onSelectSection: (section: NavSection) => void;
  uiMode?: UIModePreference;
  onChangeUIMode?: (mode: UIModePreference) => void;
  hasUpdateAvailable?: boolean;
  onOpenWhatsNew?: () => void;
  onQuickSetup?: () => void;
  onOpenAiAssistant?: () => void;
  onImportBackup?: () => void;
  onOpenWiki?: () => void;
  isCollapsed?: boolean;
  onToggleCollapse?: () => void;
}

interface NavItemDef {
  id: NavSection;
  label: string;
  icon: LucideIcon;
  badge?: number;
}

interface NavGroupDef {
  label: string;
  items: NavItemDef[];
}

export const Sidebar: React.FC<SidebarProps> = ({
  currentSection,
  onSelectSection,
  uiMode = 'overview',
  onChangeUIMode,
  hasUpdateAvailable = false,
  onOpenWhatsNew,
  onQuickSetup,
  onOpenAiAssistant,
  onImportBackup,
  onOpenWiki,
  isCollapsed = false,
  onToggleCollapse,
}) => {
  const { settings, components, currentRigCost, getComponentComputed, getInstalledComponents } = usePCStore();
  const { t, formatCurrency } = useTranslation();
  const [isMoreOpen, setIsMoreOpen] = useState(false);
  const moreContainerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!isMoreOpen) return;
    const handleClickOutside = (e: MouseEvent) => {
      if (moreContainerRef.current && !moreContainerRef.current.contains(e.target as Node)) {
        setIsMoreOpen(false);
      }
    };
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setIsMoreOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [isMoreOpen]);

  const installedCount = getInstalledComponents().length;
  const inStorageCount = components.filter(
    (c) => getComponentComputed(c.id)?.status === 'IN_STORAGE'
  ).length;

  const OVERVIEW_ITEMS: NavItemDef[] = [
    { id: 'dashboard', label: t('nav_dashboard'), icon: LayoutDashboard },
    { id: 'current-rig', label: t('nav_current_rig'), icon: Cpu },
    { id: 'archive', label: t('nav_archive'), icon: Archive },
    { id: 'settings', label: t('nav_settings'), icon: Settings },
  ];

  const DETAILED_GROUPS: NavGroupDef[] = [
    {
      label: t('nav_group_overview'),
      items: [
        { id: 'dashboard', label: t('nav_dashboard'), icon: LayoutDashboard },
      ],
    },
    {
      label: t('nav_group_computer'),
      items: [
        { id: 'current-rig', label: t('nav_current_rig'), icon: Cpu },
        { id: 'time-travel', label: t('nav_time_travel'), icon: History },
        { id: 'upgrades', label: t('nav_upgrades'), icon: ArrowUpRight },
      ],
    },
    {
      label: t('nav_group_market'),
      items: [
        { id: 'archive', label: t('nav_archive'), icon: Archive },
        {
          id: 'marketplace',
          label: t('nav_marketplace'),
          icon: Tag,
          badge: inStorageCount > 0 ? inStorageCount : undefined,
        },
      ],
    },
    {
      label: t('nav_group_system'),
      items: [
        { id: 'stats', label: t('nav_stats'), icon: BarChart3 },
        { id: 'maintenance', label: t('nav_maintenance'), icon: Wrench },
        { id: 'wiki', label: t('nav_wiki'), icon: BookOpen },
        { id: 'settings', label: t('nav_settings'), icon: Settings },
      ],
    },
  ];

  const renderNavItem = (item: NavItemDef) => {
    const Icon = item.icon;
    const isActive = currentSection === item.id;
    return (
      <button
        key={item.id}
        type="button"
        onClick={() => onSelectSection(item.id)}
        className={`calm-nav-item sidebar-nav-item ${isActive ? 'active' : ''}`}
        id={`sidebar-nav-${item.id}`}
      >
        <Icon size={17} style={isActive ? styles.iconActive : styles.iconInactive} />
        <span style={{ flex: 1, minWidth: 0, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
          {item.label}
        </span>
        {item.badge !== undefined && item.badge > 0 && (
          <span
            className="sidebar-nav-badge"
            title={t('sidebar_in_storage_badge_tooltip', { count: item.badge })}
          >
            {item.badge}
          </span>
        )}
        {item.id === 'settings' && hasUpdateAvailable && (
          <span
            className="sidebar-update-dot"
            title={t('sidebar_update_available')}
          />
        )}
      </button>
    );
  };

  return (
    <aside
      className={`calm-sidebar ${isCollapsed ? 'is-collapsed' : ''}`}
      aria-hidden={isCollapsed}
    >
      <div className="calm-sidebar-inner">
        {/* Brand Header — Clean single-line layout + collapse toggle */}
        <div className="calm-sidebar-brand">
          <div style={styles.brandLeft}>
            <div style={styles.brandIconWrapper}>
              <img src={appLogoUrl} alt="" aria-hidden="true" style={styles.brandLogoImg} />
            </div>
            <div style={styles.brandTitle} title={settings.rigName || 'PC TRACKER'}>
              {settings.rigName ? settings.rigName.toUpperCase() : 'PC TRACKER'}
            </div>
          </div>

          {onToggleCollapse && (
            <button
              type="button"
              onClick={onToggleCollapse}
              className="calm-sidebar-toggle-btn micro-press"
              title={t('sidebar_collapse_tooltip')}
              aria-label={t('sidebar_collapse_tooltip')}
              aria-expanded={!isCollapsed}
              id="btn-sidebar-collapse"
              tabIndex={isCollapsed ? -1 : 0}
            >
              <PanelLeft size={16} />
            </button>
          )}
        </div>

      {/* Mode-Aware Navigation */}
      <nav className="calm-sidebar-nav" aria-label={t('sidebar_aria_main_nav')}>
        {uiMode === 'overview' ? (
          <div style={styles.navGroup}>
            {OVERVIEW_ITEMS.map(renderNavItem)}
          </div>
        ) : (
          DETAILED_GROUPS.map((group, groupIdx) => (
            <div key={group.label} style={{ marginBottom: groupIdx < DETAILED_GROUPS.length - 1 ? '12px' : '0' }}>
              <div style={styles.navSectionLabel}>{group.label}</div>
              <div style={styles.navGroup}>
                {group.items.map(renderNavItem)}
              </div>
            </div>
          ))
        )}
      </nav>

      {/* Bottom Rig Pill + "... More" Popover */}
      <div className="calm-sidebar-bottom">
        <button
          type="button"
          className="calm-rig-pill micro-press"
          onClick={() => onSelectSection('current-rig')}
          title={t('sidebar_rig_view_pc')}
          id="btn-sidebar-rig-summary"
        >
          <div style={styles.rigPillIcon}>
            <Cpu size={15} color={installedCount > 0 ? 'var(--accent-primary)' : 'var(--text-muted)'} />
          </div>
          <div style={{ minWidth: 0, flex: 1 }}>
            <div className="calm-rig-pill-title">
              {installedCount > 0
                ? t('sidebar_rig_summary_parts', { count: installedCount })
                : t('sidebar_rig_summary_empty')}
            </div>
            <div className="calm-rig-pill-sub font-mono">
              {installedCount > 0 ? formatCurrency(currentRigCost) : t('sidebar_rig_view_pc')}
            </div>
          </div>
        </button>

        <div className="calm-more-anchor" ref={moreContainerRef}>
          {/* Floating "... More" Popover */}
          {isMoreOpen && (
            <div className="calm-more-popover" role="menu" id="sidebar-more-popover">
              {onChangeUIMode && (
                <>
                  <button
                    type="button"
                    role="menuitem"
                    className="calm-popover-item"
                    onClick={() => {
                      onChangeUIMode(uiMode === 'overview' ? 'detailed' : 'overview');
                      setIsMoreOpen(false);
                    }}
                    id="btn-more-toggle-mode"
                  >
                    <span className="calm-popover-item-left">
                      <SlidersHorizontal size={15} color="var(--accent-primary)" />
                      <span>
                        {uiMode === 'overview' ? t('ui_mode_switch_to_detailed') : t('ui_mode_switch_to_overview')}
                      </span>
                    </span>
                    {uiMode === 'overview' && (
                      <span className="calm-popover-badge">{t('ui_mode_badge_more_tools')}</span>
                    )}
                  </button>
                  <div className="calm-popover-divider" />
                </>
              )}

              {onQuickSetup && (
                <button
                  type="button"
                  role="menuitem"
                  className="calm-popover-item"
                  onClick={() => {
                    setIsMoreOpen(false);
                    onQuickSetup();
                  }}
                  id="btn-more-quick-setup"
                >
                  <span className="calm-popover-item-left">
                    <Sparkles size={15} />
                    <span>{t('header_quick_setup')}</span>
                  </span>
                </button>
              )}

              {onOpenAiAssistant && (
                <button
                  type="button"
                  role="menuitem"
                  className="calm-popover-item"
                  onClick={() => {
                    setIsMoreOpen(false);
                    onOpenAiAssistant();
                  }}
                  id="btn-more-ai-assistant"
                >
                  <span className="calm-popover-item-left">
                    <Terminal size={15} color="var(--accent-primary)" />
                    <span>{t('ai_entry_sidebar_more')}</span>
                  </span>
                </button>
              )}

              {onImportBackup && (
                <button
                  type="button"
                  role="menuitem"
                  className="calm-popover-item"
                  onClick={() => {
                    setIsMoreOpen(false);
                    onImportBackup();
                  }}
                  id="btn-more-import-json"
                >
                  <span className="calm-popover-item-left">
                    <Upload size={15} />
                    <span>{t('header_import_json')}</span>
                  </span>
                </button>
              )}

              {onOpenWiki && (
                <button
                  type="button"
                  role="menuitem"
                  className="calm-popover-item"
                  onClick={() => {
                    setIsMoreOpen(false);
                    onOpenWiki();
                  }}
                  id="btn-more-wiki"
                >
                  <span className="calm-popover-item-left">
                    <BookOpen size={15} />
                    <span>{t('header_wiki_guide')}</span>
                  </span>
                </button>
              )}

              {onOpenWhatsNew && (
                <button
                  type="button"
                  role="menuitem"
                  className="calm-popover-item"
                  onClick={() => {
                    setIsMoreOpen(false);
                    onOpenWhatsNew();
                  }}
                  id="btn-more-whats-new"
                >
                  <span className="calm-popover-item-left">
                    <Sparkles size={15} />
                    <span>{t('header_whats_new')}</span>
                  </span>
                  <span style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}>
                    <span className="calm-popover-badge">{APP_VERSION_LABEL}</span>
                    {hasUpdateAvailable && (
                      <span className="sidebar-update-dot" style={{ width: '6px', height: '6px', marginLeft: 0 }} />
                    )}
                  </span>
                </button>
              )}
            </div>
          )}

          <button
            type="button"
            className={`calm-nav-item ${isMoreOpen ? 'active' : ''}`}
            onClick={() => setIsMoreOpen((prev) => !prev)}
            aria-expanded={isMoreOpen}
            aria-haspopup="menu"
            id="btn-sidebar-more"
          >
            <MoreHorizontal size={17} style={isMoreOpen ? styles.iconActive : styles.iconInactive} />
            <span style={{ flex: 1 }}>{t('sidebar_more')}</span>
            {hasUpdateAvailable && (
              <span className="sidebar-update-dot" title={t('sidebar_update_available')} />
            )}
          </button>
        </div>

        {/* Minimal Footer & Personal Signature */}
        <div style={styles.footerMeta}>
          <div style={styles.dbStatus}>
            <span style={styles.statusDot} />
            <span>{t('sidebar_local_db')}</span>
          </div>
          <span style={styles.versionText}>{APP_VERSION_LABEL}</span>
        </div>

        <div style={styles.signature}>
          <span style={styles.signatureLabel}>{t('sidebar_made_by')}</span>
          <CreatorSocialBadge align="right" triggerId="btn-sidebar-creator-social" />
        </div>
      </div>
      </div>
    </aside>
  );
};

const styles: Record<string, React.CSSProperties> = {
  brandLeft: {
    display: 'flex',
    alignItems: 'center',
    gap: '10px',
    minWidth: 0,
    flex: 1,
    overflow: 'hidden',
  },
  brandIconWrapper: {
    width: '32px',
    height: '32px',
    borderRadius: '8px',
    overflow: 'hidden',
    backgroundColor: '#0c111b',
    border: '1px solid var(--border-subtle)',
    boxShadow: 'var(--rim-highlight)',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
  },
  brandLogoImg: {
    width: '100%',
    height: '100%',
    objectFit: 'cover',
    display: 'block',
  },
  brandTitle: {
    fontFamily: 'var(--font-heading)',
    fontWeight: 700,
    fontSize: '15px',
    color: 'var(--text-primary)',
    letterSpacing: '0.025em',
    lineHeight: 1.2,
    whiteSpace: 'nowrap',
    overflow: 'hidden',
    textOverflow: 'ellipsis',
  },
  navSectionLabel: {
    fontSize: '11px',
    fontWeight: 600,
    textTransform: 'uppercase',
    letterSpacing: '0.06em',
    color: 'var(--text-muted)',
    padding: '6px 12px 4px',
  },
  navGroup: {
    display: 'flex',
    flexDirection: 'column',
    gap: '3px',
  },
  iconActive: {
    color: 'var(--text-primary)',
    flexShrink: 0,
  },
  iconInactive: {
    color: 'var(--text-muted)',
    flexShrink: 0,
  },
  rigPillIcon: {
    width: '28px',
    height: '28px',
    borderRadius: 'var(--radius-md)',
    backgroundColor: 'var(--bg-surface)',
    border: '1px solid var(--border-subtle)',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
  },
  footerMeta: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: '8px',
    padding: '6px 4px 2px',
  },
  dbStatus: {
    display: 'flex',
    alignItems: 'center',
    gap: '7px',
    fontSize: '11px',
    color: 'var(--text-muted)',
  },
  statusDot: {
    width: '6px',
    height: '6px',
    borderRadius: '50%',
    backgroundColor: 'var(--accent-emerald)',
  },
  versionText: {
    fontFamily: 'var(--font-mono)',
    fontSize: '11px',
    color: 'var(--text-muted)',
  },
  signature: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: '8px',
    padding: '8px 4px 0',
    borderTop: '1px solid var(--border-subtle)',
    fontSize: '11px',
  },
  signatureLabel: {
    color: 'var(--text-muted)',
  },
};
