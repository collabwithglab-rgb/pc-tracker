import React, { useState, useMemo, useEffect } from 'react';
import { usePCStore } from '../store';
import {
  ComponentCategory,
  ComponentEvent,
  Checkpoint,
  TemporalPosition,
  TemporalBoundary,
} from '../types';
import {
  getTimelineBounds,
  getTimelineEvents,
  getConfigurationAtPosition,
  getRigSummaryAtPosition,
  getStateAtCheckpoint,
  compareCheckpointToReconstruction,
  sortCheckpointsChronologically,
} from '../domain';
import { formatDate } from '../utils';
import { useTranslation, getCategoryLabel, getEventTypeLabel } from '../locales';
import { CheckpointModal, CheckpointEditModal } from '../components/checkpoint';
import { ComponentIcon } from '../components/common/ComponentIcon';
import { ConfirmModal } from '../components/common/ConfirmModal';
import {
  History,
  Bookmark,
  ChevronLeft,
  ChevronRight,
  ChevronsLeft,
  ChevronsRight,
  Calendar,
  AlertTriangle,
  Sparkles,
  Trash2,
  Edit3,
  Package,
  BookOpen,
  GitCompare,
} from 'lucide-react';

interface TimeTravelPageProps {
  onOpenWikiArticle?: (articleId: string) => void;
  onOpenComparison?: (sourceA?: string, sourceB?: string) => void;
}

const HARDWARE_PRIORITY: Record<ComponentCategory, number> = {
  cpu: 1,
  gpu: 2,
  motherboard: 3,
  ram: 4,
  storage: 5,
  cooling: 6,
  psu: 7,
  case: 8,
  monitor: 9,
  peripherals: 10,
  accessories: 11,
  other: 12,
};

const CATEGORY_COLOR_VAR: Record<ComponentCategory, string> = {
  cpu: 'var(--cat-cpu)',
  gpu: 'var(--cat-gpu)',
  motherboard: 'var(--cat-motherboard)',
  ram: 'var(--cat-ram)',
  storage: 'var(--cat-storage)',
  psu: 'var(--cat-psu)',
  cooling: 'var(--cat-cooling)',
  case: 'var(--cat-case)',
  monitor: 'var(--cat-monitor)',
  peripherals: 'var(--cat-peripherals)',
  accessories: 'var(--cat-accessories)',
  other: 'var(--cat-other)',
};

