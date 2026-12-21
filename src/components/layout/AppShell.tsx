import React, { useState, useEffect, useRef, useCallback, lazy, Suspense } from 'react';
import { Sidebar } from './Sidebar';
import { Header } from './Header';
import { GlobalModalsHost } from './GlobalModalsHost';
import type { AiAssistantTab } from '../ai';
import { DashboardPage } from '../../pages/DashboardPage';
import { CurrentRigPage } from '../../pages/CurrentRigPage';
import { ArchivePage } from '../../pages/ArchivePage';
import { ComponentDetailPage } from '../../pages/ComponentDetailPage';
import { SettingsPage } from '../../pages/SettingsPage';
import { usePCStore } from '../../store';
import { useTranslation } from '../../locales';

// Code-splitting (ARCH-06): Detailed-only sections are lazy-loaded on demand
const UpgradesPage = lazy(() =>
  import('../../pages/UpgradesPage').then((m) => ({ default: m.UpgradesPage }))
);
const StatsPage = lazy(() =>
  import('../../pages/StatsPage').then((m) => ({ default: m.StatsPage }))
);
const MaintenancePage = lazy(() =>
  import('../../pages/MaintenancePage').then((m) => ({ default: m.MaintenancePage }))
);
const TimeTravelPage = lazy(() =>
  import('../../pages/TimeTravelPage').then((m) => ({ default: m.TimeTravelPage }))
);
const MarketplacePage = lazy(() =>
  import('../../pages/MarketplacePage').then((m) => ({ default: m.MarketplacePage }))
);
const WikiPage = lazy(() =>
  import('../../pages/WikiPage').then((m) => ({ default: m.WikiPage }))
);
import {
  AiPromptScenario,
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
  McpBridgeStatus,
  McpPendingPatchProposal,
  McpPendingWindowsAction,
  isSectionVisibleInMode,
  resolveSectionForMode,
} from '../../types';
import {
  isDesktopApp,
  checkForAppUpdates,
  downloadAndInstallUpdate,
  pickAndReadBackupFileWithDialog,
  saveBackupFileWithDialog,
  AppUpdateInfo,
  syncRigStateToMcpBridge,
  getMcpBridgeStatus,
  setMcpBridgeEnabled,
  listMcpPendingProposals,
  resolveMcpPatchProposal,
  resolveMcpWindowsAction,
  listenToMcpBridgeEvents,
  executeApprovedMcpWindowsAction,
  toggleWindowFullscreen,
  resolveZoomShortcut,
  applyZoomAction,
  restoreLayoutZoom,
  shouldHandleZoomShortcuts,
} from '../../services';
import { buildMcpSyncedRigState } from '../../domain';
import { APP_VERSION } from '../../constants/version';
import { validateImportJSON, executeImport, exportDatabaseToJSON } from '../../storage';

