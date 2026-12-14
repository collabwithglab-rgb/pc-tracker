import React from 'react';
import {
  Activity,
  Clock,
  Cpu,
  DollarSign,
  Edit2,
  FileText,
  Plus,
  Search,
  Sparkles,
  Trash2,
  Wrench,
} from 'lucide-react';
import {
  Component,
  DateFormatPreference,
  MaintenanceEntry,
  MaintenanceType,
  MAINTENANCE_TYPE_LABELS,
} from '../../types';
import {
  MaintenanceConditionSummary,
  getMaintenanceTypeBadgeClass,
} from '../../domain';
import { useTranslation, getMaintenanceTypeLabel } from '../../locales';
import { formatDate as formatWithSettings } from '../../utils';

interface CareLogTabProps {
  conditionSummary: MaintenanceConditionSummary;
  filteredEntries: MaintenanceEntry[];
  components: Component[];
  dateFormat: DateFormatPreference;
  maintSearch: string;
  maintTypeFilter: string;
  onMaintSearchChange: (value: string) => void;
  onMaintTypeFilterChange: (value: string) => void;
  onNewEntry: () => void;
  onEditEntry: (entry: MaintenanceEntry) => void;
  onRequestDeleteEntry: (entry: MaintenanceEntry) => void;
  getDaysAgo: (isoDate: string) => string;
  formatCurrency: (amount: number) => string;
}

