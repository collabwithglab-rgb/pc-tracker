import React from 'react';
import { usePCStore } from '../store';
import { formatDate } from '../utils';
import {
  Component,
  ComponentCategory,
  COMPONENT_CATEGORY_LABELS,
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
} from 'lucide-react';
import { CheckpointModal } from '../components/checkpoint';
import { PowerBudgetCard } from '../components/power';
import { ComponentIcon } from '../components/common/ComponentIcon';
import { computeRigPowerBudgetFromInstalled } from '../domain';
import { useTranslation, TranslationKey } from '../locales';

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

interface CategoryGroup {
  id: string;
  title: string;
  description: string;
  categories: ComponentCategory[];
}

const CATEGORY_GROUPS: CategoryGroup[] = [
  {
    id: 'core',
    title: 'Piattaforma Core',
    description: 'Processore, scheda madre, memoria RAM e scheda video',
    categories: ['cpu', 'motherboard', 'ram', 'gpu'],
  },
  {
    id: 'storage_cooling',
    title: 'Storage & Raffreddamento',
    description: 'SSD NVMe, unità secondarie e dissipazione termica',
    categories: ['storage', 'cooling'],
  },
  {
    id: 'power_chassis',
    title: 'Alimentazione & Chassis',
    description: 'Alimentatore con certificazione energetica e case',
    categories: ['psu', 'case'],
  },
  {
    id: 'peripherals',
    title: 'Postazione & Periferiche',
    description: 'Monitor, periferiche di input e accessori',
    categories: ['monitor', 'peripherals', 'accessories', 'other'],
  },
];

