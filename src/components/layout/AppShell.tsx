import React, { useState, useEffect, useRef, useCallback } from 'react';
import { Sidebar } from './Sidebar';
import { Header } from './Header';
import { DashboardPage } from '../../pages/DashboardPage';
import { CurrentRigPage } from '../../pages/CurrentRigPage';
import { ArchivePage } from '../../pages/ArchivePage';
import { ComponentDetailPage } from '../../pages/ComponentDetailPage';
import { UpgradesPage } from '../../pages/UpgradesPage';
import { StatsPage } from '../../pages/StatsPage';
import { MaintenancePage } from '../../pages/MaintenancePage';
import { SettingsPage } from '../../pages/SettingsPage';
import { TimeTravelPage } from '../../pages/TimeTravelPage';
import { MarketplacePage } from '../../pages/MarketplacePage';
import { WikiPage } from '../../pages/WikiPage';
import { usePCStore } from '../../store';
import { useTranslation } from '../../locales';
import {
  ComponentFormModal,
  DeleteConfirmModal,
  InstallModal,
  UninstallModal,
  ReplaceModal,
  SaleModal,
  ExtraExpenseModal,
  GiftModal,
  DisposalModal,
  MovementSelectorModal,
  UpgradeWizardModal,
  ListingGeneratorModal,
} from '../components';
import { CheckpointModal, PostUpgradePromptModal } from '../checkpoint';
import { QuickSetupModal } from '../quickSetup';
import { ImportBackupModal } from '../backup';
import { RigExportModal } from '../export';
import { MaintenanceEntryModal, TuningProfileModal } from '../maintenance';
import { Toast } from '../common/Toast';
import { WhatsNewModal } from '../common/WhatsNewModal';
import { UpdatePromptModal } from '../common/UpdatePromptModal';
import { CommandPaletteModal } from '../commandPalette';
import { RigComparisonModal } from '../comparison';
import {
  Component,
  ComponentCategory,
  InstallEvent,
  Upgrade,
  ImportPreview,
  NavSection,
  NavigationTarget,
  NavigationSubTab,
  MaintenanceTab,
  normalizeMaintenanceTab,
  SettingsTab,
  MarketplaceTab,
  CommandItem,
  UIModePreference,
  isSectionVisibleInMode,
  resolveSectionForMode,
} from '../../types';
import { isDesktopApp, checkForAppUpdates, downloadAndInstallUpdate, pickAndReadBackupFileWithDialog, saveBackupFileWithDialog, AppUpdateInfo } from '../../services';
import { APP_VERSION } from '../../constants/version';
import { validateImportJSON, executeImport, exportDatabaseToJSON } from '../../storage';

