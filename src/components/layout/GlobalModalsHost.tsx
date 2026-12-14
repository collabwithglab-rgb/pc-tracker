import React from 'react';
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
import { MaintenanceEntryModal } from '../maintenance/MaintenanceEntryModal';
import { TuningProfileModal } from '../maintenance/TuningProfileModal';
import { Toast } from '../common/Toast';
import { WhatsNewModal } from '../common/WhatsNewModal';
import { UpdatePromptModal } from '../common/UpdatePromptModal';
import { CommandPaletteModal } from '../commandPalette';
import { RigComparisonModal } from '../comparison';
import { AiAssistantModal, AiAssistantTab } from '../ai';
import {
  AiPromptScenario,
  AppSettings,
  CommandItem,
  Component,
  ComponentCategory,
  ComponentComputedState,
  ComponentEvent,
  ImportPreview,
  InstallEvent,
  McpBridgeStatus,
  McpPendingPatchProposal,
  McpPendingWindowsAction,
  NavSection,
  Upgrade,
  WarrantyInfo,
} from '../../types';
import { AppUpdateInfo } from '../../services';
import { APP_VERSION } from '../../constants/version';
import { useTranslation } from '../../locales';

export interface GlobalModalsHostProps {
  currentSection: NavSection;
  selectedComponentId: string | null;
  onClearSelectedComponent: () => void;
  onSelectComponent: (id: string, referrer?: NavSection) => void;
  onNavigate: (section: NavSection) => void;
  onNavigateToCare: () => void;
  onOpenWikiArticle: (articleId?: string) => void;
  onTriggerImportFlow: () => void;
  onExecuteCommand: (command: CommandItem) => void;
  onNotify: (type: 'success' | 'error', text: string) => void;

  // Store snapshots
  settings: AppSettings;
  components: Component[];
  events: ComponentEvent[];
  installedComponents: { component: Component; computed: ComponentComputedState; lastInstallEvent?: InstallEvent }[];
  currentRigCost: number;
  counts: {
    components: number;
    events: number;
    upgrades: number;
    checkpoints: number;
  };
  getComponentComputed: (id: string) => ComponentComputedState | undefined;
  getComponentWarranty: (id: string) => WarrantyInfo;

  // Movement selector
  isMovementSelectorOpen: boolean;
  onCloseMovementSelector: () => void;
  onSelectUpgradeFromSelector: () => void;

  // Sale / Expense / Gift / Disposal
  isSaleModalOpen: boolean;
  salePreSelectedComponent: Component | null;
  onCloseSaleModal: () => void;
  isExpenseModalOpen: boolean;
  expensePreSelectedComponent: Component | null;
  onCloseExpenseModal: () => void;
  isGiftModalOpen: boolean;
  giftPreSelectedComponent: Component | null;
  onCloseGiftModal: () => void;
  isDisposalModalOpen: boolean;
  disposalPreSelectedComponent: Component | null;
  onCloseDisposalModal: () => void;

  // Component CRUD
  isCreateModalOpen: boolean;
  onCloseCreateModal: () => void;
  componentToEdit: Component | null;
  onCloseEditModal: () => void;
  componentToDelete: Component | null;
  onCloseDeleteModal: () => void;

  // Install / Uninstall / Replace
  isInstallModalOpen: boolean;
  installTargetCategory: ComponentCategory | null;
  installPreSelectedComponent: Component | null;
  onCloseInstallModal: () => void;
  componentToUninstall: Component | null;
  onCloseUninstallModal: () => void;
  replaceTarget: { component: Component; lastInstallEvent?: InstallEvent } | null;
  onCloseReplaceModal: () => void;

