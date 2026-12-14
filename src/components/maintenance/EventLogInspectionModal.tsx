import React, { useState, useMemo } from 'react';
import {
  AlertTriangle,
  Info,
  CheckCircle2,
  Search,
} from 'lucide-react';
import { EventLogDiagnosticsSnapshot } from '../../types/diagnostics';
import { groupAndDeduplicateEvents, DiagnosticEventGroup } from '../../domain/diagnosticCorrelationEngine';
import { Modal } from '../common/Modal';
import { useTranslation, getBcp47 } from '../../locales';
import { TranslationKey, TranslationParams } from '../../locales/types';

type TranslateFn = (key: TranslationKey, params?: TranslationParams) => string;

interface EventLogInspectionModalProps {
  isOpen: boolean;
  onClose: () => void;
  eventLogSnapshot?: EventLogDiagnosticsSnapshot | null;
  referenceDate?: string;
}

/**
 * Decodifica testuale controllata dell'evento nativo (senza PII e anti-ansia).
 * Rispetta rigorosamente le specifiche di Tranche 8A e Sezioni 2.1-2.5.
 */
function getEventClassificationInfo(provider: string, eventId: number, t: TranslateFn): {
  label: string;
  category: 'whea' | 'kernel_power' | 'storage' | 'display' | 'other';
  severityBadgeClass: string;
  severityLabel: string;
  description: string;
} {
  const normProv = provider.toLowerCase();

  if (normProv.includes('whea')) {
    if (eventId === 18) {
      return {
        label: 'WHEA-Logger 18 • Uncorrected MCE',
        category: 'whea',
        severityBadgeClass: 'badge-ruby',
        severityLabel: t('evlog_sev_critical'),
        description: t('evlog_whea18_desc'),
      };
    }
    if (eventId === 19) {
      return {
        label: 'WHEA-Logger 19 • Corrected MCE',
        category: 'whea',
        severityBadgeClass: 'badge-amber',
        severityLabel: t('evlog_sev_warning'),
        description: t('evlog_whea19_desc'),
      };
    }
    if (eventId === 17) {
      return {
        label: 'WHEA-Logger 17 • Corrected PCIe Error',
        category: 'whea',
        severityBadgeClass: 'badge-cyan',
        severityLabel: t('evlog_sev_note'),
        description: t('evlog_whea17_desc'),
      };
    }
    if (eventId === 47) {
      return {
        label: 'WHEA-Logger 47 • Corrected Memory Error',
        category: 'whea',
        severityBadgeClass: 'badge-cyan',
        severityLabel: t('evlog_sev_note'),
        description: t('evlog_whea47_desc'),
      };
    }
  }

  if (normProv.includes('kernel-power') && eventId === 41) {
    return {
      label: t('evlog_kp41_label'),
      category: 'kernel_power',
      severityBadgeClass: 'badge-amber',
      severityLabel: t('evlog_sev_warning'),
      description: t('evlog_kp41_desc'),
    };
  }

  if (normProv === 'disk') {
    if (eventId === 7) {
      return {
        label: t('evlog_disk7_label'),
        category: 'storage',
        severityBadgeClass: 'badge-ruby',
        severityLabel: t('evlog_sev_critical'),
        description: t('evlog_disk7_desc'),
      };
    }
    if (eventId === 11) {
      return {
        label: t('evlog_disk11_label'),
        category: 'storage',
        severityBadgeClass: 'badge-amber',
        severityLabel: t('evlog_sev_warning'),
        description: t('evlog_disk11_desc'),
      };
    }
    if (eventId === 51) {
      return {
        label: 'disk 51 • Paging I/O Error',
        category: 'storage',
        severityBadgeClass: 'badge-cyan',
        severityLabel: t('evlog_sev_note'),
        description: t('evlog_disk51_desc'),
      };
    }
  }

  if (normProv === 'ntfs') {
    if (eventId === 55) {
      return {
        label: t('evlog_ntfs55_label'),
        category: 'storage',
        severityBadgeClass: 'badge-ruby',
        severityLabel: t('evlog_sev_critical'),
        description: t('evlog_ntfs55_desc'),
      };
    }
    if (eventId === 98) {
      return {
        label: t('evlog_ntfs98_label'),
        category: 'storage',
        severityBadgeClass: 'badge-amber',
        severityLabel: t('evlog_sev_warning'),
        description: t('evlog_ntfs98_desc'),
      };
    }
  }

  if (normProv === 'display' && eventId === 4101) {
    return {
      label: t('evlog_tdr_label'),
      category: 'display',
      severityBadgeClass: 'badge-amber',
      severityLabel: t('evlog_sev_warning'),
      description: t('evlog_tdr_desc'),
    };
  }

  return {
    label: `${provider} ${eventId}`,
    category: 'other',
    severityBadgeClass: 'badge-subtle',
    severityLabel: t('evlog_sev_info'),
    description: t('evlog_generic_desc', { provider }),
  };
}

