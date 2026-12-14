import React, { useState } from 'react';
import {
  Zap,
  ShieldAlert,
  ShieldCheck,
  Info,
  ChevronDown,
  ChevronUp,
} from 'lucide-react';
import { RigPowerBudget, ComponentCategory } from '../../types';
import { ComponentIcon } from '../common/ComponentIcon';
import { useTranslation } from '../../locales';

interface PowerBudgetCardProps {
  budget: RigPowerBudget;
}

export const PowerBudgetCard: React.FC<PowerBudgetCardProps> = ({ budget }) => {
  const { t } = useTranslation();
  const [expanded, setExpanded] = useState(false);

  const getCategoryIcon = (category: ComponentCategory, size = 13) => {
    return <ComponentIcon category={category} size={size} />;
  };

  const knownCategories = budget.categoryBreakdown.filter((c) => c.totalWatts !== null);
  const totalBreakdownCount = budget.categoryBreakdown.length;

  const meterRatio =
    budget.psuCapacityWatts && budget.psuCapacityWatts > 0
      ? Math.min(
          100,
          Math.max(
            4,
            Math.round(((budget.estimatedPeakWatts ?? budget.knownPowerWatts) / budget.psuCapacityWatts) * 100)
          )
        )
      : 0;

  const meterColor =
    budget.headroomStatus === 'critical'
      ? 'var(--accent-ruby)'
      : budget.headroomStatus === 'reduced'
      ? 'var(--accent-amber)'
      : 'var(--accent-primary)';

  const renderBadge = () => {
    if (budget.isPartialEstimate) {
      return (
        <span className="power-budget-badge power-budget-badge-reduced" title={budget.completenessNotice}>
          <Info size={12} />
          <span>
            {t('dashboard_power_partial')}
            {totalBreakdownCount > 0
              ? ` (${t('power_compact_known_count', { known: knownCategories.length, total: totalBreakdownCount })})`
              : ''}
          </span>
        </span>
      );
    }

    if (budget.isCompleteEstimate) {
      switch (budget.headroomStatus) {
        case 'high':
          return (
            <span className="power-budget-badge power-budget-badge-high" title={t('power_status_optimal')}>
              <ShieldCheck size={12} />
              <span>{t('power_status_optimal')}</span>
            </span>
          );
        case 'reduced':
          return (
            <span className="power-budget-badge power-budget-badge-reduced" title={t('power_status_warning')}>
              <ShieldAlert size={12} />
              <span>{t('power_status_warning')}</span>
            </span>
          );
        case 'critical':
          return (
            <span className="power-budget-badge power-budget-badge-critical" title={t('power_status_critical')}>
              <ShieldAlert size={12} />
              <span>{t('power_status_critical')}</span>
            </span>
          );
      }
    }

    return (
      <span className="power-budget-badge power-budget-badge-unknown">
        <Info size={12} />
        <span>{budget.hasPsu ? t('power_psu_rating') : t('power_psu_unspecified')}</span>
      </span>
    );
  };

  return (
    <section className="power-compact-card animate-slide-up" aria-label={t('power_card_aria')}>
      <div className="power-compact-top">
        <div className="power-compact-left">
          <div className="power-compact-icon">
            <Zap size={16} color="var(--accent-amber)" />
          </div>
          <div className="power-compact-heading">
            <div className="power-compact-title-row">
              <h3 className="power-compact-title">{t('power_card_title')}</h3>
              {renderBadge()}
            </div>
            <span className="power-compact-sub">
              {budget.psuComponent ? budget.psuComponent.name : t('power_card_subtitle')}
            </span>
          </div>
        </div>

        <div className="power-compact-right">
          {knownCategories.length > 0 && (
            <div className="power-compact-chips">
              {knownCategories.slice(0, 4).map((cat) => (
                <span key={cat.category} className="power-compact-chip">
                  {getCategoryIcon(cat.category, 13)}
                  <span className="power-compact-chip-name">{cat.categoryLabel}</span>
                  <span className="font-mono power-compact-chip-watts">~{cat.totalWatts} W</span>
                </span>
              ))}
            </div>
          )}

          <div className="power-compact-meter-block">
            <div className="power-compact-meter-labels font-mono">
              <span style={{ color: 'var(--text-primary)', fontWeight: 600, whiteSpace: 'nowrap' }}>
                {budget.hasAnyPowerData
                  ? `~${budget.estimatedPeakWatts ?? budget.knownPowerWatts} W`
                  : '—'}
              </span>
              {budget.psuCapacityWatts && (
                <span style={{ color: 'var(--accent-amber)', whiteSpace: 'nowrap' }}>
                  / {budget.psuCapacityWatts} W
                </span>
              )}
            </div>
            {budget.psuCapacityWatts && (
              <div className="power-compact-meter-track">
                <div
                  className="power-compact-meter-fill"
                  style={{ width: `${meterRatio}%`, backgroundColor: meterColor }}
                />
              </div>
            )}
          </div>

          <button
            type="button"
            className="calm-pill-btn micro-press power-compact-toggle-btn"
            onClick={() => setExpanded((prev) => !prev)}
            aria-expanded={expanded}
          >
            <span>{expanded ? t('power_compact_hide_details') : t('power_compact_toggle_details')}</span>
            {expanded ? <ChevronUp size={13} /> : <ChevronDown size={13} />}
          </button>
        </div>
      </div>

      {expanded && (
        <div className="power-compact-drawer">
          {budget.isPartialEstimate && (
            <div className="power-budget-callout-banner">
              <Info size={15} style={{ flexShrink: 0, color: 'var(--accent-amber)', marginTop: '2px' }} />
              <div>
                <strong>{t('power_partial_banner_prefix')}</strong>{' '}
                {t('power_partial_banner_body', { watts: budget.knownPowerWatts })}
              </div>
            </div>
          )}

          <div className="power-budget-kpi-grid">
            <div className="power-budget-kpi-card">
              <span className="power-budget-kpi-label">
                {budget.isCompleteEstimate ? t('power_kpi_peak_label') : t('power_kpi_known_label')}
              </span>
              <div className="power-budget-kpi-value font-mono" style={{ color: 'var(--accent-primary)' }}>
                {budget.hasAnyPowerData ? `~${budget.knownPowerWatts} W` : '—'}
              </div>
              <span style={{ fontSize: '11px', color: 'var(--text-muted)' }}>
                {budget.isCompleteEstimate ? t('power_kpi_peak_sub') : t('power_kpi_known_sub')}
              </span>
            </div>

            <div className="power-budget-kpi-card">
              <span className="power-budget-kpi-label">{t('power_kpi_psu_label')}</span>
              <div className="power-budget-kpi-value font-mono" style={{ color: 'var(--accent-amber)' }}>
                {budget.psuCapacityWatts ? `${budget.psuCapacityWatts} W` : '—'}
              </div>
              <span
                style={{
                  fontSize: '11px',
                  color: 'var(--text-muted)',
                  overflow: 'hidden',
                  textOverflow: 'ellipsis',
                  whiteSpace: 'nowrap',
                }}
                title={budget.psuComponent?.name || t('power_psu_not_registered')}
              >
                {budget.psuComponent ? budget.psuComponent.name : t('power_psu_not_registered')}
              </span>
            </div>

            <div className="power-budget-kpi-card">
              <span className="power-budget-kpi-label">{t('power_kpi_utilization_label')}</span>
              <div className="power-budget-kpi-value font-mono" style={{ color: 'var(--text-primary)' }}>
                {budget.estimatedUtilizationPercent !== null ? `~${budget.estimatedUtilizationPercent}%` : '—'}
              </div>
              <span style={{ fontSize: '11px', color: 'var(--text-muted)' }}>
                {budget.estimatedUtilizationPercent !== null
                  ? t('power_kpi_utilization_sub_ok')
                  : budget.isPartialEstimate
                  ? t('power_kpi_not_determinable_partial')
                  : t('power_kpi_psu_or_load_unknown')}
              </span>
            </div>

            <div className="power-budget-kpi-card">
              <span className="power-budget-kpi-label">{t('power_kpi_headroom_label')}</span>
              <div
                className="power-budget-kpi-value font-mono"
                style={{
                  color:
                    budget.headroomStatus === 'high'
                      ? 'var(--accent-emerald)'
                      : budget.headroomStatus === 'reduced'
                      ? 'var(--accent-amber)'
                      : budget.headroomStatus === 'critical'
                      ? 'var(--accent-ruby)'
                      : 'var(--text-muted)',
                }}
              >
                {budget.estimatedHeadroomWatts !== null ? `~${budget.estimatedHeadroomWatts} W` : '—'}
              </div>
              <span style={{ fontSize: '11px', color: 'var(--text-muted)' }}>
                {budget.estimatedHeadroomWatts !== null
                  ? t('power_kpi_headroom_sub_ok')
                  : budget.isPartialEstimate
                  ? t('power_kpi_not_determinable_partial')
                  : t('power_kpi_insufficient_data')}
              </span>
            </div>
          </div>

          {budget.categoryBreakdown.length > 0 && (
            <div className="power-budget-breakdown-section">
              <span className="power-budget-breakdown-title">{t('power_breakdown_title')}</span>
              <div className="power-budget-breakdown-grid">
                {budget.categoryBreakdown.map((cat) => (
                  <div key={cat.category} className="power-budget-breakdown-item">
                    <div className="power-budget-breakdown-left">
                      {getCategoryIcon(cat.category)}
                      <span>{cat.categoryLabel}</span>
                    </div>
                    <div className="power-budget-breakdown-value font-mono">
                      {cat.totalWatts !== null ? (
                        <span style={{ color: 'var(--accent-primary)', whiteSpace: 'nowrap' }}>
                          ~{cat.totalWatts} W
                        </span>
                      ) : (
                        <span
                          style={{ color: 'var(--text-muted)', fontWeight: 400 }}
                          title={t('power_breakdown_unavailable_tooltip')}
                        >
                          —
                        </span>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          <div className="power-budget-notice">
            <Info size={14} style={{ flexShrink: 0, color: 'var(--text-muted)' }} />
            <span>{t('power_disclaimer_notice')}</span>
          </div>
        </div>
      )}
    </section>
  );
};