  // Upgrade wizard & post-upgrade checkpoint prompt
  isUpgradeWizardOpen: boolean;
  isUpgradeOpenedFromSelector: boolean;
  upgradeWizardPreSelectedOldComponent: Component | null;
  onCloseUpgradeWizard: () => void;
  onBackFromUpgradeWizardToSelector: () => void;
  onUpgradeSuccess: (createdUpgrade: Upgrade) => void;
  isPostUpgradePromptOpen: boolean;
  onClosePostUpgradePrompt: () => void;
  onConfirmSavePostUpgradeCheckpoint: () => void;
  isPostUpgradeCheckpointModalOpen: boolean;
  completedUpgrade: Upgrade | null;
  onClosePostUpgradeCheckpointModal: () => void;

  // Quick setup / Rig export / Import backup
  isQuickSetupOpen: boolean;
  onCloseQuickSetup: () => void;
  onQuickSetupCompleted: () => void;
  isRigExportOpen: boolean;
  onCloseRigExport: () => void;
  isImportModalOpen: boolean;
  importPreviewData: ImportPreview | null;
  importFileName: string;
  isImporting: boolean;
  onCloseImportModal: () => void;
  onConfirmImport: () => Promise<void>;
  fileInputRef: React.RefObject<HTMLInputElement>;
  onFileSelect: (e: React.ChangeEvent<HTMLInputElement>) => Promise<void>;

  // Listing generator (single global mount — ARCH-03)
  listingTargetComponent: Component | null;
  listingReceiptCount: number;
  onCloseListingModal: () => void;

  // What's new & updater
  isWhatsNewOpen: boolean;
  onCloseWhatsNew: () => void;
  onOpenWhatsNew: () => void;
  updateInfo: AppUpdateInfo;
  isUpdatePromptOpen: boolean;
  onCloseUpdatePrompt: () => void;
  updateInstallState: { downloading: boolean; percent: number; error?: string };
  onInstallUpdate: () => Promise<void>;
  onSkipUpdateVersion: (version: string) => void;

  // Command palette, manual checkpoint, comparison, quick care modals
  isCommandPaletteOpen: boolean;
  onCloseCommandPalette: () => void;
  isManualCheckpointOpen: boolean;
  onCloseManualCheckpoint: () => void;
  isComparisonModalOpen: boolean;
  comparisonSourceA: string | undefined;
  comparisonSourceB: string | undefined;
  onCloseComparisonModal: () => void;
  isGlobalMaintenanceModalOpen: boolean;
  onCloseGlobalMaintenanceModal: () => void;
  isGlobalTuningModalOpen: boolean;
  onCloseGlobalTuningModal: () => void;

  // AI Assistant & Coding Agent Hub
  isAiAssistantOpen: boolean;
  aiAssistantTab: AiAssistantTab;
  aiAssistantScenario: AiPromptScenario;
  aiPendingImport: { text: string; fileName?: string; mcpProposalId?: string } | null;
  onCloseAiAssistant: () => void;
  onOpenAiAssistant: (tab?: AiAssistantTab, scenario?: AiPromptScenario) => void;
  mcpBridgeStatus: McpBridgeStatus | null;
  mcpPendingProposals: McpPendingPatchProposal[];
  mcpPendingActions: McpPendingWindowsAction[];
  onToggleMcpBridge: (enabled: boolean) => Promise<void>;
  onRefreshMcpBridge: () => Promise<void>;
  onDismissMcpPatch: (proposalId: string) => Promise<void>;
  onResolveMcpPatch: (proposalId: string) => Promise<void>;
  onExecuteMcpWindowsAction: (action: McpPendingWindowsAction) => Promise<void>;
  onDismissMcpWindowsAction: (actionProposalId: string) => Promise<void>;
  onOpenWindowsToolsTab: () => void;
}

