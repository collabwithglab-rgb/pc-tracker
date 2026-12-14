import React from 'react';
import {
  Edit2,
  FileText,
  Plus,
  Sliders,
  Sparkles,
  Trash2,
  Wrench,
} from 'lucide-react';
import { MaintenanceEntry, TuningProfile } from '../../../types';
import {
  getMaintenanceTypeBadgeClass,
  getTuningStabilityBadgeClass,
} from '../../../domain';
import {
  useI18n,
  getMaintenanceTypeLabel,
  getTuningStabilityLabel,
  getTuningTypeLabel,
} from '../../../locales';

interface ComponentCareAndTuningSectionProps {
  componentMaintenance: MaintenanceEntry[];
  componentTuning: TuningProfile[];
  latestThermalPaste: MaintenanceEntry | null;
  onNewMaintenance: () => void;
  onEditMaintenance: (entry: MaintenanceEntry) => void;
  onDeleteMaintenance: (entry: MaintenanceEntry) => void;
  onNewTuning: () => void;
  onEditTuning: (profile: TuningProfile) => void;
  onDeleteTuning: (profile: TuningProfile) => void;
  onExportBiosCard: (profile: TuningProfile) => void;
}

export const ComponentCareAndTuningSection: React.FC<ComponentCareAndTuningSectionProps> = ({
  componentMaintenance,
  componentTuning,
  latestThermalPaste,
  onNewMaintenance,
  onEditMaintenance,
  onDeleteMaintenance,
  onNewTuning,
  onEditTuning,
  onDeleteTuning,
  onExportBiosCard,
}) => {
  const { t, formatCurrency, formatDate } = useI18n();

  return (
    <div className="detail-two-col-grid animate-slide-up stagger-4">
      {/* Card 1: Hardware Care & Maintenance */}
      <div className="card detail-card-stack">
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '8px' }}>
          <h2 className="detail-section-heading">
            <Wrench size={16} color="var(--accent-cyan)" />
            <span>{t('detail_maintenance_heading', { count: componentMaintenance.length })}</span>
          </h2>
          <button
            type="button"
            onClick={onNewMaintenance}
            className="btn btn-secondary micro-press"
            style={{ fontSize: '12px', padding: '4px 10px', color: 'var(--accent-cyan)', borderColor: 'rgba(56, 189, 248, 0.25)' }}
          >
            <Plus size={13} />
            <span>{t('detail_maintenance_record_btn')}</span>
          </button>
        </div>

        {latestThermalPaste && (() => {
          const days = Math.max(
            0,
            Math.floor((new Date().getTime() - new Date(latestThermalPaste.date).getTime()) / (1000 * 3600 * 24))
          );
          let badgeText = t('detail_maintenance_paste_fresh', { days });
          let badgeColor = 'var(--accent-emerald)';
          let badgeBg = 'rgba(16, 185, 129, 0.1)';
          if (days > 365) {
            badgeText = t('detail_maintenance_paste_monitor', { days });
            badgeColor = 'var(--accent-amber)';
            badgeBg = 'rgba(245, 158, 11, 0.1)';
          } else if (days > 180) {
            badgeText = t('detail_maintenance_paste_good', { days });
            badgeColor = 'var(--accent-cyan)';
            badgeBg = 'rgba(56, 189, 248, 0.1)';
          }

          return (
            <div
              className="detail-sub-item-card"
              style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: '10px' }}
            >
              <div>
                <div style={{ fontSize: '12.5px', fontWeight: 600, color: 'var(--text-primary)' }}>
                  {t('detail_maintenance_paste_title')}
                </div>
                <div style={{ fontSize: '11.5px', color: 'var(--text-muted)', marginTop: '2px' }}>
                  {formatDate(latestThermalPaste.date)}
                  {latestThermalPaste.productUsed && ` • ${latestThermalPaste.productUsed}`}
                </div>
              </div>
              <span
                style={{
                  fontSize: '11px',
                  fontWeight: 600,
                  color: badgeColor,
                  backgroundColor: badgeBg,
                  padding: '3px 8px',
                  borderRadius: '6px',
                  whiteSpace: 'nowrap',
                }}
              >
                {badgeText}
              </span>
            </div>
          );
        })()}

        {componentMaintenance.length === 0 ? (
          <div style={{ padding: '24px 16px', textAlign: 'center', color: 'var(--text-muted)' }}>
            <p style={{ fontSize: '13px', marginBottom: '12px' }}>{t('detail_maintenance_empty_desc')}</p>
            <button type="button" onClick={onNewMaintenance} className="btn btn-secondary btn-sm">
              <Plus size={13} />
              <span>{t('detail_maintenance_empty_btn')}</span>
            </button>
          </div>
        ) : (
          <div className="detail-scroll-list">
            {componentMaintenance.map((m) => {
              const typeBadgeClass = getMaintenanceTypeBadgeClass(m.type);
              const typeLabel = getMaintenanceTypeLabel(m.type, t);

              return (
                <div key={m.id} className="detail-sub-item-card">
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '8px' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px', minWidth: 0 }}>
                      <span className={`badge ${typeBadgeClass}`} style={{ fontSize: '11px', padding: '1px 6px' }}>
                        {typeLabel}
                      </span>
                      <span style={{ fontSize: '13px', fontWeight: 600, color: 'var(--text-primary)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                        {m.title}
                      </span>
                    </div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '4px', flexShrink: 0 }}>
                      <button
                        type="button"
                        onClick={() => onEditMaintenance(m)}
                        className="btn btn-ghost"
                        style={{ padding: '2px 5px', height: '22px', color: 'var(--text-secondary)' }}
                        title={t('detail_maintenance_edit_tooltip')}
                      >
                        <Edit2 size={11} />
                      </button>
                      <button
                        type="button"
                        onClick={() => onDeleteMaintenance(m)}
                        className="btn btn-ghost"
                        style={{ padding: '2px 5px', height: '22px', color: 'var(--accent-ruby)' }}
                        title={t('detail_maintenance_delete_tooltip')}
                      >
                        <Trash2 size={11} />
                      </button>
                    </div>
                  </div>

                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', fontSize: '11.5px', color: 'var(--text-muted)' }}>
                    <span className="font-mono">{formatDate(m.date)}</span>
                    {m.cost !== undefined && m.cost > 0 && (
                      <span className="font-mono" style={{ color: 'var(--accent-ruby)', fontWeight: 500 }}>
                        {formatCurrency(m.cost)}
                      </span>
                    )}
                  </div>

                  {(m.productUsed || m.notes) && (
                    <div style={{ fontSize: '12px', color: 'var(--text-secondary)', lineHeight: 1.4, marginTop: '2px' }}>
                      {m.productUsed && (
                        <span style={{ color: 'var(--accent-cyan)' }}>
                          {t('detail_maintenance_product_label', { product: m.productUsed })}{' '}
                        </span>
                      )}
                      {m.notes && <span>{m.notes}</span>}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Card 2: Associated Tuning Profiles */}
      <div className="card detail-card-stack">
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '8px' }}>
          <h2 className="detail-section-heading">
            <Sliders size={16} color="var(--accent-amber)" />
            <span>{t('detail_tuning_heading', { count: componentTuning.length })}</span>
          </h2>
          <button
            type="button"
            onClick={onNewTuning}
            className="btn btn-secondary micro-press"
            style={{ fontSize: '12px', padding: '4px 10px', color: 'var(--accent-amber)', borderColor: 'rgba(245, 158, 11, 0.25)' }}
          >
            <Plus size={13} />
            <span>{t('detail_tuning_add_btn')}</span>
          </button>
        </div>

        {componentTuning.length === 0 ? (
          <div style={{ padding: '24px 16px', textAlign: 'center', color: 'var(--text-muted)' }}>
            <p style={{ fontSize: '13px', marginBottom: '12px' }}>{t('detail_tuning_empty_desc')}</p>
            <button type="button" onClick={onNewTuning} className="btn btn-secondary btn-sm">
              <Plus size={13} />
              <span>{t('detail_tuning_empty_btn')}</span>
            </button>
          </div>
        ) : (
          <div className="detail-scroll-list">
            {componentTuning.map((p) => {
              const stabBadge = getTuningStabilityBadgeClass(p.stability);
              const typeLabel = getTuningTypeLabel(p.type, t);
              const stabLabel = getTuningStabilityLabel(p.stability, t);
              const paramEntries = Object.entries(p.parameters || {});

              return (
                <div
                  key={p.id}
                  className={`detail-sub-item-card ${p.stability === 'daily' ? 'tuning-card-daily is-daily' : ''}`}
                >
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '8px' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '6px', minWidth: 0, flexWrap: 'wrap' }}>
                      <span className={`badge ${stabBadge}`} style={{ fontSize: '10.5px', padding: '1px 6px' }}>
                        {stabLabel}
                      </span>
                      {p.stability === 'daily' && (
                        <span
                          className="badge badge-emerald"
                          style={{ fontSize: '10px', padding: '1px 5px', fontWeight: 700, display: 'inline-flex', alignItems: 'center', gap: '3px' }}
                        >
                          <Sparkles size={10} />
                          <span>DAILY</span>
                        </span>
                      )}
                      {p.biosVersion && (
                        <span
                          className="badge badge-purple"
                          style={{ fontSize: '10px', padding: '1px 5px', fontFamily: 'var(--font-mono)' }}
                          title={`BIOS firmware: ${p.biosVersion}`}
                        >
                          BIOS {p.biosVersion}
                        </span>
                      )}
                      <span style={{ fontSize: '13px', fontWeight: 600, color: 'var(--text-primary)' }}>
                        {p.name}
                      </span>
                    </div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '4px', flexShrink: 0 }}>
                      <button
                        type="button"
                        onClick={() => onExportBiosCard(p)}
                        className="btn btn-ghost"
                        style={{ padding: '2px 5px', height: '22px', color: 'var(--accent-cyan)' }}
                        title={t('detail_tuning_export_bios_tooltip')}
                      >
                        <FileText size={11} />
                      </button>
                      <button
                        type="button"
                        onClick={() => onEditTuning(p)}
                        className="btn btn-ghost"
                        style={{ padding: '2px 5px', height: '22px', color: 'var(--text-secondary)' }}
                        title={t('detail_tuning_edit_tooltip')}
                      >
                        <Edit2 size={11} />
                      </button>
                      <button
                        type="button"
                        onClick={() => onDeleteTuning(p)}
                        className="btn btn-ghost"
                        style={{ padding: '2px 5px', height: '22px', color: 'var(--accent-ruby)' }}
                        title={t('detail_tuning_delete_tooltip')}
                      >
                        <Trash2 size={11} />
                      </button>
                    </div>
                  </div>

                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', fontSize: '11.5px', color: 'var(--text-muted)' }}>
                    <span>{typeLabel}</span>
                    <span className="font-mono">{formatDate(p.date)}</span>
                  </div>

                  {paramEntries.length > 0 && (
                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px', marginTop: '2px' }}>
                      {paramEntries.slice(0, 3).map(([k, v]) => (
                        <span
                          key={k}
                          style={{
                            fontSize: '11px',
                            padding: '2px 6px',
                            borderRadius: '4px',
                            backgroundColor: 'var(--bg-app)',
                            border: '1px solid var(--border-subtle)',
                            color: 'var(--text-secondary)',
                          }}
                        >
                          <strong>{k}:</strong> {v}
                        </span>
                      ))}
                      {paramEntries.length > 3 && (
                        <span style={{ fontSize: '11px', color: 'var(--text-muted)', alignSelf: 'center' }}>
                          {t('detail_tuning_more_params', { count: paramEntries.length - 3 })}
                        </span>
                      )}
                    </div>
                  )}

                  {(p.temperatures?.idle !== undefined || p.temperatures?.load !== undefined || p.observedPowerWatts !== undefined) && (
                    <div style={{ fontSize: '11.5px', color: 'var(--text-muted)', display: 'flex', alignItems: 'center', gap: '8px', marginTop: '2px' }}>
                      {p.temperatures?.idle !== undefined && <span>{t('detail_tuning_idle', { temp: p.temperatures.idle })}</span>}
                      {p.temperatures?.load !== undefined && <span>{t('detail_tuning_load', { temp: p.temperatures.load })}</span>}
                      {p.observedPowerWatts !== undefined && <span>{t('detail_tuning_power', { watts: p.observedPowerWatts })}</span>}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
};
