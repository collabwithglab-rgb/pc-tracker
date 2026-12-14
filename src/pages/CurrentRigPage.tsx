import React, { useMemo, useState } from 'react';
import { usePCStore } from '../store';
import { formatDate } from '../utils';
import {
  Component,
  ComponentCategory,
  InstallEvent,
} from '../types';
import {
  Plus,
  ArrowRightLeft,
  Package,
  Wrench,
  Clock,
  MapPin,
  Bookmark,
  Sparkles,
  Share2,
  BookOpen,
  GitCompare,
  LayoutGrid,
  List,
} from 'lucide-react';
import { CheckpointModal } from '../components/checkpoint';
import { PowerBudgetCard } from '../components/power';
import { ComponentIcon } from '../components/common/ComponentIcon';
import { computeRigPowerBudgetFromInstalled } from '../domain';
import { useTranslation, getCategoryLabel } from '../locales';

interface CurrentRigPageProps {
  onSelectComponent: (componentId: string) => void;
  onOpenInstallModal: (category?: ComponentCategory) => void;
  onOpenUninstallModal: (component: Component) => void;
  onOpenReplaceModal: (component: Component, lastInstallEvent?: InstallEvent) => void;
  onOpenQuickSetup?: () => void;
  onOpenExportModal?: () => void;
  onOpenWikiArticle?: (articleId: string) => void;
  onOpenComparison?: (sourceA?: string, sourceB?: string) => void;
}

const HARDWARE_PRIORITY: Record<ComponentCategory, number> = {
  cpu: 1,
  gpu: 2,
  motherboard: 3,
  ram: 4,
  storage: 5,
  cooling: 6,
  psu: 7,
  case: 8,
  monitor: 9,
  peripherals: 10,
  accessories: 11,
  other: 12,
};

const CORE_CATEGORIES: Set<ComponentCategory> = new Set(['cpu', 'gpu', 'motherboard', 'ram']);
const STORAGE_COOLING_CATEGORIES: Set<ComponentCategory> = new Set(['storage', 'cooling']);
const POWER_CHASSIS_CATEGORIES: Set<ComponentCategory> = new Set(['psu', 'case']);
const INTERNAL_CATEGORIES: Set<ComponentCategory> = new Set([
  'cpu',
  'gpu',
  'motherboard',
  'ram',
  'storage',
  'cooling',
  'psu',
  'case',
]);
const DESK_CATEGORIES: Set<ComponentCategory> = new Set([
  'monitor',
  'peripherals',
  'accessories',
  'other',
]);

const CORE_ESSENTIAL_CATEGORIES: ComponentCategory[] = [
  'cpu',
  'gpu',
  'motherboard',
  'ram',
  'storage',
  'psu',
  'case',
];

const CATEGORY_ACCENT_VAR: Record<ComponentCategory, string> = {
  cpu: 'var(--cat-cpu)',
  gpu: 'var(--cat-gpu)',
  motherboard: 'var(--cat-motherboard)',
  ram: 'var(--cat-ram)',
  storage: 'var(--cat-storage)',
  psu: 'var(--cat-psu)',
  cooling: 'var(--cat-cooling)',
  case: 'var(--cat-case)',
  monitor: 'var(--cat-monitor)',
  peripherals: 'var(--cat-peripherals)',
  accessories: 'var(--cat-accessories)',
  other: 'var(--cat-other)',
};

type RigZoneFilter = 'all' | 'internals' | 'desk';
type DetailedRigLayout = 'cards' | 'list';

