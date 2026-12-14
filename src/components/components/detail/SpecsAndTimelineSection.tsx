import React from 'react';
import { Clock, Edit2, FileText, Trash2 } from 'lucide-react';
import {
  Component,
  ComponentEvent,
  EVENT_TYPE_LABELS,
  UNINSTALL_REASON_LABELS,
} from '../../../types';
import { useI18n, TranslationKey, getCategoryLabel } from '../../../locales';

const UNINSTALL_REASON_KEYS: Record<string, TranslationKey> = {
  upgrade: 'uninstall_reason_upgrade',
  maintenance: 'uninstall_reason_maintenance',
  storage: 'uninstall_reason_storage',
  defect: 'uninstall_reason_defect',
  other: 'uninstall_reason_other',
};

const EVENT_TYPE_TITLE_KEYS: Record<string, TranslationKey> = {
  PURCHASE: 'detail_event_title_purchase',
  INSTALL: 'detail_event_title_install',
  UNINSTALL: 'detail_event_title_uninstall',
  SALE: 'detail_event_title_sale',
  EXTRA_EXPENSE: 'detail_event_title_extra_expense',
  GIFT: 'detail_event_title_gift',
  DISPOSAL: 'detail_event_title_disposal',
};

interface SpecsAndTimelineSectionProps {
  component: Component;
  events: ComponentEvent[];
  renderEventIcon: (type: ComponentEvent['type']) => React.ReactNode;
  onEditEvent: (event: ComponentEvent) => void;
  onDeleteEvent: (event: ComponentEvent) => void;
}