// Categorie hardware fondamentali: se assenti, mostrano uno strip compatto; le categorie secondarie non ingombrano se vuote
const CORE_ESSENTIAL_CATEGORIES: Set<ComponentCategory> = new Set([
  'cpu',
  'motherboard',
  'ram',
  'gpu',
  'storage',
  'psu',
  'case',
]);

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
  const { t, formatCurrency } = useTranslation();
  const [isSaveCheckpointOpen, setIsSaveCheckpointOpen] = React.useState<boolean>(false);
  const [showEmptySlotsInOverview, setShowEmptySlotsInOverview] = React.useState<boolean>(false);
  const isOverview = settings.uiMode !== 'detailed';

  const installedItems = getInstalledComponents();

  const installedComponents = React.useMemo(
    () => installedItems.map((item) => item.component),
    [installedItems]
  );

  const powerBudget = React.useMemo(
    () => computeRigPowerBudgetFromInstalled(installedComponents),
    [installedComponents]
  );

  // Raggruppa i componenti montati per categoria
  const installedByCategory = new Map<ComponentCategory, typeof installedItems>();
  for (const item of installedItems) {
    const list = installedByCategory.get(item.component.category) || [];
    list.push(item);
    installedByCategory.set(item.component.category, list);
  }

  const getCategoryIcon = (category: ComponentCategory, size = 16, name?: string) => {
    return <ComponentIcon category={category} name={name} size={size} />;
  };

  if (isLoading) {
    return <div style={{ padding: '32px', color: 'var(--text-secondary)' }}>{t('current_rig_loading')}</div>;
  }

  const diffYears = settings.buildYear ? Math.max(0, new Date().getFullYear() - settings.buildYear) : 0;
  const buildAgeText = diffYears <= 0
    ? t('current_rig_build_age_fresh')
    : diffYears === 1
    ? t('current_rig_build_age_one_year')
    : t('current_rig_build_age_years', { years: diffYears });

  const totalMissingCoreCount = React.useMemo(() => {
    let missing = 0;
    for (const cat of CORE_ESSENTIAL_CATEGORIES) {
      if (!installedByCategory.get(cat) || installedByCategory.get(cat)!.length === 0) {
        missing++;
      }
    }
    return missing;
  }, [installedByCategory]);

  return (
    <div style={styles.container}>
      {/* Barra di Riepilogo Sintetica e Discreta */}
      {isOverview ? (
        <div className="strata-status-bar animate-slide-up">
          <div style={styles.summaryLeft}>
            <div style={styles.summaryCount}>
              <span className="font-mono" style={styles.countNum}>{installedItems.length}</span>
              <span style={styles.countLabel}>{t('current_rig_count_label')}</span>
            </div>
            {installedItems.length > 0 && currentRigCost > 0 && (
              <>
                <div style={styles.summaryDivider} />
                <span className="font-mono" style={{ fontSize: '15px', fontWeight: 600, color: 'var(--text-primary)' }}>
                  {formatCurrency(currentRigCost)}
                </span>
              </>
            )}
            <div style={styles.summaryDivider} />
            <p style={styles.summaryText}>
              {installedItems.length === 0
                ? t('current_rig_no_components')
                : settings.buildYear
                ? (settings.rigName
                    ? t('current_rig_build_info_named', {
                        name: settings.rigName,
                        year: settings.buildYear,
                        age: buildAgeText,
                      })
                    : t('current_rig_build_info_unnamed', {
                        year: settings.buildYear,
                        age: buildAgeText,
                      })
                  )
                : settings.rigName
                ? t('current_rig_assembled_named', { name: settings.rigName })
                : t('current_rig_assembled_unnamed')}
            </p>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
            {installedItems.length > 0 && totalMissingCoreCount > 0 && (
              <button
                type="button"
                onClick={() => setShowEmptySlotsInOverview((prev) => !prev)}
                className="strata-pill-btn micro-press"
                id="btn-current-rig-toggle-empty"
              >
                <span>
                  {showEmptySlotsInOverview
                    ? t('current_rig_overview_hide_empty')
                    : t('current_rig_overview_show_empty', { count: totalMissingCoreCount })}
                </span>
              </button>
            )}

            <button
              type="button"
              onClick={() => onOpenInstallModal()}
              className="strata-pill-btn-primary micro-press"
              id="btn-current-rig-install"
            >
              <Wrench size={14} />
              <span>{t('current_rig_install_btn')}</span>
            </button>
          </div>
        </div>
      ) : (
        <div className="animate-slide-up" style={styles.summaryBar}>
          <div style={styles.summaryLeft}>
            <div style={styles.summaryCount}>
              <span className="font-mono" style={styles.countNum}>{installedItems.length}</span>
              <span style={styles.countLabel}>{t('current_rig_count_label')}</span>
            </div>
            <div style={styles.summaryDivider} />
            <p style={styles.summaryText}>
              {installedItems.length === 0
                ? t('current_rig_no_components')
                : settings.buildYear
                ? (settings.rigName
                    ? t('current_rig_build_info_named', {
                        name: settings.rigName,
                        year: settings.buildYear,
                        age: buildAgeText,
                      })
                    : t('current_rig_build_info_unnamed', {
                        year: settings.buildYear,
                        age: buildAgeText,
                      })
                  )
                : settings.rigName
                ? t('current_rig_assembled_named', { name: settings.rigName })
                : t('current_rig_assembled_unnamed')}
            </p>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            {onOpenWikiArticle && (
              <button
                type="button"
                className="contextual-help-pill"
                onClick={() => onOpenWikiArticle('first-rig-setup')}
                title={t('current_rig_guide_tooltip')}
              >
                <BookOpen size={13} />
                <span>{t('current_rig_guide_btn')}</span>
              </button>
            )}

            {onOpenQuickSetup && (
              <button
                onClick={onOpenQuickSetup}
                className="btn btn-secondary micro-press"
                style={{ fontSize: '13px', padding: '7px 14px', display: 'inline-flex', alignItems: 'center', gap: '6px' }}
                title={t('current_rig_quick_setup_tooltip')}
              >
                <Sparkles size={14} color="var(--accent-primary)" />
                <span>Quick Setup</span>
              </button>
            )}

            <button
              onClick={() => setIsSaveCheckpointOpen(true)}
              className="btn btn-secondary micro-press"
              style={{ fontSize: '13px', padding: '7px 14px' }}
              title={t('current_rig_save_checkpoint_tooltip')}
            >
              <Bookmark size={15} color="var(--accent-amber)" />
              <span>{t('current_rig_save_checkpoint_btn')}</span>
            </button>

            {onOpenComparison && (
              <button
                onClick={() => onOpenComparison('current')}
                className="btn btn-secondary micro-press"
                style={{ fontSize: '13px', padding: '7px 14px', display: 'inline-flex', alignItems: 'center', gap: '6px' }}
                title={t('current_rig_compare_tooltip')}
                id="btn-current-rig-compare"
              >
                <GitCompare size={15} color="var(--accent-primary)" />
                <span>{t('current_rig_compare_btn')}</span>
              </button>
            )}

            {installedItems.length > 0 && onOpenExportModal && (
              <button
                onClick={onOpenExportModal}
                className="btn btn-secondary micro-press"
                style={{ fontSize: '13px', padding: '7px 14px', display: 'inline-flex', alignItems: 'center', gap: '6px' }}
                title={t('current_rig_export_tooltip')}
                id="btn-current-rig-export"
              >
                <Share2 size={15} color="var(--accent-primary)" />
                <span>{t('current_rig_export_btn')}</span>
              </button>
            )}

            <button
              onClick={() => onOpenInstallModal()}
              className="btn btn-primary micro-press"
              style={{ fontSize: '13px', padding: '7px 14px' }}
            >
              <Wrench size={15} />
              <span>{t('current_rig_install_btn')}</span>
            </button>
          </div>
        </div>
      )}

      {/* Widget Power Budget & Stima Consumi (Detailed Mode) */}
      {!isOverview && installedItems.length > 0 && (
        <PowerBudgetCard budget={powerBudget} />
      )}

      {/* Gruppi Hardware */}
      {CATEGORY_GROUPS.map((group, groupIdx) => {
        // Raccogli tutti i componenti montati per questo gruppo
        const groupInstalled = group.categories.flatMap(
          (category) => installedByCategory.get(category) || []
        );

        // Identifica categorie essenziali che risultano completamente prive di componenti
        const missingCoreCategories = group.categories.filter(
          (category) =>
            CORE_ESSENTIAL_CATEGORIES.has(category) &&
            (!installedByCategory.get(category) || installedByCategory.get(category)!.length === 0)
        );

        const showEmptySlots = !isOverview || installedItems.length === 0 || showEmptySlotsInOverview;
        const visibleMissingCategories = showEmptySlots ? missingCoreCategories : [];

        if (isOverview && installedItems.length > 0 && groupInstalled.length === 0 && visibleMissingCategories.length === 0) {
          return null;
        }

        const groupTitle = t(`current_rig_group_${group.id}_title` as TranslationKey) || group.title;
        const groupDesc = t(`current_rig_group_${group.id}_desc` as TranslationKey) || group.description;

        return (
          <section
            key={group.id}
            className={`animate-slide-up stagger-${Math.min(groupIdx + 1, 5)}`}
            style={styles.groupContainer}
            aria-label={groupTitle}
          >
            <div style={styles.groupHeader}>
              <div style={styles.groupHeaderLeft}>
                <h3 style={styles.groupTitle}>{groupTitle}</h3>
                <span style={styles.groupCountBadge}>
                  {t('current_rig_parts_count', { count: groupInstalled.length })}
                </span>
                {!isOverview && <span style={styles.groupDescription}>• {groupDesc}</span>}
              </div>

              <button
                onClick={() => onOpenInstallModal(group.categories[0])}
                className="btn btn-ghost micro-press"
                style={{ fontSize: '12px', padding: '4px 10px', color: 'var(--text-secondary)' }}
                title={t('current_rig_add_part_tooltip', { group: groupTitle })}
              >
                <Plus size={13} />
                <span>{t('current_rig_add_part_btn')}</span>
              </button>
            </div>

            {groupInstalled.length === 0 && visibleMissingCategories.length === 0 ? (
              <div style={styles.groupEmptyNotice}>
                <span>{t('current_rig_empty_group_notice')}</span>
                <button
                  onClick={() => onOpenInstallModal(group.categories[0])}
                  className="btn btn-ghost micro-press"
                  style={{ fontSize: '12px', color: 'var(--accent-primary)', padding: '2px 8px' }}
                >
                  <Plus size={12} />
                  <span>{t('current_rig_install_now_btn')}</span>
                </button>
              </div>
            ) : (
              <div style={styles.categoriesGrid}>
                {/* 1. Componenti Montati */}
                {groupInstalled.map((item) => {
                  const catKey = `category_${item.component.category}` as TranslationKey;
                  const categoryLabel =
                    t(catKey) || COMPONENT_CATEGORY_LABELS[item.component.category] || item.component.category;

                  return (
                    <div
                      key={item.component.id}
                      className="card card-interactive"
                      style={styles.installedCard}
                      onClick={() => onSelectComponent(item.component.id)}
                      role="button"
                      tabIndex={0}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') onSelectComponent(item.component.id);
                      }}
                      title={`Visualizza dettaglio di ${item.component.name}`}
                      aria-label={`${item.component.name}, ${categoryLabel}, ${t('status_in_use')}`}
                    >
                      <div style={styles.cardTop}>
                        <div style={styles.categoryBadge}>
                          {getCategoryIcon(item.component.category, 15, item.component.name)}
                          <span>{categoryLabel}</span>
                        </div>

                        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                          {item.computed.totalPurchaseCost > 0 && (
                            <span
                              className="font-mono"
                              style={{ color: 'var(--text-secondary)', fontWeight: 600, fontSize: '12px' }}
                            >
                              {formatCurrency(item.computed.totalPurchaseCost)}
                            </span>
                          )}
                          <span className="badge badge-in-use">{t('status_in_use')}</span>
                        </div>
                      </div>

                      <div style={styles.cardMain}>
                        <h4 style={styles.componentName}>{item.component.name}</h4>
                        <p style={styles.componentBrand}>
                          {item.component.brand} {item.component.model && `• ${item.component.model}`}
                        </p>
                      </div>

                      {/* Metadati Tecnici di Montaggio */}
                      <div style={styles.metadataBox}>
                        {item.lastInstallEvent?.slotOrLocation && (
                          <div style={styles.metaRow}>
                            <MapPin size={12} color="var(--accent-primary)" />
                            <span>
                              {t('current_rig_slot_location', { slot: item.lastInstallEvent.slotOrLocation })}
                            </span>
                          </div>
                        )}

                        <div style={styles.metaRow}>
                          <Clock size={12} color="var(--text-muted)" />
                          <span>
                            {t('current_rig_installed_date_days', {
                              date: formatDate(
                                item.computed.lastInstallDate || item.lastInstallEvent?.date,
                                settings.dateFormat
                              ),
                              days: item.computed.daysInUse,
                            })}
                          </span>
                        </div>
                      </div>

                      {/* Azioni Rapide (Sostituisci primaria, Smonta secondaria discreta) */}
                      <div style={styles.cardActions} onClick={(e) => e.stopPropagation()}>
                        <button
                          onClick={() => onOpenReplaceModal(item.component, item.lastInstallEvent)}
                          className="btn btn-secondary micro-press"
                          style={{ flex: 1, padding: '6px 12px', fontSize: '12px' }}
                          title={t('current_rig_action_replace_tooltip')}
                        >
                          <ArrowRightLeft size={13} />
                          <span>{t('current_rig_action_replace')}</span>
                        </button>

                        <button
                          onClick={() => onOpenUninstallModal(item.component)}
                          className="btn btn-ghost micro-press"
                          style={{ padding: '6px 10px', fontSize: '12px', color: 'var(--accent-amber)' }}
                          title={t('current_rig_action_uninstall_tooltip')}
                        >
                          <Package size={13} />
                          <span>{t('current_rig_action_uninstall')}</span>
                        </button>
                      </div>
                    </div>
                  );
                })}

                {/* 2. Slot Essenziali Non Occupati (Strip compatto e ordinato, zero card giganti) */}
                {visibleMissingCategories.map((category) => {
                  const catKey = `category_${category}` as TranslationKey;
                  const categoryLabel = t(catKey) || COMPONENT_CATEGORY_LABELS[category];
                  return (
                    <div key={`empty-${category}`} className="compact-empty-slot" style={styles.compactEmptySlot}>
                      <div style={styles.compactEmptyLeft}>
                        <div style={styles.compactEmptyIcon}>
                          {getCategoryIcon(category, 14)}
                        </div>
                        <div style={styles.compactEmptyTextGroup}>
                          <span style={styles.compactEmptyTitle}>
                            {categoryLabel}
                          </span>
                          <span style={styles.compactEmptySubtitle}>{t('current_rig_slot_empty')}</span>
                        </div>
                      </div>

                      <button
                        onClick={() => onOpenInstallModal(category)}
                        className="btn btn-ghost micro-press"
                        style={{ fontSize: '11.5px', padding: '4px 10px', color: 'var(--accent-primary)' }}
                        title={t('current_rig_slot_install_tooltip', { category: categoryLabel })}
                      >
                        <Plus size={12} />
                        <span>{t('current_rig_slot_install')}</span>
                      </button>
                    </div>
                  );
                })}
              </div>
            )}
          </section>
        );
      })}


      {/* Modale Salva come Checkpoint */}
      <CheckpointModal
        isOpen={isSaveCheckpointOpen}
        onClose={() => setIsSaveCheckpointOpen(false)}
      />
    </div>
  );
};