export const TimeTravelPage: React.FC<TimeTravelPageProps> = ({ onOpenWikiArticle, onOpenComparison }) => {
  const { components, events, checkpoints, deleteCheckpoint, settings } = usePCStore();
  const { t, formatCurrency } = useTranslation();
  const fmtDate = (value: string | undefined | null) => formatDate(value, settings.dateFormat);

  const bounds = useMemo(() => getTimelineBounds(events), [events]);
  const sortedEvents = useMemo(() => getTimelineEvents(events), [events]);

  const milestoneDates = useMemo(() => {
    const set = new Set<string>();
    sortedEvents.forEach((e) => set.add(e.date));
    checkpoints.forEach((c) => set.add(c.referenceDate));
    return Array.from(set).sort();
  }, [sortedEvents, checkpoints]);

  const [selectedDate, setSelectedDate] = useState<string>('');
  const [anchorEventId, setAnchorEventId] = useState<string | null>(null);
  const [boundary, setBoundary] = useState<TemporalBoundary>('end_of_day');

  const [activeCheckpoint, setActiveCheckpoint] = useState<Checkpoint | null>(null);
  const [viewMode, setViewMode] = useState<'reconstruction' | 'checkpoint_snapshot'>('reconstruction');

  const [isSaveModalOpen, setIsSaveModalOpen] = useState<boolean>(false);
  const [checkpointToEdit, setCheckpointToEdit] = useState<Checkpoint | null>(null);
  const [checkpointToDelete, setCheckpointToDelete] = useState<Checkpoint | null>(null);
  const [isCheckpointListOpen, setIsCheckpointListOpen] = useState<boolean>(false);

  useEffect(() => {
    if (milestoneDates.length > 0 && !selectedDate) {
      const latest = milestoneDates[milestoneDates.length - 1];
      setSelectedDate(latest);
      setBoundary('end_of_day');
      setAnchorEventId(null);
    } else if (milestoneDates.length === 0 && !selectedDate) {
      setSelectedDate(new Date().toISOString().split('T')[0]);
    }
  }, [milestoneDates, selectedDate]);

  const currentPosition: TemporalPosition = useMemo(() => {
    return {
      date: selectedDate || new Date().toISOString().split('T')[0],
      anchorEventId: anchorEventId || null,
      boundary,
    };
  }, [selectedDate, anchorEventId, boundary]);

  const dayEvents = useMemo(() => {
    if (!selectedDate) return [];
    return sortedEvents.filter((e) => e.date === selectedDate);
  }, [sortedEvents, selectedDate]);

  const reconstructedRig = useMemo(() => {
    return getConfigurationAtPosition(components, events, currentPosition);
  }, [components, events, currentPosition]);

  const rigSummary = useMemo(() => {
    return getRigSummaryAtPosition(components, events, currentPosition);
  }, [components, events, currentPosition]);

  const checkpointDiscrepancy = useMemo(() => {
    if (!activeCheckpoint) return null;
    return compareCheckpointToReconstruction(activeCheckpoint, components, events);
  }, [activeCheckpoint, components, events]);

  // Sorted deterministically by hardware priority (CPU -> GPU -> Mobo -> RAM -> ...)
  const displayedComponents = useMemo(() => {
    const raw =
      activeCheckpoint && viewMode === 'checkpoint_snapshot'
        ? getStateAtCheckpoint(activeCheckpoint).components
        : reconstructedRig.map((c) => {
            const compEvents = sortedEvents.filter((e) => e.componentId === c.id && e.date <= currentPosition.date);
            const latestInstall = [...compEvents].reverse().find((e) => e.type === 'INSTALL');
            const purchase = compEvents.find((e) => e.type === 'PURCHASE');
            return {
              id: c.id,
              name: c.name,
              brand: c.brand || '',
              model: c.model || '',
              category: c.category,
              slotOrLocation: latestInstall && 'slotOrLocation' in latestInstall ? latestInstall.slotOrLocation : undefined,
              purchasePrice: purchase && 'price' in purchase ? purchase.price : undefined,
            };
          });

    return [...raw].sort((a, b) => {
      const pA = HARDWARE_PRIORITY[a.category] ?? 99;
      const pB = HARDWARE_PRIORITY[b.category] ?? 99;
      if (pA !== pB) return pA - pB;
      return a.name.localeCompare(b.name);
    });
  }, [activeCheckpoint, viewMode, reconstructedRig, sortedEvents, currentPosition]);

  const sortedCheckpoints = useMemo(() => {
    return sortCheckpointsChronologically(checkpoints, events);
  }, [checkpoints, events]);

  const checkpointsOnSelectedDate = useMemo(() => {
    return checkpoints.filter((cp) => cp.referenceDate === selectedDate);
  }, [checkpoints, selectedDate]);

  const currentMilestoneIndex = useMemo(() => {
    return milestoneDates.indexOf(selectedDate);
  }, [milestoneDates, selectedDate]);

  const handleSelectDate = (date: string) => {
    setSelectedDate(date);
    setBoundary('end_of_day');
    setAnchorEventId(null);
    setActiveCheckpoint(null);
    setViewMode('reconstruction');
  };

  const handlePrevDate = () => {
    if (currentMilestoneIndex > 0) {
      handleSelectDate(milestoneDates[currentMilestoneIndex - 1]);
    }
  };

  const handleNextDate = () => {
    if (currentMilestoneIndex !== -1 && currentMilestoneIndex < milestoneDates.length - 1) {
      handleSelectDate(milestoneDates[currentMilestoneIndex + 1]);
    }
  };

  const handleJumpToEarliest = () => {
    if (milestoneDates.length > 0) {
      handleSelectDate(milestoneDates[0]);
    }
  };

  const handleJumpToLatest = () => {
    if (milestoneDates.length > 0) {
      handleSelectDate(milestoneDates[milestoneDates.length - 1]);
    }
  };

  const handleSelectStartOfDay = () => {
    setBoundary('start_of_day');
    setAnchorEventId(null);
    setViewMode('reconstruction');
  };

  const handleSelectEndOfDay = () => {
    setBoundary('end_of_day');
    setAnchorEventId(null);
    setViewMode('reconstruction');
  };

  const handleSelectBeforeEvent = (eventId: string) => {
    setAnchorEventId(eventId);
    setBoundary('before_event');
    setViewMode('reconstruction');
  };

  const handleSelectAfterEvent = (eventId: string) => {
    setAnchorEventId(eventId);
    setBoundary('after_event');
    setViewMode('reconstruction');
  };

  const handleOpenCheckpoint = (cp: Checkpoint) => {
    setSelectedDate(cp.referenceDate);
    setAnchorEventId(cp.anchorEventId || null);
    setBoundary(cp.anchorEventId ? 'after_event' : 'end_of_day');
    setActiveCheckpoint(cp);
    setViewMode('checkpoint_snapshot');
  };

  const handleConfirmDeleteCheckpoint = async () => {
    if (!checkpointToDelete) return;
    const cp = checkpointToDelete;
    setCheckpointToDelete(null);
    if (activeCheckpoint?.id === cp.id) {
      setActiveCheckpoint(null);
      setViewMode('reconstruction');
    }
    await deleteCheckpoint(cp.id);
  };

  const getEventLabel = (type: ComponentEvent['type']) => getEventTypeLabel(type, t).toUpperCase();

  const getPositionDescription = () => {
    if (boundary === 'start_of_day') return t('timetravel_boundary_bod');
    if (boundary === 'end_of_day') return t('timetravel_boundary_eod');
    if (anchorEventId) {
      const idx = dayEvents.findIndex((e) => e.id === anchorEventId);
      const ev = dayEvents[idx];
      const ord = idx !== -1 ? String(idx + 1).padStart(2, '0') : '';
      if (boundary === 'before_event') {
        return t('timetravel_position_before_event', { ord, label: ev ? getEventLabel(ev.type) : '' });
      }
      return t('timetravel_position_after_event', { ord, label: ev ? getEventLabel(ev.type) : '' });
    }
    return t('timetravel_boundary_eod');
  };

  if (components.length === 0 && events.length === 0) {
    return (
      <div className="calm-card tt-empty-state animate-slide-up">
        <div className="tt-empty-icon">
          <History size={32} color="var(--text-muted)" />
        </div>
        <h2 style={{ fontSize: '18px', fontWeight: 700, color: 'var(--text-primary)' }}>
          {t('timetravel_no_milestones')}
        </h2>
        <p style={{ fontSize: '13.5px', color: 'var(--text-secondary)', maxWidth: '420px', lineHeight: 1.5 }}>
          {t('stats_empty_desc')}
        </p>
      </div>
    );
  }

  return (
    <div className="time-travel-container animate-fade-in">
      {/* 1. Unified Frosted-Glass Time Console (Date Headline + Live Context + Scrubber + Milestones) */}
      <section className="time-travel-console-card" aria-label={t('nav_time_travel')}>
        <div className="tt-console-head">
          <div className="tt-console-summary">
            <h2 className="tt-console-date font-mono">
              {selectedDate ? fmtDate(selectedDate) : t('timetravel_config_heading_fallback')}
            </h2>
            <span className="calm-status-pill">
              <span className="calm-status-dot" />
              <span>{t('stats_components_count', { count: rigSummary.componentCount })}</span>
            </span>
            <span className="calm-status-pill font-mono" style={{ color: 'var(--accent-emerald)', fontWeight: 600 }}>
              {formatCurrency(rigSummary.rigPurchaseCost)}
            </span>
            <span className="calm-status-pill" style={{ color: 'var(--text-muted)' }}>
              {getPositionDescription()}
            </span>
            {checkpointsOnSelectedDate.map((cp) => {
              const isThisActive = activeCheckpoint?.id === cp.id;
              return (
                <button
                  key={cp.id}
                  type="button"
                  onClick={() => handleOpenCheckpoint(cp)}
                  className={`tt-cp-inline-pill ${isThisActive ? 'active' : ''}`}
                  title={t('timetravel_checkpoint_open_title', { name: cp.name, count: cp.summary.componentCount })}
                >
                  <span style={{ color: 'var(--accent-amber)' }}>★</span>
                  <span>{cp.name}</span>
                </button>
              );
            })}
          </div>

          <div className="tt-console-actions">
            <button
              type="button"
              onClick={() => setIsCheckpointListOpen((prev) => !prev)}
              className="calm-pill-btn micro-press"
              title={t('timetravel_modal_checkpoints_sub')}
            >
              <Bookmark size={14} color="var(--accent-amber)" />
              <span>{t('timetravel_btn_checkpoint_list', { count: checkpoints.length })}</span>
            </button>

            <button
              type="button"
              onClick={() => setIsSaveModalOpen(true)}
              className="calm-pill-btn-primary micro-press"
              title={t('timetravel_btn_save_checkpoint')}
            >
              <Sparkles size={14} />
              <span>{t('timetravel_btn_save_checkpoint')}</span>
            </button>

            {onOpenWikiArticle && (
              <button
                type="button"
                className="calm-pill-btn micro-press"
                onClick={() => onOpenWikiArticle('checkpoints-immutability')}
                title={t('timetravel_wiki_tooltip')}
              >
                <BookOpen size={13} color="var(--accent-primary)" />
                <span>{t('timetravel_wiki_btn')}</span>
              </button>
            )}
          </div>
        </div>

        {/* Navigation & Date Picker Strip */}
        <div className="tt-console-nav">
          <div className="tt-nav-group">
            <button
              type="button"
              onClick={handleJumpToEarliest}
              className="rig-mini-action-btn rig-mini-action-text micro-press"
              disabled={currentMilestoneIndex === 0}
              title={t('timetravel_first_date_tooltip')}
            >
              <ChevronsLeft size={14} />
              <span className="hide-mobile">{t('timetravel_first_date_tooltip')}</span>
            </button>
            <button
              type="button"
              onClick={handlePrevDate}
              className="rig-mini-action-btn rig-mini-action-text micro-press"
              disabled={currentMilestoneIndex <= 0}
              title={t('timetravel_prev_date_tooltip')}
            >
              <ChevronLeft size={14} />
              <span>{t('timetravel_prev_date_tooltip')}</span>
            </button>
          </div>

          <div className="tt-date-picker-group">
            <Calendar size={15} color="var(--accent-primary)" />
            <input
              type="date"
              className="form-input font-mono tt-date-input"
              value={selectedDate}
              min={bounds.minDate || undefined}
              max={bounds.maxDate || new Date().toISOString().split('T')[0]}
              onChange={(e) => handleSelectDate(e.target.value)}
              aria-label={t('timetravel_date_label')}
            />
            {dayEvents.length > 0 && (
              <div className="mode-segmented-control">
                <button
                  type="button"
                  onClick={handleSelectStartOfDay}
                  className={`mode-segment-btn ${boundary === 'start_of_day' ? 'active' : ''}`}
                  title={t('timetravel_bod_button_title')}
                >
                  {t('timetravel_bod_button')}
                </button>
                <button
                  type="button"
                  onClick={handleSelectEndOfDay}
                  className={`mode-segment-btn ${boundary === 'end_of_day' && !anchorEventId ? 'active' : ''}`}
                  title={t('timetravel_eod_button_title')}
                >
                  {t('timetravel_eod_button')}
                </button>
              </div>
            )}
          </div>

          <div className="tt-nav-group">
            <button
              type="button"
              onClick={handleNextDate}
              className="rig-mini-action-btn rig-mini-action-text micro-press"
              disabled={currentMilestoneIndex === -1 || currentMilestoneIndex >= milestoneDates.length - 1}
              title={t('timetravel_next_date_tooltip')}
            >
              <span>{t('timetravel_next_date_tooltip')}</span>
              <ChevronRight size={14} />
            </button>
            <button
              type="button"
              onClick={handleJumpToLatest}
              className="rig-mini-action-btn rig-mini-action-text micro-press"
              disabled={currentMilestoneIndex === milestoneDates.length - 1}
              title={t('timetravel_last_date_tooltip')}
            >
              <span className="hide-mobile">{t('timetravel_last_date_tooltip')}</span>
              <ChevronsRight size={14} />
            </button>
          </div>
        </div>

        {/* Sleek Fade-Masked Milestone Date Rail */}
        {milestoneDates.length > 0 && (
          <div className="time-travel-milestone-track" role="tablist">
            {milestoneDates.map((mDate) => {
              const isActive = mDate === selectedDate;
              const cps = checkpoints.filter((c) => c.referenceDate === mDate);
              const hasCp = cps.length > 0;
              return (
                <button
                  key={mDate}
                  type="button"
                  onClick={() => handleSelectDate(mDate)}
                  className={`time-travel-milestone-chip ${isActive ? 'active' : ''} ${hasCp ? 'has-checkpoint' : ''}`}
                  title={
                    hasCp
                      ? t('timetravel_milestone_checkpoint_title', {
                          date: fmtDate(mDate),
                          names: cps.map((c) => c.name).join(', '),
                        })
                      : t('timetravel_milestone_date_title', { date: fmtDate(mDate) })
                  }
                  role="tab"
                  aria-selected={isActive}
                >
                  {hasCp && <span style={{ color: 'var(--accent-amber)', fontSize: '12px' }}>★</span>}
                  <span className="font-mono">{fmtDate(mDate)}</span>
                </button>
              );
            })}
          </div>
        )}
      </section>

      {/* 2. Saved Checkpoints Manager Drawer (Opens Immediately Below Console!) */}
      {isCheckpointListOpen && (
        <div className="calm-card animate-slide-up" style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
              <Bookmark size={16} color="var(--accent-amber)" />
              <h4 style={{ fontSize: '14.5px', fontWeight: 700, color: 'var(--text-primary)' }}>
                {t('timetravel_modal_checkpoints_title')} ({sortedCheckpoints.length})
              </h4>
            </div>
            <button
              type="button"
              onClick={() => setIsCheckpointListOpen(false)}
              className="calm-pill-btn micro-press"
              style={{ fontSize: '12px', padding: '4px 11px' }}
            >
              {t('action_close')}
            </button>
          </div>

          {sortedCheckpoints.length === 0 ? (
            <div className="tt-empty-inline">
              <Bookmark size={18} color="var(--text-muted)" />
              <span>{t('timetravel_empty_checkpoints')}</span>
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
              {sortedCheckpoints.map((cp) => (
                <div key={cp.id} className="tt-checkpoint-row">
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '2px', minWidth: 0, flex: 1 }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                      <span style={{ color: 'var(--accent-amber)', fontSize: '13px' }}>★</span>
                      <span style={{ fontSize: '13.5px', fontWeight: 600, color: 'var(--text-primary)' }}>
                        {cp.name}
                      </span>
                      <span className="font-mono" style={{ fontSize: '11.5px', color: 'var(--text-muted)' }}>
                        {fmtDate(cp.referenceDate)}
                      </span>
                    </div>
                    {cp.notes && (
                      <span style={{ fontSize: '12px', color: 'var(--text-muted)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                        {cp.notes}
                      </span>
                    )}
                    <div style={{ fontSize: '11.5px', color: 'var(--text-muted)', display: 'flex', gap: '8px' }}>
                      <span>{t('stats_components_count', { count: cp.summary.componentCount })}</span>
                      <span>•</span>
                      <span className="font-mono">{formatCurrency(cp.summary.rigPurchaseCost)}</span>
                    </div>
                  </div>

                  <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                    <button
                      type="button"
                      onClick={() => handleOpenCheckpoint(cp)}
                      className="calm-pill-btn-primary micro-press"
                      style={{ fontSize: '11.5px', padding: '5px 11px' }}
                    >
                      {t('timetravel_btn_load_checkpoint')}
                    </button>
                    <button
                      type="button"
                      onClick={() => setCheckpointToEdit(cp)}
                      className="rig-mini-action-btn micro-press"
                      title={t('timetravel_btn_edit_checkpoint')}
                    >
                      <Edit3 size={13} />
                    </button>
                    <button
                      type="button"
                      onClick={() => setCheckpointToDelete(cp)}
                      className="rig-mini-action-btn micro-press"
                      style={{ color: 'var(--accent-ruby)' }}
                      title={t('timetravel_btn_delete_checkpoint')}
                    >
                      <Trash2 size={13} />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* 3. Intra-Day Movements Card */}
      {dayEvents.length > 0 && (
        <div className="calm-card" style={{ padding: '14px 18px', display: 'flex', flexDirection: 'column', gap: '10px' }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '8px' }}>
            <span style={{ fontSize: '13px', fontWeight: 600, color: 'var(--text-primary)' }}>
              {t('timetravel_day_movements_title', { date: fmtDate(selectedDate) })}
            </span>
            <span style={{ fontSize: '11.5px', color: 'var(--text-muted)' }}>
              {t('timetravel_day_sequence_hint')}
            </span>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
            {dayEvents.map((ev, idx) => {
              const comp = components.find((c) => c.id === ev.componentId);
              const isAnchor = anchorEventId === ev.id;
              const isAfter = isAnchor && boundary === 'after_event';
              const isBefore = isAnchor && boundary === 'before_event';

              return (
                <div
                  key={ev.id}
                  className={`time-travel-event-card ${isAnchor ? 'active-event' : ''}`}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: '10px', minWidth: 0 }}>
                    <span className="time-travel-event-step-badge">
                      {String(idx + 1).padStart(2, '0')}
                    </span>
                    <span className="tt-event-type-tag">{getEventLabel(ev.type)}</span>
                    <span style={{ fontSize: '13.5px', fontWeight: 600, color: 'var(--text-primary)', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                      {comp ? comp.name : t('timetravel_component_fallback')}
                    </span>
                    {'price' in ev && ev.price !== undefined && (
                      <span className="font-mono" style={{ fontSize: '12px', color: 'var(--text-muted)' }}>
                        {formatCurrency(ev.price)}
                      </span>
                    )}
                    {'amount' in ev && ev.amount !== undefined && (
                      <span className="font-mono" style={{ fontSize: '12px', color: 'var(--text-muted)' }}>
                        {formatCurrency(ev.amount)}
                      </span>
                    )}
                  </div>

                  <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                    <button
                      type="button"
                      onClick={() => handleSelectBeforeEvent(ev.id)}
                      className={`rig-mini-action-btn rig-mini-action-text micro-press ${isBefore ? 'tt-btn-selected' : ''}`}
                      title={t('timetravel_tooltip_before')}
                    >
                      {t('timetravel_btn_before_this')}
                    </button>
                    <button
                      type="button"
                      onClick={() => handleSelectAfterEvent(ev.id)}
                      className={`rig-mini-action-btn rig-mini-action-text micro-press ${isAfter ? 'tt-btn-selected' : ''}`}
                      title={t('timetravel_tooltip_after')}
                    >
                      {t('timetravel_btn_after_this')}
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* 4. Active Checkpoint Banner (Frozen Snapshot vs Dynamic Reconstruction) */}
      {activeCheckpoint && (
        <div className="tt-checkpoint-banner animate-slide-up">
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '12px' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
              <Bookmark size={17} color="var(--accent-amber)" />
              <div>
                <span style={{ fontSize: '14px', fontWeight: 700, color: 'var(--text-primary)' }}>
                  {activeCheckpoint.name}
                </span>
                <span style={{ fontSize: '12px', color: 'var(--text-muted)', marginLeft: '8px' }}>
                  ({fmtDate(activeCheckpoint.referenceDate)} • {activeCheckpoint.summary.componentCount} • {formatCurrency(activeCheckpoint.summary.rigPurchaseCost)})
                </span>
              </div>
            </div>

            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
              <div className="mode-segmented-control">
                <button
                  type="button"
                  onClick={() => setViewMode('checkpoint_snapshot')}
                  className={`mode-segment-btn ${viewMode === 'checkpoint_snapshot' ? 'active' : ''}`}
                >
                  {t('timetravel_view_snapshot')}
                </button>
                <button
                  type="button"
                  onClick={() => setViewMode('reconstruction')}
                  className={`mode-segment-btn ${viewMode === 'reconstruction' ? 'active' : ''}`}
                >
                  {t('timetravel_view_reconstruction')}
                </button>
              </div>

              {onOpenComparison && (
                <button
                  type="button"
                  onClick={() => onOpenComparison(`checkpoint-${activeCheckpoint.id}`, 'current')}
                  className="calm-pill-btn micro-press"
                  title={t('timetravel_compare_with_current')}
                >
                  <GitCompare size={13} color="var(--accent-primary)" />
                  <span>{t('timetravel_compare_with_current')}</span>
                </button>
              )}
            </div>
          </div>

          {checkpointDiscrepancy && (checkpointDiscrepancy.hasDiscrepancies || checkpointDiscrepancy.costDifference !== 0) && (
            <div className="checkpoint-discrepancy-banner animate-fade-in" style={{ marginTop: '12px' }}>
              <AlertTriangle size={18} style={{ flexShrink: 0, marginTop: '2px' }} />
              <div style={{ display: 'flex', flexDirection: 'column', gap: '4px', fontSize: '12.5px' }}>
                <span style={{ fontWeight: 600 }}>{t('timetravel_discrepancy_title')}</span>
                <span>
                  {t('timetravel_discrepancy_desc', {
                    diffCount:
                      checkpointDiscrepancy.missingInReconstruction.length +
                        checkpointDiscrepancy.addedInReconstruction.length || 1,
                  })}
                </span>
              </div>
            </div>
          )}
        </div>
      )}

      {/* 5. Historical Hardware Rig Grid (Priority Ordered: CPU -> GPU -> Mobo -> ...) */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
        <div className="tt-rig-section-head">
          <h3 className="calm-section-title">
            {t('timetravel_config_heading', {
              date: selectedDate ? fmtDate(selectedDate) : t('timetravel_config_heading_fallback'),
            })}
          </h3>
          <span style={{ fontSize: '12px', color: 'var(--text-muted)' }}>
            {t('stats_components_count', { count: displayedComponents.length })}
            {viewMode === 'checkpoint_snapshot' ? ` ${t('timetravel_from_snapshot')}` : ` ${t('timetravel_from_reconstruction')}`}
          </span>
        </div>

        {displayedComponents.length === 0 ? (
          <div className="calm-card tt-empty-inline" style={{ padding: '32px' }}>
            <Package size={22} color="var(--text-muted)" />
            <span style={{ fontSize: '13.5px', color: 'var(--text-secondary)' }}>
              {t('timetravel_rig_empty')}
            </span>
          </div>
        ) : (
          <div className="tt-rig-grid">
            {displayedComponents.map((comp) => (
              <div key={comp.id} className="calm-card tt-comp-card">
                <div className="tt-comp-card-top">
                  <div className="tt-comp-cat" style={{ color: CATEGORY_COLOR_VAR[comp.category] }}>
                    <ComponentIcon category={comp.category} name={comp.name} size={14} />
                    <span>{getCategoryLabel(comp.category, t)}</span>
                  </div>
                  {comp.purchasePrice !== undefined && (
                    <span className="font-mono tt-comp-price">
                      {formatCurrency(comp.purchasePrice)}
                    </span>
                  )}
                </div>

                <div className="tt-comp-body">
                  <div className="tt-comp-name">{comp.name}</div>
                  <div className="tt-comp-model">
                    {[comp.brand, comp.model].filter(Boolean).join(' • ')}
                  </div>
                </div>

                <div className="tt-comp-foot">
                  {comp.slotOrLocation
                    ? t('timetravel_slot_label', { slot: comp.slotOrLocation })
                    : t('timetravel_mounted_in_pc')}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      <CheckpointModal
        isOpen={isSaveModalOpen}
        onClose={() => setIsSaveModalOpen(false)}
        position={currentPosition}
        initialName={t('timetravel_save_checkpoint_default_name', { date: fmtDate(selectedDate) })}
        onSuccess={(created) => {
          setActiveCheckpoint(created);
          setViewMode('checkpoint_snapshot');
        }}
      />

      <CheckpointEditModal
        isOpen={Boolean(checkpointToEdit)}
        onClose={() => setCheckpointToEdit(null)}
        checkpoint={checkpointToEdit}
      />

      <ConfirmModal
        isOpen={Boolean(checkpointToDelete)}
        message={t('timetravel_confirm_delete_checkpoint')}
        variant="danger"
        onCancel={() => setCheckpointToDelete(null)}
        onConfirm={handleConfirmDeleteCheckpoint}
      />
    </div>
  );
};