export const SpecsAndTimelineSection: React.FC<SpecsAndTimelineSectionProps> = ({
  component,
  events,
  renderEventIcon,
  onEditEvent,
  onDeleteEvent,
}) => {
  const { t, formatCurrency, formatDate } = useI18n();

  return (
    <div className="detail-two-col-grid animate-slide-up stagger-4">
      {/* Component Specs */}
      <div className="card detail-card-stack">
        <h2 className="detail-section-heading">
          <FileText size={16} color="var(--accent-primary)" />
          <span>{t('detail_specs_heading')}</span>
        </h2>

        <div className="detail-spec-list">
          <div className="detail-spec-row">
            <span className="detail-spec-label">{t('detail_spec_category')}</span>
            <span className="detail-spec-value">{getCategoryLabel(component.category, t)}</span>
          </div>

          <div className="detail-spec-row">
            <span className="detail-spec-label">{t('detail_spec_brand')}</span>
            <span className="detail-spec-value">{component.brand || '—'}</span>
          </div>

          <div className="detail-spec-row">
            <span className="detail-spec-label">{t('detail_spec_model')}</span>
            <span className="detail-spec-value">{component.model || '—'}</span>
          </div>

          <div className="detail-spec-row">
            <span className="detail-spec-label">{t('detail_spec_serial')}</span>
            <span className="font-mono detail-spec-value">{component.serialNumber || '—'}</span>
          </div>

          <div className="detail-spec-row">
            <span className="detail-spec-label">{t('detail_spec_registered_at')}</span>
            <span className="detail-spec-value">{formatDate(component.createdAt)}</span>
          </div>
        </div>

        {component.notes && (
          <div style={{ marginTop: '4px', paddingTop: '10px', borderTop: '1px solid var(--border-subtle)' }}>
            <span className="detail-spec-label">{t('detail_spec_personal_notes')}</span>
            <p style={{ marginTop: '4px', fontSize: '13.5px', color: 'var(--text-primary)', whiteSpace: 'pre-line', lineHeight: 1.5 }}>
              {component.notes}
            </p>
          </div>
        )}
      </div>

      {/* Events Timeline */}
      <div className="card detail-card-stack">
        <h2 className="detail-section-heading">
          <Clock size={16} color="var(--accent-primary)" />
          <span>{t('detail_timeline_heading', { count: events.length })}</span>
        </h2>

        {events.length === 0 ? (
          <p style={{ color: 'var(--text-muted)', fontSize: '13px', padding: '12px 0' }}>
            {t('detail_timeline_empty')}
          </p>
        ) : (
          <div className="detail-timeline">
            {events.map((ev, idx) => (
              <div key={ev.id} className="detail-timeline-item">
                <div className="detail-timeline-icon-col">
                  <div className="detail-timeline-icon-wrap">{renderEventIcon(ev.type)}</div>
                  {idx < events.length - 1 && <div className="detail-timeline-line" />}
                </div>

                <div className="detail-timeline-content">
                  <div className="detail-event-header">
                    <span className="detail-event-title">
                      {EVENT_TYPE_TITLE_KEYS[ev.type]
                        ? t(EVENT_TYPE_TITLE_KEYS[ev.type])
                        : EVENT_TYPE_LABELS[ev.type] || ev.type}
                    </span>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                      <span className="font-mono" style={{ fontSize: '12px', color: 'var(--text-muted)' }}>
                        {formatDate(ev.date)}
                      </span>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '2px' }}>
                        <button
                          type="button"
                          onClick={() => onEditEvent(ev)}
                          className="btn btn-ghost"
                          style={{ padding: '3px 6px', height: '24px', color: 'var(--text-secondary)' }}
                          title={t('detail_event_edit_tooltip')}
                          aria-label={t('detail_event_edit_tooltip')}
                        >
                          <Edit2 size={12} />
                        </button>
                        <button
                          type="button"
                          onClick={() => onDeleteEvent(ev)}
                          className="btn btn-ghost"
                          style={{ padding: '3px 6px', height: '24px', color: 'var(--accent-ruby)' }}
                          title={t('detail_event_delete_tooltip')}
                          aria-label={t('detail_event_delete_tooltip')}
                        >
                          <Trash2 size={12} />
                        </button>
                      </div>
                    </div>
                  </div>

                  {ev.type === 'PURCHASE' && (
                    <div className="detail-event-desc">
                      {t('detail_event_desc_purchase_price', { price: formatCurrency(ev.price) })}
                      {ev.store && ` • ${t('detail_event_desc_store', { store: ev.store })}`}
                      {ev.condition &&
                        ` • ${ev.condition === 'new' ? t('detail_event_desc_condition_new') : t('detail_event_desc_condition_used')}`}
                    </div>
                  )}

                  {ev.type === 'INSTALL' && (
                    <div className="detail-event-desc">
                      {ev.slotOrLocation
                        ? t('detail_event_desc_install_slot', { slot: ev.slotOrLocation })
                        : t('detail_event_desc_install_pc')}
                      {ev.notes && ` • ${t('detail_event_desc_notes', { notes: ev.notes })}`}
                    </div>
                  )}

                  {ev.type === 'UNINSTALL' && (
                    <div className="detail-event-desc">
                      {ev.reason &&
                        `${t('detail_event_desc_uninstall_reason', {
                          reason:
                            (UNINSTALL_REASON_KEYS[ev.reason]
                              ? t(UNINSTALL_REASON_KEYS[ev.reason])
                              : UNINSTALL_REASON_LABELS[ev.reason]) || ev.reason,
                        })}`}
                      {ev.notes && ` • ${t('detail_event_desc_notes', { notes: ev.notes })}`}
                    </div>
                  )}

                  {ev.type === 'EXTRA_EXPENSE' && (
                    <div className="detail-event-desc">
                      {t('detail_event_desc_extra_amount', { amount: formatCurrency(ev.amount) })}
                      {ev.description && ` • ${ev.description}`}
                    </div>
                  )}

                  {ev.type === 'SALE' && (
                    <div className="detail-event-desc">
                      {t('detail_event_desc_sale_revenue', { price: formatCurrency(ev.price) })}
                      {ev.platform && ` • ${t('detail_event_desc_platform', { platform: ev.platform })}`}
                    </div>
                  )}

                  {ev.type === 'GIFT' && ev.recipient && (
                    <div className="detail-event-desc">
                      {t('detail_event_desc_gift_recipient', { recipient: ev.recipient })}
                    </div>
                  )}

                  {ev.type === 'DISPOSAL' && (
                    <div className="detail-event-desc">
                      {t('detail_event_desc_disposal_method', { method: ev.disposalMethod })}
                    </div>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};
