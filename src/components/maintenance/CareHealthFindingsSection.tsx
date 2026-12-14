import React from 'react';
import { Layers } from 'lucide-react';
import { HealthFinding, HealthSeverity } from '../../types';
import { useTranslation, resolveDescriptorWithT } from '../../locales';

interface CareHealthFindingsSectionProps {
  findings: HealthFinding[];
  renderSeverityBadge: (severity: HealthSeverity) => React.ReactNode;
}

export const CareHealthFindingsSection: React.FC<CareHealthFindingsSectionProps> = ({
  findings,
  renderSeverityBadge,
}) => {
  const { t } = useTranslation();

  const getAreaLabel = (area: HealthFinding['area']): string => {
    switch (area) {
      case 'cpu': return t('care_area_cpu');
      case 'gpu': return t('care_area_gpu');
      case 'ram': return t('care_area_ram');
      case 'storage': return t('care_area_storage');
      case 'thermal': return t('care_area_thermal');
      case 'maintenance': return t('care_area_maintenance');
      case 'system': return t('care_area_system');
      case 'security': return t('care_area_security');
      default: return area;
    }
  };

  const getCorrelationStrengthLabel = (strength: string): string => {
    switch (strength) {
      case 'DIRECT_MATCH': return t('care_corr_str_direct');
      case 'RELATED_SIGNAL': return t('care_corr_str_related');
      case 'WEAK_CONTEXT': return t('care_corr_str_weak');
      case 'NO_CORRELATION': return t('care_corr_str_none');
      default: return strength;
    }
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-md)' }}>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-xs)' }}>
          <Layers size={18} color="var(--accent-amber)" />
          <h3 style={{ margin: 0, fontSize: '1.15rem', fontWeight: 600 }}>
            {t('care_ov_findings_title', { count: findings.length })}
          </h3>
        </div>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(320px, 1fr))', gap: 'var(--space-md)' }}>
        {findings.map((f) => (
          <div key={f.id} className="card" style={{ padding: 'var(--space-md)', display: 'flex', flexDirection: 'column', justifyContent: 'space-between' }}>
            <div>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 'var(--space-xs)' }}>
                <span style={{ fontSize: '0.7rem', color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
                  {getAreaLabel(f.area)}
                </span>
                <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                  {f.metadata?.isTruncatedSample === true && (
                    <span className="care-truncation-pill" title={t('care_ov_trunc_tip')}>
                      {t('care_ov_trunc_pill')}
                    </span>
                  )}
                  {renderSeverityBadge(f.severity)}
                </div>
              </div>

              <h4 style={{ margin: '0 0 var(--space-2xs)', fontSize: '0.95rem', fontWeight: 600 }}>
                {resolveDescriptorWithT(f.descriptors?.title, f.title, t)}
              </h4>

              <p style={{ margin: '0 0 var(--space-xs)', fontSize: '0.825rem', color: 'var(--text-secondary)', lineHeight: 1.4 }}>
                {resolveDescriptorWithT(f.descriptors?.explanation, f.explanation, t)}
              </p>

              {f.correlations && f.correlations.length > 0 && (
                <div className="care-correlations-container">
                  {f.correlations.map((c) => (
                    <div key={c.correlationId} className="care-correlation-card">
                      <div className="care-correlation-header">
                        <span className="care-correlation-title">
                          {resolveDescriptorWithT(c.descriptors?.title, c.title, t)}
                        </span>
                        <span
                          className={`badge ${
                            c.strength === 'DIRECT_MATCH'
                              ? 'badge-danger'
                              : c.strength === 'RELATED_SIGNAL'
                              ? 'badge-warning'
                              : 'badge-neutral'
                          }`}
                          style={{ fontSize: '0.68rem', padding: '1px 6px' }}
                        >
                          {getCorrelationStrengthLabel(c.strength)}
                        </span>
                      </div>
                      <div className="care-correlation-explanation">
                        {resolveDescriptorWithT(c.descriptors?.explanation, c.explanation, t)}
                      </div>
                      <div className="care-correlation-evidence-grid">
                        <div className="care-correlation-evidence-item">
                          <span className="care-correlation-evidence-label">{t('care_ov_corr_hw')}</span>
                          <span className="care-correlation-evidence-val">
                            {resolveDescriptorWithT(c.descriptors?.hardwareEvidence, c.hardwareEvidence, t)}
                          </span>
                        </div>
                        <div className="care-correlation-evidence-item">
                          <span className="care-correlation-evidence-label">{t('care_ov_corr_ev')}</span>
                          <span className="care-correlation-evidence-val">
                            {resolveDescriptorWithT(c.descriptors?.eventEvidence, c.eventEvidence, t)}
                          </span>
                        </div>
                      </div>

                      {c.absorbedFinding && (
                        <div className="care-absorbed-box">
                          <div className="care-absorbed-header">
                            <span>{t('care_ov_corr_absorbed')}</span>
                            {renderSeverityBadge(c.absorbedFinding.originalSeverity)}
                          </div>
                          <div className="care-absorbed-title">
                            {resolveDescriptorWithT(c.absorbedFinding.descriptors?.title, c.absorbedFinding.title, t)}
                          </div>
                          <div className="care-absorbed-details">
                            {resolveDescriptorWithT(c.absorbedFinding.descriptors?.explanation, c.absorbedFinding.explanation, t)}
                          </div>
                          <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)', fontFamily: 'var(--font-mono)' }}>
                            {t('care_ov_evidence_short')}{' '}
                            {resolveDescriptorWithT(c.absorbedFinding.descriptors?.evidence, c.absorbedFinding.evidence, t)}
                          </div>
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div style={{ paddingTop: 'var(--space-xs)', borderTop: '1px solid var(--border-subtle)', fontSize: '0.775rem', color: 'var(--text-muted)', display: 'flex', justifyContent: 'space-between', marginTop: 'var(--space-xs)' }}>
              <span>{t('care_ov_evidence_short')}</span>
              <span style={{ color: 'var(--text-primary)', fontFamily: 'var(--font-mono)', textAlign: 'right', marginLeft: 'var(--space-xs)' }}>
                {resolveDescriptorWithT(f.descriptors?.evidence, f.evidence, t)}
              </span>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};
