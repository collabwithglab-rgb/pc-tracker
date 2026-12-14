import React from 'react';
import {
  Edit2,
  FileText,
  Plus,
  Search,
  Sliders,
  Sparkles,
  Trash2,
} from 'lucide-react';
import {
  Component,
  DateFormatPreference,
  TuningProfile,
  TuningStability,
  TUNING_STABILITY_LABELS,
} from '../../types';
import { getTuningStabilityBadgeClass } from '../../domain';
import {
  useTranslation,
  getCategoryLabel,
  getTuningTypeLabel,
  getTuningStabilityLabel,
} from '../../locales';
import { formatDate as formatWithSettings } from '../../utils';

interface CareTuningTabProps {
  filteredTuningProfiles: TuningProfile[];
  components: Component[];
  dateFormat: DateFormatPreference;
  tuningSearch: string;
  tuningCatFilter: string;
  tuningStabFilter: string;
  onTuningSearchChange: (value: string) => void;
  onTuningCatFilterChange: (value: string) => void;
  onTuningStabFilterChange: (value: string) => void;
  onNewProfile: () => void;
  onEditProfile: (profile: TuningProfile) => void;
  onExportBiosCard: (profile: TuningProfile) => void;
  onRequestDeleteProfile: (profile: TuningProfile) => void;
}