export const CareLogTab: React.FC<CareLogTabProps> = ({
  conditionSummary,
  filteredEntries,
  components,
  dateFormat,
  maintSearch,
  maintTypeFilter,
  onMaintSearchChange,
  onMaintTypeFilterChange,
  onNewEntry,
  onEditEntry,
  onRequestDeleteEntry,
  getDaysAgo,
  formatCurrency,
}) => {
  const { t } = useTranslation();

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '22px' }}>
      {/* Condition Summary Strip */}
      <div>
        <div
          style={{
            fontSize: '0.92rem',
            fontWeight: 600,
            color: 'var(--text-primary)',
            display: 'flex',
            alignItems: 'center',
            gap: '8px',
            marginBottom: '12px',
          }}
        >
          <Activity size={16} color="var(--accent-primary)" />
          <span>{t('care_maint_cond_heading')}</span>
        </div>

        <div className="maintenance-condition-container">
          {/* 1. Case Cleaning & Filters */}
          <div className="maintenance-condition-tile">
            <div>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '8px' }}>
                <span className="stat-label" style={{ fontSize: '0.75rem', textTransform: 'uppercase', color: 'var(--text-muted)' }}>
                  {t('care_maint_tile_clean')}
                </span>
                <span className={`badge ${conditionSummary.lastCleaning.condition.badgeClass}`} style={{ fontSize: '0.7rem' }}>
                  {conditionSummary.lastCleaning.condition.label}
                </span>
              </div>

              <div style={{ fontSize: '1.15rem', fontWeight: 600, color: 'var(--text-primary)' }}>
                {conditionSummary.lastCleaning.entry
                  ? formatWithSettings(conditionSummary.lastCleaning.entry.date, dateFormat)
                  : t('care_maint_none_recorded')}
              </div>

              <div style={{ fontSize: '0.78rem', color: 'var(--text-secondary)', marginTop: '4px' }}>
                {conditionSummary.lastCleaning.entry
                  ? `${getDaysAgo(conditionSummary.lastCleaning.entry.date)} (${conditionSummary.lastCleaning.condition.description})`
                  : t('care_maint_clean_cta')}
              </div>
            </div>

            <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)', borderTop: '1px solid var(--border-subtle)', paddingTop: '6px' }}>
              {t('care_maint_clean_thresh')}
            </div>
          </div>

          {/* 2. Thermal Paste */}
          <div className="maintenance-condition-tile">
            <div>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '8px' }}>
                <span className="stat-label" style={{ fontSize: '0.75rem', textTransform: 'uppercase', color: 'var(--text-muted)' }}>
                  {t('care_maint_tile_paste')}
                </span>
                <span className={`badge ${conditionSummary.lastThermalPaste.condition.badgeClass}`} style={{ fontSize: '0.7rem' }}>
                  {conditionSummary.lastThermalPaste.condition.label}
                </span>
              </div>

              <div style={{ fontSize: '1.15rem', fontWeight: 600, color: 'var(--text-primary)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                {conditionSummary.lastThermalPaste.productUsed || (conditionSummary.lastThermalPaste.entry ? t('care_maint_applied') : t('care_maint_none_short'))}
              </div>

              <div style={{ fontSize: '0.78rem', color: 'var(--text-secondary)', marginTop: '4px' }}>
                {conditionSummary.lastThermalPaste.entry
                  ? `${formatWithSettings(conditionSummary.lastThermalPaste.entry.date, dateFormat)} (${getDaysAgo(conditionSummary.lastThermalPaste.entry.date)})${conditionSummary.lastThermalPaste.componentName ? ` • ${conditionSummary.lastThermalPaste.componentName}` : ''}`
                  : t('care_maint_paste_none')}
              </div>
            </div>

            <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)', borderTop: '1px solid var(--border-subtle)', paddingTop: '6px' }}>
              {t('care_maint_paste_thresh')}
            </div>
          </div>

          {/* 3. Next Scheduled Maintenance */}
          <div className="maintenance-condition-tile">
            <div>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '8px' }}>
                <span className="stat-label" style={{ fontSize: '0.75rem', textTransform: 'uppercase', color: 'var(--text-muted)' }}>
                  {t('care_maint_tile_due')}
                </span>
                {conditionSummary.earliestUpcoming ? (
                  <span
                    className={`badge ${conditionSummary.earliestUpcoming.isOverdue ? 'badge-ruby' : 'badge-purple'}`}
                    style={{ fontSize: '0.7rem' }}
                  >
                    {conditionSummary.earliestUpcoming.isOverdue
                      ? t('care_maint_overdue_short', { days: Math.abs(conditionSummary.earliestUpcoming.daysRemaining) })
                      : t('care_maint_in_short', { days: conditionSummary.earliestUpcoming.daysRemaining })}
                  </span>
                ) : (
                  <span className="badge badge-gray" style={{ fontSize: '0.7rem' }}>{t('care_maint_none_short')}</span>
                )}
              </div>

              <div style={{ fontSize: '1.05rem', fontWeight: 600, color: 'var(--text-primary)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                {conditionSummary.earliestUpcoming
                  ? conditionSummary.earliestUpcoming.entry.title
                  : t('care_maint_no_rem')}
              </div>

              <div style={{ fontSize: '0.78rem', color: 'var(--text-secondary)', marginTop: '4px' }}>
                {conditionSummary.earliestUpcoming
                  ? t('care_ov_due_date', { date: formatWithSettings(conditionSummary.earliestUpcoming.entry.nextDueDate!, dateFormat) })
                  : t('care_maint_rem_cta')}
              </div>
            </div>

            <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)', borderTop: '1px solid var(--border-subtle)', paddingTop: '6px' }}>
              {conditionSummary.upcomingCount === 1
                ? t('care_maint_planned_1')
                : t('care_maint_planned_n', { count: conditionSummary.upcomingCount })}
            </div>
          </div>

          {/* 4. Cumulative Spend */}
          <div className="maintenance-condition-tile">
            <div>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '8px' }}>
                <span className="stat-label" style={{ fontSize: '0.75rem', textTransform: 'uppercase', color: 'var(--text-muted)' }}>
                  {t('care_maint_tile_spend')}
                </span>
                <span style={{ fontSize: '0.78rem', color: 'var(--accent-ruby)', display: 'inline-flex', alignItems: 'center' }}>
                  <DollarSign size={13} />
                </span>
              </div>

              <div style={{ fontSize: '1.25rem', fontWeight: 700, color: 'var(--accent-ruby)', fontFamily: 'var(--font-mono)' }}>
                {formatCurrency(conditionSummary.totalCost)}
              </div>

              <div style={{ fontSize: '0.78rem', color: 'var(--text-secondary)', marginTop: '4px' }}>
                {t('care_maint_spend_sub')}
              </div>
            </div>

            <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)', borderTop: '1px solid var(--border-subtle)', paddingTop: '6px' }}>
              {conditionSummary.totalEntriesCount === 1
                ? t('care_maint_logged_1')
                : t('care_maint_logged_n', { count: conditionSummary.totalEntriesCount })}
            </div>
          </div>
        </div>
      </div>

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
              placeholder={t('care_maint_search_ph')}
              value={maintSearch}
              onChange={(e) => onMaintSearchChange(e.target.value)}
            />
          </div>

          <select
            className="form-select"
            style={{ width: 'auto', minWidth: '170px', height: '36px', paddingTop: 0, paddingBottom: 0, fontSize: '0.85rem' }}
            value={maintTypeFilter}
            onChange={(e) => onMaintTypeFilterChange(e.target.value)}
          >
            <option value="all">{t('maintenance_filter_all_types')}</option>
            {(Object.keys(MAINTENANCE_TYPE_LABELS) as MaintenanceType[]).map((typeKey) => (
              <option key={typeKey} value={typeKey}>
                {getMaintenanceTypeLabel(typeKey, t)}
              </option>
            ))}
          </select>
        </div>

        <button
          type="button"
          className="btn btn-primary"
          onClick={onNewEntry}
          style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', height: '36px' }}
        >
          <Plus size={16} />
          <span>{t('maintenance_btn_new_entry').replace(/^\+\s*/, '')}</span>
        </button>
      </div>

      {/* Maintenance Timeline Stream */}
      {filteredEntries.length === 0 ? (
        <div
          className="card"
          style={{
            textAlign: 'center',
            padding: '48px 24px',
            color: 'var(--text-muted)',
          }}
        >
          <Wrench size={38} style={{ opacity: 0.3, marginBottom: '12px' }} />
          <div style={{ fontSize: '1rem', fontWeight: 600, color: 'var(--text-secondary)' }}>
            {t('maintenance_log_empty_title')}
          </div>
          <div style={{ fontSize: '0.85rem', marginTop: '6px', maxWidth: '440px', margin: '6px auto 16px' }}>
            {t('maintenance_log_empty_desc')}
          </div>
          <button type="button" className="btn btn-secondary btn-sm" onClick={onNewEntry}>
            <Plus size={14} style={{ marginRight: '6px' }} />
            {t('maintenance_log_empty_btn')}
          </button>
        </div>
      ) : (
        <div className="maintenance-timeline-wrap">
          {filteredEntries.map((entry) => {
            const badgeClass = getMaintenanceTypeBadgeClass(entry.type);
            const nodeClass = badgeClass.replace('badge-', 'node-');
            const linkedComps = (entry.componentIds || [])
              .map((id) => components.find((c) => c.id === id)?.name)
              .filter(Boolean);

            return (
              <div key={entry.id} className="maintenance-timeline-item">
                <div className={`maintenance-timeline-node ${nodeClass}`} />

                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '8px', flexWrap: 'wrap' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                    <span style={{ fontSize: '0.82rem', fontFamily: 'var(--font-mono)', fontWeight: 600, color: 'var(--text-primary)' }}>
                      {formatWithSettings(entry.date, dateFormat)}
                    </span>
                    <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>
                      ({getDaysAgo(entry.date)})
                    </span>
                    <span className={`badge ${badgeClass}`} style={{ fontSize: '0.7rem' }}>
                      {getMaintenanceTypeLabel(entry.type, t)}
                    </span>
                    {(entry.source === 'tool' || entry.source === 'diagnostic') && (
                      <span className="badge badge-purple" style={{ fontSize: '0.68rem' }}>
                        {t('care_maint_source_tool')}
                      </span>
                    )}
                    {entry.cost !== undefined && (
                      <span style={{ fontSize: '0.78rem', fontWeight: 600, color: 'var(--accent-ruby)', fontFamily: 'var(--font-mono)' }}>
                        {formatCurrency(entry.cost)}
                      </span>
                    )}
                    {entry.nextDueDate && (
                      <span className="badge badge-purple" style={{ fontSize: '0.68rem', display: 'inline-flex', alignItems: 'center', gap: '3px' }}>
                        <Clock size={10} />
                        <span>{t('care_maint_rem_prefix')} {formatWithSettings(entry.nextDueDate, dateFormat)}</span>
                      </span>
                    )}
                  </div>

                  <div style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
                    <button
                      type="button"
                      className="btn btn-ghost"
                      style={{ padding: '4px 6px', color: 'var(--text-muted)' }}
                      onClick={() => onEditEntry(entry)}
                      title={t('maintenance_entry_edit_tooltip')}
                    >
                      <Edit2 size={13} />
                    </button>
                    <button
                      type="button"
                      className="btn btn-ghost"
                      style={{ padding: '4px 6px', color: 'var(--accent-ruby)' }}
                      onClick={() => onRequestDeleteEntry(entry)}
                      title={t('maintenance_entry_delete_tooltip')}
                    >
                      <Trash2 size={13} />
                    </button>
                  </div>
                </div>

                <div>
                  <div style={{ fontSize: '0.95rem', fontWeight: 600, color: 'var(--text-primary)' }}>
                    {entry.title}
                  </div>
                  {entry.description && (
                    <div style={{ fontSize: '0.82rem', color: 'var(--text-secondary)', marginTop: '3px', lineHeight: 1.45 }}>
                      {entry.description}
                    </div>
                  )}
                </div>

                {(entry.productUsed || linkedComps.length > 0 || entry.notes) && (
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: '10px', fontSize: '0.75rem', color: 'var(--text-muted)', paddingTop: '4px', borderTop: '1px solid var(--border-subtle)' }}>
                    {entry.productUsed && (
                      <div style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
                        <Sparkles size={11} color="var(--accent-amber)" />
                        <span>{t('care_maint_meta_product')} <strong style={{ color: 'var(--text-secondary)' }}>{entry.productUsed}</strong></span>
                      </div>
                    )}
                    {linkedComps.length > 0 && (
                      <div style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
                        <Cpu size={11} color="var(--accent-primary)" />
                        <span>{t('care_maint_meta_comps')} <strong style={{ color: 'var(--text-secondary)' }}>{linkedComps.join(', ')}</strong></span>
                      </div>
                    )}
                    {entry.notes && (
                      <div style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
                        <FileText size={11} color="var(--text-muted)" />
                        <span>{t('care_maint_meta_notes')} <span style={{ color: 'var(--text-secondary)' }}>{entry.notes}</span></span>
                      </div>
                    )}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