export const AppShell: React.FC = () => {
  const {
    settings,
    components,
    events,
    upgrades,
    checkpoints,
    maintenanceEntries,
    tuningProfiles,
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
  const { t, currentLocale } = useTranslation();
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
  const hasCheckedUpdatesRef = useRef(false);

  // Controllo aggiornamenti all'avvio con modale proattiva
  useEffect(() => {
    if (!isLoading && !hasCheckedUpdatesRef.current) {
      hasCheckedUpdatesRef.current = true;
      checkForAppUpdates()
        .then((res) => {
          setUpdateInfo(res);
          if (res.available && res.newVersion) {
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

  // Stato Modale Assistente AI & Coding Agent Hub
  const [isAiAssistantOpen, setIsAiAssistantOpen] = useState(false);
  const [aiAssistantTab, setAiAssistantTab] = useState<AiAssistantTab>('ask');
  const [aiAssistantScenario, setAiAssistantScenario] = useState<AiPromptScenario>('setup_rig');
  const [aiPendingImport, setAiPendingImport] = useState<{
    text: string;
    fileName?: string;
    mcpProposalId?: string;
  } | null>(null);

  // Live Local MCP Bridge State (Phase 3)
  const [mcpBridgeStatus, setMcpBridgeStatus] = useState<McpBridgeStatus | null>(null);
  const [mcpPendingProposals, setMcpPendingProposals] = useState<McpPendingPatchProposal[]>([]);
  const [mcpPendingActions, setMcpPendingActions] = useState<McpPendingWindowsAction[]>([]);
  const isAiReviewActiveRef = useRef<boolean>(false);

  useEffect(() => {
    isAiReviewActiveRef.current = isAiAssistantOpen && aiAssistantTab === 'import';
  }, [isAiAssistantOpen, aiAssistantTab]);

  const handleOpenAiAssistant = (
    tab: AiAssistantTab = 'ask',
    scenario: AiPromptScenario = components.length === 0 ? 'setup_rig' : 'update_and_upgrades',
    importPayload: { text: string; fileName?: string; mcpProposalId?: string } | null = null
  ) => {
    setAiAssistantTab(tab);
    setAiAssistantScenario(scenario);
    setAiPendingImport(importPayload);
    setIsAiAssistantOpen(true);
  };

  const refreshMcpBridge = useCallback(async () => {
    const [status, pending] = await Promise.all([
      getMcpBridgeStatus(),
      listMcpPendingProposals(),
    ]);
    setMcpBridgeStatus(status);
    setMcpPendingProposals(pending.patches);
    setMcpPendingActions(pending.windowsActions);
  }, []);

  // Sync rig state from IndexedDB to Rust Named Pipe IPC cache
  useEffect(() => {
    if (isLoading || !isDesktopApp()) return;
    const snapshot = buildMcpSyncedRigState({
      components,
      events,
      upgrades,
      maintenance: maintenanceEntries,
      tuningProfiles,
      settings,
    });
    syncRigStateToMcpBridge(snapshot).catch(() => {});
  }, [isLoading, components, events, upgrades, maintenanceEntries, tuningProfiles, settings]);

  // Keep Named Pipe server state aligned with AppSettings.mcpBridgeEnabled
  useEffect(() => {
    if (isLoading) return;
    const enabled = settings.mcpBridgeEnabled !== false;
    if (!isDesktopApp()) {
      getMcpBridgeStatus().then(setMcpBridgeStatus).catch(() => {});
      return;
    }
    setMcpBridgeEnabled(enabled)
      .then((status) => setMcpBridgeStatus(status))
      .catch(() => {});
  }, [isLoading, settings.mcpBridgeEnabled]);

  // Listen for live MCP Tier 2/3 proposals and refresh queue on mount
  useEffect(() => {
    if (isLoading) return;
    refreshMcpBridge().catch(() => {});
    if (!isDesktopApp()) return;

    let cancelled = false;
    let dispose: (() => void) | undefined;
    listenToMcpBridgeEvents({
      onPatchProposal: (proposal) => {
        setMcpPendingProposals((prev) =>
          prev.some((p) => p.proposalId === proposal.proposalId) ? prev : [...prev, proposal]
        );
        showNotification(
          'success',
          t('ai_mcp_toast_proposal_received', { agent: proposal.agentName || 'MCP' })
        );
        if (!isAiReviewActiveRef.current) {
          setAiAssistantTab('import');
          setAiPendingImport({
            text: proposal.patchJson,
            fileName: proposal.summary || proposal.proposalId,
            mcpProposalId: proposal.proposalId,
          });
          setIsAiAssistantOpen(true);
        }
      },
      onWindowsAction: (action) => {
        setMcpPendingActions((prev) =>
          prev.some((a) => a.actionProposalId === action.actionProposalId) ? prev : [...prev, action]
        );
        showNotification(
          'success',
          t('ai_mcp_toast_action_received', { action: action.action })
        );
        if (!isAiReviewActiveRef.current) {
          setAiAssistantTab('mcp');
          setIsAiAssistantOpen(true);
        }
      },
      onStatusChanged: (status) => {
        setMcpBridgeStatus(status);
      },
    }).then((unlisten) => {
      if (cancelled) {
        unlisten();
      } else {
        dispose = unlisten;
      }
    });

    return () => {
      cancelled = true;
      dispose?.();
    };
  }, [isLoading, refreshMcpBridge]);

  const handleToggleMcpBridge = async (enabled: boolean) => {
    await updateSettings({ mcpBridgeEnabled: enabled });
    const nextStatus = await setMcpBridgeEnabled(enabled);
    setMcpBridgeStatus(nextStatus);
    showNotification(
      'success',
      enabled ? t('ai_mcp_toast_toggle_on') : t('ai_mcp_toast_toggle_off')
    );
  };

  const handleResolveMcpPatch = async (proposalId: string) => {
    await resolveMcpPatchProposal(proposalId);
    setMcpPendingProposals((prev) => prev.filter((p) => p.proposalId !== proposalId));
    refreshMcpBridge().catch(() => {});
  };

  const handleDismissMcpWindowsAction = async (actionProposalId: string) => {
    await resolveMcpWindowsAction(actionProposalId);
    setMcpPendingActions((prev) => prev.filter((a) => a.actionProposalId !== actionProposalId));
    refreshMcpBridge().catch(() => {});
  };

  const handleExecuteMcpWindowsAction = async (actionItem: McpPendingWindowsAction) => {
    const result = await executeApprovedMcpWindowsAction(actionItem, currentLocale);
    if (result.status === 'success' || result.status === 'warning') {
      showNotification('success', result.message);
      await handleDismissMcpWindowsAction(actionItem.actionProposalId);
    } else {
      showNotification('error', result.message);
    }
  };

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
      const result = validateImportJSON(text, currentLocale);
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
            const isAiPatchDrop =
              file.name.toLowerCase().endsWith('.pctracker-patch.json') ||
              (text.includes('"patchVersion"') && !text.includes('"schemaVersion"'));
            if (isAiPatchDrop) {
              handleOpenAiAssistant('import', 'update_and_upgrades', { text, fileName: file.name });
              showNotification('success', t('ai_drop_patch_detected', { fileName: file.name }));
            } else {
              processImportText(text, file.name);
            }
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

    // Navigazione diretta a ComponentDetail (preserva currentSection attiva in Sidebar — UX-03)
    if (dest.componentId) {
      setSelectedComponentId(dest.componentId);
      setComponentReferrerSection(dest.referrer || currentSection);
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
    setComponentReferrerSection(referrer || currentSection);
  };

  const handleBackFromComponentDetail = () => {
    const targetSection = componentReferrerSection || currentSection;
    setSelectedComponentId(null);
    setComponentReferrerSection(null);
    setCurrentSection(targetSection);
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

  // Stato Sidebar collassabile (preferenza UI non critica in localStorage come da GEMINI.md §3)
  const [isSidebarCollapsed, setIsSidebarCollapsed] = useState<boolean>(() => {
    try {
      return localStorage.getItem('pctracker_sidebar_collapsed') === 'true';
    } catch {
      return false;
    }
  });

  const handleToggleSidebar = useCallback(() => {
    setIsSidebarCollapsed((prev) => {
      const next = !prev;
      try {
        localStorage.setItem('pctracker_sidebar_collapsed', String(next));
      } catch {
        // ignore storage errors
      }
      return next;
    });
  }, []);

  // Scorciatoie globali da tastiera: Ctrl+K (Ricerca) e Ctrl+B (Sidebar)
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setIsCommandPaletteOpen((prev) => !prev);
        return;
      }
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'b') {
        const target = e.target as HTMLElement | null;
        const isEditable =
          target &&
          (target.tagName === 'INPUT' ||
            target.tagName === 'TEXTAREA' ||
            target.tagName === 'SELECT' ||
            target.isContentEditable);
        if (!isEditable) {
          e.preventDefault();
          handleToggleSidebar();
        }
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [handleToggleSidebar]);

  // Global F11 fullscreen toggle (capture phase so it works regardless of focus/modals)
  useEffect(() => {
    const handleFullscreenKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'F11' && !e.ctrlKey && !e.altKey && !e.metaKey && !e.shiftKey) {
        e.preventDefault();
        if (!e.repeat) {
          void toggleWindowFullscreen();
        }
      }
    };

    window.addEventListener('keydown', handleFullscreenKeyDown, { capture: true });
    return () => window.removeEventListener('keydown', handleFullscreenKeyDown, { capture: true });
  }, []);

  // Global Ctrl + / Ctrl - / Ctrl 0 layout zoom (desktop webview only; browsers zoom natively)
  useEffect(() => {
    if (!shouldHandleZoomShortcuts()) return;
    void restoreLayoutZoom();

    const handleZoomKeyDown = (e: KeyboardEvent) => {
      const action = resolveZoomShortcut(e);
      if (!action) return;
      e.preventDefault();
      void applyZoomAction(action);
    };

    window.addEventListener('keydown', handleZoomKeyDown, { capture: true });
    return () => window.removeEventListener('keydown', handleZoomKeyDown, { capture: true });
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
      t('appshell_update_skipped', { version })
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
        case 'open-ai-assistant':
          handleOpenAiAssistant('ask');
          break;
        case 'open-wiki':
          handleOpenWikiArticle();
          break;
        case 'open-settings':
          handleNavigate('settings');
          break;
        case 'toggle-fullscreen':
          void toggleWindowFullscreen();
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
    // Se è selezionato un componente, mostra il dettaglio preservando la sezione attiva nella Sidebar (UX-03)
    if (selectedComponentId) {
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
          onOpenListingModal={(comp) => setListingTargetComponent(comp)}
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
            onOpenAiAssistant={(tab) => handleOpenAiAssistant(tab || 'ask')}
            hasUpdateAvailable={updateInfo.available}
            onOpenWhatsNew={() => setIsWhatsNewOpen(true)}
            updateInfo={updateInfo}
            onUpdateInfoChange={setUpdateInfo}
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
    <div className={`calm-app-shell ${isSidebarCollapsed ? 'sidebar-collapsed' : ''}`}>
      <Sidebar
        currentSection={currentSection}
        onSelectSection={handleNavigate}
        uiMode={uiMode}
        onChangeUIMode={handleChangeUIMode}
        hasUpdateAvailable={updateInfo.available}
        onOpenWhatsNew={() => setIsWhatsNewOpen(true)}
        onQuickSetup={() => setIsQuickSetupOpen(true)}
        onOpenAiAssistant={() => handleOpenAiAssistant('ask')}
        onImportBackup={triggerImportFlow}
        onOpenWiki={() => handleOpenWikiArticle()}
        isCollapsed={isSidebarCollapsed}
        onToggleCollapse={handleToggleSidebar}
      />

      <div className="calm-stage-wrap">
        <div className="calm-stage">
          {/* Ambient depth waves on the right side — subtle living translucency */}
          <div className="calm-ambient-mesh" aria-hidden="true">
            <div className="calm-ambient-wave calm-ambient-wave-1" />
            <div className="calm-ambient-wave calm-ambient-wave-2" />
            <svg
              className="calm-ambient-silk"
              viewBox="0 0 900 900"
              preserveAspectRatio="none"
              focusable="false"
            >
              <defs>
                <linearGradient id="ambientWaveGradA" x1="0%" y1="0%" x2="100%" y2="100%">
                  <stop offset="0%" stopColor="var(--accent-primary)" stopOpacity="0.16" />
                  <stop offset="55%" stopColor="var(--accent-indigo)" stopOpacity="0.08" />
                  <stop offset="100%" stopColor="var(--accent-primary)" stopOpacity="0" />
                </linearGradient>
                <linearGradient id="ambientWaveGradB" x1="100%" y1="0%" x2="0%" y2="100%">
                  <stop offset="0%" stopColor="var(--accent-primary)" stopOpacity="0.12" />
                  <stop offset="60%" stopColor="var(--accent-primary)" stopOpacity="0.03" />
                  <stop offset="100%" stopColor="transparent" stopOpacity="0" />
                </linearGradient>
              </defs>
              <path
                className="calm-silk-path calm-silk-path-a"
                d="M420,-60 C560,120 470,290 610,450 C740,600 660,760 820,960 L960,960 L960,-60 Z"
                fill="url(#ambientWaveGradA)"
              />
              <path
                className="calm-silk-path calm-silk-path-b"
                d="M520,-80 C660,150 560,340 700,520 C810,660 720,810 860,980 L980,980 L980,-80 Z"
                fill="url(#ambientWaveGradB)"
              />
            </svg>
          </div>

          <div className="calm-stage-scroll">
            <Header
              title={selectedComponentId ? t('detail_header_title') : metadata.title}
              subtitle={selectedComponentId ? t('detail_header_subtitle') : metadata.subtitle}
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
              isSidebarCollapsed={isSidebarCollapsed}
              onExpandSidebar={handleToggleSidebar}
            />
            <main className="app-main-content">
              <Suspense
                fallback={
                  <div className="calm-lazy-fallback" role="status" aria-live="polite">
                    <div className="calm-lazy-spinner" aria-hidden="true" />
                    <span>{t('care_maint_loading')}</span>
                  </div>
                }
              >
                {renderContent()}
              </Suspense>
            </main>
          </div>
        </div>
      </div>

      <GlobalModalsHost
        currentSection={currentSection}
        selectedComponentId={selectedComponentId}
        onClearSelectedComponent={() => setSelectedComponentId(null)}
        onSelectComponent={handleSelectComponent}
        onNavigate={(section) => handleNavigate(section)}
        onNavigateToCare={() => handleNavigate({ section: 'maintenance' })}
        onOpenWikiArticle={handleOpenWikiArticle}
        onTriggerImportFlow={triggerImportFlow}
        onExecuteCommand={handleExecuteCommand}
        onNotify={(type, text) => showNotification(type, text)}
        settings={settings}
        components={components}
        events={events}
        installedComponents={getInstalledComponents()}
        currentRigCost={currentRigCost}
        counts={{
          components: components.length,
          events: events.length,
          upgrades: upgrades.length,
          checkpoints: checkpoints.length,
        }}
        getComponentComputed={getComponentComputed}
        getComponentWarranty={getComponentWarranty}
        isMovementSelectorOpen={isMovementSelectorOpen}
        onCloseMovementSelector={handleCloseMovementSelector}
        onSelectUpgradeFromSelector={handleSelectUpgradeFromSelector}
        isSaleModalOpen={isSaleModalOpen}
        salePreSelectedComponent={salePreSelectedComponent}
        onCloseSaleModal={() => {
          setIsSaleModalOpen(false);
          setSalePreSelectedComponent(null);
        }}
        isExpenseModalOpen={isExpenseModalOpen}
        expensePreSelectedComponent={expensePreSelectedComponent}
        onCloseExpenseModal={() => {
          setIsExpenseModalOpen(false);
          setExpensePreSelectedComponent(null);
        }}
        isGiftModalOpen={isGiftModalOpen}
        giftPreSelectedComponent={giftPreSelectedComponent}
        onCloseGiftModal={() => {
          setIsGiftModalOpen(false);
          setGiftPreSelectedComponent(null);
        }}
        isDisposalModalOpen={isDisposalModalOpen}
        disposalPreSelectedComponent={disposalPreSelectedComponent}
        onCloseDisposalModal={() => {
          setIsDisposalModalOpen(false);
          setDisposalPreSelectedComponent(null);
        }}
        isCreateModalOpen={isCreateModalOpen}
        onCloseCreateModal={() => setIsCreateModalOpen(false)}
        componentToEdit={componentToEdit}
        onCloseEditModal={() => setComponentToEdit(null)}
        componentToDelete={componentToDelete}
        onCloseDeleteModal={() => setComponentToDelete(null)}
        isInstallModalOpen={isInstallModalOpen}
        installTargetCategory={installTargetCategory}
        installPreSelectedComponent={installPreSelectedComponent}
        onCloseInstallModal={() => {
          setIsInstallModalOpen(false);
          setInstallTargetCategory(null);
          setInstallPreSelectedComponent(null);
        }}
        componentToUninstall={componentToUninstall}
        onCloseUninstallModal={() => setComponentToUninstall(null)}
        replaceTarget={replaceTarget}
        onCloseReplaceModal={() => setReplaceTarget(null)}
        isUpgradeWizardOpen={isUpgradeWizardOpen}
        isUpgradeOpenedFromSelector={isUpgradeOpenedFromSelector}
        upgradeWizardPreSelectedOldComponent={upgradeWizardPreSelectedOldComponent}
        onCloseUpgradeWizard={() => {
          setIsUpgradeWizardOpen(false);
          setUpgradeWizardPreSelectedOldComponent(null);
          setIsUpgradeOpenedFromSelector(false);
        }}
        onBackFromUpgradeWizardToSelector={() => {
          setIsUpgradeWizardOpen(false);
          setIsUpgradeOpenedFromSelector(false);
          setIsMovementSelectorOpen(true);
        }}
        onUpgradeSuccess={(createdUpgrade) => {
          handleNavigate('upgrades');
          setCompletedUpgrade(createdUpgrade);
          setIsPostUpgradePromptOpen(true);
        }}
        isPostUpgradePromptOpen={isPostUpgradePromptOpen}
        onClosePostUpgradePrompt={() => {
          setIsPostUpgradePromptOpen(false);
          setCompletedUpgrade(null);
        }}
        onConfirmSavePostUpgradeCheckpoint={() => {
          setIsPostUpgradeCheckpointModalOpen(true);
        }}
        isPostUpgradeCheckpointModalOpen={isPostUpgradeCheckpointModalOpen}
        completedUpgrade={completedUpgrade}
        onClosePostUpgradeCheckpointModal={() => {
          setIsPostUpgradeCheckpointModalOpen(false);
          setCompletedUpgrade(null);
        }}
        isQuickSetupOpen={isQuickSetupOpen}
        onCloseQuickSetup={() => setIsQuickSetupOpen(false)}
        onQuickSetupCompleted={() => setCurrentSection('current-rig')}
        isRigExportOpen={isRigExportOpen}
        onCloseRigExport={() => setIsRigExportOpen(false)}
        isImportModalOpen={isImportModalOpen}
        importPreviewData={importPreviewData}
        importFileName={importFileName}
        isImporting={isImporting}
        onCloseImportModal={() => {
          setIsImportModalOpen(false);
          setImportPreviewData(null);
        }}
        onConfirmImport={handleConfirmImport}
        fileInputRef={fileInputRef}
        onFileSelect={handleFileSelect}
        listingTargetComponent={listingTargetComponent}
        listingReceiptCount={listingReceiptCount}
        onCloseListingModal={() => setListingTargetComponent(null)}
        isWhatsNewOpen={isWhatsNewOpen}
        onCloseWhatsNew={() => setIsWhatsNewOpen(false)}
        onOpenWhatsNew={() => setIsWhatsNewOpen(true)}
        updateInfo={updateInfo}
        isUpdatePromptOpen={isUpdatePromptOpen}
        onCloseUpdatePrompt={() => setIsUpdatePromptOpen(false)}
        updateInstallState={updateInstallState}
        onInstallUpdate={handleInstallUpdateFromPrompt}
        onSkipUpdateVersion={handleSkipUpdateVersion}
        isCommandPaletteOpen={isCommandPaletteOpen}
        onCloseCommandPalette={() => setIsCommandPaletteOpen(false)}
        isManualCheckpointOpen={isManualCheckpointOpen}
        onCloseManualCheckpoint={() => setIsManualCheckpointOpen(false)}
        isComparisonModalOpen={isComparisonModalOpen}
        comparisonSourceA={comparisonSourceA}
        comparisonSourceB={comparisonSourceB}
        onCloseComparisonModal={() => setIsComparisonModalOpen(false)}
        isGlobalMaintenanceModalOpen={isGlobalMaintenanceModalOpen}
        onCloseGlobalMaintenanceModal={() => setIsGlobalMaintenanceModalOpen(false)}
        isGlobalTuningModalOpen={isGlobalTuningModalOpen}
        onCloseGlobalTuningModal={() => setIsGlobalTuningModalOpen(false)}
        isAiAssistantOpen={isAiAssistantOpen}
        aiAssistantTab={aiAssistantTab}
        aiAssistantScenario={aiAssistantScenario}
        aiPendingImport={aiPendingImport}
        onCloseAiAssistant={() => {
          setIsAiAssistantOpen(false);
          setAiPendingImport(null);
        }}
        onOpenAiAssistant={(tab, sc) => handleOpenAiAssistant(tab, sc)}
        mcpBridgeStatus={mcpBridgeStatus}
        mcpPendingProposals={mcpPendingProposals}
        mcpPendingActions={mcpPendingActions}
        onToggleMcpBridge={handleToggleMcpBridge}
        onRefreshMcpBridge={refreshMcpBridge}
        onDismissMcpPatch={handleResolveMcpPatch}
        onResolveMcpPatch={handleResolveMcpPatch}
        onExecuteMcpWindowsAction={handleExecuteMcpWindowsAction}
        onDismissMcpWindowsAction={handleDismissMcpWindowsAction}
        onOpenWindowsToolsTab={() => {
          setIsAiAssistantOpen(false);
          handleNavigate({ section: 'maintenance', subTab: 'windows' });
        }}
      />
    </div>
  );
};