const styles: Record<string, React.CSSProperties> = {
  container: {
    display: 'flex',
    flexDirection: 'column',
    gap: '26px',
  },
  summaryBar: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: '14px 20px',
    backgroundColor: 'var(--bg-surface)',
    border: '1px solid var(--border-subtle)',
    borderRadius: 'var(--radius-lg)',
    flexWrap: 'wrap',
    gap: '12px',
  },
  summaryLeft: {
    display: 'flex',
    alignItems: 'center',
    gap: '16px',
    flexWrap: 'wrap',
  },
  summaryCount: {
    display: 'flex',
    alignItems: 'baseline',
    gap: '6px',
  },
  countNum: {
    fontSize: '20px',
    fontWeight: 700,
    color: 'var(--text-primary)',
  },
  countLabel: {
    fontSize: '13px',
    color: 'var(--text-muted)',
  },
  summaryDivider: {
    width: '1px',
    height: '18px',
    backgroundColor: 'var(--border-subtle)',
  },
  summaryText: {
    fontSize: '13px',
    color: 'var(--text-secondary)',
  },
  groupContainer: {
    display: 'flex',
    flexDirection: 'column',
    gap: '12px',
  },
  groupHeader: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: '12px',
    borderBottom: '1px solid var(--border-subtle)',
    paddingBottom: '8px',
    flexWrap: 'wrap',
  },
  groupHeaderLeft: {
    display: 'flex',
    alignItems: 'baseline',
    gap: '8px',
    flexWrap: 'wrap',
  },
  groupTitle: {
    fontSize: '15px',
    fontWeight: 700,
    color: 'var(--text-primary)',
    letterSpacing: '-0.01em',
  },
  groupCountBadge: {
    fontSize: '11px',
    fontWeight: 600,
    padding: '2px 7px',
    borderRadius: 'var(--radius-full)',
    backgroundColor: 'var(--bg-surface-elevated)',
    color: 'var(--text-secondary)',
    border: '1px solid var(--border-subtle)',
  },
  groupDescription: {
    fontSize: '12px',
    color: 'var(--text-muted)',
  },
  groupEmptyNotice: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: '12px 16px',
    borderRadius: 'var(--radius-md)',
    backgroundColor: 'var(--bg-surface-subtle)',
    border: '1px dashed var(--border-subtle)',
    fontSize: '13px',
    color: 'var(--text-muted)',
  },
  categoriesGrid: {
    display: 'grid',
    gridTemplateColumns: 'repeat(auto-fill, minmax(290px, 1fr))',
    gap: '14px',
  },
  installedCard: {
    display: 'flex',
    flexDirection: 'column',
    gap: '12px',
    padding: '16px',
  },
  cardTop: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  categoryBadge: {
    display: 'flex',
    alignItems: 'center',
    gap: '6px',
    fontSize: '11.5px',
    fontWeight: 600,
    color: 'var(--text-secondary)',
    textTransform: 'uppercase',
    letterSpacing: '0.04em',
  },
  cardMain: {
    display: 'flex',
    flexDirection: 'column',
    gap: '2px',
  },
  componentName: {
    fontSize: '14.5px',
    fontWeight: 600,
    color: 'var(--text-primary)',
    lineHeight: 1.35,
  },
  componentBrand: {
    fontSize: '13px',
    color: 'var(--text-secondary)',
  },
  metadataBox: {
    display: 'flex',
    flexDirection: 'column',
    gap: '5px',
    padding: '8px 10px',
    backgroundColor: 'var(--bg-surface-elevated)',
    borderRadius: 'var(--radius-sm)',
    border: '1px solid var(--border-subtle)',
  },
  metaRow: {
    display: 'flex',
    alignItems: 'center',
    gap: '6px',
    fontSize: '12px',
    color: 'var(--text-secondary)',
  },
  cardActions: {
    display: 'flex',
    alignItems: 'center',
    gap: '8px',
    marginTop: '2px',
  },
  compactEmptySlot: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: '10px 14px',
    borderRadius: 'var(--radius-md)',
  },
  compactEmptyLeft: {
    display: 'flex',
    alignItems: 'center',
    gap: '10px',
  },
  compactEmptyIcon: {
    width: '28px',
    height: '28px',
    borderRadius: 'var(--radius-sm)',
    backgroundColor: 'var(--bg-surface)',
    border: '1px solid var(--border-subtle)',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
    opacity: 0.8,
  },
  compactEmptyTextGroup: {
    display: 'flex',
    flexDirection: 'column',
    gap: '1px',
  },
  compactEmptyTitle: {
    fontSize: '12.5px',
    fontWeight: 600,
    color: 'var(--text-secondary)',
  },
  compactEmptySubtitle: {
    fontSize: '11px',
    color: 'var(--text-muted)',
  },
};
