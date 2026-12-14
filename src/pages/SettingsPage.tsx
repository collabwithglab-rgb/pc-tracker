import React, { useState, useEffect, useRef } from 'react';
import { usePCStore } from '../store';
import {
  Sliders,
  Palette,
  Download,
  Database,
  Trash2,
  RotateCcw,
  AlertCircle,
  Info,
} from 'lucide-react';
import {
  useTranslation,
  SupportedLocale,
  SupportedCurrency,
  translate,
  LOCALE_REGISTRY,
  CURRENCY_REGISTRY,
} from '../locales';
import { Modal } from '../components/common/Modal';
import { CreatorSocialBadge } from '../components/common/CreatorSocialBadge';
import { ImportBackupModal } from '../components/backup';
import {
  SettingsOverviewView,
  SettingsDetailedPreferencesTab,
  SettingsDetailedAppearanceTab,
  SettingsDetailedBackupTab,
  SettingsDetailedDataTab,
} from '../components/settings';
import {
  exportDatabaseToJSON,
  validateImportJSON,
  executeImport,
  resetDatabase,
  getLastExportedAt,
  exportComponentsToCSV,
  exportEventsToCSV,
} from '../storage';
import {
  saveBackupFileWithDialog,
  pickAndReadBackupFileWithDialog,
  isDesktopApp,
  checkForAppUpdates,
  downloadAndInstallUpdate,
  AppUpdateInfo,
  APP_VERSION,
} from '../services';
import {
  UIModePreference,
  ImportPreview,
  SettingsTab,
  VALID_SETTINGS_TABS,
  SchedulerNotificationMode,
  SchedulerLeadTimeDays,
  DEFAULT_SCHEDULER_SETTINGS,
} from '../types';

import type { AiAssistantTab } from '../components/ai';

export type { SettingsTab };

interface SettingsPageProps {
  onOpenQuickSetup?: () => void;
  onOpenAiAssistant?: (tab?: AiAssistantTab) => void;
  hasUpdateAvailable?: boolean;
  onOpenWhatsNew?: () => void;
  updateInfo?: AppUpdateInfo | null;
  onUpdateInfoChange?: (info: AppUpdateInfo) => void;
  onOpenWikiArticle?: (articleId: string) => void;
  requestedTab?: SettingsTab;
  onTabChange?: (tab: SettingsTab) => void;
}