export const CurrentRigPage: React.FC<CurrentRigPageProps> = ({
  onSelectComponent,
  onOpenInstallModal,
  onOpenUninstallModal,
  onOpenReplaceModal,
  onOpenQuickSetup,
  onOpenExportModal,
  onOpenWikiArticle,
  onOpenComparison,
}) => {
  const { getInstalledComponents, isLoading, settings, currentRigCost } = usePCStore();
  const { t, currentLocale, formatCurrency } = useTranslation();
  const [isSaveCheckpointOpen, setIsSaveCheckpointOpen] = useState<boolean>(false);
  const [showEmptySlotsInOverview, setShowEmptySlotsInOverview] = useState<boolean>(false);
  const [zoneFilter, setZoneFilter] = useState<RigZoneFilter>('all');
  const [detailedLayout, setDetailedLayout] = useState<DetailedRigLayout>('cards');

  const isOverview = settings.uiMode !== 'detailed';
  const installedItems = getInstalledComponents();

  const sortedInstalled = useMemo(() => {
    return [...installedItems].sort((a, b) => {
      const pA = HARDWARE_PRIORITY[a.component.category] ?? 99;
      const pB = HARDWARE_PRIORITY[b.component.category] ?? 99;
      if (pA !== pB) return pA - pB;
      return a.component.name.localeCompare(b.component.name);
    });
  }, [installedItems]);

  const installedComponents = useMemo(
    () => sortedInstalled.map((item) => item.component),
    [sortedInstalled]
  );

  const powerBudget = useMemo(
    () => computeRigPowerBudgetFromInstalled(installedComponents, undefined, currentLocale),
    [installedComponents, currentLocale]
  );

  const installedCategories = useMemo(
    () => new Set(sortedInstalled.map((i) => i.component.category)),
    [sortedInstalled]
  );

  const missingCoreCategories = useMemo(
    () => CORE_ESSENTIAL_CATEGORIES.filter((cat) => !installedCategories.has(cat)),
    [installedCategories]
  );

  const internalItems = useMemo(
    () => sortedInstalled.filter((item) => INTERNAL_CATEGORIES.has(item.component.category)),
    [sortedInstalled]
  );

  const deskItems = useMemo(
    () => sortedInstalled.filter((item) => DESK_CATEGORIES.has(item.component.category)),
    [sortedInstalled]
  );

  const coreItems = useMemo(
    () => sortedInstalled.filter((item) => CORE_CATEGORIES.has(item.component.category)),
    [sortedInstalled]
  );

  const storageCoolingItems = useMemo(
    () => sortedInstalled.filter((item) => STORAGE_COOLING_CATEGORIES.has(item.component.category)),
    [sortedInstalled]
  );

  const powerChassisItems = useMemo(
    () => sortedInstalled.filter((item) => POWER_CHASSIS_CATEGORIES.has(item.component.category)),
    [sortedInstalled]
  );

  // Overview Spotlight: CPU + GPU pair ONLY when both exist (guarantees balanced 2-column symmetry)
  const overviewSpotlight = useMemo(() => {
    const cpu = internalItems.find((i) => i.component.category === 'cpu');
    const gpu = internalItems.find((i) => i.component.category === 'gpu');
    if (cpu && gpu) return [cpu, gpu];
    return [];
  }, [internalItems]);

  const overviewSpotlightIds = useMemo(
    () => new Set(overviewSpotlight.map((i) => i.component.id)),
    [overviewSpotlight]
  );

  const overviewRemainingInternals = useMemo(
    () => internalItems.filter((i) => !overviewSpotlightIds.has(i.component.id)),
    [internalItems, overviewSpotlightIds]
  );

  const sumCost = (list: typeof sortedInstalled) =>
    list.reduce((acc, item) => acc + (item.computed.totalPurchaseCost || 0), 0);

  if (isLoading) {
    return <div style={{ padding: '32px', color: 'var(--text-secondary)' }}>{t('current_rig_loading')}</div>;
  }

  const diffYears = settings.buildYear ? Math.max(0, new Date().getFullYear() - settings.buildYear) : 0;
  const buildAgeText =
    diffYears <= 0
      ? t('current_rig_build_age_fresh')
      : diffYears === 1
      ? t('current_rig_build_age_one_year')
      : t('current_rig_build_age_years', { years: diffYears });

  const buildSummaryText =
    sortedInstalled.length === 0
      ? t('current_rig_no_components')
      : settings.buildYear
      ? settings.rigName
        ? t('current_rig_build_info_named', {
            name: settings.rigName,
            year: settings.buildYear,
            age: buildAgeText,
          })
        : t('current_rig_build_info_unnamed', {
            year: settings.buildYear,
            age: buildAgeText,
          })
      : settings.rigName
      ? t('current_rig_assembled_named', { name: settings.rigName })
      : t('current_rig_assembled_unnamed');

  const renderMissingSlotsStrip = () => {
    if (missingCoreCategories.length === 0) return null;
    if (isOverview && sortedInstalled.length > 0 && !showEmptySlotsInOverview) return null;

    return (
      <section className="rig-missing-strip animate-slide-up" aria-label={t('current_rig_missing_slots_title')}>
        <span className="rig-missing-label">{t('current_rig_missing_slots_title')}</span>
        <div className="rig-missing-pills">
          {missingCoreCategories.map((cat) => {
            const label = getCategoryLabel(cat, t);
            return (
              <button
                key={cat}
                type="button"
                onClick={() => onOpenInstallModal(cat)}
                className="rig-missing-pill micro-press"
                title={t('current_rig_slot_install_tooltip', { category: label })}
              >
                <ComponentIcon category={cat} size={13} />
                <span>{label}</span>
                <Plus size={12} color="var(--accent-primary)" />
              </button>
            );
          })}
        </div>
      </section>
    );
  };

  const renderSpecRow = (item: (typeof sortedInstalled)[number], showCostPerDay: boolean) => {
    const categoryLabel = getCategoryLabel(item.component.category, t);
    const installDateText = formatDate(
      item.computed.lastInstallDate || item.lastInstallEvent?.date,
      settings.dateFormat
    );
    const slotText = item.lastInstallEvent?.slotOrLocation;

    return (
      <div
        key={item.component.id}
        className="rig-spec-row"
        onClick={() => onSelectComponent(item.component.id)}
        role="button"
        tabIndex={0}
        onKeyDown={(e) => {
          if (e.key === 'Enter') onSelectComponent(item.component.id);
        }}
        title={t('dashboard_view_detail_title', { name: item.component.name })}
        aria-label={`${item.component.name}, ${categoryLabel}, ${t('status_in_use')}`}
      >
        <div className="rig-spec-identity">
          <div className="rig-synthesis-icon" data-category={item.component.category} style={{ width: '34px', height: '34px', flexShrink: 0 }}>
            <ComponentIcon category={item.component.category} name={item.component.name} size={16} />
          </div>
          <div className="rig-spec-names">
            <span className="rig-spec-title">{item.component.name}</span>
            <span className="rig-spec-sub">
              {categoryLabel}
              {item.component.brand ? ` • ${item.component.brand}` : ''}
              {item.component.model ? ` ${item.component.model}` : ''}
            </span>
          </div>
        </div>

        <div className="rig-spec-meta">
          {slotText && <span className="rig-spec-slot">{slotText}</span>}
          {slotText && <span className="rig-spec-sep">•</span>}
          <span>
            {showCostPerDay && item.computed.costPerDayInUse !== null
              ? `${t('dashboard_rig_days_in_use', { days: item.computed.daysInUse })} • ${t('current_rig_cost_per_day_short', { cost: formatCurrency(item.computed.costPerDayInUse) })}`
              : t('current_rig_installed_date_days', { date: installDateText, days: item.computed.daysInUse })}
          </span>
        </div>

        <div className="rig-spec-price font-mono">
          {item.computed.totalPurchaseCost > 0 ? formatCurrency(item.computed.totalPurchaseCost) : '—'}
        </div>

        <div className="rig-spec-actions" onClick={(e) => e.stopPropagation()}>
          <button
            type="button"
            onClick={() => onOpenReplaceModal(item.component, item.lastInstallEvent)}
            className="rig-mini-action-btn micro-press"
            title={t('current_rig_action_replace_tooltip')}
            aria-label={t('current_rig_action_replace')}
          >
            <ArrowRightLeft size={13} />
          </button>
          <button
            type="button"
            onClick={() => onOpenUninstallModal(item.component)}
            className="rig-mini-action-btn rig-mini-action-warn micro-press"
            title={t('current_rig_action_uninstall_tooltip')}
            aria-label={t('current_rig_action_uninstall')}
          >
            <Package size={13} />
          </button>
        </div>
      </div>
    );
  };

  const renderDeskSection = () => {
    if (deskItems.length === 0) return null;
    const deskCost = sumCost(deskItems);

    return (
      <section className="calm-card rig-section-card animate-slide-up" aria-label={t('current_rig_group_peripherals_title')}>
        <div className="calm-section-header" style={{ marginBottom: '12px' }}>
          <div>
            <h2 className="calm-section-title">
              <span>{t('current_rig_group_peripherals_title')}</span>
              <span className="rig-count-chip">{t('current_rig_parts_count', { count: deskItems.length })}</span>
            </h2>
            {!isOverview && (
              <p className="calm-section-sub">{t('current_rig_group_peripherals_desc')}</p>
            )}
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            {deskCost > 0 && (
              <span className="font-mono rig-subtotal-label">{formatCurrency(deskCost)}</span>
            )}
            <button
              type="button"
              onClick={() => onOpenInstallModal('monitor')}
              className="btn btn-ghost micro-press"
              style={{ fontSize: '12px', padding: '4px 10px' }}
            >
              <Plus size={13} />
              <span>{t('current_rig_add_part_btn')}</span>
            </button>
          </div>
        </div>

        <div className="rig-desk-grid">
          {deskItems.map((item) => {
            const categoryLabel = getCategoryLabel(item.component.category, t);
            return (
              <div
                key={item.component.id}
                className="rig-desk-tile"
                onClick={() => onSelectComponent(item.component.id)}
                role="button"
                tabIndex={0}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') onSelectComponent(item.component.id);
                }}
              >
                <div className="rig-desk-tile-top">
                  <div style={{ display: 'flex', alignItems: 'center', gap: '10px', minWidth: 0 }}>
                    <div className="rig-synthesis-icon" data-category={item.component.category} style={{ width: '32px', height: '32px', flexShrink: 0 }}>
                      <ComponentIcon category={item.component.category} name={item.component.name} size={15} />
                    </div>
                    <div style={{ minWidth: 0 }}>
                      <span
                        className="rig-cat-eyebrow"
                        style={{ color: CATEGORY_ACCENT_VAR[item.component.category] }}
                      >
                        {categoryLabel}
                      </span>
                      <div className="rig-desk-name">{item.component.name}</div>
                    </div>
                  </div>
                  {item.computed.totalPurchaseCost > 0 && (
                    <span className="font-mono rig-desk-price">
                      {formatCurrency(item.computed.totalPurchaseCost)}
                    </span>
                  )}
                </div>

                <div className="rig-desk-tile-foot">
                  <span className="rig-desk-meta">
                    {item.lastInstallEvent?.slotOrLocation ? `${item.lastInstallEvent.slotOrLocation} • ` : ''}
                    {t('dashboard_rig_days_in_use', { days: item.computed.daysInUse })}
                  </span>
                  <div className="rig-desk-actions" onClick={(e) => e.stopPropagation()}>
                    <button
                      type="button"
                      onClick={() => onOpenReplaceModal(item.component, item.lastInstallEvent)}
                      className="rig-mini-action-btn micro-press"
                      title={t('current_rig_action_replace_tooltip')}
                      aria-label={t('current_rig_action_replace')}
                    >
                      <ArrowRightLeft size={12} />
                    </button>
                    <button
                      type="button"
                      onClick={() => onOpenUninstallModal(item.component)}
                      className="rig-mini-action-btn rig-mini-action-warn micro-press"
                      title={t('current_rig_action_uninstall_tooltip')}
                      aria-label={t('current_rig_action_uninstall')}
                    >
                      <Package size={12} />
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </section>
    );
  };

  return (
    <div className="rig-page-container">
      {/* Top Identity & Actions Bar */}
      {isOverview ? (
        <div className="calm-status-bar rig-status-bar-deck animate-slide-up">
          <div className="rig-status-top-row">
            <div className="rig-summary-left">
              <div className="rig-summary-count">
                <span className="font-mono rig-count-num">{sortedInstalled.length}</span>
                <span className="rig-count-label">{t('current_rig_count_label')}</span>
              </div>
              {sortedInstalled.length > 0 && currentRigCost > 0 && (
                <>
                  <div className="rig-summary-divider" />
                  <span className="font-mono rig-summary-cost">{formatCurrency(currentRigCost)}</span>
                </>
              )}
              <div className="rig-summary-divider" />
              <p className="rig-summary-text">{buildSummaryText}</p>
            </div>

            <button
              type="button"
              onClick={() => onOpenInstallModal()}
              className="calm-pill-btn-primary micro-press"
              id="btn-current-rig-install"
              style={{ flexShrink: 0 }}
            >
              <Wrench size={14} />
              <span>{t('current_rig_install_btn')}</span>
            </button>
          </div>

          {((internalItems.length > 0 && deskItems.length > 0) || (sortedInstalled.length > 0 && missingCoreCategories.length > 0)) && (
            <div className="rig-status-toolbar-row">
              {internalItems.length > 0 && deskItems.length > 0 && (
                <div className="mode-segmented-control" role="tablist">
                  <button
                    type="button"
                    role="tab"
                    aria-selected={zoneFilter === 'all'}
                    className={`mode-segment-btn ${zoneFilter === 'all' ? 'active' : ''}`}
                    onClick={() => setZoneFilter('all')}
                  >
                    {t('current_rig_filter_all', { count: sortedInstalled.length })}
                  </button>
                  <button
                    type="button"
                    role="tab"
                    aria-selected={zoneFilter === 'internals'}
                    className={`mode-segment-btn ${zoneFilter === 'internals' ? 'active' : ''}`}
                    onClick={() => setZoneFilter('internals')}
                  >
                    {t('current_rig_filter_internals', { count: internalItems.length })}
                  </button>
                  <button
                    type="button"
                    role="tab"
                    aria-selected={zoneFilter === 'desk'}
                    className={`mode-segment-btn ${zoneFilter === 'desk' ? 'active' : ''}`}
                    onClick={() => setZoneFilter('desk')}
                  >
                    {t('current_rig_filter_desk', { count: deskItems.length })}
                  </button>
                </div>
              )}

              {sortedInstalled.length > 0 && missingCoreCategories.length > 0 && (
                <button
                  type="button"
                  onClick={() => setShowEmptySlotsInOverview((prev) => !prev)}
                  className="calm-pill-btn micro-press"
                  id="btn-current-rig-toggle-empty"
                >
                  <span>
                    {showEmptySlotsInOverview
                      ? t('current_rig_overview_hide_empty')
                      : t('current_rig_overview_show_empty', { count: missingCoreCategories.length })}
                  </span>
                </button>
              )}
            </div>
          )}
        </div>
      ) : (
        <div className="calm-status-bar rig-status-bar-deck animate-slide-up">
          <div className="rig-status-top-row">
            <div className="rig-summary-left">
              <div className="rig-summary-count">
                <span className="font-mono rig-count-num">{sortedInstalled.length}</span>
                <span className="rig-count-label">{t('current_rig_count_label')}</span>
              </div>
              {sortedInstalled.length > 0 && currentRigCost > 0 && (
                <>
                  <div className="rig-summary-divider" />
                  <span className="font-mono rig-summary-cost">{formatCurrency(currentRigCost)}</span>
                </>
              )}
              <div className="rig-summary-divider" />
              <p className="rig-summary-text">{buildSummaryText}</p>
            </div>

            <button
              type="button"
              onClick={() => onOpenInstallModal()}
              className="calm-pill-btn-primary micro-press"
              style={{ flexShrink: 0 }}
            >
              <Wrench size={14} />
              <span>{t('current_rig_install_btn')}</span>
            </button>
          </div>

          <div className="rig-status-toolbar-row">
            {sortedInstalled.length > 0 && (
              <div className="mode-segmented-control" role="tablist">
                <button
                  type="button"
                  role="tab"
                  aria-selected={detailedLayout === 'cards'}
                  className={`mode-segment-btn ${detailedLayout === 'cards' ? 'active' : ''}`}
                  onClick={() => setDetailedLayout('cards')}
                >
                  <LayoutGrid size={13} />
                  <span>{t('current_rig_view_cards')}</span>
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={detailedLayout === 'list'}
                  className={`mode-segment-btn ${detailedLayout === 'list' ? 'active' : ''}`}
                  onClick={() => setDetailedLayout('list')}
                >
                  <List size={13} />
                  <span>{t('current_rig_view_list')}</span>
                </button>
              </div>
            )}

            <div className="rig-summary-actions">
              <button
                type="button"
                onClick={() => setIsSaveCheckpointOpen(true)}
                className="calm-pill-btn micro-press"
                title={t('current_rig_save_checkpoint_tooltip')}
              >
                <Bookmark size={14} color="var(--accent-amber)" />
                <span>{t('current_rig_save_checkpoint_btn')}</span>
              </button>

              {onOpenComparison && (
                <button
                  type="button"
                  onClick={() => onOpenComparison('current')}
                  className="calm-pill-btn micro-press"
                  title={t('current_rig_compare_tooltip')}
                  id="btn-current-rig-compare"
                >
                  <GitCompare size={14} color="var(--accent-primary)" />
                  <span>{t('current_rig_compare_btn')}</span>
                </button>
              )}

              {sortedInstalled.length > 0 && onOpenExportModal && (
                <button
                  type="button"
                  onClick={onOpenExportModal}
                  className="calm-pill-btn micro-press"
                  title={t('current_rig_export_tooltip')}
                  id="btn-current-rig-export"
                >
                  <Share2 size={14} color="var(--accent-primary)" />
                  <span>{t('current_rig_export_btn')}</span>
                </button>
              )}

              {onOpenQuickSetup && (
                <button
                  type="button"
                  onClick={onOpenQuickSetup}
                  className="calm-pill-btn micro-press"
                  title={t('current_rig_quick_setup_tooltip')}
                >
                  <Sparkles size={14} color="var(--accent-primary)" />
                  <span>{t('rig_btn_quick_setup')}</span>
                </button>
              )}

              {onOpenWikiArticle && (
                <button
                  type="button"
                  className="calm-pill-btn micro-press"
                  onClick={() => onOpenWikiArticle('first-rig-setup')}
                  title={t('current_rig_guide_tooltip')}
                >
                  <BookOpen size={13} color="var(--accent-primary)" />
                  <span>{t('current_rig_guide_btn')}</span>
                </button>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Compact Power Budget Strip (Detailed Mode) */}
      {!isOverview && sortedInstalled.length > 0 && <PowerBudgetCard budget={powerBudget} />}

      {/* Empty Rig State */}
      {sortedInstalled.length === 0 ? (
        <>
          <div className="calm-card animate-slide-up" style={{ textAlign: 'center', padding: '36px 24px' }}>
            <p style={{ color: 'var(--text-muted)', fontSize: '14px', marginBottom: '16px' }}>
              {t('current_rig_no_components')}
            </p>
            <div style={{ display: 'flex', justifyContent: 'center', gap: '10px', flexWrap: 'wrap' }}>
              {onOpenQuickSetup && (
                <button type="button" onClick={onOpenQuickSetup} className="calm-pill-btn-primary micro-press">
                  <Sparkles size={14} />
                  <span>{t('rig_btn_quick_setup')}</span>
                </button>
              )}
              <button type="button" onClick={() => onOpenInstallModal()} className="calm-pill-btn micro-press">
                <Wrench size={14} />
                <span>{t('current_rig_install_btn')}</span>
              </button>
            </div>
          </div>
          {renderMissingSlotsStrip()}
        </>
      ) : isOverview ? (
        /* =====================================================================
           OVERVIEW MODE: Spotlight CPU+GPU Duo + Unified Internal Spec Sheet + Desk
           ===================================================================== */
        <>
          {zoneFilter !== 'desk' && overviewSpotlight.length === 2 && (
            <div className="rig-spotlight-duo animate-slide-up">
              {overviewSpotlight.map((item) => {
                const categoryLabel = getCategoryLabel(item.component.category, t);
                const installDateText = formatDate(
                  item.computed.lastInstallDate || item.lastInstallEvent?.date,
                  settings.dateFormat
                );
                return (
                  <div
                    key={item.component.id}
                    className="rig-spotlight-card card-interactive"
                    onClick={() => onSelectComponent(item.component.id)}
                    role="button"
                    tabIndex={0}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') onSelectComponent(item.component.id);
                    }}
                  >
                    <div className="rig-spotlight-top">
                      <div style={{ display: 'flex', alignItems: 'center', gap: '9px' }}>
                        <div className="rig-synthesis-icon" data-category={item.component.category} style={{ width: '32px', height: '32px' }}>
                          <ComponentIcon category={item.component.category} name={item.component.name} size={15} />
                        </div>
                        <span
                          className="rig-cat-eyebrow"
                          style={{ color: CATEGORY_ACCENT_VAR[item.component.category] }}
                        >
                          {categoryLabel}
                        </span>
                      </div>
                      {item.computed.totalPurchaseCost > 0 && (
                        <span className="font-mono rig-spotlight-price">
                          {formatCurrency(item.computed.totalPurchaseCost)}
                        </span>
                      )}
                    </div>

                    <div className="rig-spotlight-main">
                      <h3 className="rig-spotlight-name">{item.component.name}</h3>
                      <p className="rig-spotlight-model">
                        {item.component.brand}
                        {item.component.model ? ` • ${item.component.model}` : ''}
                        {item.lastInstallEvent?.slotOrLocation ? ` • ${item.lastInstallEvent.slotOrLocation}` : ''}
                      </p>
                    </div>

                    <div className="rig-spotlight-foot" onClick={(e) => e.stopPropagation()}>
                      <span className="rig-spotlight-meta">
                        {t('current_rig_installed_date_days', {
                          date: installDateText,
                          days: item.computed.daysInUse,
                        })}
                      </span>
                      <button
                        type="button"
                        onClick={() => onOpenReplaceModal(item.component, item.lastInstallEvent)}
                        className="rig-mini-action-btn rig-mini-action-text micro-press"
                        title={t('current_rig_action_replace_tooltip')}
                      >
                        <ArrowRightLeft size={12} />
                        <span>{t('current_rig_action_replace')}</span>
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {zoneFilter !== 'desk' && overviewRemainingInternals.length > 0 && (
            <section className="calm-card rig-section-card animate-slide-up" aria-label={t('current_rig_internals_sheet_title')}>
              <div className="calm-section-header" style={{ marginBottom: '8px' }}>
                <div>
                  <h2 className="calm-section-title">
                    <span>{t('current_rig_internals_sheet_title')}</span>
                    <span className="rig-count-chip">
                      {t('current_rig_parts_count', { count: overviewRemainingInternals.length })}
                    </span>
                  </h2>
                  <p className="calm-section-sub">{t('current_rig_internals_sheet_desc')}</p>
                </div>
                <button
                  type="button"
                  onClick={() => onOpenInstallModal('motherboard')}
                  className="btn btn-ghost micro-press"
                  style={{ fontSize: '12px', padding: '4px 10px' }}
                >
                  <Plus size={13} />
                  <span>{t('current_rig_add_part_btn')}</span>
                </button>
              </div>
              <div className="rig-spec-list">
                {overviewRemainingInternals.map((item) => renderSpecRow(item, false))}
              </div>
            </section>
          )}

          {zoneFilter !== 'internals' && renderDeskSection()}
          {renderMissingSlotsStrip()}
        </>
      ) : detailedLayout === 'list' ? (
        /* =====================================================================
           DETAILED MODE (SPEC LIST VIEW): Full Hardware Table/Rows
           ===================================================================== */
        <>
          <section className="calm-card rig-section-card animate-slide-up" aria-label={t('current_rig_full_list_title')}>
            <div className="calm-section-header" style={{ marginBottom: '8px' }}>
              <div>
                <h2 className="calm-section-title">
                  <span>{t('current_rig_full_list_title')}</span>
                  <span className="rig-count-chip">
                    {t('current_rig_parts_count', { count: sortedInstalled.length })}
                  </span>
                </h2>
                <p className="calm-section-sub">{t('current_rig_full_list_desc')}</p>
              </div>
              <span className="font-mono rig-subtotal-label">{formatCurrency(currentRigCost)}</span>
            </div>
            <div className="rig-spec-list">
              {sortedInstalled.map((item) => renderSpecRow(item, true))}
            </div>
          </section>
          {renderMissingSlotsStrip()}
        </>
      ) : (
        /* =====================================================================
           DETAILED MODE (WORKBENCH 2x2 + SIDE-BY-SIDE INFRASTRUCTURE + DESK)
           ===================================================================== */
        <>
          {/* Zone 1: Core Platform — Symmetrical 2-Column Grid */}
          {coreItems.length > 0 && (
            <section className="rig-zone-block animate-slide-up" aria-label={t('current_rig_group_core_title')}>
              <div className="rig-zone-header">
                <div className="rig-zone-title-wrap">
                  <h2 className="calm-section-title">
                    <span>{t('current_rig_group_core_title')}</span>
                    <span className="rig-count-chip">
                      {t('current_rig_parts_count', { count: coreItems.length })}
                    </span>
                  </h2>
                  <span className="rig-zone-desc">• {t('current_rig_group_core_desc')}</span>
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                  {sumCost(coreItems) > 0 && (
                    <span className="font-mono rig-subtotal-label">{formatCurrency(sumCost(coreItems))}</span>
                  )}
                  <button
                    type="button"
                    onClick={() => onOpenInstallModal('cpu')}
                    className="btn btn-ghost micro-press"
                    style={{ fontSize: '12px', padding: '4px 10px' }}
                  >
                    <Plus size={13} />
                    <span>{t('current_rig_add_part_btn')}</span>
                  </button>
                </div>
              </div>

              <div className="rig-core-grid-2x2">
                {coreItems.map((item) => {
                  const categoryLabel = getCategoryLabel(item.component.category, t);
                  const installDateText = formatDate(
                    item.computed.lastInstallDate || item.lastInstallEvent?.date,
                    settings.dateFormat
                  );
                  return (
                    <div
                      key={item.component.id}
                      className="rig-workbench-card card-interactive"
                      onClick={() => onSelectComponent(item.component.id)}
                      role="button"
                      tabIndex={0}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') onSelectComponent(item.component.id);
                      }}
                    >
                      <div className="rig-workbench-top">
                        <div style={{ display: 'flex', alignItems: 'center', gap: '12px', minWidth: 0 }}>
                          <div className="rig-synthesis-icon" data-category={item.component.category} style={{ width: '38px', height: '38px', flexShrink: 0 }}>
                            <ComponentIcon category={item.component.category} name={item.component.name} size={17} />
                          </div>
                          <div style={{ minWidth: 0 }}>
                            <span
                              className="rig-cat-eyebrow"
                              style={{ color: CATEGORY_ACCENT_VAR[item.component.category] }}
                            >
                              {categoryLabel}
                            </span>
                            <h3 className="rig-workbench-name">{item.component.name}</h3>
                            <p className="rig-workbench-model">
                              {item.component.brand}
                              {item.component.model ? ` • ${item.component.model}` : ''}
                            </p>
                          </div>
                        </div>

                        <div className="rig-workbench-cost-col">
                          {item.computed.totalPurchaseCost > 0 && (
                            <span className="font-mono rig-workbench-price">
                              {formatCurrency(item.computed.totalPurchaseCost)}
                            </span>
                          )}
                          {item.computed.costPerDayInUse !== null && (
                            <span className="font-mono rig-workbench-cpd">
                              {t('current_rig_cost_per_day_short', {
                                cost: formatCurrency(item.computed.costPerDayInUse),
                              })}
                            </span>
                          )}
                        </div>
                      </div>

                      <div className="rig-workbench-foot" onClick={(e) => e.stopPropagation()}>
                        <div className="rig-workbench-meta">
                          {item.lastInstallEvent?.slotOrLocation && (
                            <span className="rig-meta-inline-item">
                              <MapPin size={12} color="var(--accent-primary)" />
                              <span>{item.lastInstallEvent.slotOrLocation}</span>
                            </span>
                          )}
                          <span className="rig-meta-inline-item">
                            <Clock size={12} color="var(--text-muted)" />
                            <span>
                              {t('current_rig_installed_date_days', {
                                date: installDateText,
                                days: item.computed.daysInUse,
                              })}
                            </span>
                          </span>
                        </div>

                        <div style={{ display: 'flex', alignItems: 'center', gap: '6px', flexShrink: 0 }}>
                          <button
                            type="button"
                            onClick={() => onOpenReplaceModal(item.component, item.lastInstallEvent)}
                            className="rig-mini-action-btn rig-mini-action-text micro-press"
                            title={t('current_rig_action_replace_tooltip')}
                          >
                            <ArrowRightLeft size={12} />
                            <span>{t('current_rig_action_replace')}</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => onOpenUninstallModal(item.component)}
                            className="rig-mini-action-btn rig-mini-action-text rig-mini-action-warn micro-press"
                            title={t('current_rig_action_uninstall_tooltip')}
                          >
                            <Package size={12} />
                            <span>{t('current_rig_action_uninstall')}</span>
                          </button>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </section>
          )}

          {/* Zone 2: Side-by-Side Internal Subsystems (Storage/Cooling | Power/Chassis) */}
          {(storageCoolingItems.length > 0 || powerChassisItems.length > 0) && (
            <div
              className={
                storageCoolingItems.length > 0 && powerChassisItems.length > 0
                  ? 'rig-infra-split animate-slide-up'
                  : 'rig-infra-single animate-slide-up'
              }
            >
              {storageCoolingItems.length > 0 && (
                <section className="calm-card rig-section-card" aria-label={t('current_rig_group_storage_cooling_title')}>
                  <div className="calm-section-header" style={{ marginBottom: '8px' }}>
                    <h2 className="calm-section-title">
                      <span>{t('current_rig_group_storage_cooling_title')}</span>
                      <span className="rig-count-chip">{storageCoolingItems.length}</span>
                    </h2>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                      {sumCost(storageCoolingItems) > 0 && (
                        <span className="font-mono rig-subtotal-label">
                          {formatCurrency(sumCost(storageCoolingItems))}
                        </span>
                      )}
                      <button
                        type="button"
                        onClick={() => onOpenInstallModal('storage')}
                        className="btn btn-ghost micro-press"
                        style={{ fontSize: '12px', padding: '4px 8px' }}
                        title={t('current_rig_add_part_btn')}
                      >
                        <Plus size={13} />
                      </button>
                    </div>
                  </div>
                  <div className="rig-infra-list">
                    {storageCoolingItems.map((item) => (
                      <div
                        key={item.component.id}
                        className="rig-infra-row"
                        onClick={() => onSelectComponent(item.component.id)}
                        role="button"
                        tabIndex={0}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter') onSelectComponent(item.component.id);
                        }}
                      >
                        <div style={{ display: 'flex', alignItems: 'center', gap: '10px', minWidth: 0 }}>
                          <div className="rig-synthesis-icon" data-category={item.component.category} style={{ width: '32px', height: '32px', flexShrink: 0 }}>
                            <ComponentIcon category={item.component.category} name={item.component.name} size={15} />
                          </div>
                          <div style={{ minWidth: 0 }}>
                            <div className="rig-spec-title">{item.component.name}</div>
                            <div className="rig-spec-sub">
                              {item.lastInstallEvent?.slotOrLocation ? `${item.lastInstallEvent.slotOrLocation} • ` : ''}
                              {t('dashboard_rig_days_in_use', { days: item.computed.daysInUse })}
                              {item.computed.costPerDayInUse !== null
                                ? ` • ${t('current_rig_cost_per_day_short', { cost: formatCurrency(item.computed.costPerDayInUse) })}`
                                : ''}
                            </div>
                          </div>
                        </div>

                        <div className="rig-infra-right" onClick={(e) => e.stopPropagation()}>
                          {item.computed.totalPurchaseCost > 0 && (
                            <span className="font-mono rig-infra-price">
                              {formatCurrency(item.computed.totalPurchaseCost)}
                            </span>
                          )}
                          <button
                            type="button"
                            onClick={() => onOpenReplaceModal(item.component, item.lastInstallEvent)}
                            className="rig-mini-action-btn micro-press"
                            title={t('current_rig_action_replace_tooltip')}
                            aria-label={t('current_rig_action_replace')}
                          >
                            <ArrowRightLeft size={12} />
                          </button>
                          <button
                            type="button"
                            onClick={() => onOpenUninstallModal(item.component)}
                            className="rig-mini-action-btn rig-mini-action-warn micro-press"
                            title={t('current_rig_action_uninstall_tooltip')}
                            aria-label={t('current_rig_action_uninstall')}
                          >
                            <Package size={12} />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                </section>
              )}

              {powerChassisItems.length > 0 && (
                <section className="calm-card rig-section-card" aria-label={t('current_rig_group_power_chassis_title')}>
                  <div className="calm-section-header" style={{ marginBottom: '8px' }}>
                    <h2 className="calm-section-title">
                      <span>{t('current_rig_group_power_chassis_title')}</span>
                      <span className="rig-count-chip">{powerChassisItems.length}</span>
                    </h2>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                      {sumCost(powerChassisItems) > 0 && (
                        <span className="font-mono rig-subtotal-label">
                          {formatCurrency(sumCost(powerChassisItems))}
                        </span>
                      )}
                      <button
                        type="button"
                        onClick={() => onOpenInstallModal('psu')}
                        className="btn btn-ghost micro-press"
                        style={{ fontSize: '12px', padding: '4px 8px' }}
                        title={t('current_rig_add_part_btn')}
                      >
                        <Plus size={13} />
                      </button>
                    </div>
                  </div>
                  <div className="rig-infra-list">
                    {powerChassisItems.map((item) => (
                      <div
                        key={item.component.id}
                        className="rig-infra-row"
                        onClick={() => onSelectComponent(item.component.id)}
                        role="button"
                        tabIndex={0}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter') onSelectComponent(item.component.id);
                        }}
                      >
                        <div style={{ display: 'flex', alignItems: 'center', gap: '10px', minWidth: 0 }}>
                          <div className="rig-synthesis-icon" data-category={item.component.category} style={{ width: '32px', height: '32px', flexShrink: 0 }}>
                            <ComponentIcon category={item.component.category} name={item.component.name} size={15} />
                          </div>
                          <div style={{ minWidth: 0 }}>
                            <div className="rig-spec-title">{item.component.name}</div>
                            <div className="rig-spec-sub">
                              {item.lastInstallEvent?.slotOrLocation ? `${item.lastInstallEvent.slotOrLocation} • ` : ''}
                              {t('dashboard_rig_days_in_use', { days: item.computed.daysInUse })}
                              {item.computed.costPerDayInUse !== null
                                ? ` • ${t('current_rig_cost_per_day_short', { cost: formatCurrency(item.computed.costPerDayInUse) })}`
                                : ''}
                            </div>
                          </div>
                        </div>

                        <div className="rig-infra-right" onClick={(e) => e.stopPropagation()}>
                          {item.computed.totalPurchaseCost > 0 && (
                            <span className="font-mono rig-infra-price">
                              {formatCurrency(item.computed.totalPurchaseCost)}
                            </span>
                          )}
                          <button
                            type="button"
                            onClick={() => onOpenReplaceModal(item.component, item.lastInstallEvent)}
                            className="rig-mini-action-btn micro-press"
                            title={t('current_rig_action_replace_tooltip')}
                            aria-label={t('current_rig_action_replace')}
                          >
                            <ArrowRightLeft size={12} />
                          </button>
                          <button
                            type="button"
                            onClick={() => onOpenUninstallModal(item.component)}
                            className="rig-mini-action-btn rig-mini-action-warn micro-press"
                            title={t('current_rig_action_uninstall_tooltip')}
                            aria-label={t('current_rig_action_uninstall')}
                          >
                            <Package size={12} />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                </section>
              )}
            </div>
          )}

          {/* Zone 3: Desk & Peripherals */}
          {renderDeskSection()}

          {/* Compact Missing Essential Slots Strip */}
          {renderMissingSlotsStrip()}
        </>
      )}

      <CheckpointModal
        isOpen={isSaveCheckpointOpen}
        onClose={() => setIsSaveCheckpointOpen(false)}
      />
    </div>
  );
};