export const EventLogInspectionModal: React.FC<EventLogInspectionModalProps> = ({
  isOpen,
  onClose,
  eventLogSnapshot,
  referenceDate,
}) => {
  const { t, currentLocale } = useTranslation();
  const [searchQuery, setSearchQuery] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<string>('all');

  const refDate = referenceDate || new Date().toISOString();

  // Deduplicazione pura e raggruppamento per chiave deterministica (provider + eventId + target)
  const groupedEvents: DiagnosticEventGroup[] = useMemo(() => {
    if (!eventLogSnapshot || !eventLogSnapshot.events || eventLogSnapshot.events.length === 0) {
      return [];
    }
    return groupAndDeduplicateEvents(
      eventLogSnapshot.events,
      refDate,
      eventLogSnapshot.queryTimeWindowHours || 168,
      eventLogSnapshot.truncated
    );
  }, [eventLogSnapshot, refDate]);

  // Conteggi sintetici per provider
  const categoryCounts = useMemo(() => {
    const counts = { whea: 0, kernel_power: 0, storage: 0, display: 0, total: 0 };
    for (const g of groupedEvents) {
      counts.total += g.occurrenceCount;
      const info = getEventClassificationInfo(g.provider, g.eventId, t);
      if (info.category === 'whea') counts.whea += g.occurrenceCount;
      else if (info.category === 'kernel_power') counts.kernel_power += g.occurrenceCount;
      else if (info.category === 'storage') counts.storage += g.occurrenceCount;
      else if (info.category === 'display') counts.display += g.occurrenceCount;
    }
    return counts;
  }, [groupedEvents, t]);

  // Filtro di ricerca
  const filteredGroups = useMemo(() => {
    return groupedEvents.filter((g) => {
      const info = getEventClassificationInfo(g.provider, g.eventId, t);
      if (categoryFilter !== 'all' && info.category !== categoryFilter) {
        return false;
      }
      if (!searchQuery.trim()) return true;
      const q = searchQuery.toLowerCase();
      return (
        g.provider.toLowerCase().includes(q) ||
        String(g.eventId).includes(q) ||
        info.label.toLowerCase().includes(q) ||
        (g.targetContext && g.targetContext.toLowerCase().includes(q))
      );
    });
  }, [groupedEvents, categoryFilter, searchQuery, t]);

  const formatDateLabel = (isoDate: string) => {
    try {
      const d = new Date(isoDate);
      const bcp = getBcp47(currentLocale);
      return d.toLocaleDateString(bcp, {
        day: '2-digit',
        month: '2-digit',
        year: 'numeric',
      }) + ' ' + d.toLocaleTimeString(bcp, { hour: '2-digit', minute: '2-digit' });
    } catch {
      return isoDate;
    }
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={t('evlog_modal_title')}
      subtitle={t('evlog_modal_subtitle')}
      maxWidth="780px"
    >
      <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-md)' }}>
        {/* Banner di stato del campionamento e regola di Truncation (Sezione 2.1) */}
        {eventLogSnapshot && eventLogSnapshot.truncated ? (
          <div
            style={{
              padding: '10px 14px',
              borderRadius: 'var(--radius-md)',
              backgroundColor: 'rgba(245, 158, 11, 0.08)',
              border: '1px solid rgba(245, 158, 11, 0.3)',
              display: 'flex',
              alignItems: 'center',
              gap: '10px',
            }}
          >
            <AlertTriangle size={18} color="var(--accent-amber)" style={{ flexShrink: 0 }} />
            <div style={{ fontSize: '0.84rem', color: 'var(--text-secondary)', lineHeight: 1.45 }}>
              <strong style={{ color: 'var(--text-primary)' }}>
                {t('evlog_trunc_title', { cap: eventLogSnapshot.maxEventsCap || 50 })}
              </strong>
              <div style={{ fontSize: '0.76rem', color: 'var(--text-muted)', marginTop: '2px' }}>
                {t('evlog_trunc_desc', { cap: eventLogSnapshot.maxEventsCap || 50 })}
              </div>
            </div>
          </div>
        ) : eventLogSnapshot && eventLogSnapshot.returnedEventCount > 0 ? (
          <div
            style={{
              padding: '10px 14px',
              borderRadius: 'var(--radius-md)',
              backgroundColor: 'rgba(56, 189, 248, 0.08)',
              border: '1px solid rgba(56, 189, 248, 0.25)',
              display: 'flex',
              alignItems: 'center',
              gap: '10px',
            }}
          >
            <Info size={18} color="var(--accent-cyan)" style={{ flexShrink: 0 }} />
            <div style={{ fontSize: '0.84rem', color: 'var(--text-secondary)' }}>
              <strong style={{ color: 'var(--text-primary)' }}>
                {t('evlog_analyzed_exhaustive', { count: eventLogSnapshot.returnedEventCount })}
              </strong>{' '}
              {t('evlog_analyzed_window')}
            </div>
          </div>
        ) : !eventLogSnapshot || eventLogSnapshot.availability !== 'available' ? (
          <div
            style={{
              padding: '10px 14px',
              borderRadius: 'var(--radius-md)',
              backgroundColor: 'rgba(56, 189, 248, 0.08)',
              border: '1px solid rgba(56, 189, 248, 0.25)',
              display: 'flex',
              alignItems: 'center',
              gap: '10px',
            }}
          >
            <Info size={18} color="var(--accent-cyan)" style={{ flexShrink: 0 }} />
            <div style={{ fontSize: '0.84rem', color: 'var(--text-secondary)' }}>
              <strong style={{ color: 'var(--text-primary)' }}>{t('evlog_no_data_strong')}</strong>
              <div style={{ fontSize: '0.76rem', color: 'var(--text-muted)', marginTop: '2px' }}>
                {t('evlog_no_data_desc')}
              </div>
            </div>
          </div>
        ) : null}

        {/* Barra di filtraggio e pillole di conteggio rapido */}
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px', alignItems: 'center', justifyContent: 'space-between' }}>
          <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap' }}>
            <button
              type="button"
              className="btn btn-xs"
              style={{
                fontSize: '0.72rem',
                padding: '3px 8px',
                backgroundColor: categoryFilter === 'all' ? 'rgba(56, 189, 248, 0.15)' : 'var(--bg-input)',
                color: categoryFilter === 'all' ? 'var(--accent-cyan)' : 'var(--text-muted)',
                border: '1px solid var(--border-subtle)',
              }}
              onClick={() => setCategoryFilter('all')}
            >
              {t('evlog_filter_all', { count: categoryCounts.total })}
            </button>
            <button
              type="button"
              className="btn btn-xs"
              style={{
                fontSize: '0.72rem',
                padding: '3px 8px',
                backgroundColor: categoryFilter === 'whea' ? 'rgba(244, 63, 94, 0.15)' : 'var(--bg-input)',
                color: categoryFilter === 'whea' ? 'var(--accent-ruby)' : 'var(--text-muted)',
                border: '1px solid var(--border-subtle)',
              }}
              onClick={() => setCategoryFilter('whea')}
            >
              WHEA ({categoryCounts.whea})
            </button>
            <button
              type="button"
              className="btn btn-xs"
              style={{
                fontSize: '0.72rem',
                padding: '3px 8px',
                backgroundColor: categoryFilter === 'storage' ? 'rgba(245, 158, 11, 0.15)' : 'var(--bg-input)',
                color: categoryFilter === 'storage' ? 'var(--accent-amber)' : 'var(--text-muted)',
                border: '1px solid var(--border-subtle)',
              }}
              onClick={() => setCategoryFilter('storage')}
            >
              {t('evlog_filter_storage', { count: categoryCounts.storage })}
            </button>
            <button
              type="button"
              className="btn btn-xs"
              style={{
                fontSize: '0.72rem',
                padding: '3px 8px',
                backgroundColor: categoryFilter === 'display' ? 'rgba(129, 140, 248, 0.15)' : 'var(--bg-input)',
                color: categoryFilter === 'display' ? '#818cf8' : 'var(--text-muted)',
                border: '1px solid var(--border-subtle)',
              }}
              onClick={() => setCategoryFilter('display')}
            >
              Display TDR ({categoryCounts.display})
            </button>
            <button
              type="button"
              className="btn btn-xs"
              style={{
                fontSize: '0.72rem',
                padding: '3px 8px',
                backgroundColor: categoryFilter === 'kernel_power' ? 'rgba(245, 158, 11, 0.15)' : 'var(--bg-input)',
                color: categoryFilter === 'kernel_power' ? 'var(--accent-amber)' : 'var(--text-muted)',
                border: '1px solid var(--border-subtle)',
              }}
              onClick={() => setCategoryFilter('kernel_power')}
            >
              Kernel-Power ({categoryCounts.kernel_power})
            </button>
          </div>

          <div style={{ position: 'relative', width: '200px' }}>
            <Search
              size={13}
              style={{ position: 'absolute', left: '8px', top: '50%', transform: 'translateY(-50%)', color: 'var(--text-muted)' }}
            />
            <input
              type="text"
              className="input-field"
              placeholder={t('evlog_search_ph')}
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              style={{ paddingLeft: '28px', height: '30px', fontSize: '0.78rem' }}
            />
          </div>
        </div>

        {/* Lista gruppi eventi */}
        {filteredGroups.length === 0 ? (
          <div
            className="card"
            style={{
              padding: 'var(--space-xl)',
              textAlign: 'center',
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              gap: 'var(--space-xs)',
            }}
          >
            <CheckCircle2 size={32} color="var(--accent-emerald)" />
            <div style={{ fontWeight: 600, color: 'var(--text-primary)', fontSize: '0.95rem' }}>
              {t('evlog_empty_title')}
            </div>
            <div style={{ fontSize: '0.82rem', color: 'var(--text-muted)', maxWidth: '440px', lineHeight: 1.45 }}>
              {t('evlog_empty_desc')}
            </div>
          </div>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', maxHeight: '420px', overflowY: 'auto', paddingRight: '4px' }}>
            {filteredGroups.map((group) => {
              const info = getEventClassificationInfo(group.provider, group.eventId, t);

              return (
                <div
                  key={group.groupKey}
                  style={{
                    padding: '10px 14px',
                    borderRadius: 'var(--radius-md)',
                    backgroundColor: 'var(--bg-surface-elevated)',
                    border: '1px solid var(--border-subtle)',
                    display: 'flex',
                    flexDirection: 'column',
                    gap: '6px',
                  }}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '8px' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                      <span className={`badge ${info.severityBadgeClass}`} style={{ fontSize: '0.68rem', padding: '1px 6px' }}>
                        {info.severityLabel}
                      </span>
                      <strong style={{ fontSize: '0.88rem', color: 'var(--text-primary)' }}>
                        {info.label}
                      </strong>
                    </div>

                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                      {group.targetContext && (
                        <span
                          className="badge badge-subtle"
                          style={{ fontSize: '0.72rem', fontFamily: 'var(--font-mono)' }}
                          title={t('evlog_target_tooltip', { target: group.targetContext })}
                        >
                          {t('evlog_target_badge', { target: group.targetContext })}
                        </span>
                      )}
                      <span
                        className="badge badge-cyan"
                        style={{ fontSize: '0.72rem', fontWeight: 600 }}
                      >
                        {t('evlog_occ_count', { count: group.occurrenceCount })}
                      </span>
                    </div>
                  </div>

                  <p style={{ margin: 0, fontSize: '0.82rem', color: 'var(--text-secondary)', lineHeight: 1.4 }}>
                    {info.description}
                  </p>

                  <div
                    style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      fontSize: '0.74rem',
                      color: 'var(--text-muted)',
                      borderTop: '1px solid var(--border-subtle)',
                      paddingTop: '6px',
                      marginTop: '2px',
                    }}
                  >
                    <span>
                      Provider: <code style={{ color: 'var(--text-secondary)' }}>{group.provider}</code> (ID: {group.eventId})
                    </span>
                    <div style={{ display: 'flex', gap: '10px' }}>
                      <span>{t('evlog_first_seen', { date: formatDateLabel(group.firstSeen) })}</span>
                      <span>·</span>
                      <span>{t('evlog_last_seen', { date: formatDateLabel(group.lastSeen) })}</span>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}

        <div style={{ display: 'flex', justifyContent: 'flex-end', paddingTop: 'var(--space-xs)' }}>
          <button type="button" className="btn btn-secondary btn-sm" onClick={onClose}>
            {t('action_close')}
          </button>
        </div>
      </div>
    </Modal>
  );
};
