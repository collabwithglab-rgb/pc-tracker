import React, { useState, useMemo } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  AlertCircle,
  Sparkles,
  RefreshCw,
  ArrowRight,
  Info,
  ChevronDown,
  ChevronUp,
  ShieldAlert,
  Clock,
  Calendar,
  Wrench,
  Download,
} from 'lucide-react';
import { downloadCareHealthReport } from '../../services/careReportDownloadService';
import { useTranslation, getBcp47, resolveDescriptorWithT } from '../../locales';
import {
  SystemDiagnosticsSnapshot,
  EventLogDiagnosticsSnapshot,
  WindowsServicesSnapshot,
} from '../../types/diagnostics';
import { CareNativeDiagnosticsGrid } from './CareNativeDiagnosticsGrid';
import {
  CareOptimizationHistorySection,
  OptimizationHistoryFilter,
} from './CareOptimizationHistorySection';
import { CareHealthFindingsSection } from './CareHealthFindingsSection';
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
import { getOutcomeLabel } from '../../domain';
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
  onOpenEventLog?: (snapshot?: EventLogDiagnosticsSnapshot, referenceDate?: string) => void;
  onOpenServices?: (snapshot?: WindowsServicesSnapshot) => void;
}

export const CareOverviewTab: React.FC<CareOverviewTabProps> = ({
  facts,
  onRefreshFacts,
  onSwitchTab,
  onOpenWikiArticle: _onOpenWikiArticle,
  onShowNotification,
  onOpenEventLog,
  onOpenServices,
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
  const [historyFilter, setHistoryFilter] = useState<OptimizationHistoryFilter>('ALL');
  const [recViewFilter, setRecViewFilter] = useState<'actionable' | 'resolved'>('actionable');
  const [showAllReminders, setShowAllReminders] = useState(false);
  const [expandedReminderId, setExpandedReminderId] = useState<string | null>(null);
  const [expandedRecId, setExpandedRecId] = useState<string | null>(null);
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

  const healthReport: SystemHealthReport = useMemo(() => {
    return evaluateSystemHealth(facts, currentLocale);
  }, [facts, currentLocale]);

  const optReport: OptimizationReport = useMemo(() => {
    return generateOptimizationRecommendations(
      facts,
      healthReport,
      optimizationHistory,
      undefined,
      currentLocale
    );
  }, [facts, healthReport, optimizationHistory, currentLocale]);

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

  // Map recommendation-linked reminders so they merge cleanly into Recommendations (zero duplicate lists!)
  const actionableRecIdSet = useMemo(
    () => new Set((optReport.recommendations || []).map((r) => r.id)),
    [optReport.recommendations]
  );

  const reminderByRecId = useMemo(() => {
    const map = new Map<string, MaintenanceReminder>();
    for (const rem of maintenanceReminders) {
      if (rem.recommendationId && actionableRecIdSet.has(rem.recommendationId)) {
        map.set(rem.recommendationId, rem);
      }
    }
    return map;
  }, [maintenanceReminders, actionableRecIdSet]);

  const standaloneReminders = useMemo(() => {
    return maintenanceReminders.filter(
      (rem) => !rem.recommendationId || !actionableRecIdSet.has(rem.recommendationId)
    );
  }, [maintenanceReminders, actionableRecIdSet]);

  // Visualizzazione sobria con tetto a massimo 3 elementi preservando l'ordine del motore
  const displayedReminders = useMemo(() => {
    return showAllReminders ? standaloneReminders : standaloneReminders.slice(0, 3);
  }, [showAllReminders, standaloneReminders]);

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
        locale: currentLocale,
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
          recordOptimizationExecution,
          currentLocale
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
        return <span className="care-avail-badge" style={{ backgroundColor: 'rgba(100, 116, 139, 0.15)', color: 'var(--text-secondary)', border: '1px solid rgba(100, 116, 139, 0.3)' }}>{t('care_ov_avail_read_only')}</span>;
      case 'ONE_CLICK':
      case 'AUTOMATED_SAFE':
        return <span className="care-avail-badge avail-auto">{t('care_ov_avail_one_click')}</span>;
      case 'USER_CONFIRMED':
        return <span className="care-avail-badge" style={{ backgroundColor: 'rgba(245, 158, 11, 0.15)', color: 'var(--accent-amber)', border: '1px solid rgba(245, 158, 11, 0.3)' }}>{t('care_ov_avail_user_confirmed')}</span>;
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

  const getOptimizationCategoryLabel = (category: OptimizationRecommendation['category']): string => {
    switch (category) {
      case 'storage': return t('care_area_storage');
      case 'maintenance': return t('care_area_maintenance');
      case 'system': return t('care_area_system');
      case 'performance': return t('care_area_performance');
      case 'security': return t('care_area_security');
      case 'thermal': return t('care_area_thermal');
      default: return category;
    }
  };

  const getRollbackLabel = (rollback: OptimizationRecommendation['rollbackAvailability']): string => {
    switch (rollback) {
      case 'AUTOMATIC': return t('care_ov_rollback_automatic');
      case 'MANUAL_RESTORE': return t('care_ov_rollback_manual_restore');
      case 'NOT_APPLICABLE': return t('care_ov_rollback_not_applicable');
      default: return rollback;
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
    <div className="care-overview-container care-overview-streamlined">
      {/* 1. HERO BANNER INTEGRATO: HEALTH SCORE + MATRICE 2x2 SEVERITÀ (Zero 45% spazio vuoto!) */}
      <div className="card care-hero-card care-hero-integrated">
        <div className="care-hero-main">
          <div className={`care-score-ring ${getScoreColorClass(healthReport.healthScore)}`}>
            <span className="care-score-number">{healthReport.healthScore}</span>
            <span className="care-score-max">/100</span>
          </div>

          <div className="care-hero-text">
            <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-sm)', flexWrap: 'wrap', marginBottom: '4px' }}>
              <h2 style={{ margin: 0, fontSize: '1.3rem', fontWeight: 700 }}>
                {healthReport.healthScore >= 90 ? t('care_ov_hero_optimal') :
                 healthReport.healthScore >= 75 ? t('care_ov_hero_good') :
                 healthReport.healthScore >= 50 ? t('care_ov_hero_advised') : t('care_ov_hero_attention')}
              </h2>
              {healthReport.overallStatus === 'healthy' && <span className="badge badge-emerald">{t('care_ov_status_healthy')}</span>}
              {healthReport.overallStatus === 'attention' && <span className="badge badge-cyan">{t('care_ov_status_attention')}</span>}
              {healthReport.overallStatus === 'warning' && <span className="badge badge-amber">{t('care_ov_status_warning')}</span>}
              {healthReport.overallStatus === 'critical' && <span className="badge badge-ruby">{t('care_ov_sev_critical')}</span>}
            </div>

            <p style={{ margin: 0, color: 'var(--text-secondary)', fontSize: '0.86rem', maxWidth: '540px', lineHeight: 1.48 }}>
              {t('care_ov_hero_desc')}
            </p>

            {/* SEPARATED DIAGNOSTIC COVERAGE INDICATOR */}
            {healthReport.diagnosticCoverage && (
              <div style={{ marginTop: '8px', display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                <span style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>{t('care_ov_cov_label')}</span>
                <span
                  className={`badge ${
                    healthReport.diagnosticCoverage.level === 'full'
                      ? 'badge-emerald'
                      : healthReport.diagnosticCoverage.level === 'partial'
                      ? 'badge-cyan'
                      : 'badge-amber'
                  }`}
                  style={{ fontSize: '0.7rem' }}
                  title={t('care_ov_cov_disclaimer')}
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
            )}

            <div className="care-hero-actions">
              <button
                type="button"
                className="calm-pill-btn micro-press"
                onClick={() => handleExportReport('markdown')}
                title={t('care_export_report_desc')}
              >
                <Download size={13} color="var(--accent-primary)" />
                <span>{t('care_export_report_btn')}</span>
              </button>
              <button
                type="button"
                className="calm-pill-btn micro-press"
                onClick={() => handleExportReport('json')}
                title={t('care_ov_export_json_tip')}
              >
                <span>JSON</span>
              </button>
              <button
                type="button"
                className="calm-pill-btn micro-press"
                onClick={onRefreshFacts}
              >
                <RefreshCw size={13} />
                <span>{t('care_ov_rescan_btn')}</span>
              </button>
            </div>
          </div>
        </div>

        {/* Matrice 2x2 Severità Integrata a Destra */}
        <div className="care-hero-severity-grid">
          <div className={`care-sev-tile ${healthReport.summary.criticalCount > 0 ? 'is-ruby' : ''}`}>
            <span className="care-sev-label">
              <AlertCircle size={13} color="var(--accent-ruby)" />
              <span>{t('care_ov_pill_critical')}</span>
            </span>
            <span className="care-sev-count font-mono" style={healthReport.summary.criticalCount > 0 ? { color: 'var(--accent-ruby)' } : undefined}>
              {healthReport.summary.criticalCount}
            </span>
          </div>

          <div className={`care-sev-tile ${healthReport.summary.warningCount > 0 ? 'is-amber' : ''}`}>
            <span className="care-sev-label">
              <AlertTriangle size={13} color="var(--accent-amber)" />
              <span>{t('care_ov_pill_warning')}</span>
            </span>
            <span className="care-sev-count font-mono" style={healthReport.summary.warningCount > 0 ? { color: 'var(--accent-amber)' } : undefined}>
              {healthReport.summary.warningCount}
            </span>
          </div>

          <div className="care-sev-tile">
            <span className="care-sev-label">
              <Info size={13} color="var(--accent-primary)" />
              <span>{t('care_ov_pill_attention')}</span>
            </span>
            <span className="care-sev-count font-mono" style={{ color: 'var(--accent-primary)' }}>
              {healthReport.summary.attentionCount}
            </span>
          </div>

          <div className={`care-sev-tile ${healthReport.summary.goodCount > 0 ? 'is-emerald' : ''}`}>
            <span className="care-sev-label">
              <CheckCircle2 size={13} color="var(--accent-emerald)" />
              <span>{t('care_ov_pill_good')}</span>
            </span>
            <span className="care-sev-count font-mono" style={{ color: 'var(--accent-emerald)' }}>
              {healthReport.summary.goodCount}
            </span>
          </div>
        </div>
      </div>

      {/* DROPDOWN DETTAGLIO COPERTURA CANALI DIAGNOSTICI */}
      {showCoverageDetails && healthReport.diagnosticCoverage && (
        <div className="calm-card" style={{ padding: 'var(--space-md)' }}>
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
                  background: 'var(--surface-recessed)',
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
                    {resolveDescriptorWithT(c.descriptors?.label, c.label, t)}
                  </span>
                  {c.details && (
                    <span style={{ fontSize: '0.7rem', color: 'var(--text-muted)', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                      {resolveDescriptorWithT(c.descriptors?.details, c.details, t)}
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

      {/* 2.3 DIAGNOSTICA NATIVA DI SISTEMA (5 CANALI) */}
      <CareNativeDiagnosticsGrid
        activeDiagnostics={activeDiagnostics ?? undefined}
        showDemoDiagnostics={showDemoDiagnostics}
        onShowDemoDiagnosticsChange={setShowDemoDiagnostics}
        onInspectEventLog={() => onOpenEventLog?.(activeDiagnostics?.eventLog, facts.referenceDate)}
        onInspectServices={() => onOpenServices?.(activeDiagnostics?.systemServices)}
      />

      {/* 2.5 PROMEMORIA DEDICATI (Solo promemoria fisici/verifica non già presenti nelle Ottimizzazioni Consigliate) */}
      {standaloneReminders.length > 0 && (
        <div className="care-reminders-container" style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 'var(--space-sm)' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-xs)' }}>
              <Calendar size={17} color="var(--accent-primary)" />
              <h3 style={{ margin: 0, fontSize: '1rem', fontWeight: 600 }}>
                {t('care_ov_rem_title')} ({standaloneReminders.length})
              </h3>
            </div>
            <span style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>
              {t('care_ov_rem_scheduler_on')}
            </span>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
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
                  className="care-opt-compact-card"
                >
                  <div className="care-opt-compact-top">
                    <div className="care-opt-compact-main">
                      <div className="care-opt-title-row">
                        <span className="care-rem-icon-box">{getReminderIcon(reminder.type)}</span>
                        <h4 style={{ margin: 0, fontSize: '0.92rem', fontWeight: 600, color: 'var(--text-primary)' }}>
                          {reminder.title}
                        </h4>
                        {getReminderUrgencyBadge(reminder.urgency)}
                        <span style={{ fontSize: '0.76rem', color: 'var(--text-muted)' }}>
                          · {getReminderTemporalText(reminder)}
                        </span>
                      </div>
                      <p style={{ margin: '3px 0 0', fontSize: '0.82rem', color: 'var(--text-secondary)', lineHeight: 1.4 }}>
                        {reminder.explanation || reminder.description}
                      </p>
                    </div>

                    <div className="care-opt-compact-actions">
                      <button
                        type="button"
                        className="rig-mini-action-btn rig-mini-action-text micro-press"
                        onClick={() => setExpandedReminderId((prev) => (prev === reminder.id ? null : reminder.id))}
                        aria-expanded={isExpanded}
                      >
                        <span>{isExpanded ? t('care_ov_details_hide') : t('care_ov_details_show')}</span>
                        {isExpanded ? <ChevronUp size={12} /> : <ChevronDown size={12} />}
                      </button>

                      <button
                        type="button"
                        className="rig-mini-action-btn rig-mini-action-text micro-press"
                        onClick={() => handleSnooze(reminder, 7)}
                        title={t('care_ov_snooze_tip')}
                      >
                        {t('care_ov_snooze_btn')}
                      </button>

                      {actionLabel && (
                        <button
                          type="button"
                          className="calm-pill-btn-primary micro-press"
                          onClick={() => handleReminderAction(reminder)}
                          disabled={isActionExecuting}
                          style={{ padding: '5px 12px', fontSize: '12px' }}
                        >
                          {isActionExecuting ? t('care_ov_running_short') : actionLabel}
                        </button>
                      )}
                    </div>
                  </div>

                  {isExpanded && (
                    <div className="care-opt-details-drawer">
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
                          <span className="font-mono">{formatDate(reminder.dueDate, settings.dateFormat)}</span>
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
                    </div>
                  )}
                </div>
              );
            })}

            {standaloneReminders.length > 3 && (
              <button
                type="button"
                className="btn btn-ghost btn-xs"
                onClick={() => setShowAllReminders(!showAllReminders)}
                style={{ alignSelf: 'flex-start', color: 'var(--accent-primary)', fontSize: '0.78rem', padding: '4px 8px' }}
              >
                <span>{showAllReminders ? t('care_ov_show_less') : t('care_ov_show_all', { count: standaloneReminders.length })}</span>
                {showAllReminders ? <ChevronUp size={12} /> : <ChevronDown size={12} />}
              </button>
            )}
          </div>
        </div>
      )}

      {/* 3. OTTIMIZZAZIONI CONSIGLIATE & PROMEMORIA UNIFICATI (Compatte con dettagli espandibili on-demand) */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 'var(--space-sm)' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-xs)' }}>
            <Sparkles size={17} color="var(--accent-primary)" />
            <h3 style={{ margin: 0, fontSize: '1.05rem', fontWeight: 600 }}>
              {t('care_ov_opt_title', { count: optReport.totalCount })}
            </h3>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap' }}>
            {optReport.resolvedOrCooldownRecommendations && optReport.resolvedOrCooldownRecommendations.length > 0 && (
              <div className="mode-segmented-control">
                <button
                  type="button"
                  className={`mode-segment-btn ${recViewFilter === 'actionable' ? 'active' : ''}`}
                  onClick={() => setRecViewFilter('actionable')}
                >
                  {t('care_ov_opt_tab_actionable', { count: optReport.totalCount })}
                </button>
                <button
                  type="button"
                  className={`mode-segment-btn ${recViewFilter === 'resolved' ? 'active' : ''}`}
                  onClick={() => setRecViewFilter('resolved')}
                >
                  {t('care_ov_opt_tab_resolved', { count: optReport.resolvedOrCooldownRecommendations.length })}
                </button>
              </div>
            )}
            <span style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>
              {t('care_ov_opt_memory')}
            </span>
          </div>
        </div>

        {displayedRecommendations.length === 0 ? (
          <div className="calm-card" style={{ padding: '28px 20px', textAlign: 'center', color: 'var(--text-secondary)' }}>
            <CheckCircle2 size={28} color="var(--accent-emerald)" style={{ margin: '0 auto 8px' }} />
            <div style={{ fontWeight: 600, color: 'var(--text-primary)' }}>
              {recViewFilter === 'actionable'
                ? t('care_ov_opt_empty_actionable')
                : t('care_ov_opt_empty_cooldown')}
            </div>
            <div style={{ fontSize: '0.84rem', marginTop: '6px', maxWidth: '520px', margin: '6px auto 0' }}>
              {recViewFilter === 'actionable' ? (
                <>
                  {t('care_ov_opt_empty_ok_desc')}
                  {optReport.resolvedOrCooldownRecommendations && optReport.resolvedOrCooldownRecommendations.length > 0 && (
                    <div style={{ marginTop: '8px' }}>
                      <span style={{ color: 'var(--text-muted)', fontSize: '0.8rem' }}>
                        {t('care_ov_opt_empty_cd_note', { count: optReport.resolvedOrCooldownRecommendations.length })}{' '}
                      </span>
                      <button
                        type="button"
                        className="btn btn-ghost btn-xs"
                        onClick={() => setRecViewFilter('resolved')}
                        style={{ fontSize: '0.75rem', textDecoration: 'underline', color: 'var(--accent-primary)', padding: 0 }}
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
          <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
            {displayedRecommendations.map((rec) => {
              const linkedReminder = reminderByRecId.get(rec.id);
              const isRecExpanded = expandedRecId === rec.id;

              return (
                <div key={rec.id} className="care-opt-compact-card">
                  <div className="care-opt-compact-top">
                    <div className="care-opt-compact-main">
                      <div className="care-opt-title-row">
                        <span className="care-category-tag">{getOptimizationCategoryLabel(rec.category)}</span>
                        <h4 style={{ margin: 0, fontSize: '0.94rem', fontWeight: 600, color: 'var(--text-primary)' }}>
                          {resolveDescriptorWithT(rec.descriptors?.title, rec.title, t)}
                        </h4>
                        {getRiskBadge(rec.risk)}
                        {getEligibilityBadge(rec)}
                        {getActionAvailabilityBadge(rec.actionAvailability)}
                      </div>
                      <p style={{ margin: '4px 0 0', fontSize: '0.83rem', color: 'var(--text-secondary)', lineHeight: 1.42 }}>
                        {resolveDescriptorWithT(rec.descriptors?.reason, rec.reason, t)}
                      </p>
                    </div>

                    <div className="care-opt-compact-actions">
                      <button
                        type="button"
                        className="rig-mini-action-btn rig-mini-action-text micro-press"
                        onClick={() => setExpandedRecId((prev) => (prev === rec.id ? null : rec.id))}
                        aria-expanded={isRecExpanded}
                      >
                        <span>{isRecExpanded ? t('care_ov_details_hide') : t('care_ov_details_show')}</span>
                        {isRecExpanded ? <ChevronUp size={12} /> : <ChevronDown size={12} />}
                      </button>

                      {linkedReminder && (
                        <button
                          type="button"
                          className="rig-mini-action-btn rig-mini-action-text micro-press"
                          onClick={() => handleSnooze(linkedReminder, 7)}
                          title={t('care_ov_snooze_tip')}
                        >
                          {t('care_ov_snooze_btn')}
                        </button>
                      )}

                      {rec.actionId && (
                        <button
                          type="button"
                          className={
                            rec.eligibility === 'COOLDOWN'
                              ? 'calm-pill-btn micro-press'
                              : 'calm-pill-btn-primary micro-press'
                          }
                          onClick={() => handleActionClick(rec)}
                          disabled={executingActionId === rec.id || rec.eligibility === 'COOLDOWN'}
                          style={{ padding: '6px 13px', fontSize: '12px' }}
                        >
                          {executingActionId === rec.id ? (
                            <>
                              <RefreshCw size={12} className="spin" />
                              <span>{t('care_ov_btn_running')}</span>
                            </>
                          ) : (
                            <>
                              <ArrowRight size={12} />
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

                  {/* Drawer Tecnico On-Demand (Collassato di default per ridurre lo scroll del 50%) */}
                  {isRecExpanded && (
                    <div className="care-opt-details-drawer">
                      <div className="care-opt-kv-row">
                        <span className="care-opt-kv-key">{t('care_ov_fact_label')}</span>
                        <span className="font-mono" style={{ color: 'var(--text-primary)' }}>
                          {resolveDescriptorWithT(rec.descriptors?.evidence, rec.evidence, t)}
                        </span>
                      </div>
                      <div className="care-opt-kv-row">
                        <span className="care-opt-kv-key" style={{ color: 'var(--accent-emerald)' }}>{t('care_ov_benefit_label')}</span>
                        <span>{resolveDescriptorWithT(rec.descriptors?.expectedBenefit, rec.expectedBenefit, t)}</span>
                      </div>
                      {rec.historyExplanation && (
                        <div className="care-opt-kv-row">
                          <span className="care-opt-kv-key">{t('care_ov_history_mem_label')}</span>
                          <span>{rec.historyExplanation}</span>
                        </div>
                      )}
                      {rec.lastExecution && (
                        <div className="care-opt-kv-row">
                          <span className="care-opt-kv-key">{t('care_ov_last_action_label')}</span>
                          <span className="font-mono" style={{ fontSize: '0.76rem' }}>
                            {new Date(rec.lastExecution.timestampCompleted || rec.lastExecution.timestampStarted).toLocaleDateString(bcp47, { day: '2-digit', month: '2-digit', year: 'numeric' })}{' '}
                            ({getOutcomeLabel(rec.lastExecution.outcome, currentLocale)})
                          </span>
                        </div>
                      )}
                      {rec.actionDescription && (
                        <div className="care-opt-kv-row">
                          <span className="care-opt-kv-key" style={{ color: 'var(--accent-primary)' }}>{t('care_ov_action_label')}</span>
                          <span>{resolveDescriptorWithT(rec.descriptors?.actionDescription, rec.actionDescription, t)}</span>
                        </div>
                      )}
                      {rec.verificationMethod && (
                        <div className="care-opt-kv-row">
                          <span className="care-opt-kv-key">{t('care_ov_verify_label')}</span>
                          <span style={{ fontStyle: 'italic', color: 'var(--text-muted)' }}>
                            {resolveDescriptorWithT(rec.descriptors?.verificationMethod, rec.verificationMethod, t)}
                          </span>
                        </div>
                      )}
                      <div className="care-opt-kv-row">
                        <span className="care-opt-kv-key">{t('care_ov_rollback_label')}</span>
                        <strong style={{ color: 'var(--text-secondary)' }}>{getRollbackLabel(rec.rollbackAvailability)}</strong>
                      </div>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>


      {/* 4. STORICO DELLE OTTIMIZZAZIONI ESEGUITE */}
      <CareOptimizationHistorySection
        totalHistoryCount={optimizationHistory.length}
        filteredHistory={filteredHistory}
        historyFilter={historyFilter}
        historyCounts={historyCounts}
        bcp47={bcp47}
        onFilterChange={setHistoryFilter}
        onRequestClearHistory={() => setIsClearHistoryConfirmOpen(true)}
        onSelectRecord={setSelectedHistoryRecord}
      />

      {/* 5. AUDIT & FINDINGS DETTAGLIATI */}
      <CareHealthFindingsSection
        findings={healthReport.findings}
        renderSeverityBadge={getSeverityBadge}
      />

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
                <strong style={{ color: 'var(--text-primary)' }}>
                  {resolveDescriptorWithT(confirmingRec.descriptors?.title, confirmingRec.title, t)}
                </strong>
                <p style={{ margin: '4px 0 0' }}>
                  {resolveDescriptorWithT(confirmingRec.descriptors?.reason, confirmingRec.reason, t)}
                </p>
              </div>
            </div>

            <div style={{ fontSize: '0.82rem', color: 'var(--text-secondary)', lineHeight: 1.5, display: 'flex', flexDirection: 'column', gap: '6px' }}>
              <div>
                <strong style={{ color: 'var(--text-primary)' }}>{t('care_ov_evidence_detected')} </strong>
                <span>{resolveDescriptorWithT(confirmingRec.descriptors?.evidence, confirmingRec.evidence, t)}</span>
              </div>
              <div>
                <strong style={{ color: 'var(--accent-emerald)' }}>{t('care_ov_confirm_benefit')} </strong>
                <span>{resolveDescriptorWithT(confirmingRec.descriptors?.expectedBenefit, confirmingRec.expectedBenefit, t)}</span>
              </div>
              {confirmingRec.actionDescription && (
                <div>
                  <strong style={{ color: 'var(--accent-cyan)' }}>{t('care_ov_confirm_what')} </strong>
                  <span>{resolveDescriptorWithT(confirmingRec.descriptors?.actionDescription, confirmingRec.actionDescription, t)}</span>
                </div>
              )}
              {confirmingRec.verificationMethod && (
                <div>
                  <strong style={{ color: 'var(--text-muted)' }}>{t('care_ov_confirm_verify')} </strong>
                  <span style={{ fontStyle: 'italic' }}>
                    {resolveDescriptorWithT(confirmingRec.descriptors?.verificationMethod, confirmingRec.verificationMethod, t)}
                  </span>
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

      {/* 8. MODALE CONFERMA AZZERAMENTO STORICO (UX-06) */}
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
