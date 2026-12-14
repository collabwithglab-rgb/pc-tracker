import React from 'react';
import { ArrowRight, History, Trash2 } from 'lucide-react';
import { OptimizationExecutionRecord } from '../../types';
import {
  getOutcomeBadgeClass,
  getOutcomeLabel,
  getVerificationStatusBadgeClass,
  getVerificationStatusLabel,
} from '../../domain';
import { useTranslation } from '../../locales';

export type OptimizationHistoryFilter = 'ALL' | 'success' | 'cancelled' | 'failed';

interface CareOptimizationHistorySectionProps {
  totalHistoryCount: number;
  filteredHistory: OptimizationExecutionRecord[];
  historyFilter: OptimizationHistoryFilter;
  historyCounts: {
    all: number;
    success: number;
    cancelled: number;
    failed: number;
  };
  bcp47: string;
  onFilterChange: (filter: OptimizationHistoryFilter) => void;
  onRequestClearHistory: () => void;
  onSelectRecord: (record: OptimizationExecutionRecord) => void;
}

export const CareOptimizationHistorySection: React.FC<CareOptimizationHistorySectionProps> = ({
  totalHistoryCount,
  filteredHistory,
  historyFilter,
  historyCounts,
  bcp47,
  onFilterChange,
  onRequestClearHistory,
  onSelectRecord,
}) => {
  const { t, currentLocale } = useTranslation();

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-md)' }}>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 'var(--space-sm)' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-xs)' }}>
          <History size={18} color="var(--accent-cyan)" />
          <h3 style={{ margin: 0, fontSize: '1.15rem', fontWeight: 600 }}>
            {t('care_ov_hist_title', { count: totalHistoryCount })}
          </h3>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-xs)', flexWrap: 'wrap' }}>
          <div style={{ display: 'flex', gap: '4px', backgroundColor: 'rgba(255,255,255,0.03)', padding: '2px', borderRadius: 'var(--radius-sm)', border: '1px solid var(--border-subtle)' }}>
            <button
              type="button"
              className="btn btn-xs"
              style={{
                fontSize: '0.72rem',
                padding: '2px 8px',
                backgroundColor: historyFilter === 'ALL' ? 'rgba(56, 189, 248, 0.15)' : 'transparent',
                color: historyFilter === 'ALL' ? 'var(--accent-cyan)' : 'var(--text-muted)',
                border: 'none',
              }}
              onClick={() => onFilterChange('ALL')}
            >
              {t('care_ov_hist_all', { count: historyCounts.all })}
            </button>
            <button
              type="button"
              className="btn btn-xs"
              style={{
                fontSize: '0.72rem',
                padding: '2px 8px',
                backgroundColor: historyFilter === 'success' ? 'rgba(16, 185, 129, 0.15)' : 'transparent',
                color: historyFilter === 'success' ? 'var(--accent-emerald)' : 'var(--text-muted)',
                border: 'none',
              }}
              onClick={() => onFilterChange('success')}
            >
              {t('care_ov_hist_ok', { count: historyCounts.success })}
            </button>
            {historyCounts.cancelled > 0 && (
              <button
                type="button"
                className="btn btn-xs"
                style={{
                  fontSize: '0.72rem',
                  padding: '2px 8px',
                  backgroundColor: historyFilter === 'cancelled' ? 'rgba(245, 158, 11, 0.15)' : 'transparent',
                  color: historyFilter === 'cancelled' ? 'var(--accent-amber)' : 'var(--text-muted)',
                  border: 'none',
                }}
                onClick={() => onFilterChange('cancelled')}
              >
                {t('care_ov_hist_cancel', { count: historyCounts.cancelled })}
              </button>
            )}
            {historyCounts.failed > 0 && (
              <button
                type="button"
                className="btn btn-xs"
                style={{
                  fontSize: '0.72rem',
                  padding: '2px 8px',
                  backgroundColor: historyFilter === 'failed' ? 'rgba(244, 63, 94, 0.15)' : 'transparent',
                  color: historyFilter === 'failed' ? 'var(--accent-ruby)' : 'var(--text-muted)',
                  border: 'none',
                }}
                onClick={() => onFilterChange('failed')}
              >
                {t('care_ov_hist_fail', { count: historyCounts.failed })}
              </button>
            )}
          </div>

          {totalHistoryCount > 0 && (
            <button
              type="button"
              className="btn btn-secondary btn-xs"
              style={{ fontSize: '0.72rem', color: 'var(--text-muted)' }}
              onClick={onRequestClearHistory}
              title={t('care_ov_hist_clear_tip')}
            >
              <Trash2 size={12} style={{ marginRight: '4px' }} /> {t('care_ov_hist_clear_btn')}
            </button>
          )}
        </div>
      </div>

      {filteredHistory.length === 0 ? (
        <div className="card" style={{ padding: 'var(--space-md)', textAlign: 'center', color: 'var(--text-secondary)' }}>
          <History size={24} color="var(--text-muted)" style={{ margin: '0 auto var(--space-xs)' }} />
          <div style={{ fontSize: '0.85rem', fontWeight: 500, color: 'var(--text-primary)' }}>
            {t('care_ov_hist_empty_title')}
          </div>
          <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)', marginTop: '2px' }}>
            {t('care_ov_hist_empty_desc')}
          </div>
        </div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-xs)' }}>
          {filteredHistory.map((rec) => {
            const beforeSummary = typeof rec.evidenceBefore === 'object' && rec.evidenceBefore !== null
              ? rec.evidenceBefore.summary
              : rec.evidenceBefore;
            const afterSummary = typeof rec.evidenceAfter === 'object' && rec.evidenceAfter !== null
              ? rec.evidenceAfter.summary
              : rec.evidenceAfter;

            return (
              <div
                key={rec.id}
                className="card"
                onClick={() => onSelectRecord(rec)}
                style={{
                  padding: 'var(--space-sm) var(--space-md)',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '4px',
                  cursor: 'pointer',
                  transition: 'border-color 0.2s',
                }}
                onMouseEnter={(e) => {
                  e.currentTarget.style.borderColor = 'var(--accent-cyan)';
                }}
                onMouseLeave={(e) => {
                  e.currentTarget.style.borderColor = '';
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 'var(--space-xs)' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-xs)', minWidth: 0 }}>
                    <span style={{ fontSize: '0.72rem', color: 'var(--text-muted)', fontFamily: 'var(--font-mono)' }}>
                      {new Date(rec.timestampStarted).toLocaleDateString(bcp47, { day: '2-digit', month: '2-digit', year: 'numeric' })}{' '}
                      {new Date(rec.timestampStarted).toLocaleTimeString(bcp47, { hour: '2-digit', minute: '2-digit' })}
                    </span>
                    <span style={{ fontWeight: 600, fontSize: '0.875rem', color: 'var(--text-primary)' }}>
                      {rec.recommendationTitle}
                    </span>
                    {rec.target && (
                      <span className="badge badge-subtle" style={{ fontSize: '0.68rem', padding: '1px 5px' }}>
                        {rec.target}
                      </span>
                    )}
                  </div>

                  <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-xs)' }}>
                    <span className={`badge ${getOutcomeBadgeClass(rec.outcome)}`} style={{ fontSize: '0.68rem', padding: '1px 6px' }}>
                      {getOutcomeLabel(rec.outcome, currentLocale)}
                    </span>
                    <span className={`badge ${getVerificationStatusBadgeClass(rec.verificationStatus)}`} style={{ fontSize: '0.68rem', padding: '1px 6px' }}>
                      {t('care_ov_verify_label')} {getVerificationStatusLabel(rec.verificationStatus, currentLocale)}
                    </span>
                    <ArrowRight size={14} color="var(--text-muted)" />
                  </div>
                </div>

                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: '0.78rem', color: 'var(--text-secondary)' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-xs)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                    {beforeSummary && afterSummary ? (
                      <>
                        <span style={{ color: 'var(--text-muted)' }}>{t('care_ov_hist_before')}</span>
                        <span style={{ fontFamily: 'var(--font-mono)' }}>{beforeSummary}</span>
                        <span style={{ color: 'var(--accent-cyan)' }}>→</span>
                        <span style={{ color: 'var(--accent-emerald)', fontFamily: 'var(--font-mono)', fontWeight: 500 }}>
                          {afterSummary}
                        </span>
                      </>
                    ) : (
                      <span>{rec.actionDescription}</span>
                    )}
                  </div>

                  {rec.metricsDelta?.description && (
                    <span style={{ color: 'var(--accent-emerald)', fontWeight: 600, fontSize: '0.75rem', flexShrink: 0, marginLeft: 'var(--space-sm)' }}>
                      {rec.metricsDelta.description}
                    </span>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