export const AppShell: React.FC = () => {
  const {
    settings,
    components,
    events,
    upgrades,
    checkpoints,
    currentRigCost,
    isLoading,
    updateSettings,
    showNotification,
    reloadFromDB,
    getInstalledComponents,
    getComponentComputed,
    getComponentWarranty,
    getComponentReceipts,
  } = usePCStore();
  const { t } = useTranslation();
  const [currentSection, setCurrentSection] = useState<NavSection>('dashboard');
  const [hasInitializedStartSection, setHasInitializedStartSection] = useState(false);

  // Stato Quick Setup intelligente (Onboarding)
  const [isQuickSetupOpen, setIsQuickSetupOpen] = useState(false);
  const [hasCheckedQuickSetup, setHasCheckedQuickSetup] = useState(false);

  const uiMode: UIModePreference = settings.uiMode === 'detailed' ? 'detailed' : 'overview';

  useEffect(() => {
    // Inizializza la schermata iniziale UNA SOLA VOLTA al completamento del caricamento iniziale da IndexedDB
    if (!isLoading && !hasInitializedStartSection) {
      if (settings.defaultStartSection) {
        setCurrentSection(resolveSectionForMode(settings.defaultStartSection, uiMode));
      }
      setHasInitializedStartSection(true);
    }
  }, [isLoading, hasInitializedStartSection, settings.defaultStartSection, uiMode]);

  // Trigger automatico Quick Setup al primo avvio su installazione vergine (0 componenti e non ancora completato)
  useEffect(() => {
    if (!isLoading && !hasCheckedQuickSetup) {
      if (!settings.quickSetupCompleted && components.length === 0) {
        setIsQuickSetupOpen(true);
      }
      setHasCheckedQuickSetup(true);
    }
  }, [isLoading, hasCheckedQuickSetup, settings.quickSetupCompleted, components.length]);

  // Stato Notifiche Aggiornamenti (Auto-Updater & Bollino Rosso)
  const [updateInfo, setUpdateInfo] = useState<AppUpdateInfo>({
    available: false,
    currentVersion: APP_VERSION,
  });
  const [isUpdatePromptOpen, setIsUpdatePromptOpen] = useState(false);
  const [updateInstallState, setUpdateInstallState] = useState<{
    downloading: boolean;
    percent: number;
    error?: string;
  }>({ downloading: false, percent: 0 });

  // Stato Modale WhatsNew (Novità dell'aggiornamento)
  const [isWhatsNewOpen, setIsWhatsNewOpen] = useState(false);
  const [hasCheckedWhatsNew, setHasCheckedWhatsNew] = useState(false);

  // Controllo aggiornamenti all'avvio con modale proattiva
  useEffect(() => {
    if (!isLoading) {
      checkForAppUpdates()
        .then((res) => {
          if (res.available && res.newVersion) {
            setUpdateInfo(res);
            try {
              const skippedVersion = localStorage.getItem('pctracker_skipped_update_version');
              if (skippedVersion !== res.newVersion) {
                // Nuova versione pronta: proponi l'aggiornamento proattivamente
                setIsUpdatePromptOpen(true);
              } else {
                showNotification(
                  'success',
                  t('appshell_update_available_settings', { version: String(res.newVersion) })
                );
              }
            } catch {
              setIsUpdatePromptOpen(true);
            }
          }
        })
        .catch((err) => {
          console.warn('[AppShell] Controllo aggiornamenti:', err);
        });
    }
  }, [isLoading]);

  // Rilevamento automatico post-aggiornamento: mostra WhatsNew se la versione corrente non è mai stata vista
  useEffect(() => {
    if (!isLoading && !hasCheckedWhatsNew) {
      try {
        const lastSeenVersion = localStorage.getItem('pctracker_last_seen_version');
        // Se non è mai stata salvata ed è un'installazione vergine (quick setup non completato e 0 componenti), non disturbare l'onboarding
        if (!lastSeenVersion && !settings.quickSetupCompleted && components.length === 0) {
          localStorage.setItem('pctracker_last_seen_version', APP_VERSION);
        } else if (lastSeenVersion !== APP_VERSION) {
          // L'utente ha appena aggiornato ad una nuova versione di PC Tracker!
          setIsWhatsNewOpen(true);
        }
      } catch {
        // Nessun errore se localStorage è ristretto
      }
      setHasCheckedWhatsNew(true);
    }
  }, [isLoading, hasCheckedWhatsNew, settings.quickSetupCompleted, components.length]);

  const [selectedComponentId, setSelectedComponentId] = useState<string | null>(null);

  // Modali di gestione componente (Anagrafica & Eliminazione)
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
  const [componentToEdit, setComponentToEdit] = useState<Component | null>(null);
  const [componentToDelete, setComponentToDelete] = useState<Component | null>(null);

  // Modali Lifecycle: Installazione, Rimozione, Sostituzione
  const [isInstallModalOpen, setIsInstallModalOpen] = useState(false);
  const [installTargetCategory, setInstallTargetCategory] = useState<ComponentCategory | null>(null);
  const [installPreSelectedComponent, setInstallPreSelectedComponent] = useState<Component | null>(null);
  const [componentToUninstall, setComponentToUninstall] = useState<Component | null>(null);
  const [replaceTarget, setReplaceTarget] = useState<{
    component: Component;
    lastInstallEvent?: InstallEvent;
  } | null>(null);

  // Modali Movimentazioni Hardware & Economiche
  const [isMovementSelectorOpen, setIsMovementSelectorOpen] = useState(false);
  const [isSaleModalOpen, setIsSaleModalOpen] = useState(false);
  const [salePreSelectedComponent, setSalePreSelectedComponent] = useState<Component | null>(null);
  const [isExpenseModalOpen, setIsExpenseModalOpen] = useState(false);
  const [expensePreSelectedComponent, setExpensePreSelectedComponent] = useState<Component | null>(null);
  const [isGiftModalOpen, setIsGiftModalOpen] = useState(false);
  const [giftPreSelectedComponent, setGiftPreSelectedComponent] = useState<Component | null>(null);
  const [isDisposalModalOpen, setIsDisposalModalOpen] = useState(false);
  const [disposalPreSelectedComponent, setDisposalPreSelectedComponent] = useState<Component | null>(null);

  // Modali Inserimento Rapido Cura & Tuning da Command Palette
  const [isGlobalMaintenanceModalOpen, setIsGlobalMaintenanceModalOpen] = useState(false);
  const [isGlobalTuningModalOpen, setIsGlobalTuningModalOpen] = useState(false);

  // Modale Wizard Upgrade / Cambio Generazionale
  const [isUpgradeWizardOpen, setIsUpgradeWizardOpen] = useState(false);
  const [isUpgradeOpenedFromSelector, setIsUpgradeOpenedFromSelector] = useState(false);
  const [upgradeWizardPreSelectedOldComponent, setUpgradeWizardPreSelectedOldComponent] = useState<Component | null>(null);

  // Modale Suggerimento Checkpoint Post-Upgrade (Non bloccante)
  const [isPostUpgradePromptOpen, setIsPostUpgradePromptOpen] = useState(false);
  const [isPostUpgradeCheckpointModalOpen, setIsPostUpgradeCheckpointModalOpen] = useState(false);
  const [completedUpgrade, setCompletedUpgrade] = useState<Upgrade | null>(null);

  // Stato Modale Esporta Scheda PC (Gemini AI, Discord, WhatsApp, PDF)
  const [isRigExportOpen, setIsRigExportOpen] = useState(false);

  // Stato Modale Generatore Annunci Marketplace
  const [listingTargetComponent, setListingTargetComponent] = useState<Component | null>(null);
  const [listingReceiptCount, setListingReceiptCount] = useState<number>(0);

  useEffect(() => {
    if (listingTargetComponent) {
      getComponentReceipts(listingTargetComponent.id)
        .then((rc) => setListingReceiptCount(rc.length))
        .catch(() => setListingReceiptCount(0));
    } else {
      setListingReceiptCount(0);
    }
  }, [listingTargetComponent]);

  // Stato Modale Import Backup JSON (Header, QuickSetup e Drag & Drop)
  const [isImportModalOpen, setIsImportModalOpen] = useState(false);
  const [importPreviewData, setImportPreviewData] = useState<ImportPreview | null>(null);
  const [importFileName, setImportFileName] = useState<string>('');
  const [isImporting, setIsImporting] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const processImportText = (text: string, fileName: string) => {
    try {
      const result = validateImportJSON(text);
      if (!result.isValid) {
        showNotification('error', t('appshell_import_invalid_file', { fileName, error: String(result.error) }));
        return;
      }
      setImportFileName(fileName);
      setImportPreviewData(result);
      setIsImportModalOpen(true);
    } catch (err) {
      showNotification('error', t('appshell_import_read_error', { error: (err as Error).message }));
    }
  };

  const triggerImportFlow = async () => {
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
    fileInputRef.current?.click();
  };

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

  const handleConfirmImport = async () => {
    if (!importPreviewData) return;
    setIsImporting(true);
    try {
      await executeImport(importPreviewData.parsedData);
      await reloadFromDB();
      const countC = importPreviewData.counts.components;
      const countE = importPreviewData.counts.events;
      const countU = importPreviewData.counts.upgrades;
      setIsImportModalOpen(false);
      setImportPreviewData(null);
      showNotification(
        'success',
        t('appshell_import_success', { components: countC, events: countE, upgrades: countU })
      );
    } catch (err) {
      setIsImportModalOpen(false);
      showNotification('error', t('appshell_import_error', { error: (err as Error).message }));
    } finally {
      setIsImporting(false);
    }
  };

  // Drag and drop globale di file .json di backup sulla finestra dell'applicazione
  useEffect(() => {
    const handleDragOver = (e: DragEvent) => {
      e.preventDefault();
      e.stopPropagation();
    };
    const handleDrop = async (e: DragEvent) => {
      e.preventDefault();
      e.stopPropagation();
      const files = e.dataTransfer?.files;
      if (files && files.length > 0) {
        const file = files[0];
        if (file.name.toLowerCase().endsWith('.json')) {
          try {
            const text = await file.text();
            processImportText(text, file.name);
          } catch (err) {
            showNotification('error', t('appshell_import_drop_read_error', { error: (err as Error).message }));
          }
        }
      }
    };
    window.addEventListener('dragover', handleDragOver);
    window.addEventListener('drop', handleDrop);
    return () => {
      window.removeEventListener('dragover', handleDragOver);
      window.removeEventListener('drop', handleDrop);
    };
  }, [t]);

  const getSectionMetadata = (section: NavSection) => {
    switch (section) {
      case 'dashboard':
        return {
          title: settings.rigName ? `${t('nav_dashboard')} • ${settings.rigName}` : `${t('nav_dashboard')}`,
          subtitle: settings.rigDescription || t('nav_sub_dashboard'),
        };
      case 'current-rig':
        return {
          title: settings.rigName || t('nav_current_rig'),
          subtitle: settings.rigDescription || t('nav_sub_current_rig'),
        };
      case 'time-travel':
        return {
          title: t('nav_time_travel'),
          subtitle: t('nav_sub_time_travel'),
        };
      case 'archive':
        return {
          title: t('nav_archive'),
          subtitle: t('nav_sub_archive'),
        };
      case 'upgrades':
        return {
          title: t('nav_upgrades'),
          subtitle: t('nav_sub_upgrades'),
        };
      case 'marketplace':
        return {
          title: t('nav_marketplace'),
          subtitle: t('nav_sub_marketplace'),
        };
      case 'stats':
        return {
          title: t('nav_stats'),
          subtitle: t('nav_sub_stats'),
        };
      case 'maintenance':
        return {
          title: t('nav_maintenance'),
          subtitle: t('nav_sub_maintenance'),
        };
      case 'wiki':
        return {
          title: t('nav_wiki'),
          subtitle: t('nav_sub_wiki'),
        };
      case 'settings':
        return {
          title: t('nav_settings'),
          subtitle: t('nav_sub_settings'),
        };
    }
  };

  const metadata = getSectionMetadata(currentSection);

  useEffect(() => {
    // Sincronizza preferenze Reduced Motion a livello di root HTML
    document.documentElement.setAttribute('data-reduced-motion', settings.reducedMotion);

    // Sincronizza preferenza Densità grafica
    if (settings.uiDensity === 'compact') {
      document.documentElement.classList.add('density-compact');
    } else {
      document.documentElement.classList.remove('density-compact');
    }

    // Sincronizza Palette Accent, Ambiente Cromatico, Preset Tipografico e Modalità UI
    document.documentElement.setAttribute('data-accent', settings.accentColor || 'cyan');
    document.documentElement.setAttribute('data-environment', settings.environmentTheme || 'obsidian');
    document.documentElement.setAttribute('data-typography', settings.typographyPreset || 'default');
    document.documentElement.setAttribute('data-ui-mode', uiMode);
  }, [settings.reducedMotion, settings.uiDensity, settings.accentColor, settings.environmentTheme, settings.typographyPreset, uiMode]);

  const handleChangeUIMode = async (nextMode: UIModePreference) => {
    if (nextMode === uiMode) return;
    await updateSettings({ uiMode: nextMode });
    if (nextMode === 'overview' && !isSectionVisibleInMode(currentSection, 'overview')) {
      setSelectedComponentId(null);
      setComponentReferrerSection(null);
      setCurrentSection(resolveSectionForMode(currentSection, 'overview'));
      setActiveSubTab(null);
    }
    showNotification(
      'success',
      nextMode === 'overview' ? t('ui_mode_switched_overview') : t('ui_mode_switched_detailed')
    );
  };

  // Routing profondo unificato (NavigationTarget)
  const [activeSubTab, setActiveSubTab] = useState<NavigationSubTab | null>(null);
  const [componentReferrerSection, setComponentReferrerSection] = useState<NavSection | null>(null);
  const [wikiTargetArticleId, setWikiTargetArticleId] = useState<string | null>(null);
  const [wikiReferrerSection, setWikiReferrerSection] = useState<NavSection | null>(null);

  const handleNavigate = (target: NavSection | NavigationTarget) => {
    const dest: NavigationTarget = typeof target === 'string' ? { section: target } : target;

    // Auto-unlock Detailed mode when explicitly navigating to a detailed-only section
    if (!dest.componentId && uiMode === 'overview' && !isSectionVisibleInMode(dest.section, 'overview')) {
      updateSettings({ uiMode: 'detailed' }).catch((err) => {
        console.warn('[AppShell] UI mode auto-switch:', err);
      });
    }

    // Reset contestuale se usciamo da wiki
    if (dest.section !== 'wiki') {
      setWikiTargetArticleId(null);
      setWikiReferrerSection(null);
    }

    // Navigazione diretta a ComponentDetail
    if (dest.componentId) {
      setSelectedComponentId(dest.componentId);
      setComponentReferrerSection(dest.referrer || (currentSection !== 'archive' ? currentSection : null));
      setCurrentSection('archive');
      setActiveSubTab(null);
      return;
    }

    setSelectedComponentId(null);
    setComponentReferrerSection(null);
    setCurrentSection(dest.section);
    if (dest.section === 'maintenance') {
      setActiveSubTab(dest.subTab ? normalizeMaintenanceTab(dest.subTab) : null);
    } else {
      setActiveSubTab((dest.subTab as NavigationSubTab | undefined) || null);
    }

    if (dest.section === 'wiki') {
      setWikiReferrerSection(dest.referrer || null);
      setWikiTargetArticleId(dest.articleId || null);
    }
  };

  const handleOpenWikiArticle = (articleId?: string) => {
    handleNavigate({
      section: 'wiki',
      articleId: articleId || undefined,
      referrer: currentSection !== 'wiki' ? currentSection : undefined,
    });
  };

  const handleBackToReferrer = () => {
    if (wikiReferrerSection) {
      handleNavigate(wikiReferrerSection);
    }
  };

  const handleSelectComponent = (id: string, referrer?: NavSection) => {
    setSelectedComponentId(id);
    setComponentReferrerSection(referrer || (currentSection !== 'archive' ? currentSection : null));
    setCurrentSection('archive');
    setActiveSubTab(null);
  };

  const handleBackFromComponentDetail = () => {
    const targetSection = componentReferrerSection || 'archive';
    setSelectedComponentId(null);
    setComponentReferrerSection(null);
    setCurrentSection(targetSection);
    setActiveSubTab(null);
  };

  // Reset scroll top on section/component route transitions (covers window, html and body scroll containers)
  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'auto' });
    document.documentElement.scrollTop = 0;
    document.body.scrollTop = 0;
  }, [currentSection, selectedComponentId]);

  // Stato Command Palette Globale (Ctrl+K)
  const [isCommandPaletteOpen, setIsCommandPaletteOpen] = useState(false);
  const [isManualCheckpointOpen, setIsManualCheckpointOpen] = useState(false);

  // Stato Modale Confronto Configurazioni Hardware (Rig Comparison)
  const [isComparisonModalOpen, setIsComparisonModalOpen] = useState(false);
  const [comparisonSourceA, setComparisonSourceA] = useState<string | undefined>(undefined);
  const [comparisonSourceB, setComparisonSourceB] = useState<string | undefined>(undefined);

  const handleOpenComparison = (sourceA?: string, sourceB?: string) => {
    setComparisonSourceA(sourceA);
    setComparisonSourceB(sourceB);
    setIsComparisonModalOpen(true);
  };

  // Scorciatoia globale da tastiera Ctrl+K / Cmd+K
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setIsCommandPaletteOpen((prev) => !prev);
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  const handleSkipUpdateVersion = (version: string) => {
    try {
      localStorage.setItem('pctracker_skipped_update_version', version);
    } catch {
      // fallback
    }
    setIsUpdatePromptOpen(false);
    showNotification(
      'success',
      `Versione v${version} saltata per l'avvio automatico. Potrai comunque aggiornare in ogni momento da Impostazioni.`
    );
  };

  const handleInstallUpdateFromPrompt = async () => {
    setUpdateInstallState({ downloading: true, percent: 0, error: undefined });
    try {
      const res = await downloadAndInstallUpdate((_down, _tot, percent) => {
        setUpdateInstallState((prev) => ({ ...prev, percent }));
      });
      if (!res.success) {
        setUpdateInstallState((prev) => ({ ...prev, downloading: false, error: res.error }));
        showNotification('error', t('appshell_update_error', { error: String(res.error) }));
      }
    } catch (err) {
      const msg = (err as Error).message || t('appshell_update_download_error');
      setUpdateInstallState((prev) => ({ ...prev, downloading: false, error: msg }));
      showNotification('error', msg);
    }
  };

  const handleQuickBackup = async () => {
    try {
      const jsonString = await exportDatabaseToJSON();
      const today = new Date().toISOString().split('T')[0];
      const filename = `pc-tracker-backup-${today}.json`;
      const res = await saveBackupFileWithDialog(filename, jsonString);
      if (!res.canceled) {
        showNotification('success', t('backup_save_success'));
      }
    } catch (err) {
      showNotification('error', t('backup_save_error', { error: (err as Error).message }));
    }
  };

  const handleExecuteCommand = (command: CommandItem) => {
    if (command.target) {
      handleNavigate({
        ...command.target,
        referrer: currentSection !== command.target.section ? currentSection : undefined,
      });
      return;
    }

    if (command.actionId) {
      switch (command.actionId) {
        case 'new-movement':
          handleOpenMovementSelector();
          break;
        case 'new-maintenance':
          setIsGlobalMaintenanceModalOpen(true);
          break;
        case 'new-tuning':
          setIsGlobalTuningModalOpen(true);
          break;
        case 'add-component':
          setIsCreateModalOpen(true);
          break;
        case 'quick-backup':
          handleQuickBackup();
          break;
        case 'import-backup':
          triggerImportFlow();
          break;
        case 'create-checkpoint':
          setIsManualCheckpointOpen(true);
          break;
        case 'compare-rigs':
          handleOpenComparison();
          break;
        case 'open-wiki':
          handleOpenWikiArticle();
          break;
        case 'open-settings':
          handleNavigate('settings');
          break;
      }
    }
  };

  const handleOpenInstallModal = (category?: ComponentCategory, component?: Component) => {
    setInstallTargetCategory(category || null);
    setInstallPreSelectedComponent(component || null);
    setIsInstallModalOpen(true);
  };

  const handleOpenUninstallModal = (component: Component) => {
    setComponentToUninstall(component);
  };

  const handleOpenReplaceModal = (component: Component, lastInstallEvent?: InstallEvent) => {
    setReplaceTarget({ component, lastInstallEvent });
  };

  const handleOpenMovementSelector = () => {
    setIsMovementSelectorOpen(true);
  };

  const handleSelectUpgradeFromSelector = () => {
    setIsMovementSelectorOpen(false);
    setUpgradeWizardPreSelectedOldComponent(null);
    setIsUpgradeOpenedFromSelector(true);
    setIsUpgradeWizardOpen(true);
  };

  const handleOpenSaleModal = (component?: Component) => {
    setSalePreSelectedComponent(component || null);
    setIsSaleModalOpen(true);
  };

  const handleOpenExpenseModal = (component?: Component) => {
    setExpensePreSelectedComponent(component || null);
    setIsExpenseModalOpen(true);
  };

  const handleOpenGiftModal = (component?: Component) => {
    setGiftPreSelectedComponent(component || null);
    setIsGiftModalOpen(true);
  };

  const handleOpenDisposalModal = (component?: Component) => {
    setDisposalPreSelectedComponent(component || null);
    setIsDisposalModalOpen(true);
  };

  const handleOpenUpgradeWizard = (component?: Component) => {
    setIsUpgradeOpenedFromSelector(false);
    setUpgradeWizardPreSelectedOldComponent(component || null);
    setIsUpgradeWizardOpen(true);
  };

  const renderContent = () => {
    // Se è selezionato un componente ed è in corso la visualizzazione archivio
    if (selectedComponentId && currentSection === 'archive') {
      return (
        <ComponentDetailPage
          componentId={selectedComponentId}
          onBack={handleBackFromComponentDetail}
          referrerSection={componentReferrerSection}
          onEdit={(comp) => setComponentToEdit(comp)}
          onDelete={(comp) => setComponentToDelete(comp)}
          onInstall={(comp) => handleOpenInstallModal(undefined, comp)}
          onUninstall={(comp) => handleOpenUninstallModal(comp)}
          onReplace={(comp) => handleOpenReplaceModal(comp)}
          onUpgrade={(comp) => handleOpenUpgradeWizard(comp)}
          onSale={(comp) => handleOpenSaleModal(comp)}
          onExtraExpense={(comp) => handleOpenExpenseModal(comp)}
          onGift={(comp) => handleOpenGiftModal(comp)}
          onDisposal={(comp) => handleOpenDisposalModal(comp)}
        />
      );
    }

    switch (currentSection) {
      case 'dashboard':
        return (
          <DashboardPage
            onNavigate={handleNavigate}
            onOpenCreateModal={() => setIsCreateModalOpen(true)}
            onOpenMovementSelector={handleOpenMovementSelector}
            onSelectComponent={handleSelectComponent}
            onOpenQuickSetup={() => setIsQuickSetupOpen(true)}
            onOpenExportModal={() => setIsRigExportOpen(true)}
            onOpenWikiArticle={handleOpenWikiArticle}
          />
        );
      case 'current-rig':
        return (
          <CurrentRigPage
            onSelectComponent={handleSelectComponent}
            onOpenInstallModal={(category) => handleOpenInstallModal(category)}
            onOpenUninstallModal={handleOpenUninstallModal}
            onOpenReplaceModal={handleOpenReplaceModal}
            onOpenQuickSetup={() => setIsQuickSetupOpen(true)}
            onOpenExportModal={() => setIsRigExportOpen(true)}
            onOpenWikiArticle={handleOpenWikiArticle}
            onOpenComparison={handleOpenComparison}
          />
        );
      case 'time-travel':
        return (
          <TimeTravelPage
            onOpenWikiArticle={handleOpenWikiArticle}
            onOpenComparison={handleOpenComparison}
          />
        );
      case 'archive':
        return (
          <ArchivePage
            onSelectComponent={handleSelectComponent}
            onOpenCreateModal={() => setIsCreateModalOpen(true)}
            onOpenEditModal={(comp) => setComponentToEdit(comp)}
            onOpenDeleteModal={(comp) => setComponentToDelete(comp)}
            onInstallComponent={(comp) => handleOpenInstallModal(undefined, comp)}
            onOpenWikiArticle={handleOpenWikiArticle}
          />
        );
      case 'upgrades':
        return (
          <UpgradesPage
            onSelectComponent={handleSelectComponent}
            onOpenUpgradeWizard={() => handleOpenUpgradeWizard()}
            onOpenWikiArticle={handleOpenWikiArticle}
          />
        );
      case 'marketplace':
        return (
          <MarketplacePage
            onSelectComponent={handleSelectComponent}
            onOpenSaleModal={(comp) => handleOpenSaleModal(comp)}
            onOpenListingModal={(comp) => setListingTargetComponent(comp)}
            onOpenWikiArticle={handleOpenWikiArticle}
            requestedTab={activeSubTab as MarketplaceTab | undefined}
            onTabChange={(tab) => setActiveSubTab(tab)}
          />
        );
      case 'stats':
        return (
          <StatsPage
            onSelectComponent={handleSelectComponent}
            onOpenWikiArticle={handleOpenWikiArticle}
          />
        );
      case 'maintenance':
        return (
          <MaintenancePage
            onOpenWikiArticle={handleOpenWikiArticle}
            requestedTab={activeSubTab as MaintenanceTab | undefined}
            onTabChange={(tab) => setActiveSubTab(tab)}
          />
        );
      case 'wiki':
        return (
          <WikiPage
            initialArticleId={wikiTargetArticleId}
            referrerSection={wikiReferrerSection}
            onBackToReferrer={handleBackToReferrer}
            onNavigate={handleNavigate}
            onOpenMovementSelector={handleOpenMovementSelector}
            onOpenQuickSetup={() => setIsQuickSetupOpen(true)}
          />
        );
      case 'settings':
        return (
          <SettingsPage
            onOpenQuickSetup={() => setIsQuickSetupOpen(true)}
            hasUpdateAvailable={updateInfo.available}
            onOpenWhatsNew={() => setIsWhatsNewOpen(true)}
            updateInfo={updateInfo}
            onOpenWikiArticle={handleOpenWikiArticle}
            requestedTab={activeSubTab as SettingsTab | undefined}
            onTabChange={(tab) => setActiveSubTab(tab)}
          />
        );
      default:
        return (
          <CurrentRigPage
            onSelectComponent={handleSelectComponent}
            onOpenInstallModal={(category) => handleOpenInstallModal(category)}
            onOpenUninstallModal={handleOpenUninstallModal}
            onOpenReplaceModal={handleOpenReplaceModal}
            onOpenQuickSetup={() => setIsQuickSetupOpen(true)}
            onOpenExportModal={() => setIsRigExportOpen(true)}
            onOpenWikiArticle={handleOpenWikiArticle}
            onOpenComparison={handleOpenComparison}
          />
        );
    }
  };

  const handleCloseMovementSelector = useCallback(() => {
    setIsMovementSelectorOpen(false);
  }, []);

  return (
    <div style={styles.layout}>
      <Sidebar
        currentSection={currentSection}
        onSelectSection={handleNavigate}
        uiMode={uiMode}
        onChangeUIMode={handleChangeUIMode}
        hasUpdateAvailable={updateInfo.available}
        onOpenWhatsNew={() => setIsWhatsNewOpen(true)}
        onQuickSetup={() => setIsQuickSetupOpen(true)}
        onImportBackup={triggerImportFlow}
        onOpenWiki={() => handleOpenWikiArticle()}
      />
      <div style={styles.main}>
        <Header
          title={selectedComponentId && currentSection === 'archive' ? 'Dettaglio Componente' : metadata.title}
          subtitle={selectedComponentId && currentSection === 'archive' ? 'Scheda tecnica e cronologia' : metadata.subtitle}
          uiMode={uiMode}
          onChangeUIMode={handleChangeUIMode}
          onNewMovement={handleOpenMovementSelector}
          onQuickBackup={handleQuickBackup}
          onImportBackup={triggerImportFlow}
          onOpenWiki={currentSection !== 'wiki' ? () => handleOpenWikiArticle() : undefined}
          onOpenSearch={() => setIsCommandPaletteOpen(true)}
          onQuickSetup={() => setIsQuickSetupOpen(true)}
          onOpenWhatsNew={() => setIsWhatsNewOpen(true)}
          hasUpdateAvailable={updateInfo.available}
        />
        <main className="app-main-content">{renderContent()}</main>
      </div>

      {/* Selettore Globale Operazioni "+ Nuovo Movimento" */}
      <MovementSelectorModal
        isOpen={isMovementSelectorOpen}
        onClose={handleCloseMovementSelector}
        onSelectUpgrade={handleSelectUpgradeFromSelector}
        onSuccessPurchase={(created) => {
          handleSelectComponent(created.id, currentSection);
        }}
        onOpenWikiGuide={handleOpenWikiArticle}
        onNavigateToCare={() => handleNavigate({ section: 'maintenance' })}
      />

      {/* Modale Registrazione Vendita */}
      <SaleModal
        isOpen={isSaleModalOpen}
        onClose={() => {
          setIsSaleModalOpen(false);
          setSalePreSelectedComponent(null);
        }}
        preSelectedComponent={salePreSelectedComponent}
      />

      {/* Modale Registrazione Spesa Extra */}
      <ExtraExpenseModal
        isOpen={isExpenseModalOpen}
        onClose={() => {
          setIsExpenseModalOpen(false);
          setExpensePreSelectedComponent(null);
        }}
        preSelectedComponent={expensePreSelectedComponent}
      />

      {/* Modale Registrazione Regalo */}
      <GiftModal
        isOpen={isGiftModalOpen}
        onClose={() => {
          setIsGiftModalOpen(false);
          setGiftPreSelectedComponent(null);
        }}
        preSelectedComponent={giftPreSelectedComponent}
      />

      {/* Modale Registrazione Smaltimento */}
      <DisposalModal
        isOpen={isDisposalModalOpen}
        onClose={() => {
          setIsDisposalModalOpen(false);
          setDisposalPreSelectedComponent(null);
        }}
        preSelectedComponent={disposalPreSelectedComponent}
      />

      {/* Modale Creazione Componente */}
      <ComponentFormModal
        isOpen={isCreateModalOpen}
        onClose={() => setIsCreateModalOpen(false)}
        onSuccess={(created) => {
          handleSelectComponent(created.id, currentSection);
        }}
      />

      {/* Modale Modifica Componente */}
      <ComponentFormModal
        isOpen={Boolean(componentToEdit)}
        onClose={() => setComponentToEdit(null)}
        componentToEdit={componentToEdit}
      />

      {/* Modale Conferma Eliminazione Componente */}
      <DeleteConfirmModal
        isOpen={Boolean(componentToDelete)}
        onClose={() => setComponentToDelete(null)}
        component={componentToDelete}
        onDeleted={() => {
          if (selectedComponentId === componentToDelete?.id) {
            setSelectedComponentId(null);
          }
        }}
      />

      {/* Modale Installazione nel PC */}
      <InstallModal
        isOpen={isInstallModalOpen}
        onClose={() => {
          setIsInstallModalOpen(false);
          setInstallTargetCategory(null);
          setInstallPreSelectedComponent(null);
        }}
        preSelectedComponent={installPreSelectedComponent}
        targetCategory={installTargetCategory}
      />

      {/* Modale Rimozione / Smontaggio dal PC */}
      <UninstallModal
        isOpen={Boolean(componentToUninstall)}
        onClose={() => setComponentToUninstall(null)}
        component={componentToUninstall}
      />

      {/* Modale Sostituzione Rapida */}
      <ReplaceModal
        isOpen={Boolean(replaceTarget)}
        onClose={() => setReplaceTarget(null)}
        oldComponent={replaceTarget?.component || null}
        lastInstallEvent={replaceTarget?.lastInstallEvent}
      />

      {/* Modale Wizard Upgrade / Cambio Generazionale */}
      <UpgradeWizardModal
        isOpen={isUpgradeWizardOpen}
        onClose={() => {
          setIsUpgradeWizardOpen(false);
          setUpgradeWizardPreSelectedOldComponent(null);
          setIsUpgradeOpenedFromSelector(false);
        }}
        onBack={
          isUpgradeOpenedFromSelector
            ? () => {
                setIsUpgradeWizardOpen(false);
                setIsUpgradeOpenedFromSelector(false);
                setIsMovementSelectorOpen(true);
              }
            : undefined
        }
        preSelectedOldComponent={upgradeWizardPreSelectedOldComponent}
        onSuccess={(createdUpgrade) => {
          handleNavigate('upgrades');
          setCompletedUpgrade(createdUpgrade);
          setIsPostUpgradePromptOpen(true);
        }}
      />

      {/* Prompt Suggerimento Checkpoint Post-Upgrade */}
      <PostUpgradePromptModal
        isOpen={isPostUpgradePromptOpen}
        onClose={() => {
          setIsPostUpgradePromptOpen(false);
          setCompletedUpgrade(null);
        }}
        onConfirmSave={() => {
          setIsPostUpgradeCheckpointModalOpen(true);
        }}
        upgradeTitle="Nuova Generazione Hardware"
      />

      {/* Modale Checkpoint Post-Upgrade */}
      <CheckpointModal
        isOpen={isPostUpgradeCheckpointModalOpen}
        onClose={() => {
          setIsPostUpgradeCheckpointModalOpen(false);
          setCompletedUpgrade(null);
        }}
        initialName={completedUpgrade ? `Upgrade generazionale (${completedUpgrade.date})` : 'Nuova Generazione Hardware'}
        position={completedUpgrade ? { date: completedUpgrade.date, boundary: 'end_of_day' } : undefined}
        relatedUpgradeId={completedUpgrade?.id}
        trigger="suggested_upgrade"
      />

      {/* Modale Quick Setup Intelligente (Onboarding & Rilevamento Hardware) */}
      <QuickSetupModal
        isOpen={isQuickSetupOpen}
        onClose={() => setIsQuickSetupOpen(false)}
        onCompleted={() => {
          setCurrentSection('current-rig');
        }}
        onImportBackup={triggerImportFlow}
        onOpenWikiGuide={handleOpenWikiArticle}
      />

      {/* Modale Esportazione & Condivisione Scheda PC (Gemini AI, Discord, WhatsApp, PDF) */}
      <RigExportModal
        isOpen={isRigExportOpen}
        onClose={() => setIsRigExportOpen(false)}
        installedComponents={getInstalledComponents()}
        rigName={settings.rigName}
        rigDescription={settings.rigDescription}
        buildYear={settings.buildYear}
        currentRigCost={currentRigCost}
        onNotify={(type, text) => showNotification(type, text)}
      />

      {/* Modale Unificato Ripristino Backup JSON */}
      <ImportBackupModal
        isOpen={isImportModalOpen}
        onClose={() => {
          setIsImportModalOpen(false);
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

      {/* Input File nascosto per fallback Web */}
      <input
        ref={fileInputRef}
        type="file"
        accept=".json,application/json"
        onChange={handleFileSelect}
        style={{ display: 'none' }}
      />

      {/* Modale Generatore Annunci di Vendita Marketplace (Subito, eBay, Vinted, Prompt IA) */}
      {listingTargetComponent && getComponentComputed(listingTargetComponent.id) && (
        <ListingGeneratorModal
          isOpen={Boolean(listingTargetComponent)}
          onClose={() => setListingTargetComponent(null)}
          component={listingTargetComponent}
          computed={getComponentComputed(listingTargetComponent.id)!}
          events={events.filter((e) => e.componentId === listingTargetComponent.id)}
          warranty={getComponentWarranty(listingTargetComponent.id)}
          receiptCount={listingReceiptCount}
        />
      )}

      {/* Modale Novità dell'Aggiornamento (What's New / Mini-Wiki) */}
      <WhatsNewModal
        isOpen={isWhatsNewOpen}
        onClose={() => setIsWhatsNewOpen(false)}
        initialVersion={APP_VERSION}
        onOpenWikiArticle={(articleId) => handleOpenWikiArticle(articleId)}
      />

      {/* Modale Avviso Aggiornamento Disponibile all'Avvio */}
      {updateInfo.available && (
        <UpdatePromptModal
          isOpen={isUpdatePromptOpen}
          onClose={() => setIsUpdatePromptOpen(false)}
          updateInfo={updateInfo}
          onInstallUpdate={handleInstallUpdateFromPrompt}
          downloading={updateInstallState.downloading}
          percent={updateInstallState.percent}
          error={updateInstallState.error}
          onSkipVersion={handleSkipUpdateVersion}
          onOpenChangelog={() => setIsWhatsNewOpen(true)}
          onOpenWikiArticle={(articleId) => handleOpenWikiArticle(articleId)}
        />
      )}

      {/* Command Palette Globale (Ctrl+K) */}
      <CommandPaletteModal
        isOpen={isCommandPaletteOpen}
        onClose={() => setIsCommandPaletteOpen(false)}
        onExecuteCommand={handleExecuteCommand}
        components={components}
        getComputed={getComponentComputed}
      />

      {/* Modale Creazione Checkpoint Manuale da Command Palette */}
      <CheckpointModal
        isOpen={isManualCheckpointOpen}
        onClose={() => setIsManualCheckpointOpen(false)}
        initialName="Checkpoint Manuale"
        trigger="manual"
      />

      {/* Modale Confronto Configurazioni Hardware (Rig Comparison) */}
      <RigComparisonModal
        isOpen={isComparisonModalOpen}
        onClose={() => setIsComparisonModalOpen(false)}
        initialSourceA={comparisonSourceA}
        initialSourceB={comparisonSourceB}
        onOpenComponentDetail={handleSelectComponent}
      />

      {/* Modale Inserimento Manutenzione da Command Palette Globale */}
      <MaintenanceEntryModal
        isOpen={isGlobalMaintenanceModalOpen}
        onClose={() => setIsGlobalMaintenanceModalOpen(false)}
      />

      {/* Modale Inserimento Tuning da Command Palette Globale */}
      <TuningProfileModal
        isOpen={isGlobalTuningModalOpen}
        onClose={() => setIsGlobalTuningModalOpen(false)}
      />

      {/* Notifiche Toast */}
      <Toast />
    </div>
  );
};

const styles: Record<string, React.CSSProperties> = {
  layout: {
    display: 'flex',
    minHeight: '100vh',
    backgroundColor: 'var(--bg-app)',
  },
  main: {
    flex: 1,
    display: 'flex',
    flexDirection: 'column',
    minWidth: 0,
  },
};
