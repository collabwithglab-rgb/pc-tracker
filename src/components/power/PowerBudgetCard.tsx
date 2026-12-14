import React from 'react';
import {
  Zap,
  ShieldAlert,
  ShieldCheck,
  Info,
} from 'lucide-react';
import { RigPowerBudget, ComponentCategory } from '../../types';
import { ComponentIcon } from '../common/ComponentIcon';
import { useTranslation } from '../../locales';

interface PowerBudgetCardProps {
  budget: RigPowerBudget;
}

export const PowerBudgetCard: React.FC<PowerBudgetCardProps> = ({ budget }) => {
  const { t } = useTranslation();

  const getCategoryIcon = (category: ComponentCategory, size = 14) => {
    return <ComponentIcon category={category} size={size} />;
  };

  const renderBadge = () => {
    // Se la stima è parziale, evidenziamo in modo trasparente l'incompletezza della base dati
    if (budget.isPartialEstimate) {
      return (
        <span className="power-budget-badge power-budget-badge-reduced" title={t('power_status_warning')}>
          <Info size={12} />
          <span>{t('power_status_warning')}</span>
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
    <section className="power-budget-card animate-slide-up" aria-label={t('power_card_aria')}>
      {/* Header del Widget */}
      <div className="power-budget-header">
        <div className="power-budget-title-group">
          <h3 className="power-budget-title">
            <Zap size={17} color="var(--accent-amber)" />
            <span>{t('power_card_title')}</span>
          </h3>
          {renderBadge()}
        </div>

        <span style={{ fontSize: '11.5px', color: 'var(--text-muted)' }}>
          {t('power_card_subtitle')}
        </span>
      </div>

      {/* Avviso Trasparente di Completezza Posizionato Accanto ai Valori */}
      {budget.isPartialEstimate && (
        <div className="power-budget-callout-banner">
          <Info size={15} style={{ flexShrink: 0, color: 'var(--accent-amber)', marginTop: '2px' }} />
          <div>
            <strong>{t('power_partial_banner_prefix')}</strong>{' '}
            {t('power_partial_banner_body', { watts: budget.knownPowerWatts })}
          </div>
        </div>
      )}

      {/* KPI Fondamentali (4 Colonne Reattive) */}
      <div className="power-budget-kpi-grid">
        {/* KPI 1: Potenza Nota dei Componenti */}
        <div className="power-budget-kpi-card">
          <span className="power-budget-kpi-label">
            {budget.isCompleteEstimate ? t('power_kpi_peak_label') : t('power_kpi_known_label')}
          </span>
          <div className="power-budget-kpi-value font-mono" style={{ color: 'var(--accent-primary)' }}>
            {budget.hasAnyPowerData ? `~${budget.knownPowerWatts} W` : '—'}
          </div>
          <span style={{ fontSize: '11px', color: 'var(--text-muted)' }}>
            {budget.isCompleteEstimate
              ? t('power_kpi_peak_sub')
              : t('power_kpi_known_sub')}
          </span>
        </div>

        {/* KPI 2: Capacità Nominale PSU */}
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

        {/* KPI 3: Utilizzo PSU Stimato */}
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

        {/* KPI 4: Margine PSU (Headroom) */}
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

      {/* Breakdown dei Contributi per Categoria */}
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
                    <span style={{ color: 'var(--accent-primary)' }}>~{cat.totalWatts} W</span>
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

      {/* Nota Informativa di Riferimento */}
      <div className="power-budget-notice">
        <Info size={14} style={{ flexShrink: 0, color: 'var(--text-muted)' }} />
        <span>{t('power_disclaimer_notice')}</span>
      </div>
    </section>
  );
};
