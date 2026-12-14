import React, { useState, useMemo } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  AlertCircle,
  Sparkles,
  RefreshCw,
  Layers,
  ArrowRight,
  Info,
  ChevronDown,
  ChevronUp,
  ShieldAlert,
  History,
  Trash2,
  Clock,
  Calendar,
  Wrench,
  Cpu,
  Zap,
  Battery,
  FileText,
  Terminal,
  Activity,
  Download,
} from 'lucide-react';
import { downloadCareHealthReport } from '../../domain/careReportExportEngine';
import { useTranslation, getBcp47 } from '../../locales';
import { SystemDiagnosticsSnapshot } from '../../types/diagnostics';
import { EventLogInspectionModal } from './EventLogInspectionModal';
import { WindowsServicesInspectionModal } from './WindowsServicesInspectionModal';
import {
  SystemFactsInput,
  SystemHealthReport,
  HealthSeverity,
} from '../../types/health';
import {
  OptimizationRecommendation,
  OptimizationReport,
  OptimizationRisk,
  ActionAvailability,
  OptimizationExecutionRecord,
  OptimizationOutcome,
  MaintenanceReminder,
  ReminderType,
  ReminderUrgency,
} from '../../types';
import { formatDate } from '../../utils';
import {
  evaluateSystemHealth,
} from '../../domain/healthEngine';
import {
  generateOptimizationRecommendations,
} from '../../domain/optimizationEngine';
import {
  getOutcomeBadgeClass,
  getOutcomeLabel,
  getVerificationStatusBadgeClass,
  getVerificationStatusLabel,
} from '../../domain/optimizationHistoryEngine';
import {
  executeOptimizationWorkflow,
  recordCancelledOptimization,
} from '../../services/optimizationExecutionService';
import { usePCStore } from '../../store';
import { Modal } from '../common/Modal';
import { ConfirmModal } from '../common/ConfirmModal';
import { OptimizationHistoryModal } from './OptimizationHistoryModal';

const DEMO_DIAGNOSTICS_SNAPSHOT: SystemDiagnosticsSnapshot = {
  timestamp: new Date().toISOString(),
  status: 'success',
  collectionDurationMs: 6,
  deviceProblems: {
    availability: 'available',
    source: 'CM_Get_DevNode_Status',
    totalDevicesScanned: 219,
    problemCount: 0,
    devicesWithProblems: [],
  },
  memoryCommit: {
    availability: 'available',
    source: 'GetPerformanceInfo',
    commitTotalBytes: 14_200_000_000,
    commitLimitBytes: 36_000_000_000,
    commitPeakBytes: 21_000_000_000,
    physicalTotalBytes: 34_359_738_368,
    physicalAvailableBytes: 22_548_578_304,
    systemCacheBytes: 6_442_450_944,
    kernelPagedBytes: 480_000_000,
    kernelNonpagedBytes: 350_000_000,
    processCount: 168,
    threadCount: 2450,
    commitUtilizationPercent: 39,
    physicalUtilizationPercent: 34,
  },
  powerStatus: {
    availability: 'available',
    source: 'GetSystemPowerStatus',
    acLineStatus: 1,
    batteryFlag: 128,
    batteryLifePercent: null,
    batterySaverActive: false,
    hasSystemBattery: false,
    isOnAC: true,
    isOnBattery: false,
    powerArchitecture: 'desktop_like',
  },
  eventLog: {
    availability: 'available',
    source: 'Wevtapi_SystemLog',
    queryTimeWindowHours: 168,
    maxEventsCap: 50,
    returnedEventCount: 0,
    truncated: false,
    events: [],
  },
  systemServices: {
    availability: 'available',
    source: 'Advapi32_SCM',
    scannedAt: new Date().toISOString(),
    catalogCount: 6,
    services: [
      {
        serviceName: 'EventLog',
        displayName: 'Windows Event Log',
        operationalModel: 'always_running',
        currentState: 'running',
        startType: 'auto',
        win32ExitCode: 0,
        processId: 1044,
      },
      {
        serviceName: 'Winmgmt',
        displayName: 'Windows Management Instrumentation',
        operationalModel: 'always_running',
        currentState: 'running',
        startType: 'auto',
        win32ExitCode: 0,
        processId: 1820,
      },
      {
        serviceName: 'wuauserv',
        displayName: 'Windows Update',
        operationalModel: 'on_demand',
        currentState: 'stopped',
        startType: 'demand',
        win32ExitCode: 0,
      },
      {
        serviceName: 'TrustedInstaller',
        displayName: 'Windows Modules Installer',
        operationalModel: 'on_demand',
        currentState: 'stopped',
        startType: 'demand',
        win32ExitCode: 0,
      },
      {
        serviceName: 'VSS',
        displayName: 'Volume Shadow Copy',
        operationalModel: 'on_demand',
        currentState: 'stopped',
        startType: 'demand',
        win32ExitCode: 0,
      },
      {
        serviceName: 'WinDefend',
        displayName: 'Microsoft Defender Antivirus Service',
        operationalModel: 'contextual',
        currentState: 'running',
        startType: 'auto',
        win32ExitCode: 0,
        processId: 3412,
      },
    ],
  },
};

interface CareOverviewTabProps {
  facts: SystemFactsInput;
  onRefreshFacts?: () => void;
  onSwitchTab?: (tab: 'live' | 'registro' | 'windows' | 'tuning') => void;
  onOpenWikiArticle?: (articleId: string) => void;
  onShowNotification?: (type: 'success' | 'error', message: string) => void;
}