export const GlobalModalsHost: React.FC<GlobalModalsHostProps> = ({
  currentSection,
  selectedComponentId,
  onClearSelectedComponent,
  onSelectComponent,
  onNavigateToCare,
  onOpenWikiArticle,
  onTriggerImportFlow,
  onExecuteCommand,
  onNotify,
  settings,
  components,
  events,
  installedComponents,
  currentRigCost,
  counts,
  getComponentComputed,
  getComponentWarranty,
  isMovementSelectorOpen,
  onCloseMovementSelector,
  onSelectUpgradeFromSelector,
  isSaleModalOpen,
  salePreSelectedComponent,
  onCloseSaleModal,
  isExpenseModalOpen,
  expensePreSelectedComponent,
  onCloseExpenseModal,
  isGiftModalOpen,
  giftPreSelectedComponent,
  onCloseGiftModal,
  isDisposalModalOpen,
  disposalPreSelectedComponent,
  onCloseDisposalModal,
  isCreateModalOpen,
  onCloseCreateModal,
  componentToEdit,
  onCloseEditModal,
  componentToDelete,
  onCloseDeleteModal,
  isInstallModalOpen,
  installTargetCategory,
  installPreSelectedComponent,
  onCloseInstallModal,
  componentToUninstall,
  onCloseUninstallModal,
  replaceTarget,
  onCloseReplaceModal,
  isUpgradeWizardOpen,
  isUpgradeOpenedFromSelector,
  upgradeWizardPreSelectedOldComponent,
  onCloseUpgradeWizard,
  onBackFromUpgradeWizardToSelector,
  onUpgradeSuccess,
  isPostUpgradePromptOpen,
  onClosePostUpgradePrompt,
  onConfirmSavePostUpgradeCheckpoint,
  isPostUpgradeCheckpointModalOpen,
  completedUpgrade,
  onClosePostUpgradeCheckpointModal,
  isQuickSetupOpen,
  onCloseQuickSetup,
  onQuickSetupCompleted,
  isRigExportOpen,
  onCloseRigExport,
  isImportModalOpen,
  importPreviewData,
  importFileName,
  isImporting,
  onCloseImportModal,
  onConfirmImport,
  fileInputRef,
  onFileSelect,
  listingTargetComponent,
  listingReceiptCount,
  onCloseListingModal,
  isWhatsNewOpen,
  onCloseWhatsNew,
  onOpenWhatsNew,
  updateInfo,
  isUpdatePromptOpen,
  onCloseUpdatePrompt,
  updateInstallState,
  onInstallUpdate,
  onSkipUpdateVersion,
  isCommandPaletteOpen,
  onCloseCommandPalette,
  isManualCheckpointOpen,
  onCloseManualCheckpoint,
  isComparisonModalOpen,
  comparisonSourceA,
  comparisonSourceB,
  onCloseComparisonModal,
  isGlobalMaintenanceModalOpen,
  onCloseGlobalMaintenanceModal,
  isGlobalTuningModalOpen,
  onCloseGlobalTuningModal,
  isAiAssistantOpen,
  aiAssistantTab,
  aiAssistantScenario,
  aiPendingImport,
  onCloseAiAssistant,
  onOpenAiAssistant,
  mcpBridgeStatus,
  mcpPendingProposals,
  mcpPendingActions,
  onToggleMcpBridge,
  onRefreshMcpBridge,
  onDismissMcpPatch,
  onResolveMcpPatch,
  onExecuteMcpWindowsAction,
  onDismissMcpWindowsAction,
  onOpenWindowsToolsTab,
}) => {
  const { t } = useTranslation();

  return (
    <>
      {/* Selettore Globale Operazioni "+ Nuovo Movimento" */}
      <MovementSelectorModal
        isOpen={isMovementSelectorOpen}
        onClose={onCloseMovementSelector}
        onSelectUpgrade={onSelectUpgradeFromSelector}
        onSuccessPurchase={(created) => {
          onSelectComponent(created.id, currentSection);
        }}
        onOpenWikiGuide={onOpenWikiArticle}
        onNavigateToCare={onNavigateToCare}
      />

      <SaleModal
        isOpen={isSaleModalOpen}
        onClose={onCloseSaleModal}
        preSelectedComponent={salePreSelectedComponent}
      />

      <ExtraExpenseModal
        isOpen={isExpenseModalOpen}
        onClose={onCloseExpenseModal}
        preSelectedComponent={expensePreSelectedComponent}
      />

      <GiftModal
        isOpen={isGiftModalOpen}
        onClose={onCloseGiftModal}
        preSelectedComponent={giftPreSelectedComponent}
      />

      <DisposalModal
        isOpen={isDisposalModalOpen}
        onClose={onCloseDisposalModal}
        preSelectedComponent={disposalPreSelectedComponent}
      />

      <ComponentFormModal
        isOpen={isCreateModalOpen}
        onClose={onCloseCreateModal}
        onSuccess={(created) => {
          onSelectComponent(created.id, currentSection);
        }}
      />

      <ComponentFormModal
        isOpen={Boolean(componentToEdit)}
        onClose={onCloseEditModal}
        componentToEdit={componentToEdit}
      />

      <DeleteConfirmModal
        isOpen={Boolean(componentToDelete)}
        onClose={onCloseDeleteModal}
        component={componentToDelete}
        onDeleted={() => {
          if (selectedComponentId === componentToDelete?.id) {
            onClearSelectedComponent();
          }
        }}
      />

      <InstallModal
        isOpen={isInstallModalOpen}
        onClose={onCloseInstallModal}
        preSelectedComponent={installPreSelectedComponent}
        targetCategory={installTargetCategory}
      />

      <UninstallModal
        isOpen={Boolean(componentToUninstall)}
        onClose={onCloseUninstallModal}
        component={componentToUninstall}
      />

      <ReplaceModal
        isOpen={Boolean(replaceTarget)}
        onClose={onCloseReplaceModal}
        oldComponent={replaceTarget?.component || null}
        lastInstallEvent={replaceTarget?.lastInstallEvent}
      />

      <UpgradeWizardModal
        isOpen={isUpgradeWizardOpen}
        onClose={onCloseUpgradeWizard}
        onBack={isUpgradeOpenedFromSelector ? onBackFromUpgradeWizardToSelector : undefined}
        preSelectedOldComponent={upgradeWizardPreSelectedOldComponent}
        onSuccess={onUpgradeSuccess}
      />

      <PostUpgradePromptModal
        isOpen={isPostUpgradePromptOpen}
        onClose={onClosePostUpgradePrompt}
        onConfirmSave={onConfirmSavePostUpgradeCheckpoint}
        upgradeTitle={t('appshell_checkpoint_default_upgrade_generic')}
      />

      <CheckpointModal
        isOpen={isPostUpgradeCheckpointModalOpen}
        onClose={onClosePostUpgradeCheckpointModal}
        initialName={
          completedUpgrade
            ? t('appshell_checkpoint_default_upgrade_dated', { date: completedUpgrade.date })
            : t('appshell_checkpoint_default_upgrade_generic')
        }
        position={completedUpgrade ? { date: completedUpgrade.date, boundary: 'end_of_day' } : undefined}
        relatedUpgradeId={completedUpgrade?.id}
        trigger="suggested_upgrade"
      />

      <QuickSetupModal
        isOpen={isQuickSetupOpen}
        onClose={onCloseQuickSetup}
        onCompleted={onQuickSetupCompleted}
        onImportBackup={onTriggerImportFlow}
        onOpenWikiGuide={onOpenWikiArticle}
        onOpenAiAssistant={() => onOpenAiAssistant('ask', 'setup_rig')}
      />

      <RigExportModal
        isOpen={isRigExportOpen}
        onClose={onCloseRigExport}
        installedComponents={installedComponents}
        rigName={settings.rigName}
        rigDescription={settings.rigDescription}
        buildYear={settings.buildYear}
        currentRigCost={currentRigCost}
        onNotify={onNotify}
        onOpenAiAssistant={() => onOpenAiAssistant('ask', 'update_and_upgrades')}
      />

      <ImportBackupModal
        isOpen={isImportModalOpen}
        onClose={onCloseImportModal}
        onConfirm={onConfirmImport}
        previewData={importPreviewData}
        fileName={importFileName}
        currentCounts={counts}
        isImporting={isImporting}
      />

      <input
        ref={fileInputRef}
        type="file"
        accept=".json,application/json"
        onChange={onFileSelect}
        style={{ display: 'none' }}
      />

      {/* Single global mount of ListingGeneratorModal (ARCH-03) */}
      {listingTargetComponent && getComponentComputed(listingTargetComponent.id) && (
        <ListingGeneratorModal
          isOpen={Boolean(listingTargetComponent)}
          onClose={onCloseListingModal}
          component={listingTargetComponent}
          computed={getComponentComputed(listingTargetComponent.id)!}
          events={events.filter((e) => e.componentId === listingTargetComponent.id)}
          warranty={getComponentWarranty(listingTargetComponent.id)}
          receiptCount={listingReceiptCount}
        />
      )}

      <WhatsNewModal
        isOpen={isWhatsNewOpen}
        onClose={onCloseWhatsNew}
        initialVersion={APP_VERSION}
        onOpenWikiArticle={(articleId) => onOpenWikiArticle(articleId)}
      />

      {updateInfo.available && (
        <UpdatePromptModal
          isOpen={isUpdatePromptOpen}
          onClose={onCloseUpdatePrompt}
          updateInfo={updateInfo}
          onInstallUpdate={onInstallUpdate}
          downloading={updateInstallState.downloading}
          percent={updateInstallState.percent}
          error={updateInstallState.error}
          onSkipVersion={onSkipUpdateVersion}
          onOpenChangelog={onOpenWhatsNew}
          onOpenWikiArticle={(articleId) => onOpenWikiArticle(articleId)}
        />
      )}

      <CommandPaletteModal
        isOpen={isCommandPaletteOpen}
        onClose={onCloseCommandPalette}
        onExecuteCommand={onExecuteCommand}
        components={components}
        getComputed={getComponentComputed}
      />

      <CheckpointModal
        isOpen={isManualCheckpointOpen}
        onClose={onCloseManualCheckpoint}
        initialName={t('appshell_checkpoint_default_manual')}
        trigger="manual"
      />

      <RigComparisonModal
        isOpen={isComparisonModalOpen}
        onClose={onCloseComparisonModal}
        initialSourceA={comparisonSourceA}
        initialSourceB={comparisonSourceB}
        onOpenComponentDetail={onSelectComponent}
      />

      <MaintenanceEntryModal
        isOpen={isGlobalMaintenanceModalOpen}
        onClose={onCloseGlobalMaintenanceModal}
      />

      <TuningProfileModal
        isOpen={isGlobalTuningModalOpen}
        onClose={onCloseGlobalTuningModal}
      />

      <AiAssistantModal
        isOpen={isAiAssistantOpen}
        onClose={onCloseAiAssistant}
        initialTab={aiAssistantTab}
        initialScenario={aiAssistantScenario}
        initialImportPayload={aiPendingImport}
        mcpBridgeStatus={mcpBridgeStatus}
        mcpPendingProposals={mcpPendingProposals}
        mcpPendingActions={mcpPendingActions}
        onToggleMcpBridge={onToggleMcpBridge}
        onRefreshMcpBridge={onRefreshMcpBridge}
        onDismissMcpPatch={onDismissMcpPatch}
        onResolveMcpPatch={onResolveMcpPatch}
        onExecuteMcpWindowsAction={onExecuteMcpWindowsAction}
        onDismissMcpWindowsAction={onDismissMcpWindowsAction}
        onOpenWindowsToolsTab={onOpenWindowsToolsTab}
      />

      <Toast />
    </>
  );
};