export const CareTuningTab: React.FC<CareTuningTabProps> = ({
  filteredTuningProfiles,
  components,
  dateFormat,
  tuningSearch,
  tuningCatFilter,
  tuningStabFilter,
  onTuningSearchChange,
  onTuningCatFilterChange,
  onTuningStabFilterChange,
  onNewProfile,
  onEditProfile,
  onExportBiosCard,
  onRequestDeleteProfile,
}) => {
  const { t } = useTranslation();

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
      {/* Action Bar */}
      <div
        style={{
          display: 'flex',
          flexWrap: 'wrap',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: '12px',
          padding: '12px 16px',
          background: 'var(--bg-surface)',
          border: '1px solid var(--border-subtle)',
          borderRadius: 'var(--radius-lg)',
        }}
      >
        <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: '10px', flex: 1, minWidth: '280px' }}>
          <div style={{ position: 'relative', flex: '1 1 200px', minWidth: '180px' }}>
            <Search
              size={15}
              style={{
                position: 'absolute',
                left: '10px',
                top: '50%',
                transform: 'translateY(-50%)',
                color: 'var(--text-muted)',
              }}
            />
            <input
              type="text"
              className="form-input"
              style={{ paddingLeft: '32px', height: '36px', fontSize: '0.85rem' }}
              placeholder={t('care_maint_tuning_search_ph')}
              value={tuningSearch}
              onChange={(e) => onTuningSearchChange(e.target.value)}
            />
          </div>

          <select
            className="form-select"
            style={{ width: 'auto', minWidth: '160px', height: '36px', paddingTop: 0, paddingBottom: 0, fontSize: '0.85rem' }}
            value={tuningCatFilter}
            onChange={(e) => onTuningCatFilterChange(e.target.value)}
          >
            <option value="all">{t('care_maint_tuning_all_cats')}</option>
            <option value="cpu">{getCategoryLabel('cpu', t)}</option>
            <option value="gpu">{getCategoryLabel('gpu', t)}</option>
            <option value="ram">{getCategoryLabel('ram', t)}</option>
            <option value="cooling">{getCategoryLabel('cooling', t)}</option>
            <option value="motherboard">{getCategoryLabel('motherboard', t)}</option>
          </select>

          <select
            className="form-select"
            style={{ width: 'auto', minWidth: '160px', height: '36px', paddingTop: 0, paddingBottom: 0, fontSize: '0.85rem' }}
            value={tuningStabFilter}
            onChange={(e) => onTuningStabFilterChange(e.target.value)}
          >
            <option value="all">{t('maintenance_tuning_filter_all_stability')}</option>
            {(Object.keys(TUNING_STABILITY_LABELS) as TuningStability[]).map((s) => (
              <option key={s} value={s}>
                {getTuningStabilityLabel(s, t)}
              </option>
            ))}
          </select>
        </div>

        <button
          type="button"
          className="btn btn-primary"
          onClick={onNewProfile}
          style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', height: '36px' }}
        >
          <Plus size={16} />
          <span>{t('maintenance_btn_new_tuning').replace(/^\+\s*/, '')}</span>
        </button>
      </div>

      {/* Tuning Profiles Grid */}
      {filteredTuningProfiles.length === 0 ? (
        <div
          className="card"
          style={{
            textAlign: 'center',
            padding: '48px 24px',
            color: 'var(--text-muted)',
          }}
        >
          <Sliders size={38} style={{ opacity: 0.3, marginBottom: '12px' }} />
          <div style={{ fontSize: '1rem', fontWeight: 600, color: 'var(--text-secondary)' }}>
            {t('maintenance_tuning_empty_title')}
          </div>
          <div style={{ fontSize: '0.85rem', marginTop: '6px', maxWidth: '440px', margin: '6px auto 16px' }}>
            {t('maintenance_tuning_empty_desc')}
          </div>
          <button type="button" className="btn btn-secondary btn-sm" onClick={onNewProfile}>
            <Plus size={14} style={{ marginRight: '6px' }} />
            {t('maintenance_tuning_empty_btn')}
          </button>
        </div>
      ) : (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(380px, 1fr))', gap: '16px' }}>
          {filteredTuningProfiles.map((prof) => {
            const stabBadge = getTuningStabilityBadgeClass(prof.stability);
            const comp = prof.componentId ? components.find((c) => c.id === prof.componentId) : null;
            const paramEntries = Object.entries(prof.parameters || {});

            return (
              <div
                key={prof.id}
                className={`card ${prof.stability === 'daily' ? 'tuning-card-daily' : ''}`}
                style={{
                  display: 'flex',
                  flexDirection: 'column',
                  justifyContent: 'space-between',
                  gap: '12px',
                  padding: '18px',
                }}
              >
                <div>
                  <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: '8px' }}>
                    <div>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '6px', flexWrap: 'wrap', marginBottom: '6px' }}>
                        <span className="badge badge-cyan" style={{ fontSize: '0.7rem' }}>
                          {getCategoryLabel(prof.category, t)}
                        </span>
                        <span className="badge badge-gray" style={{ fontSize: '0.7rem' }}>
                          {getTuningTypeLabel(prof.type, t)}
                        </span>
                        <span className={`badge ${stabBadge}`} style={{ fontSize: '0.7rem' }}>
                          {getTuningStabilityLabel(prof.stability, t)}
                        </span>
                        {prof.stability === 'daily' && (
                          <span
                            className="badge badge-emerald"
                            style={{
                              fontSize: '0.68rem',
                              fontWeight: 700,
                              display: 'inline-flex',
                              alignItems: 'center',
                              gap: '4px',
                            }}
                          >
                            <Sparkles size={11} />
                            DAILY DRIVER
                          </span>
                        )}
                        {prof.biosVersion && (
                          <span
                            className="badge badge-purple"
                            style={{
                              fontSize: '0.68rem',
                              fontFamily: 'var(--font-mono)',
                            }}
                            title={t('care_maint_tuning_bios_tip', { ver: prof.biosVersion })}
                          >
                            BIOS {prof.biosVersion}
                          </span>
                        )}
                      </div>
                      <div style={{ fontSize: '1.05rem', fontWeight: 600, color: 'var(--text-primary)' }}>
                        {prof.name}
                      </div>
                      {comp && (
                        <div style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', marginTop: '2px' }}>
                          {t('care_maint_tuning_comp_label')} <strong>{comp.name}</strong>
                        </div>
                      )}
                    </div>

                    <div style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
                      <button
                        type="button"
                        className="btn btn-ghost"
                        style={{ padding: '6px', color: 'var(--accent-cyan)' }}
                        onClick={() => onExportBiosCard(prof)}
                        title={t('care_maint_tuning_export_tip')}
                      >
                        <FileText size={14} />
                      </button>
                      <button
                        type="button"
                        className="btn btn-ghost"
                        style={{ padding: '6px', color: 'var(--text-muted)' }}
                        onClick={() => onEditProfile(prof)}
                        title={t('care_maint_tuning_edit_tip')}
                      >
                        <Edit2 size={14} />
                      </button>
                      <button
                        type="button"
                        className="btn btn-ghost"
                        style={{ padding: '6px', color: 'var(--accent-ruby)' }}
                        onClick={() => onRequestDeleteProfile(prof)}
                        title={t('care_maint_tuning_del_tip')}
                      >
                        <Trash2 size={14} />
                      </button>
                    </div>
                  </div>

                  {paramEntries.length > 0 && (
                    <div
                      style={{
                        marginTop: '12px',
                        padding: '10px 12px',
                        borderRadius: '6px',
                        background: 'var(--bg-input)',
                        border: '1px solid var(--border-subtle)',
                        display: 'flex',
                        flexDirection: 'column',
                        gap: '6px',
                      }}
                    >
                      {paramEntries.map(([k, v]) => (
                        <div key={k} style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.78rem' }}>
                          <span style={{ color: 'var(--text-muted)' }}>{k}:</span>
                          <strong style={{ color: 'var(--accent-cyan)', fontFamily: 'var(--font-mono)' }}>{String(v)}</strong>
                        </div>
                      ))}
                    </div>
                  )}

                  {(prof.temperatures || prof.observedPowerWatts !== undefined) && (
                    <div
                      style={{
                        display: 'grid',
                        gridTemplateColumns: 'repeat(auto-fit, minmax(80px, 1fr))',
                        gap: '8px',
                        marginTop: '10px',
                      }}
                    >
                      {prof.temperatures?.idle !== undefined && (
                        <div style={{ padding: '6px', background: 'var(--bg-input)', borderRadius: '4px', textAlign: 'center' }}>
                          <div style={{ fontSize: '0.68rem', color: 'var(--text-muted)' }}>IDLE</div>
                          <div style={{ fontSize: '0.85rem', fontWeight: 600, color: 'var(--text-primary)' }}>
                            {prof.temperatures.idle}°C
                          </div>
                        </div>
                      )}
                      {prof.temperatures?.load !== undefined && (
                        <div style={{ padding: '6px', background: 'var(--bg-input)', borderRadius: '4px', textAlign: 'center' }}>
                          <div style={{ fontSize: '0.68rem', color: 'var(--text-muted)' }}>LOAD</div>
                          <div style={{ fontSize: '0.85rem', fontWeight: 600, color: 'var(--accent-ruby)' }}>
                            {prof.temperatures.load}°C
                          </div>
                        </div>
                      )}
                      {prof.observedPowerWatts !== undefined && (
                        <div style={{ padding: '6px', background: 'var(--bg-input)', borderRadius: '4px', textAlign: 'center' }}>
                          <div style={{ fontSize: '0.68rem', color: 'var(--text-muted)' }}>{t('care_maint_tuning_power_lbl')}</div>
                          <div style={{ fontSize: '0.85rem', fontWeight: 600, color: 'var(--accent-amber)' }}>
                            {prof.observedPowerWatts} W
                          </div>
                        </div>
                      )}
                    </div>
                  )}

                  {prof.benchmarks && prof.benchmarks.length > 0 && (
                    <div style={{ marginTop: '10px', fontSize: '0.78rem', color: 'var(--text-secondary)' }}>
                      <strong>Benchmark:</strong> {prof.benchmarks[0].name} —{' '}
                      <span style={{ color: 'var(--accent-emerald)', fontWeight: 600 }}>{prof.benchmarks[0].score}</span>
                      {prof.benchmarks[0].notes && ` (${prof.benchmarks[0].notes})`}
                    </div>
                  )}

                  {prof.notes && (
                    <div style={{ marginTop: '8px', fontSize: '0.78rem', color: 'var(--text-muted)', lineHeight: 1.35 }}>
                      {prof.notes}
                    </div>
                  )}
                </div>

                <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)', paddingTop: '8px', borderTop: '1px solid var(--border-subtle)' }}>
                  {t('care_maint_tuning_recorded', { date: formatWithSettings(prof.date, dateFormat) })}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