export const CareOverviewTab: React.FC<CareOverviewTabProps> = ({
  facts,
  onRefreshFacts,
  onSwitchTab,
  onOpenWikiArticle: _onOpenWikiArticle,
  onShowNotification,
}) => {
  const { t, currentLocale } = useTranslation();
  const bcp47 = getBcp47(currentLocale);
  const {
    optimizationHistory,
    recordOptimizationExecution,
    deleteOptimizationExecution,
    clearOptimizationHistory,
    maintenanceReminders: storeReminders,
    computeMaintenanceReminders,
    setReminderSnooze,
    settings,
  } = usePCStore();

  const [executingActionId, setExecutingActionId] = useState<string | null>(null);
  const [showCoverageDetails, setShowCoverageDetails] = useState(false);
  const [confirmingRec, setConfirmingRec] = useState<OptimizationRecommendation | null>(null);
  const [selectedHistoryRecord, setSelectedHistoryRecord] = useState<OptimizationExecutionRecord | null>(null);
  const [historyFilter, setHistoryFilter] = useState<OptimizationOutcome | 'ALL'>('ALL');
  const [recViewFilter, setRecViewFilter] = useState<'actionable' | 'resolved'>('actionable');
  const [showAllReminders, setShowAllReminders] = useState(false);
  const [expandedReminderId, setExpandedReminderId] = useState<string | null>(null);
  const [isEventLogModalOpen, setIsEventLogModalOpen] = useState(false);
  const [isServicesModalOpen, setIsServicesModalOpen] = useState(false);
  const [showDemoDiagnostics, setShowDemoDiagnostics] = useState(false);
  const [isClearHistoryConfirmOpen, setIsClearHistoryConfirmOpen] = useState(false);

  // Snapshot diagnostico attivo (nativo Windows o anteprima web opzionale)
  const activeDiagnostics = useMemo(() => {
    if (facts.diagnostics && facts.diagnostics.status !== 'unsupported') {
      return facts.diagnostics;
    }
    if (showDemoDiagnostics) {
      return DEMO_DIAGNOSTICS_SNAPSHOT;
    }
    return null;
  }, [facts.diagnostics, showDemoDiagnostics]);

  // Valutazione pura e deterministica della salute
  const healthReport: SystemHealthReport = useMemo(() => {
    return evaluateSystemHealth(facts);
  }, [facts]);

  // Generazione raccomandazioni motivate di ottimizzazione con memoria storica e ciclo di vita
  const optReport: OptimizationReport = useMemo(() => {
    return generateOptimizationRecommendations(facts, healthReport, optimizationHistory);
  }, [facts, healthReport, optimizationHistory]);

  // Raccomandazioni complessive (attive + risolte/in cooldown) per calcolo deterministico dello scheduler
  const allRecommendations = useMemo(() => [
    ...(optReport.recommendations || []),
    ...(optReport.resolvedOrCooldownRecommendations || []),
  ], [optReport]);

  // Promemoria derivati direttamente dallo Scheduler Engine tramite PCContext
  const maintenanceReminders = useMemo(() => {
    if (typeof computeMaintenanceReminders === 'function' && (allRecommendations.length > 0 || facts)) {
      const computed = computeMaintenanceReminders(allRecommendations, facts);
      if (computed.length > 0 || !storeReminders?.length) {
        return computed;
      }
    }
    return storeReminders || [];
  }, [computeMaintenanceReminders, allRecommendations, facts, storeReminders]);

  // Visualizzazione sobria con tetto a massimo 3 elementi preservando l'ordine del motore
  const displayedReminders = useMemo(() => {
    return showAllReminders ? maintenanceReminders : maintenanceReminders.slice(0, 3);
  }, [showAllReminders, maintenanceReminders]);

  const notify = (type: 'success' | 'warning' | 'error' | 'info', msg: string) => {
    onShowNotification?.(type === 'success' ? 'success' : 'error', msg);
  };

  const handleExportReport = (format: 'markdown' | 'json' = 'markdown') => {
    try {
      downloadCareHealthReport(healthReport, facts, optReport.recommendations, format, currentLocale);
      notify('success', t('care_export_report_success'));
    } catch (err) {
      notify('error', t('care_ov_export_err', { error: (err as Error).message }));
    }
  };

  // Click su azione del promemoria: delega al target rec (con confirmation flow se necessario), a history o al registro
  const handleReminderAction = (reminder: MaintenanceReminder) => {
    if (reminder.recommendationId) {
      const targetRec = allRecommendations.find((r) => r.id === reminder.recommendationId);
      if (targetRec) {
        handleActionClick(targetRec);
        return;
      }
    }

    if (reminder.type === 'VERIFICATION_REMINDER') {
      if (reminder.executionRecordId) {
        const histRecord = optimizationHistory.find((r) => r.id === reminder.executionRecordId);
        if (histRecord) {
          setSelectedHistoryRecord(histRecord);
          return;
        }
      }
      onSwitchTab?.('registro');
      return;
    }

    if (reminder.type === 'MAINTENANCE_REMINDER') {
      onSwitchTab?.('registro');
      return;
    }
  };

  const getReminderActionLabel = (reminder: MaintenanceReminder): string | null => {
    if (reminder.type === 'VERIFICATION_REMINDER') {
      return t('care_ov_action_verify');
    }
    if (reminder.type === 'MAINTENANCE_REMINDER') {
      return t('care_ov_action_open_log');
    }
    if (reminder.recommendationId) {
      const targetRec = allRecommendations.find((r) => r.id === reminder.recommendationId);
      if (targetRec) {
        if (targetRec.actionAvailability === 'MANUAL' || targetRec.actionAvailability === 'MANUAL_GUIDED') {
          return t('care_ov_action_open_guide');
        }
        if (reminder.type === 'CONDITION_RECHECK') {
          return t('care_ov_action_review');
        }
        return t('care_ov_action_run_now');
      }
      return t('care_ov_action_run_now');
    }
    return null;
  };

  // Snooze discreto di 7 giorni: delega al PCContext, persistito su IndexedDB e ricalcolato dal domain engine
  const handleSnooze = async (reminder: MaintenanceReminder, days: number = 7) => {
    try {
      const targetDate = new Date();
      targetDate.setDate(targetDate.getDate() + days);
      const snoozedUntil = targetDate.toISOString().slice(0, 10);
      await setReminderSnooze(reminder.id, snoozedUntil);
      notify('success', t('care_ov_snooze_ok'));
    } catch (err) {
      console.error('Errore durante lo snooze del promemoria:', err);
      notify('error', t('care_ov_snooze_err'));
    }
  };

  const getReminderUrgencyBadge = (urgency: ReminderUrgency) => {
    switch (urgency) {
      case 'overdue':
        return <span className="badge badge-ruby">{t('care_ov_urg_overdue')}</span>;
      case 'condition_active':
        return <span className="badge badge-amber">{t('care_ov_urg_condition')}</span>;
      case 'verification_pending':
        return <span className="badge badge-cyan">{t('care_ov_urg_verify')}</span>;
      case 'action_required':
        return <span className="badge badge-cyan">{t('care_ov_urg_action')}</span>;
      case 'due_soon':
        return <span className="badge badge-subtle" style={{ color: 'var(--accent-amber)' }}>{t('care_ov_urg_soon')}</span>;
      case 'upcoming':
      default:
        return <span className="badge badge-subtle">{t('care_ov_urg_upcoming')}</span>;
    }
  };

  const getReminderAccentBorder = (urgency: ReminderUrgency) => {
    switch (urgency) {
      case 'overdue':
        return '3px solid var(--accent-ruby)';
      case 'condition_active':
        return '3px solid var(--accent-amber)';
      case 'verification_pending':
        return '3px solid var(--accent-cyan)';
      case 'action_required':
        return '3px solid var(--accent-cyan)';
      case 'due_soon':
        return '3px solid var(--accent-amber)';
      case 'upcoming':
      default:
        return '3px solid var(--border-subtle)';
    }
  };

  const getReminderIcon = (type: ReminderType) => {
    switch (type) {
      case 'PERIODIC_REMINDER':
        return <Clock size={16} color="var(--accent-cyan)" />;
      case 'MAINTENANCE_REMINDER':
        return <Wrench size={16} color="var(--accent-amber)" />;
      case 'VERIFICATION_REMINDER':
        return <CheckCircle2 size={16} color="var(--accent-cyan)" />;
      case 'CONDITION_RECHECK':
        return <AlertTriangle size={16} color="var(--accent-amber)" />;
      default:
        return <Clock size={16} color="var(--text-muted)" />;
    }
  };

  const getReminderTemporalText = (reminder: MaintenanceReminder) => {
    if (reminder.daysRemaining !== undefined) {
      if (reminder.daysRemaining < 0) {
        const overdueDays = Math.abs(reminder.daysRemaining);
        return overdueDays === 1
          ? t('care_ov_overdue_1d')
          : t('care_ov_overdue_days', { days: overdueDays });
      }
      if (reminder.daysRemaining === 0) {
        return t('care_ov_due_today');
      }
      return reminder.daysRemaining === 1
        ? t('care_ov_in_1d')
        : t('care_ov_in_days', { days: reminder.daysRemaining });
    }
    if (reminder.dueDate) {
      return t('care_ov_due_date', { date: formatDate(reminder.dueDate, settings.dateFormat) });
    }
    if (reminder.type === 'VERIFICATION_REMINDER') {
      return t('care_ov_urg_verify');
    }
    if (reminder.type === 'CONDITION_RECHECK') {
      return t('care_ov_persistent_after');
    }
    return t('care_ov_scheduled');
  };

  // Click su azione consigliata: se mutante (USER_CONFIRMED), richiede conferma esplicita
  const handleActionClick = (rec: OptimizationRecommendation) => {
    if (rec.actionAvailability === 'USER_CONFIRMED') {
      setConfirmingRec(rec);
      return;
    }
    handleExecuteAction(rec);
  };

  // Esecuzione diretta dell'azione consigliata con tracciamento storico centralizzato
  const handleExecuteAction = async (rec: OptimizationRecommendation) => {
    setExecutingActionId(rec.id);
    try {
      const res = await executeOptimizationWorkflow({
        recommendation: rec,
        facts,
        recordExecution: recordOptimizationExecution,
        onRefreshFacts,
        onSwitchTab,
      });
      notify(res.notification.type, res.notification.message);
    } catch (err) {
      console.error('Errore durante l\'esecuzione dell\'azione:', err);
      notify('error', t('care_ov_exec_err'));
    } finally {
      setExecutingActionId(null);
      setConfirmingRec(null);
    }
  };

  // Annullamento esplicito dal prompt di conferma (USER_CONFIRMED)
  const handleCancelConfirmation = async () => {
    if (confirmingRec) {
      try {
        await recordCancelledOptimization(
          confirmingRec,
          t('care_ov_cancel_reason'),
          recordOptimizationExecution
        );
        notify('info', t('care_ov_cancel_notify', { title: confirmingRec.title }));
      } catch (err) {
        console.error('Errore durante la registrazione dell\'annullamento:', err);
      }
      setConfirmingRec(null);
    }
  };

  const filteredHistory = useMemo(() => {
    if (historyFilter === 'ALL') return optimizationHistory;
    return optimizationHistory.filter((r) => r.outcome === historyFilter);
  }, [optimizationHistory, historyFilter]);

  const historyCounts = useMemo(() => {
    return {
      all: optimizationHistory.length,
      success: optimizationHistory.filter((r) => r.outcome === 'success').length,
      cancelled: optimizationHistory.filter((r) => r.outcome === 'cancelled').length,
      failed: optimizationHistory.filter((r) => r.outcome === 'failed').length,
    };
  }, [optimizationHistory]);

  // Badge stile per severità finding
  const getSeverityBadge = (severity: HealthSeverity) => {
    switch (severity) {
      case 'CRITICAL':
        return <span className="badge badge-ruby"><AlertCircle size={12} /> {t('care_ov_sev_critical')}</span>;
      case 'WARNING':
        return <span className="badge badge-amber"><AlertTriangle size={12} /> {t('care_ov_sev_warning')}</span>;
      case 'ATTENTION':
        return <span className="badge badge-cyan"><Info size={12} /> {t('care_ov_sev_attention')}</span>;
      case 'GOOD':
        return <span className="badge badge-emerald"><CheckCircle2 size={12} /> {t('care_ov_sev_good')}</span>;
      case 'INFO':
      default:
        return <span className="badge badge-subtle"><Info size={12} /> {t('care_ov_sev_info')}</span>;
    }
  };

  // Badge stile per livello rischio raccomandazione
  const getRiskBadge = (risk: OptimizationRisk) => {
    switch (risk) {
      case 'NONE':
        return <span className="badge badge-emerald" title={t('care_ov_risk_none_tip')}>{t('care_ov_risk_none')}</span>;
      case 'LOW':
        return <span className="badge badge-cyan" title={t('care_ov_risk_low_tip')}>{t('care_ov_risk_low')}</span>;
      case 'MODERATE':
        return <span className="badge badge-amber" title={t('care_ov_risk_mod_tip')}>{t('care_ov_risk_mod')}</span>;
      case 'HIGH':
        return <span className="badge badge-ruby" title={t('care_ov_risk_high_tip')}>{t('care_ov_risk_high')}</span>;
    }
  };

  // Badge stato di eleggibilità e ciclo di vita (Tranche 5)
  const getEligibilityBadge = (rec: OptimizationRecommendation) => {
    switch (rec.eligibility) {
      case 'RECURRING_ACTIVE':
        return (
          <span className="badge badge-amber" title={rec.historyExplanation} style={{ display: 'inline-flex', alignItems: 'center', gap: '3px', fontSize: '0.72rem' }}>
            <AlertTriangle size={11} />
            <span>{t('care_ov_elig_recurring')}</span>
          </span>
        );
      case 'PENDING_VERIFICATION':
        return (
          <span className="badge badge-cyan" title={rec.historyExplanation} style={{ display: 'inline-flex', alignItems: 'center', gap: '3px', fontSize: '0.72rem' }}>
            <Clock size={11} />
            <span>{t('care_ov_elig_pending')}</span>
          </span>
        );
      case 'COOLDOWN':
        return (
          <span className="badge badge-subtle" title={rec.historyExplanation} style={{ fontSize: '0.72rem' }}>
            {t('care_ov_elig_cooldown', { period: rec.cooldownRemainingDays ? `${rec.cooldownRemainingDays}d` : 'cooldown' })}
          </span>
        );
      case 'ALREADY_RESOLVED':
        return (
          <span className="badge badge-emerald" title={rec.historyExplanation} style={{ display: 'inline-flex', alignItems: 'center', gap: '3px', fontSize: '0.72rem' }}>
            <CheckCircle2 size={11} />
            <span>{t('care_ov_elig_resolved')}</span>
          </span>
        );
      case 'ELIGIBLE':
      default:
        if (rec.executionCount && rec.executionCount > 0) {
          return (
            <span className="badge badge-subtle" title={rec.historyExplanation} style={{ fontSize: '0.72rem' }}>
              {t('care_ov_elig_reeligible')}
            </span>
          );
        }
        return (
          <span className="badge badge-subtle" style={{ fontSize: '0.72rem' }}>
            {t('care_ov_elig_new')}
          </span>
        );
    }
  };

  // Badge disponibilità azione con semantica a 5 livelli
  const getActionAvailabilityBadge = (avail: ActionAvailability) => {
    switch (avail) {
      case 'READ_ONLY':
        return <span className="care-avail-badge" style={{ backgroundColor: 'rgba(100, 116, 139, 0.15)', color: 'var(--text-secondary)', border: '1px solid rgba(100, 116, 139, 0.3)' }}>Read-only</span>;
      case 'ONE_CLICK':
      case 'AUTOMATED_SAFE':
        return <span className="care-avail-badge avail-auto">1-Click</span>;
      case 'USER_CONFIRMED':
        return <span className="care-avail-badge" style={{ backgroundColor: 'rgba(245, 158, 11, 0.15)', color: 'var(--accent-amber)', border: '1px solid rgba(245, 158, 11, 0.3)' }}>User-confirmed</span>;
      case 'ASSISTED':
      case 'ASSISTED_UAC':
        return <span className="care-avail-badge avail-uac">{t('care_ov_avail_uac')}</span>;
      case 'MANUAL':
      case 'MANUAL_GUIDED':
        return <span className="care-avail-badge avail-manual">{t('care_ov_avail_manual')}</span>;
      default:
        return null;
    }
  };

  const getScoreColorClass = (score: number) => {
    if (score >= 90) return 'score-healthy';
    if (score >= 75) return 'score-attention';
    if (score >= 50) return 'score-warning';
    return 'score-critical';
  };

  const displayedRecommendations = useMemo(() => {
    if (recViewFilter === 'actionable') {
      return optReport.recommendations;
    }
    return optReport.resolvedOrCooldownRecommendations || [];
  }, [recViewFilter, optReport]);


  return (
    <div className="care-overview-container" style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-xl)' }}>
      {/* 1. HERO BANNER: HEALTH SCORE & STATUS */}
      <div className="card care-hero-card" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 'var(--space-lg)' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-xl)' }}>
          <div className={`care-score-ring ${getScoreColorClass(healthReport.healthScore)}`}>
            <span className="care-score-number">{healthReport.healthScore}</span>
            <span className="care-score-max">/100</span>
          </div>

          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-sm)', marginBottom: 'var(--space-xs)' }}>
              <h2 style={{ margin: 0, fontSize: '1.4rem', fontWeight: 600 }}>
                {healthReport.healthScore >= 90 ? t('care_ov_hero_optimal') :
                 healthReport.healthScore >= 75 ? t('care_ov_hero_good') :
                 healthReport.healthScore >= 50 ? t('care_ov_hero_advised') : t('care_ov_hero_attention')}
              </h2>
              {healthReport.overallStatus === 'healthy' && <span className="badge badge-emerald">{t('care_ov_status_healthy')}</span>}
              {healthReport.overallStatus === 'attention' && <span className="badge badge-cyan">{t('care_ov_status_attention')}</span>}
              {healthReport.overallStatus === 'warning' && <span className="badge badge-amber">{t('care_ov_status_warning')}</span>}
              {healthReport.overallStatus === 'critical' && <span className="badge badge-ruby">{t('care_ov_sev_critical')}</span>}
            </div>

            <p style={{ margin: 0, color: 'var(--text-secondary)', fontSize: '0.9rem', maxWidth: '580px', lineHeight: 1.5 }}>
              {t('care_ov_hero_desc')}
            </p>

            {/* SEPARATED DIAGNOSTIC COVERAGE INDICATOR */}
            {healthReport.diagnosticCoverage && (
              <div style={{ marginTop: 'var(--space-xs)', display: 'flex', flexDirection: 'column', gap: '4px' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-xs)', flexWrap: 'wrap' }}>
                  <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>{t('care_ov_cov_label')}</span>
                  <span
                    className={`badge ${
                      healthReport.diagnosticCoverage.level === 'full'
                        ? 'badge-emerald'
                        : healthReport.diagnosticCoverage.level === 'partial'
                        ? 'badge-cyan'
                        : 'badge-amber'
                    }`}
                    style={{ fontSize: '0.72rem' }}
                  >
                    {t('care_ov_cov_active', {
                      level:
                        healthReport.diagnosticCoverage.level === 'full'
                          ? t('care_ov_cov_full')
                          : healthReport.diagnosticCoverage.level === 'partial'
                          ? t('care_ov_cov_partial')
                          : t('care_ov_cov_minimal'),
                      avail: healthReport.diagnosticCoverage.availableChannels,
                      total: healthReport.diagnosticCoverage.totalChannels,
                    })}
                  </span>
                  <button
                    type="button"
                    className="btn btn-ghost btn-xs"
                    onClick={() => setShowCoverageDetails(!showCoverageDetails)}
                    style={{ fontSize: '0.72rem', textDecoration: 'underline', padding: '1px 6px', color: 'var(--text-muted)', display: 'inline-flex', alignItems: 'center', gap: '2px' }}
                  >
                    {showCoverageDetails ? (
                      <>
                        <span>{t('care_ov_cov_hide')}</span>
                        <ChevronUp size={12} />
                      </>
                    ) : (
                      <>
                        <span>{t('care_ov_cov_show', { avail: healthReport.diagnosticCoverage.availableChannels, total: healthReport.diagnosticCoverage.totalChannels })}</span>
                        <ChevronDown size={12} />
                      </>
                    )}
                  </button>
                </div>
                <div style={{ fontSize: '0.76rem', color: 'var(--text-muted)', lineHeight: 1.4, maxWidth: '640px' }}>
                  <em>{t('care_ov_cov_disclaimer')}</em>
                </div>
              </div>
            )}
          </div>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-xs)', flexWrap: 'wrap' }}>
          <button
            className="btn btn-secondary btn-sm"
            onClick={() => handleExportReport('markdown')}
            style={{ display: 'inline-flex', alignItems: 'center', gap: 'var(--space-xs)' }}
            title={t('care_export_report_desc')}
          >
            <Download size={14} color="var(--accent-primary)" />
            <span>{t('care_export_report_btn')}</span>
          </button>
          <button
            className="btn btn-ghost btn-sm"
            onClick={() => handleExportReport('json')}
            style={{ padding: '4px 8px', fontSize: '0.72rem', color: 'var(--text-muted)' }}
            title={t('care_ov_export_json_tip')}
          >
            JSON
          </button>

          <button
            className="btn btn-secondary btn-sm"
            onClick={onRefreshFacts}
            style={{ display: 'inline-flex', alignItems: 'center', gap: 'var(--space-xs)' }}
          >
            <RefreshCw size={14} />
            <span>{t('care_ov_rescan_btn')}</span>
          </button>
        </div>
      </div>

      {/* DROPDOWN DETTAGLIO COPERTURA CANALI DIAGNOSTICI */}
      {showCoverageDetails && healthReport.diagnosticCoverage && (
        <div className="card" style={{ padding: 'var(--space-md)', background: 'var(--bg-surface-elevated)', border: '1px solid var(--border-subtle)' }}>
          <div style={{ fontSize: '0.85rem', fontWeight: 600, color: 'var(--text-primary)', marginBottom: 'var(--space-xs)' }}>
            {t('care_ov_cov_panel_title', {
              avail: healthReport.diagnosticCoverage.availableChannels,
              total: healthReport.diagnosticCoverage.totalChannels,
            })}
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))', gap: 'var(--space-xs)' }}>
            {healthReport.diagnosticCoverage.channels.map((c) => (
              <div
                key={c.id}
                style={{
                  padding: '6px 10px',
                  borderRadius: 'var(--radius-sm)',
                  background: 'var(--bg-input)',
                  border: '1px solid var(--border-subtle)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  gap: '8px',
                  fontSize: '0.78rem',
                }}
              >
                <div style={{ display: 'flex', flexDirection: 'column', gap: '2px', minWidth: 0 }}>
                  <span style={{ fontWeight: 500, color: 'var(--text-primary)', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                    {c.label}
                  </span>
                  {c.details && (
                    <span style={{ fontSize: '0.7rem', color: 'var(--text-muted)', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                      {c.details}
                    </span>
                  )}
                </div>
                <span
                  className={`badge ${
                    c.status === 'available'
                      ? 'badge-emerald'
                      : c.status === 'permission_required'
                      ? 'badge-amber'
                      : c.status === 'not_detected'
                      ? 'badge-subtle'
                      : 'badge-cyan'
                  }`}
                  style={{ fontSize: '0.68rem', padding: '1px 6px', flexShrink: 0 }}
                >
                  {c.status === 'available'
                    ? t('care_ov_ch_active')
                    : c.status === 'permission_required'
                    ? t('care_ov_ch_uac')
                    : c.status === 'unsupported'
                    ? t('care_ov_ch_unsupported')
                    : c.status === 'not_detected'
                    ? t('care_ov_ch_not_detected')
                    : t('care_ov_ch_unavailable')}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* 2. STATS SUMMARY PILLS */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: 'var(--space-md)' }}>
        <div className="card" style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-md)', padding: 'var(--space-md)' }}>
          <div className="stat-icon-badge" style={{ backgroundColor: 'var(--accent-ruby-subtle)', color: 'var(--accent-ruby)' }}>
            <AlertCircle size={18} />
          </div>
          <div>
            <div style={{ fontSize: '1.2rem', fontWeight: 700, fontFamily: 'var(--font-mono)' }}>{healthReport.summary.criticalCount}</div>
            <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.05em' }}>{t('care_ov_pill_critical')}</div>
          </div>
        </div>

        <div className="card" style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-md)', padding: 'var(--space-md)' }}>
          <div className="stat-icon-badge" style={{ backgroundColor: 'var(--accent-amber-subtle)', color: 'var(--accent-amber)' }}>
            <AlertTriangle size={18} />
          </div>
          <div>
            <div style={{ fontSize: '1.2rem', fontWeight: 700, fontFamily: 'var(--font-mono)' }}>{healthReport.summary.warningCount}</div>
            <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.05em' }}>{t('care_ov_pill_warning')}</div>
          </div>
        </div>

        <div className="card" style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-md)', padding: 'var(--space-md)' }}>
          <div className="stat-icon-badge" style={{ backgroundColor: 'var(--accent-cyan-subtle)', color: 'var(--accent-cyan)' }}>
            <Info size={18} />
          </div>
          <div>
            <div style={{ fontSize: '1.2rem', fontWeight: 700, fontFamily: 'var(--font-mono)' }}>{healthReport.summary.attentionCount}</div>
            <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.05em' }}>{t('care_ov_pill_attention')}</div>
          </div>
        </div>

        <div className="card" style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-md)', padding: 'var(--space-md)' }}>
          <div className="stat-icon-badge" style={{ backgroundColor: 'var(--accent-emerald-subtle)', color: 'var(--accent-emerald)' }}>
            <CheckCircle2 size={18} />
          </div>
          <div>
            <div style={{ fontSize: '1.2rem', fontWeight: 700, fontFamily: 'var(--font-mono)' }}>{healthReport.summary.goodCount}</div>
            <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.05em' }}>{t('care_ov_pill_good')}</div>
          </div>
        </div>
      </div>

      {/* 2.3 DIAGNOSTICA NATIVA DI SISTEMA (5 CANALI: DRIVER, COMMIT, POWER, EVENT LOG, SERVIZI) */}
      {activeDiagnostics ? (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-sm)' }}>
          {showDemoDiagnostics && (
            <div
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                padding: '6px 12px',
                borderRadius: 'var(--radius-sm)',
                backgroundColor: 'rgba(56, 189, 248, 0.08)',
                border: '1px solid rgba(56, 189, 248, 0.25)',
                fontSize: '0.78rem',
              }}
            >
              <span style={{ color: 'var(--accent-cyan)', display: 'inline-flex', alignItems: 'center', gap: '6px' }}>
                <Info size={13} />
                <span>{t('care_ov_demo_banner')}</span>
              </span>
              <button
                type="button"
                className="btn btn-ghost btn-xs"
                onClick={() => setShowDemoDiagnostics(false)}
                style={{ fontSize: '0.72rem', padding: '1px 6px' }}
              >
                {t('care_ov_demo_hide')}
              </button>
            </div>
          )}

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: 'var(--space-md)' }}>
            {/* Card 1: Periferiche e Driver Hardware */}
            <div className="card" style={{ padding: 'var(--space-md)', display: 'flex', flexDirection: 'column', justifyContent: 'space-between', gap: '8px' }}>
              <div>
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '6px' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                    <Cpu size={16} color="var(--accent-primary)" />
                    <span style={{ fontSize: '0.85rem', fontWeight: 600, color: 'var(--text-primary)' }}>
                      {t('care_ov_card_devices')}
                    </span>
                  </div>
                  <span
                    className={`badge ${
                      activeDiagnostics.deviceProblems.problemCount === 0 ? 'badge-emerald' : 'badge-amber'
                    }`}
                    style={{ fontSize: '0.7rem' }}
                  >
                    {activeDiagnostics.deviceProblems.problemCount === 0
                      ? t('care_ov_card_devices_ok')
                      : t('care_ov_card_devices_err', { count: activeDiagnostics.deviceProblems.problemCount })}
                  </span>
                </div>
                <div style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', lineHeight: 1.4 }}>
                  {activeDiagnostics.deviceProblems.problemCount === 0 ? (
                    <span>{t('care_ov_card_devices_ok_desc', { total: activeDiagnostics.deviceProblems.totalDevicesScanned })}</span>
                  ) : (
                    <span>
                      {t('care_ov_card_devices_err_desc', {
                        count: activeDiagnostics.deviceProblems.problemCount,
                        total: activeDiagnostics.deviceProblems.totalDevicesScanned,
                      })}
                    </span>
                  )}
                </div>
              </div>
              <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)', borderTop: '1px solid var(--border-subtle)', paddingTop: '6px' }}>
                CM_Get_DevNode_Status • Windows CfgMgr
              </div>
            </div>

            {/* Card 2: Spazio di Commit e Paging */}
            <div className="card" style={{ padding: 'var(--space-md)', display: 'flex', flexDirection: 'column', justifyContent: 'space-between', gap: '8px' }}>
              <div>
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '6px' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                    <Layers size={16} color="var(--accent-primary)" />
                    <span style={{ fontSize: '0.85rem', fontWeight: 600, color: 'var(--text-primary)' }}>
                      {t('care_ov_card_commit')}
                    </span>
                  </div>
                  <span
                    className={`badge ${
                      activeDiagnostics.memoryCommit.commitUtilizationPercent >= 88
                        ? 'badge-amber'
                        : 'badge-emerald'
                    }`}
                    style={{ fontSize: '0.7rem' }}
                  >
                    {t('care_ov_card_commit_alloc', { pct: activeDiagnostics.memoryCommit.commitUtilizationPercent })}
                  </span>
                </div>
                <div style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', lineHeight: 1.4 }}>
                  <div>
                    <strong style={{ color: 'var(--text-primary)', fontFamily: 'var(--font-mono)' }}>
                      {(activeDiagnostics.memoryCommit.commitTotalBytes / (1024 * 1024 * 1024)).toFixed(1)} GB
                    </strong>{' '}
                    {t('care_ov_card_commit_limit', { gb: (activeDiagnostics.memoryCommit.commitLimitBytes / (1024 * 1024 * 1024)).toFixed(1) })}
                  </div>
                  <div style={{ fontSize: '0.74rem', color: 'var(--text-muted)', marginTop: '2px' }}>
                    {t('care_ov_card_commit_meta', {
                      free: (activeDiagnostics.memoryCommit.physicalAvailableBytes / (1024 * 1024 * 1024)).toFixed(1),
                      cache: (activeDiagnostics.memoryCommit.systemCacheBytes / (1024 * 1024 * 1024)).toFixed(1),
                    })}
                  </div>
                </div>
              </div>
              <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)', borderTop: '1px solid var(--border-subtle)', paddingTop: '6px' }}>
                {t('care_ov_card_commit_src')}
              </div>
            </div>

            {/* Card 3: Architettura Energetica */}
            <div className="card" style={{ padding: 'var(--space-md)', display: 'flex', flexDirection: 'column', justifyContent: 'space-between', gap: '8px' }}>
              <div>
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '6px' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                    {activeDiagnostics.powerStatus.hasSystemBattery ? (
                      <Battery size={16} color="var(--accent-primary)" />
                    ) : (
                      <Zap size={16} color="var(--accent-primary)" />
                    )}
                    <span style={{ fontSize: '0.85rem', fontWeight: 600, color: 'var(--text-primary)' }}>
                      {t('care_ov_card_power')}
                    </span>
                  </div>
                  <span
                    className={`badge ${
                      activeDiagnostics.powerStatus.isOnBattery ? 'badge-amber' : 'badge-cyan'
                    }`}
                    style={{ fontSize: '0.7rem' }}
                  >
                    {activeDiagnostics.powerStatus.isOnBattery ? t('care_ov_card_power_batt') : t('care_ov_card_power_ac')}
                  </span>
                </div>
                <div style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', lineHeight: 1.4 }}>
                  <div>
                    {activeDiagnostics.powerStatus.powerArchitecture === 'desktop_like'
                      ? t('care_ov_card_power_desktop')
                      : activeDiagnostics.powerStatus.isOnBattery
                      ? t('care_ov_card_power_laptop_batt', { pct: activeDiagnostics.powerStatus.batteryLifePercent ?? 'N/D' })
                      : t('care_ov_card_power_laptop_ac')}
                  </div>
                  <div style={{ fontSize: '0.74rem', color: 'var(--text-muted)', marginTop: '2px' }}>
                    {activeDiagnostics.powerStatus.batterySaverActive
                      ? t('care_ov_card_power_saver_on')
                      : t('care_ov_card_power_standard')}
                  </div>
                </div>
              </div>
              <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)', borderTop: '1px solid var(--border-subtle)', paddingTop: '6px' }}>
                GetSystemPowerStatus • Win32
              </div>
            </div>

            {/* Card 4: Eventi Kernel & Driver (Tranche 8A & 8E) */}
            <div className="card" style={{ padding: 'var(--space-md)', display: 'flex', flexDirection: 'column', justifyContent: 'space-between', gap: '8px' }}>
              <div>
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '6px' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                    <FileText size={16} color="var(--accent-primary)" />
                    <span style={{ fontSize: '0.85rem', fontWeight: 600, color: 'var(--text-primary)' }}>
                      {t('care_ov_card_events')}
                    </span>
                  </div>
                  <span
                    className={`badge ${
                      !activeDiagnostics.eventLog || activeDiagnostics.eventLog.returnedEventCount === 0
                        ? 'badge-emerald'
                        : activeDiagnostics.eventLog.truncated
                        ? 'badge-amber'
                        : 'badge-cyan'
                    }`}
                    style={{ fontSize: '0.7rem' }}
                  >
                    {!activeDiagnostics.eventLog || activeDiagnostics.eventLog.returnedEventCount === 0
                      ? t('care_ov_card_events_zero')
                      : activeDiagnostics.eventLog.truncated
                      ? t('care_ov_card_events_cap')
                      : t('care_ov_card_events_count', { count: activeDiagnostics.eventLog.returnedEventCount })}
                  </span>
                </div>
                <div style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', lineHeight: 1.4 }}>
                  {activeDiagnostics.eventLog?.truncated ? (
                    <span style={{ color: 'var(--accent-amber)' }}>
                      {t('care_ov_card_events_trunc')}
                    </span>
                  ) : !activeDiagnostics.eventLog || activeDiagnostics.eventLog.returnedEventCount === 0 ? (
                    <span>{t('care_ov_card_events_clean')}</span>
                  ) : (
                    <span>{t('care_ov_card_events_found', { count: activeDiagnostics.eventLog.returnedEventCount })}</span>
                  )}
                </div>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderTop: '1px solid var(--border-subtle)', paddingTop: '6px' }}>
                <span style={{ fontSize: '0.72rem', color: 'var(--text-muted)' }}>
                  Wevtapi_SystemLog • System (168h)
                </span>
                {activeDiagnostics.eventLog && (
                  <button
                    type="button"
                    className="btn btn-ghost btn-xs"
                    onClick={() => setIsEventLogModalOpen(true)}
                    style={{ fontSize: '0.72rem', padding: '1px 6px', color: 'var(--accent-primary)' }}
                  >
                    {t('care_ov_inspect_log_btn')}
                  </button>
                )}
              </div>
            </div>

            {/* Card 5: Servizi di Sistema SCM (Tranche 8B & 8E) */}
            <div className="card" style={{ padding: 'var(--space-md)', display: 'flex', flexDirection: 'column', justifyContent: 'space-between', gap: '8px' }}>
              <div>
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '6px' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                    <Activity size={16} color="var(--accent-primary)" />
                    <span style={{ fontSize: '0.85rem', fontWeight: 600, color: 'var(--text-primary)' }}>
                      {t('care_ov_card_scm')}
                    </span>
                  </div>
                  {(() => {
                    const problematicCount = activeDiagnostics.systemServices?.services?.filter((s) => {
                      if (s.operationalModel === 'always_running' && s.currentState !== 'running') return true;
                      if (s.startType === 'disabled' && s.operationalModel !== 'contextual') return true;
                      if (s.win32ExitCode !== 0) return true;
                      return false;
                    }).length ?? 0;

                    return (
                      <span
                        className={`badge ${problematicCount === 0 ? 'badge-emerald' : 'badge-amber'}`}
                        style={{ fontSize: '0.7rem' }}
                      >
                        {problematicCount === 0 ? t('care_ov_card_scm_ok') : t('care_ov_card_scm_err', { count: problematicCount })}
                      </span>
                    );
                  })()}
                </div>
                <div style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', lineHeight: 1.4 }}>
                  {(() => {
                    const problematic = activeDiagnostics.systemServices?.services?.filter((s) => {
                      if (s.operationalModel === 'always_running' && s.currentState !== 'running') return true;
                      if (s.startType === 'disabled' && s.operationalModel !== 'contextual') return true;
                      if (s.win32ExitCode !== 0) return true;
                      return false;
                    }) ?? [];

                    if (problematic.length === 0) {
                      return <span>{t('care_ov_card_scm_ok_desc')}</span>;
                    }
                    return (
                      <span>
                        {t('care_ov_card_scm_err_desc', { names: problematic.map((p) => p.displayName).join(', ') })}
                      </span>
                    );
                  })()}
                </div>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderTop: '1px solid var(--border-subtle)', paddingTop: '6px' }}>
                <span style={{ fontSize: '0.72rem', color: 'var(--text-muted)' }}>
                  Advapi32_SCM • 6 Services
                </span>
                {activeDiagnostics.systemServices && (
                  <button
                    type="button"
                    className="btn btn-ghost btn-xs"
                    onClick={() => setIsServicesModalOpen(true)}
                    style={{ fontSize: '0.72rem', padding: '1px 6px', color: 'var(--accent-primary)' }}
                  >
                    {t('care_ov_scm_btn')}
                  </button>
                )}
              </div>
            </div>
          </div>
        </div>
      ) : (
        <div
          className="card"
          style={{
            padding: 'var(--space-md)',
            background: 'var(--bg-surface-elevated)',
            border: '1px solid var(--border-subtle)',
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            flexWrap: 'wrap',
            gap: 'var(--space-sm)',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-sm)' }}>
            <Terminal size={18} color="var(--accent-primary)" />
            <div>
              <div style={{ fontSize: '0.88rem', fontWeight: 600, color: 'var(--text-primary)' }}>
                {t('care_ov_native_title')}
              </div>
              <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>
                {t('care_ov_native_desc')}
              </div>
            </div>
          </div>
          <button
            type="button"
            className="btn btn-secondary btn-xs"
            onClick={() => setShowDemoDiagnostics(true)}
            style={{ fontSize: '0.75rem' }}
          >
            {t('care_ov_native_demo_btn')}
          </button>
        </div>
      )}

      {/* 2.5 PROSSIMI PROMEMORIA (SMART MAINTENANCE SCHEDULER) */}
      <div className="care-reminders-container" style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-md)' }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 'var(--space-sm)' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-xs)' }}>
            <Calendar size={18} color="var(--accent-cyan)" />
            <h3 style={{ margin: 0, fontSize: '1.15rem', fontWeight: 600 }}>
              {t('care_ov_rem_title')} {maintenanceReminders.length > 0 && `(${maintenanceReminders.length})`}
            </h3>
          </div>
          <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>
            {t('care_ov_rem_scheduler_on')}
          </span>
        </div>

        {maintenanceReminders.length === 0 ? (
          <div className="care-reminders-empty">
            <CheckCircle2 size={16} color="var(--accent-emerald)" />
            <span>{t('care_ov_rem_empty')}</span>
          </div>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-sm)' }}>
            {displayedReminders.map((reminder) => {
              const targetRec = reminder.recommendationId
                ? allRecommendations.find((r) => r.id === reminder.recommendationId)
                : undefined;
              const histRecord = reminder.executionRecordId
                ? optimizationHistory.find((r) => r.id === reminder.executionRecordId)
                : undefined;
              const actionLabel = getReminderActionLabel(reminder);
              const isExpanded = expandedReminderId === reminder.id;
              const isActionExecuting = targetRec && executingActionId === targetRec.id;

              return (
                <div
                  key={reminder.id}
                  className="card care-reminder-card"
                  style={{
                    padding: 'var(--space-md)',
                    display: 'flex',
                    flexDirection: 'column',
                    gap: 'var(--space-xs)',
                    borderLeft: getReminderAccentBorder(reminder.urgency),
                  }}
                >
                  {/* Riga Superiore: Titolo, Icona, Urgenza, Target, Scadenza */}
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: 'var(--space-xs)' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-xs)', flexWrap: 'wrap' }}>
                      <div
                        style={{
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          width: '26px',
                          height: '26px',
                          borderRadius: 'var(--radius-sm)',
                          backgroundColor: 'var(--bg-input)',
                          flexShrink: 0,
                        }}
                      >
                        {getReminderIcon(reminder.type)}
                      </div>
                      <h4 style={{ margin: 0, fontSize: '0.95rem', fontWeight: 600, color: 'var(--text-primary)' }}>
                        {reminder.title}
                      </h4>
                      {getReminderUrgencyBadge(reminder.urgency)}
                    </div>

                    <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-xs)', flexWrap: 'wrap', fontSize: '0.78rem', color: 'var(--text-muted)' }}>
                      {reminder.target && (
                        <span className="category-chip" style={{ fontSize: '0.72rem', padding: '1px 6px' }}>
                          {reminder.target}
                        </span>
                      )}
                      <span>· {getReminderTemporalText(reminder)}</span>
                    </div>
                  </div>

                  {/* Descrizione / Spiegazione */}
                  <p style={{ margin: '4px 0 0', fontSize: '0.84rem', color: 'var(--text-secondary)', lineHeight: 1.45 }}>
                    {reminder.explanation || reminder.description}
                  </p>

                  {/* Riga Inferiore: Dettagli (sx) e Azioni/Snooze (dx) */}
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 'var(--space-xs)', marginTop: '4px', paddingTop: '6px', borderTop: '1px solid var(--border-subtle)' }}>
                    <button
                      type="button"
                      className="btn btn-ghost btn-xs"
                      onClick={() => setExpandedReminderId((prev) => (prev === reminder.id ? null : reminder.id))}
                      aria-expanded={isExpanded}
                      style={{ fontSize: '0.75rem', color: 'var(--text-muted)', display: 'inline-flex', alignItems: 'center', gap: '4px', padding: '2px 6px' }}
                    >
                      <span>{isExpanded ? t('care_ov_details_hide') : t('care_ov_details_show')}</span>
                      {isExpanded ? <ChevronUp size={12} /> : <ChevronDown size={12} />}
                    </button>

                    <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-xs)' }}>
                      <button
                        type="button"
                        className="btn btn-ghost btn-xs"
                        onClick={() => handleSnooze(reminder, 7)}
                        title={t('care_ov_snooze_tip')}
                        style={{ fontSize: '0.75rem', color: 'var(--text-muted)', padding: '2px 8px' }}
                      >
                        {t('care_ov_snooze_btn')}
                      </button>

                      {actionLabel && (
                        <button
                          type="button"
                          className="btn btn-secondary btn-xs"
                          onClick={() => handleReminderAction(reminder)}
                          disabled={isActionExecuting}
                          style={{
                            fontSize: '0.75rem',
                            padding: '3px 10px',
                            fontWeight: 600,
                            borderColor: 'var(--accent-primary-border)',
                            color: 'var(--accent-primary)',
                          }}
                        >
                          {isActionExecuting ? t('care_ov_running_short') : actionLabel}
                        </button>
                      )}
                    </div>
                  </div>

                  {/* Pannello Dettaglio Espandibile */}
                  {isExpanded && (
                    <div
                      style={{
                        marginTop: 'var(--space-2xs)',
                        padding: 'var(--space-sm)',
                        borderRadius: 'var(--radius-sm)',
                        backgroundColor: 'var(--bg-input)',
                        border: '1px solid var(--border-subtle)',
                        display: 'flex',
                        flexDirection: 'column',
                        gap: '6px',
                        fontSize: '0.78rem',
                        color: 'var(--text-secondary)',
                      }}
                    >
                      <div>
                        <strong style={{ color: 'var(--text-primary)' }}>{t('care_ov_why_label')} </strong>
                        <span>{reminder.explanation}</span>
                      </div>
                      {targetRec?.evidence && (
                        <div>
                          <strong style={{ color: 'var(--text-primary)' }}>{t('care_ov_evidence_detected')} </strong>
                          <span>{targetRec.evidence}</span>
                        </div>
                      )}
                      {reminder.dueDate && (
                        <div>
                          <strong style={{ color: 'var(--text-primary)' }}>{t('care_ov_due_label')} </strong>
                          <span style={{ fontFamily: 'var(--font-mono)' }}>{formatDate(reminder.dueDate, settings.dateFormat)}</span>
                        </div>
                      )}
                      {(targetRec?.lastExecution || histRecord) && (
                        <div>
                          <strong style={{ color: 'var(--text-primary)' }}>{t('care_ov_last_exec_label')} </strong>
                          <span>
                            {(targetRec?.lastExecution || histRecord)?.timestampCompleted
                              ? formatDate((targetRec?.lastExecution || histRecord)!.timestampCompleted!.slice(0, 10), settings.dateFormat)
                              : t('care_ov_recent')}{' '}
                            ({(targetRec?.lastExecution || histRecord)?.outcome === 'success' ? t('care_ov_outcome_ok') : t('care_ov_outcome_recorded')})
                          </span>
                        </div>
                      )}
                      {targetRec?.actionDescription && (
                        <div>
                          <strong style={{ color: 'var(--accent-cyan)' }}>{t('care_ov_sys_action_label')} </strong>
                          <span>{targetRec.actionDescription}</span>
                        </div>
                      )}
                      {(targetRec?.verificationMethod || histRecord?.verificationMethod) && (
                        <div>
                          <strong style={{ color: 'var(--text-muted)' }}>{t('care_ov_verify_eff_label')} </strong>
                          <span style={{ fontStyle: 'italic' }}>{targetRec?.verificationMethod || histRecord?.verificationMethod}</span>
                        </div>
                      )}
                    </div>
                  )}
                </div>
              );
            })}

            {maintenanceReminders.length > 3 && (
              <button
                type="button"
                className="btn btn-ghost btn-xs"
                onClick={() => setShowAllReminders(!showAllReminders)}
                style={{
                  alignSelf: 'flex-start',
                  color: 'var(--accent-cyan)',
                  fontSize: '0.78rem',
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '4px',
                  padding: '4px 8px',
                }}
              >
                <span>{showAllReminders ? t('care_ov_show_less') : t('care_ov_show_all', { count: maintenanceReminders.length })}</span>
                {showAllReminders ? <ChevronUp size={12} /> : <ChevronDown size={12} />}
              </button>
            )}
          </div>
        )}
      </div>

      {/* 3. RACCOMANDAZIONI MOTIVATE DI OTTIMIZZAZIONE */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-md)' }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 'var(--space-sm)' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-xs)' }}>
            <Sparkles size={18} color="var(--accent-cyan)" />
            <h3 style={{ margin: 0, fontSize: '1.15rem', fontWeight: 600 }}>
              {t('care_ov_opt_title', { count: optReport.totalCount })}
            </h3>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-xs)', flexWrap: 'wrap' }}>
            {/* View filter: Da applicare vs In Cooldown / Risolte */}
            {optReport.resolvedOrCooldownRecommendations && optReport.resolvedOrCooldownRecommendations.length > 0 && (
              <div style={{ display: 'flex', gap: '4px', backgroundColor: 'rgba(255,255,255,0.03)', padding: '2px', borderRadius: 'var(--radius-sm)', border: '1px solid var(--border-subtle)' }}>
                <button
                  type="button"
                  className="btn btn-xs"
                  style={{
                    fontSize: '0.72rem',
                    padding: '2px 8px',
                    backgroundColor: recViewFilter === 'actionable' ? 'rgba(56, 189, 248, 0.15)' : 'transparent',
                    color: recViewFilter === 'actionable' ? 'var(--accent-cyan)' : 'var(--text-muted)',
                    border: 'none',
                  }}
                  onClick={() => setRecViewFilter('actionable')}
                >
                  {t('care_ov_opt_tab_actionable', { count: optReport.totalCount })}
                </button>
                <button
                  type="button"
                  className="btn btn-xs"
                  style={{
                    fontSize: '0.72rem',
                    padding: '2px 8px',
                    backgroundColor: recViewFilter === 'resolved' ? 'rgba(16, 185, 129, 0.15)' : 'transparent',
                    color: recViewFilter === 'resolved' ? 'var(--accent-emerald)' : 'var(--text-muted)',
                    border: 'none',
                  }}
                  onClick={() => setRecViewFilter('resolved')}
                >
                  {t('care_ov_opt_tab_resolved', { count: optReport.resolvedOrCooldownRecommendations.length })}
                </button>
              </div>
            )}
            <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>
              {t('care_ov_opt_memory')}
            </span>
          </div>
        </div>

        {displayedRecommendations.length === 0 ? (
          <div className="card" style={{ padding: 'var(--space-xl)', textAlign: 'center', color: 'var(--text-secondary)' }}>
            <CheckCircle2 size={32} color="var(--accent-emerald)" style={{ margin: '0 auto var(--space-sm)' }} />
            <div style={{ fontWeight: 600, color: 'var(--text-primary)' }}>
              {recViewFilter === 'actionable'
                ? t('care_ov_opt_empty_actionable')
                : t('care_ov_opt_empty_cooldown')}
            </div>
            <div style={{ fontSize: '0.85rem', marginTop: 'var(--space-xs)', maxWidth: '520px', margin: 'var(--space-xs) auto 0' }}>
              {recViewFilter === 'actionable' ? (
                <>
                  {t('care_ov_opt_empty_ok_desc')}
                  {optReport.resolvedOrCooldownRecommendations && optReport.resolvedOrCooldownRecommendations.length > 0 && (
                    <div style={{ marginTop: 'var(--space-sm)' }}>
                      <span style={{ color: 'var(--text-muted)', fontSize: '0.8rem' }}>
                        {t('care_ov_opt_empty_cd_note', { count: optReport.resolvedOrCooldownRecommendations.length })}{' '}
                      </span>
                      <button
                        type="button"
                        className="btn btn-ghost btn-xs"
                        onClick={() => setRecViewFilter('resolved')}
                        style={{ fontSize: '0.75rem', textDecoration: 'underline', color: 'var(--accent-cyan)', padding: 0 }}
                      >
                        {t('care_ov_opt_view_cd_btn')}
                      </button>
                    </div>
                  )}
                </>
              ) : (
                t('care_ov_opt_empty_cd_desc')
              )}
            </div>
          </div>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-md)' }}>
            {displayedRecommendations.map((rec) => (
              <div key={rec.id} className="card care-rec-card" style={{ padding: 'var(--space-lg)' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: 'var(--space-sm)', marginBottom: 'var(--space-sm)' }}>
                  <div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-xs)', flexWrap: 'wrap', marginBottom: 'var(--space-2xs)' }}>
                      <span className="care-category-tag">{rec.category.toUpperCase()}</span>
                      <h4 style={{ margin: 0, fontSize: '1rem', fontWeight: 600, color: 'var(--text-primary)' }}>
                        {rec.title}
                      </h4>
                    </div>
                    <div style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', lineHeight: 1.4 }}>
                      {rec.reason}
                    </div>
                  </div>

                  <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-xs)', flexWrap: 'wrap' }}>
                    {getEligibilityBadge(rec)}
                    {getRiskBadge(rec.risk)}
                    {getActionAvailabilityBadge(rec.actionAvailability)}
                  </div>
                </div>

                <div className="care-rec-details-box" style={{ background: 'var(--bg-surface-elevated)', borderRadius: 'var(--radius-md)', padding: 'var(--space-sm) var(--space-md)', margin: 'var(--space-sm) 0', fontSize: '0.825rem' }}>
                  <div style={{ display: 'flex', gap: 'var(--space-xs)', marginBottom: 'var(--space-2xs)' }}>
                    <span style={{ color: 'var(--text-muted)', minWidth: '110px' }}>{t('care_ov_fact_label')}</span>
                    <span style={{ color: 'var(--text-primary)', fontFamily: 'var(--font-mono)' }}>{rec.evidence}</span>
                  </div>
                  <div style={{ display: 'flex', gap: 'var(--space-xs)', marginBottom: 'var(--space-2xs)' }}>
                    <span style={{ color: 'var(--accent-emerald)', minWidth: '110px' }}>{t('care_ov_benefit_label')}</span>
                    <span style={{ color: 'var(--text-secondary)' }}>{rec.expectedBenefit}</span>
                  </div>

                  {/* Contesto Storico e Memoria del Ciclo di Vita (Tranche 5) */}
                  {rec.historyExplanation && (
                    <div style={{ display: 'flex', gap: 'var(--space-xs)', marginBottom: 'var(--space-2xs)' }}>
                      <span style={{
                        color: rec.eligibility === 'RECURRING_ACTIVE'
                          ? 'var(--accent-amber)'
                          : rec.eligibility === 'PENDING_VERIFICATION'
                          ? 'var(--accent-cyan)'
                          : 'var(--text-muted)',
                        minWidth: '110px',
                        fontWeight: rec.eligibility === 'RECURRING_ACTIVE' ? 600 : 400
                      }}>
                        {t('care_ov_history_mem_label')}
                      </span>
                      <span style={{
                        color: rec.eligibility === 'RECURRING_ACTIVE'
                          ? 'var(--text-primary)'
                          : 'var(--text-secondary)',
                        lineHeight: 1.4
                      }}>
                        {rec.historyExplanation}
                      </span>
                    </div>
                  )}

                  {rec.lastExecution && (
                    <div style={{ display: 'flex', gap: 'var(--space-xs)', marginBottom: rec.actionDescription ? 'var(--space-2xs)' : '0' }}>
                      <span style={{ color: 'var(--text-muted)', minWidth: '110px' }}>{t('care_ov_last_action_label')}</span>
                      <span style={{ color: 'var(--text-muted)', fontFamily: 'var(--font-mono)', fontSize: '0.78rem' }}>
                        {new Date(rec.lastExecution.timestampCompleted || rec.lastExecution.timestampStarted).toLocaleDateString(bcp47, { day: '2-digit', month: '2-digit', year: 'numeric' })} {new Date(rec.lastExecution.timestampCompleted || rec.lastExecution.timestampStarted).toLocaleTimeString(bcp47, { hour: '2-digit', minute: '2-digit' })} ({getOutcomeLabel(rec.lastExecution.outcome)})
                      </span>
                    </div>
                  )}

                  {rec.actionDescription && (
                    <div style={{ display: 'flex', gap: 'var(--space-xs)', marginBottom: rec.verificationMethod ? 'var(--space-2xs)' : '0' }}>
                      <span style={{ color: 'var(--accent-cyan)', minWidth: '110px' }}>{t('care_ov_action_label')}</span>
                      <span style={{ color: 'var(--text-secondary)' }}>{rec.actionDescription}</span>
                    </div>
                  )}
                  {rec.verificationMethod && (
                    <div style={{ display: 'flex', gap: 'var(--space-xs)' }}>
                      <span style={{ color: 'var(--text-muted)', minWidth: '110px' }}>{t('care_ov_verify_label')}</span>
                      <span style={{ color: 'var(--text-muted)', fontStyle: 'italic' }}>{rec.verificationMethod}</span>
                    </div>
                  )}
                </div>

                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: 'var(--space-sm)' }}>
                  <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>
                    Rollback: <strong style={{ color: 'var(--text-secondary)' }}>{rec.rollbackAvailability}</strong>
                  </div>

                  {rec.actionId && (
                    <button
                      className={`btn ${rec.eligibility === 'RECURRING_ACTIVE' ? 'btn-primary' : rec.eligibility === 'COOLDOWN' ? 'btn-secondary' : 'btn-primary'} btn-sm`}
                      onClick={() => handleActionClick(rec)}
                      disabled={executingActionId === rec.id || rec.eligibility === 'COOLDOWN'}
                      style={{ display: 'inline-flex', alignItems: 'center', gap: 'var(--space-xs)' }}
                    >
                      {executingActionId === rec.id ? (
                        <>
                          <RefreshCw size={13} className="spin" />
                          <span>{t('care_ov_btn_running')}</span>
                        </>
                      ) : (
                        <>
                          <ArrowRight size={13} />
                          <span>
                            {rec.eligibility === 'RECURRING_ACTIVE'
                              ? t('care_ov_btn_retry')
                              : rec.eligibility === 'PENDING_VERIFICATION'
                              ? t('care_ov_btn_verify')
                              : rec.eligibility === 'COOLDOWN'
                              ? t('care_ov_btn_paused', { period: rec.cooldownRemainingDays ? `${rec.cooldownRemainingDays}d` : 'cooldown' })
                              : rec.actionAvailability === 'MANUAL' || rec.actionAvailability === 'MANUAL_GUIDED'
                              ? t('care_ov_btn_open_section')
                              : rec.actionAvailability === 'USER_CONFIRMED'
                              ? t('care_ov_btn_confirm_req')
                              : t('care_ov_btn_apply')}
                          </span>
                        </>
                      )}
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>


      {/* 4. STORICO DELLE OTTIMIZZAZIONI ESEGUITE */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-md)' }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 'var(--space-sm)' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-xs)' }}>
            <History size={18} color="var(--accent-cyan)" />
            <h3 style={{ margin: 0, fontSize: '1.15rem', fontWeight: 600 }}>
              {t('care_ov_hist_title', { count: optimizationHistory.length })}
            </h3>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-xs)', flexWrap: 'wrap' }}>
            {/* Filtri Esito */}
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
                onClick={() => setHistoryFilter('ALL')}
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
                onClick={() => setHistoryFilter('success')}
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
                  onClick={() => setHistoryFilter('cancelled')}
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
                  onClick={() => setHistoryFilter('failed')}
                >
                  {t('care_ov_hist_fail', { count: historyCounts.failed })}
                </button>
              )}
            </div>

            {optimizationHistory.length > 0 && (
              <button
                type="button"
                className="btn btn-secondary btn-xs"
                style={{ fontSize: '0.72rem', color: 'var(--text-muted)' }}
                onClick={() => setIsClearHistoryConfirmOpen(true)}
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
                  onClick={() => setSelectedHistoryRecord(rec)}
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
                        {new Date(rec.timestampStarted).toLocaleDateString(bcp47, { day: '2-digit', month: '2-digit', year: 'numeric' })} {new Date(rec.timestampStarted).toLocaleTimeString(bcp47, { hour: '2-digit', minute: '2-digit' })}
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
                        {getOutcomeLabel(rec.outcome)}
                      </span>
                      <span className={`badge ${getVerificationStatusBadgeClass(rec.verificationStatus)}`} style={{ fontSize: '0.68rem', padding: '1px 6px' }}>
                        {t('care_ov_verify_label')} {getVerificationStatusLabel(rec.verificationStatus)}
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

      {/* 5. AUDIT & FINDINGS DETTAGLIATI */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-md)' }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-xs)' }}>
            <Layers size={18} color="var(--accent-amber)" />
            <h3 style={{ margin: 0, fontSize: '1.15rem', fontWeight: 600 }}>
              {t('care_ov_findings_title', { count: healthReport.findings.length })}
            </h3>
          </div>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(320px, 1fr))', gap: 'var(--space-md)' }}>
          {healthReport.findings.map((f) => (
            <div key={f.id} className="card" style={{ padding: 'var(--space-md)', display: 'flex', flexDirection: 'column', justifyContent: 'space-between' }}>
              <div>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 'var(--space-xs)' }}>
                  <span style={{ fontSize: '0.7rem', color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
                    {f.area}
                  </span>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                    {f.metadata?.isTruncatedSample === true && (
                      <span className="care-truncation-pill" title={t('care_ov_trunc_tip')}>
                        {t('care_ov_trunc_pill')}
                      </span>
                    )}
                    {getSeverityBadge(f.severity)}
                  </div>
                </div>

                <h4 style={{ margin: '0 0 var(--space-2xs)', fontSize: '0.95rem', fontWeight: 600 }}>
                  {f.title}
                </h4>

                <p style={{ margin: '0 0 var(--space-xs)', fontSize: '0.825rem', color: 'var(--text-secondary)', lineHeight: 1.4 }}>
                  {f.explanation}
                </p>

                {/* Correlazioni Diagnostiche (Tranche 8D-3 & 8E) */}
                {f.correlations && f.correlations.length > 0 && (
                  <div className="care-correlations-container">
                    {f.correlations.map((c) => (
                      <div key={c.correlationId} className="care-correlation-card">
                        <div className="care-correlation-header">
                          <span className="care-correlation-title">{c.title}</span>
                          <span className={`badge ${
                            c.strength === 'DIRECT_MATCH' ? 'badge-danger' :
                            c.strength === 'RELATED_SIGNAL' ? 'badge-warning' : 'badge-neutral'
                          }`} style={{ fontSize: '0.68rem', padding: '1px 6px' }}>
                            {c.strength}
                          </span>
                        </div>
                        <div className="care-correlation-explanation">
                          {c.explanation}
                        </div>
                        <div className="care-correlation-evidence-grid">
                          <div className="care-correlation-evidence-item">
                            <span className="care-correlation-evidence-label">{t('care_ov_corr_hw')}</span>
                            <span className="care-correlation-evidence-val">{c.hardwareEvidence}</span>
                          </div>
                          <div className="care-correlation-evidence-item">
                            <span className="care-correlation-evidence-label">{t('care_ov_corr_ev')}</span>
                            <span className="care-correlation-evidence-val">{c.eventEvidence}</span>
                          </div>
                        </div>

                        {/* Preservazione Segnale Assorbito (Zero Data Loss) */}
                        {c.absorbedFinding && (
                          <div className="care-absorbed-box">
                            <div className="care-absorbed-header">
                              <span>{t('care_ov_corr_absorbed')}</span>
                              {getSeverityBadge(c.absorbedFinding.originalSeverity)}
                            </div>
                            <div className="care-absorbed-title">{c.absorbedFinding.title}</div>
                            <div className="care-absorbed-details">
                              {c.absorbedFinding.explanation}
                            </div>
                            <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)', fontFamily: 'var(--font-mono)' }}>
                              {t('care_ov_evidence_short')} {c.absorbedFinding.evidence}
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
                <span style={{ color: 'var(--text-primary)', fontFamily: 'var(--font-mono)', textAlign: 'right', marginLeft: 'var(--space-xs)' }}>{f.evidence}</span>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* 6. MODALE DI CONFERMA SICUREZZA PER AZIONI MUTANTI (USER_CONFIRMED) */}
      {confirmingRec && (
        <Modal
          isOpen={true}
          onClose={handleCancelConfirmation}
          title={t('care_ov_confirm_title')}
          subtitle={t('care_ov_confirm_sub')}
          maxWidth="500px"
        >
          <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-md)' }}>
            <div style={{ display: 'flex', alignItems: 'flex-start', gap: 'var(--space-sm)', padding: 'var(--space-sm)', backgroundColor: 'rgba(245, 158, 11, 0.08)', borderRadius: 'var(--radius-md)', border: '1px solid rgba(245, 158, 11, 0.25)' }}>
              <ShieldAlert size={20} color="var(--accent-amber)" style={{ flexShrink: 0, marginTop: '2px' }} />
              <div style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', lineHeight: 1.4 }}>
                <strong style={{ color: 'var(--text-primary)' }}>{confirmingRec.title}</strong>
                <p style={{ margin: '4px 0 0' }}>{confirmingRec.reason}</p>
              </div>
            </div>

            <div style={{ fontSize: '0.82rem', color: 'var(--text-secondary)', lineHeight: 1.5, display: 'flex', flexDirection: 'column', gap: '6px' }}>
              <div>
                <strong style={{ color: 'var(--text-primary)' }}>{t('care_ov_evidence_detected')} </strong>
                <span>{confirmingRec.evidence}</span>
              </div>
              <div>
                <strong style={{ color: 'var(--accent-emerald)' }}>{t('care_ov_confirm_benefit')} </strong>
                <span>{confirmingRec.expectedBenefit}</span>
              </div>
              {confirmingRec.actionDescription && (
                <div>
                  <strong style={{ color: 'var(--accent-cyan)' }}>{t('care_ov_confirm_what')} </strong>
                  <span>{confirmingRec.actionDescription}</span>
                </div>
              )}
              {confirmingRec.verificationMethod && (
                <div>
                  <strong style={{ color: 'var(--text-muted)' }}>{t('care_ov_confirm_verify')} </strong>
                  <span style={{ fontStyle: 'italic' }}>{confirmingRec.verificationMethod}</span>
                </div>
              )}
            </div>

            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 'var(--space-sm)', marginTop: 'var(--space-sm)' }}>
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                onClick={handleCancelConfirmation}
                disabled={executingActionId === confirmingRec.id}
              >
                {t('action_cancel')}
              </button>
              <button
                type="button"
                className="btn btn-primary btn-sm"
                onClick={() => handleExecuteAction(confirmingRec)}
                disabled={executingActionId === confirmingRec.id}
                style={{ backgroundColor: 'var(--accent-amber)', color: '#000', fontWeight: 600 }}
              >
                {executingActionId === confirmingRec.id ? t('care_ov_confirm_exec_busy') : t('care_ov_confirm_exec_btn')}
              </button>
            </div>
          </div>
        </Modal>
      )}

      {/* 7. MODALE DI DETTAGLIO RECORD STORICO OTTIMIZZAZIONE */}
      {selectedHistoryRecord && (
        <OptimizationHistoryModal
          record={selectedHistoryRecord}
          onClose={() => setSelectedHistoryRecord(null)}
          onDeleteRecord={(id) => deleteOptimizationExecution(id)}
        />
      )}

      {/* 8. MODALE ISPEZIONE EVENT LOG WINDOWS */}
      <EventLogInspectionModal
        isOpen={isEventLogModalOpen}
        onClose={() => setIsEventLogModalOpen(false)}
        eventLogSnapshot={activeDiagnostics?.eventLog}
        referenceDate={facts.referenceDate}
      />

      {/* 9. MODALE STATO SERVIZI WINDOWS SCM */}
      <WindowsServicesInspectionModal
        isOpen={isServicesModalOpen}
        onClose={() => setIsServicesModalOpen(false)}
        servicesSnapshot={activeDiagnostics?.systemServices}
      />

      {/* 10. MODALE CONFERMA AZZERAMENTO STORICO (UX-06) */}
      <ConfirmModal
        isOpen={isClearHistoryConfirmOpen}
        message={t('care_ov_hist_clear_confirm')}
        variant="danger"
        onCancel={() => setIsClearHistoryConfirmOpen(false)}
        onConfirm={() => {
          setIsClearHistoryConfirmOpen(false);
          clearOptimizationHistory();
        }}
      />
    </div>
  );
};