export const SettingsPage: React.FC<SettingsPageProps> = ({
  onOpenQuickSetup,
  onOpenAiAssistant,
  hasUpdateAvailable = false,
  onOpenWhatsNew,
  updateInfo,
  onUpdateInfoChange,
  onOpenWikiArticle,
  requestedTab,
  onTabChange,
}) => {
  const {
    settings,
    updateSettings,
    resetSettingsToDefault,
    reloadFromDB,
    getInstalledComponents,
    components,
    events,
    upgrades,
    checkpoints,
    showNotification,
    schedulerSettings,
    updateSchedulerSettings,
  } = usePCStore();
  const {
    currentLocale,
    setLocale,
    t,
    setCurrency,
    currentCurrencySymbol,
  } = useTranslation();

  const handleSelectLanguage = async (code: SupportedLocale) => {
    try {
      await setLocale(code);
      // Conferma mostrata direttamente nella lingua appena scelta
      const { nativeName, flag } = LOCALE_REGISTRY[code];
      showNotification('success', translate(code, 'settings_language_changed_toast', { language: nativeName, flag }));
    } catch (err) {
      showNotification('error', t('settings_language_change_error', { error: (err as Error).message }));
    }
  };

  const handleSelectCurrency = async (code: SupportedCurrency) => {
    try {
      await setCurrency(code);
      const def = CURRENCY_REGISTRY[code];
      showNotification(
        'success',
        t('settings_currency_changed_toast', { currency: def.nativeName, symbol: def.symbol })
      );
    } catch (err) {
      showNotification('error', (err as Error).message);
    }
  };

  const [activeTab, setActiveTab] = useState<SettingsTab>(
    requestedTab && VALID_SETTINGS_TABS.includes(requestedTab) ? requestedTab : 'preferences'
  );
  const [settingsSearch, setSettingsSearch] = useState('');
  const isOverview = settings.uiMode !== 'detailed';

  const handleSelectUIMode = async (nextMode: UIModePreference) => {
    if (nextMode === (settings.uiMode || 'overview')) return;
    await updateSettings({ uiMode: nextMode });
    showNotification(
      'success',
      nextMode === 'overview' ? t('ui_mode_switched_overview') : t('ui_mode_switched_detailed')
    );
  };

  useEffect(() => {
    if (requestedTab && VALID_SETTINGS_TABS.includes(requestedTab)) {
      setActiveTab(requestedTab);
    }
  }, [requestedTab]);

  const handleTabChange = (tab: SettingsTab) => {
    setActiveTab(tab);
    onTabChange?.(tab);
  };

  // Form State per "Setup & Identità"
  const [formRigName, setFormRigName] = useState(settings.rigName || '');
  const [formRigDescription, setFormRigDescription] = useState(settings.rigDescription || '');
  const [formBuildYear, setFormBuildYear] = useState<string>(
    settings.buildYear ? String(settings.buildYear) : ''
  );

  const handleToggleScheduler = async () => {
    const nextState = !schedulerSettings.enabled;
    await updateSchedulerSettings({ enabled: nextState });
    showNotification('success', t(nextState ? 'settings_scheduler_enabled' : 'settings_scheduler_disabled'));
  };

  const handleUpdateSchedulerMode = async (mode: SchedulerNotificationMode) => {
    await updateSchedulerSettings({ notificationMode: mode });
    showNotification('success', t('settings_scheduler_mode_updated'));
  };

  const handleUpdateLeadTime = async (days: SchedulerLeadTimeDays) => {
    await updateSchedulerSettings({ leadTimeDays: days });
    showNotification('success', t('settings_scheduler_lead_updated'));
  };

  const handleResetSchedulerDefaults = async () => {
    await updateSchedulerSettings(DEFAULT_SCHEDULER_SETTINGS);
    showNotification('success', t('settings_scheduler_reset'));
  };

  // Sincronizza stato locale se settings cambiano dall'esterno
  useEffect(() => {
    setFormRigName(settings.rigName || '');
    setFormRigDescription(settings.rigDescription || '');
    setFormBuildYear(settings.buildYear ? String(settings.buildYear) : '');
  }, [settings]);

  // Modali di conferma per operazioni su dati
  const [isResetConfirmOpen, setIsResetConfirmOpen] = useState(false);
  const [isResetSettingsConfirmOpen, setIsResetSettingsConfirmOpen] = useState(false);

  // Stato per Backup & Export
  const [lastExportedAtState, setLastExportedAtState] = useState<string | null>(null);
  const [isImportPreviewOpen, setIsImportPreviewOpen] = useState(false);
  const [importPreviewData, setImportPreviewData] = useState<ImportPreview | null>(null);
  const [importFileName, setImportFileName] = useState<string>('');
  const [isImporting, setIsImporting] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Stato per Auto-Updater
  const [updateState, setUpdateState] = useState<{
    checking: boolean;
    info: AppUpdateInfo | null;
    downloading: boolean;
    percent: number;
    error?: string;
  }>({
    checking: false,
    info: updateInfo || null,
    downloading: false,
    percent: 0,
    error: updateInfo?.error,
  });

  // Sincronizza lo stato dell'aggiornamento se passato o mutato dal genitore (AppShell)
  useEffect(() => {
    if (updateInfo) {
      setUpdateState((prev) => ({
        ...prev,
        info: updateInfo,
        error: updateInfo.error,
      }));
    }
  }, [updateInfo]);

  // Caricamento persistito di lastExportedAt da IndexedDB
  useEffect(() => {
    let mounted = true;
    getLastExportedAt().then((val) => {
      if (mounted) {
        setLastExportedAtState(val);
      }
    });
    return () => {
      mounted = false;
    };
  }, []);

  const installed = getInstalledComponents();
  const currentYear = new Date().getFullYear();

  // Calcolo età rig se buildYear è valido
  const parsedYear = formBuildYear ? parseInt(formBuildYear, 10) : NaN;
  const validYear = Boolean(
    !isNaN(parsedYear) && parsedYear >= 1990 && parsedYear <= currentYear
  );
  const rigAgeYears = validYear ? currentYear - parsedYear : null;

  // Handler salvataggio identità PC
  const handleSaveIdentity = async (e: React.FormEvent) => {
    e.preventDefault();

    const buildYearValue =
      formBuildYear.trim() === ''
        ? undefined
        : parseInt(formBuildYear.trim(), 10);

    if (buildYearValue !== undefined) {
      if (isNaN(buildYearValue) || buildYearValue < 1990 || buildYearValue > currentYear) {
        showNotification('error', t('settings_notify_build_year_invalid', { year: currentYear }));
        return;
      }
    }

    await updateSettings({
      rigName: formRigName.trim() || undefined,
      rigDescription: formRigDescription.trim() || undefined,
      buildYear: buildYearValue,
    });

    showNotification('success', t('settings_notify_identity_saved'));
  };

  // Handler esportazione backup JSON deterministico
  const handleExport = async () => {
    try {
      const json = await exportDatabaseToJSON();
      const today = new Date().toISOString().split('T')[0];
      const filename = `pc-tracker-backup-${today}.json`;
      const saveRes = await saveBackupFileWithDialog(filename, json);
      if (saveRes.canceled) return;
      const updatedLastExport = await getLastExportedAt();
      setLastExportedAtState(updatedLastExport);
      showNotification('success', t('settings_notify_backup_exported'));
    } catch (err) {
      showNotification('error', t('settings_notify_backup_export_error', { error: (err as Error).message }));
    }
  };

  // Elabora testo JSON di backup per validazione e apertura preview
  const processImportText = (text: string, fileName: string) => {
    try {
      const result = validateImportJSON(text, currentLocale);

      if (!result.isValid) {
        showNotification('error', t('settings_notify_backup_invalid', { fileName, error: result.error || '' }));
        return;
      }

      setImportFileName(fileName);
      setImportPreviewData(result);
      setIsImportPreviewOpen(true);
    } catch (err) {
      showNotification('error', t('settings_notify_backup_read_error', { error: (err as Error).message }));
    }
  };

  // Handler click su "Importa Backup JSON" (nativo su desktop, file input su web)
  const handleImportClick = async () => {
    if (isDesktopApp()) {
      const result = await pickAndReadBackupFileWithDialog();
      if (result.canceled) return;
      if (result.success && result.content) {
        processImportText(result.content, result.fileName || 'backup.json');
        return;
      }
      if (result.error) {
        showNotification('error', result.error);
        return;
      }
    }
    // Fallback web: trigger dell'input file nascosto
    fileInputRef.current?.click();
  };

  // Handler selezione file JSON fallback da input HTML
  const handleFileSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    try {
      const text = await file.text();
      processImportText(text, file.name);
    } finally {
      if (fileInputRef.current) {
        fileInputRef.current.value = '';
      }
    }
  };

  // Handler conferma ed esecuzione atomica importazione
  const handleConfirmImport = async () => {
    if (!importPreviewData) return;

    setIsImporting(true);
    try {
      await executeImport(importPreviewData.parsedData);
      await reloadFromDB();
      const countC = importPreviewData.counts.components;
      const countE = importPreviewData.counts.events;
      const countU = importPreviewData.counts.upgrades;
      setIsImportPreviewOpen(false);
      setImportPreviewData(null);
      const updatedLastExport = await getLastExportedAt();
      setLastExportedAtState(updatedLastExport);
      showNotification(
        'success',
        t('settings_notify_backup_restored', {
          components: countC,
          events: countE,
          upgrades: countU,
        })
      );
    } catch (err) {
      setIsImportPreviewOpen(false);
      showNotification('error', t('settings_notify_backup_restore_error', { error: (err as Error).message }));
    } finally {
      setIsImporting(false);
    }
  };

  // Handler esportazione CSV Componenti
  const handleExportComponentsCSV = async () => {
    try {
      const csv = exportComponentsToCSV(components, events, currentLocale);
      const today = new Date().toISOString().split('T')[0];
      const filename = `pc-tracker-components-${today}.csv`;
      await saveBackupFileWithDialog(filename, csv);
      showNotification('success', t('settings_notify_csv_components_exported', { count: components.length }));
    } catch (err) {
      showNotification('error', t('settings_notify_csv_components_error', { error: (err as Error).message }));
    }
  };

  // Handler esportazione CSV Eventi
  const handleExportEventsCSV = async () => {
    try {
      const csv = exportEventsToCSV(events, components, currentCurrencySymbol, currentLocale);
      const today = new Date().toISOString().split('T')[0];
      const filename = `pc-tracker-events-${today}.csv`;
      await saveBackupFileWithDialog(filename, csv);
      showNotification('success', t('settings_notify_csv_events_exported', { count: events.length }));
    } catch (err) {
      showNotification('error', t('settings_notify_csv_events_error', { error: (err as Error).message }));
    }
  };

  // Handlers Auto-Updater
  const handleCheckForUpdates = async () => {
    setUpdateState((prev) => ({ ...prev, checking: true, error: undefined }));
    try {
      const info = await checkForAppUpdates();
      setUpdateState({ checking: false, info, downloading: false, percent: 0, error: info.error });
      onUpdateInfoChange?.(info);

      if (info.error) {
        showNotification('error', t('settings_updater_check_error_toast', { error: info.error }));
      } else if (info.available && info.newVersion) {
        showNotification(
          'success',
          t('settings_updater_check_found_toast', { version: String(info.newVersion) })
        );
      } else if (info.environment === 'web') {
        showNotification('success', t('settings_updater_web_hint'));
      } else if (info.checked) {
        showNotification('success', t('settings_updater_check_uptodate_toast'));
      }
    } catch (err) {
      const errorMsg = (err as Error).message || t('appshell_update_download_error');
      setUpdateState({ checking: false, info: null, downloading: false, percent: 0, error: errorMsg });
      showNotification('error', t('settings_updater_check_error_toast', { error: errorMsg }));
    }
  };

  const handleInstallUpdate = async () => {
    setUpdateState((prev) => ({ ...prev, downloading: true, percent: 0, error: undefined }));
    try {
      const res = await downloadAndInstallUpdate((_down, _tot, percent) => {
        setUpdateState((prev) => ({ ...prev, percent }));
      });
      if (!res.success) {
        setUpdateState((prev) => ({ ...prev, downloading: false, error: res.error }));
        showNotification('error', t('appshell_update_error', { error: String(res.error || '') }));
      }
    } catch (err) {
      const errorMsg = (err as Error).message || t('appshell_update_download_error');
      setUpdateState((prev) => ({ ...prev, downloading: false, error: errorMsg }));
      showNotification('error', t('appshell_update_error', { error: errorMsg }));
    }
  };

  // Handler azzeramento completo database
  const handleExecuteReset = async () => {
    setIsResetConfirmOpen(false);
    await resetDatabase();
    await reloadFromDB();
    const updatedLastExport = await getLastExportedAt();
    setLastExportedAtState(updatedLastExport);
    showNotification('success', t('settings_notify_db_reset'));
  };

  // Handler ripristino esclusive impostazioni predefinite
  const handleExecuteResetSettings = async () => {
    setIsResetSettingsConfirmOpen(false);
    await resetSettingsToDefault();
    showNotification('success', t('settings_notify_settings_reset'));
  };

  return (
    <div className="settings-container">
      {isOverview ? (
        <SettingsOverviewView
          activeTab={activeTab}
          onTabChange={handleTabChange}
          settings={settings}
          updateSettings={updateSettings}
          settingsSearch={settingsSearch}
          onSettingsSearchChange={setSettingsSearch}
          formRigName={formRigName}
          onFormRigNameChange={setFormRigName}
          formRigDescription={formRigDescription}
          onFormRigDescriptionChange={setFormRigDescription}
          formBuildYear={formBuildYear}
          onFormBuildYearChange={setFormBuildYear}
          currentYear={currentYear}
          onSaveIdentity={handleSaveIdentity}
          onSelectUIMode={handleSelectUIMode}
          onSelectLanguage={handleSelectLanguage}
          onSelectCurrency={handleSelectCurrency}
          onOpenQuickSetup={onOpenQuickSetup}
          onOpenAiAssistant={onOpenAiAssistant}
          onToggleMcpBridge={async (enabled) => {
            await updateSettings({ mcpBridgeEnabled: enabled });
            showNotification(
              'success',
              enabled ? t('ai_mcp_toast_toggle_on') : t('ai_mcp_toast_toggle_off')
            );
          }}
          onOpenWhatsNew={onOpenWhatsNew}
          hasUpdateAvailable={hasUpdateAvailable}
          updateState={updateState}
          lastExportedAt={lastExportedAtState}
          onExport={handleExport}
          onImportClick={handleImportClick}
          onCheckForUpdates={handleCheckForUpdates}
          onInstallUpdate={handleInstallUpdate}
          onRequestResetSettings={() => setIsResetSettingsConfirmOpen(true)}
          onRequestResetDb={() => setIsResetConfirmOpen(true)}
          counts={{
            components: components.length,
            events: events.length,
            upgrades: upgrades.length,
            checkpoints: checkpoints.length,
          }}
        />
      ) : (
        <>
          <nav className="settings-tablist" role="tablist" aria-label={t('settings_tab_preferences')}>
            <button
              type="button"
              role="tab"
              id="tab-preferences"
              aria-selected={activeTab === 'preferences'}
              aria-controls="panel-preferences"
              onClick={() => handleTabChange('preferences')}
              className={`settings-tab-btn ${activeTab === 'preferences' ? 'is-active' : ''}`}
            >
              <Sliders size={15} />
              <span>{t('settings_tab_preferences')}</span>
            </button>

            <button
              type="button"
              role="tab"
              id="tab-appearance"
              aria-selected={activeTab === 'appearance'}
              aria-controls="panel-appearance"
              onClick={() => handleTabChange('appearance')}
              className={`settings-tab-btn ${activeTab === 'appearance' ? 'is-active' : ''}`}
            >
              <Palette size={15} />
              <span>{t('settings_tab_appearance')}</span>
            </button>

            <button
              type="button"
              role="tab"
              id="tab-backup"
              aria-selected={activeTab === 'backup'}
              aria-controls="panel-backup"
              onClick={() => handleTabChange('backup')}
              className={`settings-tab-btn ${activeTab === 'backup' ? 'is-active' : ''}`}
            >
              <Download size={15} />
              <span>{t('settings_tab_backup')}</span>
            </button>

            <button
              type="button"
              role="tab"
              id="tab-data"
              aria-selected={activeTab === 'data'}
              aria-controls="panel-data"
              onClick={() => handleTabChange('data')}
              className={`settings-tab-btn ${activeTab === 'data' ? 'is-active' : ''}`}
            >
              <Database size={15} />
              <span>{t('settings_tab_data')}</span>
            </button>
          </nav>

          {activeTab === 'preferences' && (
            <SettingsDetailedPreferencesTab
              settings={settings}
              updateSettings={updateSettings}
              schedulerSettings={schedulerSettings}
              installedCount={installed.length}
              formRigName={formRigName}
              onFormRigNameChange={setFormRigName}
              formRigDescription={formRigDescription}
              onFormRigDescriptionChange={setFormRigDescription}
              formBuildYear={formBuildYear}
              onFormBuildYearChange={setFormBuildYear}
              currentYear={currentYear}
              parsedYear={parsedYear}
              validYear={validYear}
              rigAgeYears={rigAgeYears}
              onSaveIdentity={handleSaveIdentity}
              onSelectUIMode={handleSelectUIMode}
              onSelectLanguage={handleSelectLanguage}
              onSelectCurrency={handleSelectCurrency}
              onToggleScheduler={handleToggleScheduler}
              onUpdateSchedulerMode={handleUpdateSchedulerMode}
              onUpdateLeadTime={handleUpdateLeadTime}
              onResetSchedulerDefaults={handleResetSchedulerDefaults}
              onOpenQuickSetup={onOpenQuickSetup}
            />
          )}

          {activeTab === 'appearance' && (
            <SettingsDetailedAppearanceTab
              settings={settings}
              updateSettings={updateSettings}
            />
          )}

          {activeTab === 'backup' && (
            <SettingsDetailedBackupTab
              lastExportedAt={lastExportedAtState}
              hasUpdateAvailable={hasUpdateAvailable}
              updateState={updateState}
              onExport={handleExport}
              onImportClick={handleImportClick}
              onExportComponentsCSV={handleExportComponentsCSV}
              onExportEventsCSV={handleExportEventsCSV}
              onCheckForUpdates={handleCheckForUpdates}
              onInstallUpdate={handleInstallUpdate}
              onOpenWikiArticle={onOpenWikiArticle}
              onOpenWhatsNew={onOpenWhatsNew}
              onOpenAiAssistant={onOpenAiAssistant}
              mcpBridgeEnabled={settings.mcpBridgeEnabled !== false}
              onToggleMcpBridge={async (enabled) => {
                await updateSettings({ mcpBridgeEnabled: enabled });
                showNotification(
                  'success',
                  enabled ? t('ai_mcp_toast_toggle_on') : t('ai_mcp_toast_toggle_off')
                );
              }}
            />
          )}

          {activeTab === 'data' && (
            <SettingsDetailedDataTab
              counts={{
                components: components.length,
                events: events.length,
                upgrades: upgrades.length,
                checkpoints: checkpoints.length,
              }}
              onRequestResetSettings={() => setIsResetSettingsConfirmOpen(true)}
              onRequestResetDb={() => setIsResetConfirmOpen(true)}
            />
          )}

          <div
            className="card"
            style={{
              padding: '12px 16px',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              flexWrap: 'wrap',
              gap: '12px',
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
              <Info size={15} color="var(--accent-primary)" />
              <div style={{ fontSize: '12px', color: 'var(--text-secondary)' }}>
                <strong style={{ color: 'var(--text-primary)' }}>PC Tracker</strong> • v{APP_VERSION} • {t('settings_footer_local_db')}
              </div>
            </div>

            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '12px' }}>
              <span style={{ color: 'var(--text-muted)' }}>{t('sidebar_made_by')}</span>
              <CreatorSocialBadge align="right" triggerId="btn-settings-creator-social" />
            </div>
          </div>
        </>
      )}

      {/* Input File nascosto condiviso tra Overview e Detailed */}
      <input
        ref={fileInputRef}
        type="file"
        accept=".json,application/json"
        onChange={handleFileSelect}
        style={{ display: 'none' }}
      />

      {/* Modal Condiviso di Anteprima e Conferma Ripristino Backup JSON (ARCH-02) */}
      <ImportBackupModal
        isOpen={isImportPreviewOpen}
        onClose={() => {
          setIsImportPreviewOpen(false);
          setImportPreviewData(null);
        }}
        onConfirm={handleConfirmImport}
        previewData={importPreviewData}
        fileName={importFileName}
        currentCounts={{
          components: components.length,
          events: events.length,
          upgrades: upgrades.length,
          checkpoints: checkpoints.length,
        }}
        isImporting={isImporting}
      />

      {/* Modal di Conferma Ripristino Solo Impostazioni */}
      <Modal
        isOpen={isResetSettingsConfirmOpen}
        onClose={() => setIsResetSettingsConfirmOpen(false)}
        title={t('settings_modal_reset_settings_title')}
        subtitle={t('settings_modal_reset_settings_sub')}
      >
        <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
          <p style={{ fontSize: '13.5px', color: 'var(--text-secondary)', lineHeight: 1.5 }}>
            {t('settings_modal_reset_settings_p1')}
            <br />
            {t('settings_modal_reset_settings_p2')}
            <br />
            <strong style={{ color: 'var(--accent-emerald)' }}>
              {t('settings_modal_reset_settings_p3')}
            </strong>
          </p>

          <div className="form-actions">
            <button
              type="button"
              onClick={() => setIsResetSettingsConfirmOpen(false)}
              className="btn btn-secondary"
            >
              {t('settings_modal_reset_settings_cancel_btn')}
            </button>
            <button
              type="button"
              onClick={handleExecuteResetSettings}
              className="btn btn-primary"
            >
              <RotateCcw size={15} />
              <span>{t('settings_modal_reset_settings_confirm_btn')}</span>
            </button>
          </div>
        </div>
      </Modal>

      {/* Modal di Conferma Svuotamento Database */}
      <Modal
        isOpen={isResetConfirmOpen}
        onClose={() => setIsResetConfirmOpen(false)}
        title={t('settings_modal_reset_db_title')}
        subtitle={t('settings_modal_reset_db_sub')}
      >
        <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '12px', color: 'var(--accent-ruby)' }}>
            <AlertCircle size={24} style={{ flexShrink: 0 }} />
            <span style={{ fontSize: '13.5px', lineHeight: 1.5, color: 'var(--text-secondary)' }}>
              {t('settings_modal_reset_db_warning')}
            </span>
          </div>

          <div className="form-actions">
            <button
              type="button"
              onClick={() => setIsResetConfirmOpen(false)}
              className="btn btn-secondary"
            >
              {t('settings_modal_reset_db_cancel_btn')}
            </button>
            <button
              type="button"
              onClick={handleExecuteReset}
              className="btn btn-primary"
              style={{ backgroundColor: 'var(--accent-ruby)', borderColor: 'var(--accent-ruby)' }}
            >
              <Trash2 size={15} />
              <span>{t('settings_modal_reset_db_confirm_btn')}</span>
            </button>
          </div>
        </div>
      </Modal>
    </div>
  );
};
