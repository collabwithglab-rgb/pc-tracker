import React, { useState, useMemo, useEffect, useRef } from 'react';
import {
  Sparkles,
  Copy,
  Check,
  Upload,
  Terminal,
  AlertCircle,
  ArrowRight,
  Cpu,
  Activity,
  Sliders,
  ArrowUpRight,
  Trash2,
  FileUp,
  Plug,
} from 'lucide-react';
import { Modal } from '../common/Modal';
import {
  AiInboxPatchFile,
  AiPatchPlanResult,
  AiPatchValidationIssue,
  AiPromptScenario,
  McpBridgeStatus,
  McpPendingPatchProposal,
  McpPendingWindowsAction,
  SystemFactsInput,
} from '../../types';
import { usePCStore } from '../../store';
import { useTranslation } from '../../locales';
import {
  buildAiPrompt,
  buildAiRepairPrompt,
  compileSelectedAiPatch,
  planAiPatch,
} from '../../domain';
import {
  detectHardware,
  DetectedComponent,
  collectDesktopSystemFacts,
  pickAiPatchFileWithDialog,
  archiveAppliedInboxPatch,
  isDesktopApp,
} from '../../services';
import { AiPatchPreviewView } from './AiPatchPreviewView';
import { CodingAgentConnectTab } from './CodingAgentConnectTab';
import { LiveMcpBridgeTab } from './LiveMcpBridgeTab';

export type AiAssistantTab = 'ask' | 'import' | 'agents' | 'mcp';

export interface AiAssistantModalProps {
  isOpen: boolean;
  onClose: () => void;
  initialTab?: AiAssistantTab;
  initialScenario?: AiPromptScenario;
  initialImportPayload?: { text: string; fileName?: string; mcpProposalId?: string } | null;
  mcpBridgeStatus?: McpBridgeStatus | null;
  mcpPendingProposals?: McpPendingPatchProposal[];
  mcpPendingActions?: McpPendingWindowsAction[];
  onToggleMcpBridge?: (enabled: boolean) => Promise<void>;
  onRefreshMcpBridge?: () => Promise<void>;
  onDismissMcpPatch?: (proposalId: string) => Promise<void>;
  onResolveMcpPatch?: (proposalId: string) => Promise<void>;
  onExecuteMcpWindowsAction?: (action: McpPendingWindowsAction) => Promise<void>;
  onDismissMcpWindowsAction?: (actionProposalId: string) => Promise<void>;
  onOpenWindowsToolsTab?: () => void;
}

export const AiAssistantModal: React.FC<AiAssistantModalProps> = ({
  isOpen,
  onClose,
  initialTab = 'ask',
  initialScenario = 'setup_rig',
  initialImportPayload = null,
  mcpBridgeStatus = null,
  mcpPendingProposals = [],
  mcpPendingActions = [],
  onToggleMcpBridge = async () => {},
  onRefreshMcpBridge = async () => {},
  onDismissMcpPatch = async () => {},
  onResolveMcpPatch = async () => {},
  onExecuteMcpWindowsAction = async () => {},
  onDismissMcpWindowsAction = async () => {},
  onOpenWindowsToolsTab = () => {},
}) => {
  const {
    components,
    events,
    upgrades,
    maintenanceEntries,
    tuningProfiles,
    settings,
    applyAiPatch,
    showNotification,
  } = usePCStore();
  const { t, currentLocale } = useTranslation();

  const [activeTab, setActiveTab] = useState<AiAssistantTab>(initialTab);
  const [scenario, setScenario] = useState<AiPromptScenario>(initialScenario);
  const [includePrices, setIncludePrices] = useState<boolean>(true);
  const [includeHwScan, setIncludeHwScan] = useState<boolean>(false);
  const [includeDiagnostics, setIncludeDiagnostics] = useState<boolean>(false);

  const [detectedHw, setDetectedHw] = useState<DetectedComponent[]>([]);
  const [isScanningHw, setIsScanningHw] = useState<boolean>(false);
  const [capturedFacts, setCapturedFacts] = useState<SystemFactsInput | null>(null);
  const [isScanningDiag, setIsScanningDiag] = useState<boolean>(false);
  const [hasCopiedPrompt, setHasCopiedPrompt] = useState<boolean>(false);
  const [hasCopiedRepair, setHasCopiedRepair] = useState<boolean>(false);

  // Import & Preview State
  const [rawImportText, setRawImportText] = useState<string>('');
  const [activeInboxFileName, setActiveInboxFileName] = useState<string | null>(null);
  const [activeMcpProposalId, setActiveMcpProposalId] = useState<string | null>(null);
  const [planResult, setPlanResult] = useState<AiPatchPlanResult | null>(null);
  const [selectionIssues, setSelectionIssues] = useState<AiPatchValidationIssue[]>([]);
  const [selectedKeys, setSelectedKeys] = useState<Set<string>>(new Set());
  const [isApplying, setIsApplying] = useState<boolean>(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const copyPromptTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const copyRepairTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    return () => {
      if (copyPromptTimerRef.current) clearTimeout(copyPromptTimerRef.current);
      if (copyRepairTimerRef.current) clearTimeout(copyRepairTimerRef.current);
    };
  }, []);

  const patchContextState = useMemo(
    () => ({
      components,
      events,
      upgrades,
      maintenance: maintenanceEntries,
      tuningProfiles,
      settings,
    }),
    [components, events, upgrades, maintenanceEntries, tuningProfiles, settings]
  );

  // Sync initial props on modal open
  useEffect(() => {
    if (!isOpen) return;
    setActiveTab(initialTab);
    setScenario(initialScenario);
    setPlanResult(null);
    setSelectionIssues([]);
    setActiveInboxFileName(null);
    setActiveMcpProposalId(initialImportPayload?.mcpProposalId || null);
    setHasCopiedPrompt(false);
    setHasCopiedRepair(false);

    if (initialImportPayload && initialImportPayload.text) {
      setActiveTab('import');
      setRawImportText(initialImportPayload.text);
      const res = planAiPatch(initialImportPayload.text, patchContextState, { locale: currentLocale });
      setPlanResult(res);
      if (res.isValid) {
        setSelectedKeys(new Set(res.items.map((i) => i.itemKey)));
      }
    }
  }, [isOpen, initialTab, initialScenario, initialImportPayload]);

  const generatedPrompt = useMemo(
    () =>
      buildAiPrompt({
        components,
        events,
        upgrades,
        maintenance: maintenanceEntries,
        tuningProfiles,
        settings,
        scenario,
        locale: currentLocale,
        includePrices,
        detectedHardware: includeHwScan ? detectedHw : undefined,
        systemFacts: includeDiagnostics ? capturedFacts : undefined,
      }),
    [
      components,
      events,
      upgrades,
      maintenanceEntries,
      tuningProfiles,
      settings,
      scenario,
      currentLocale,
      includePrices,
      includeHwScan,
      detectedHw,
      includeDiagnostics,
      capturedFacts,
    ]
  );

  const handleScanHardware = async () => {
    setIsScanningHw(true);
    try {
      const items = await detectHardware();
      setDetectedHw(items);
      setIncludeHwScan(true);
    } finally {
      setIsScanningHw(false);
    }
  };

  const handleCaptureDiagnostics = async () => {
    setIsScanningDiag(true);
    try {
      const bundle = await collectDesktopSystemFacts();
      if (bundle.detectedHardware.length > 0 && detectedHw.length === 0) {
        setDetectedHw(bundle.detectedHardware);
      }
      setCapturedFacts(bundle.systemFacts);
      setIncludeDiagnostics(true);
    } finally {
      setIsScanningDiag(false);
    }
  };

  const handleCopyPrompt = async () => {
    try {
      await navigator.clipboard.writeText(generatedPrompt);
      setHasCopiedPrompt(true);
      if (copyPromptTimerRef.current) clearTimeout(copyPromptTimerRef.current);
      copyPromptTimerRef.current = setTimeout(() => setHasCopiedPrompt(false), 2000);
      showNotification('success', t('ai_toast_prompt_copied'));
    } catch {
      showNotification('error', t('ai_toast_patch_error', { error: 'Clipboard unavailable' }));
    }
  };

  const runValidationOnText = (
    text: string,
    inboxFileName: string | null = null,
    mcpProposalId: string | null = null
  ) => {
    setRawImportText(text);
    setActiveInboxFileName(inboxFileName);
    setActiveMcpProposalId(mcpProposalId);
    setSelectionIssues([]);
    const res = planAiPatch(text, patchContextState, { locale: currentLocale });
    setPlanResult(res);
    if (res.isValid) {
      setSelectedKeys(new Set(res.items.map((i) => i.itemKey)));
    }
  };

  const handleValidateClick = () => {
    runValidationOnText(rawImportText, activeInboxFileName, activeMcpProposalId);
  };

  const handleLoadPatchFile = async () => {
    if (isDesktopApp()) {
      const picked = await pickAiPatchFileWithDialog();
      if (picked.canceled) return;
      if (picked.success && picked.content) {
        runValidationOnText(picked.content, null);
        return;
      }
      if (picked.error) {
        showNotification('error', t('ai_toast_patch_error', { error: picked.error }));
        return;
      }
    }
    fileInputRef.current?.click();
  };

  const handleWebFileSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const text = await file.text();
      runValidationOnText(text, null);
    } finally {
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  const handleCopyRepairPrompt = async () => {
    if (!planResult || planResult.isValid) return;
    const repairText = buildAiRepairPrompt(planResult.issues, currentLocale);
    try {
      await navigator.clipboard.writeText(repairText);
      setHasCopiedRepair(true);
      if (copyRepairTimerRef.current) clearTimeout(copyRepairTimerRef.current);
      copyRepairTimerRef.current = setTimeout(() => setHasCopiedRepair(false), 2000);
      showNotification('success', t('ai_toast_repair_copied'));
    } catch {
      showNotification('error', t('ai_toast_patch_error', { error: 'Clipboard unavailable' }));
    }
  };

  const handleToggleItem = (key: string) => {
    setSelectionIssues([]);
    setSelectedKeys((prev) => {
      const next = new Set(prev);
      if (next.has(key)) next.delete(key);
      else next.add(key);
      return next;
    });
  };

  const handleConfirmApply = async () => {
    if (!planResult || !planResult.isValid) return;
    setIsApplying(true);
    try {
      const compiled = compileSelectedAiPatch(planResult, selectedKeys, patchContextState, {
        locale: currentLocale,
      });
      if (!compiled.isValid) {
        setSelectionIssues(compiled.issues);
        return;
      }
      setSelectionIssues([]);

      await applyAiPatch(compiled.commitPayload);

      if (activeInboxFileName && settings.aiWorkspacePath) {
        await archiveAppliedInboxPatch(settings.aiWorkspacePath, activeInboxFileName);
      }
      if (activeMcpProposalId) {
        await onResolveMcpPatch(activeMcpProposalId);
      }

      setPlanResult(null);
      setSelectionIssues([]);
      setRawImportText('');
      setActiveInboxFileName(null);
      setActiveMcpProposalId(null);
      onClose();
    } finally {
      setIsApplying(false);
    }
  };

  const handleSelectInboxPatch = (file: AiInboxPatchFile) => {
    setActiveTab('import');
    runValidationOnText(file.content, file.fileName, null);
  };

  const handleReviewMcpPatch = (proposal: McpPendingPatchProposal) => {
    setActiveTab('import');
    runValidationOnText(proposal.patchJson, null, proposal.proposalId);
  };

  const mcpPendingTotal = mcpPendingProposals.length + mcpPendingActions.length;

  if (!isOpen) return null;

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={t('ai_modal_title')}
      subtitle={t('ai_modal_subtitle')}
      maxWidth="780px"
    >
      <div className="ai-hub-root">
        {/* Top 3-Pillar Navigation Tabs */}
        <div className="ai-hub-tabs" role="tablist" aria-label={t('ai_modal_title')}>
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'ask'}
            className={`ai-hub-tab ${activeTab === 'ask' ? 'is-active' : ''}`}
            onClick={() => setActiveTab('ask')}
            id="tab-ai-ask"
          >
            <Sparkles size={15} />
            <span>{t('ai_tab_ask')}</span>
          </button>

          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'import'}
            className={`ai-hub-tab ${activeTab === 'import' ? 'is-active' : ''}`}
            onClick={() => setActiveTab('import')}
            id="tab-ai-import"
          >
            <Upload size={15} />
            <span>{t('ai_tab_import')}</span>
          </button>

          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'agents'}
            className={`ai-hub-tab ${activeTab === 'agents' ? 'is-active' : ''}`}
            onClick={() => setActiveTab('agents')}
            id="tab-ai-agents"
          >
            <Terminal size={15} />
            <span>{t('ai_tab_agents')}</span>
          </button>

          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'mcp'}
            className={`ai-hub-tab ${activeTab === 'mcp' ? 'is-active' : ''}`}
            onClick={() => setActiveTab('mcp')}
            id="tab-ai-mcp"
          >
            <Plug size={15} />
            <span>{t('ai_tab_mcp')}</span>
            {mcpPendingTotal > 0 && (
              <span className="ai-pill-badge">{mcpPendingTotal}</span>
            )}
          </button>
        </div>

        {/* TAB 1: ZERO-FRICTION ASK YOUR AI */}
        {activeTab === 'ask' && (
          <div className="ai-hub-root">
            <span className="ai-section-label">{t('ai_scenario_label')}</span>
            <div className="ai-scenario-grid">
              {(
                [
                  { id: 'setup_rig' as AiPromptScenario, icon: Cpu, title: t('ai_scenario_setup'), desc: t('ai_scenario_setup_desc') },
                  { id: 'update_and_upgrades' as AiPromptScenario, icon: ArrowUpRight, title: t('ai_scenario_updates'), desc: t('ai_scenario_updates_desc') },
                  { id: 'diagnostics_and_care' as AiPromptScenario, icon: Activity, title: t('ai_scenario_care'), desc: t('ai_scenario_care_desc') },
                  { id: 'preferences_and_routines' as AiPromptScenario, icon: Sliders, title: t('ai_scenario_prefs'), desc: t('ai_scenario_prefs_desc') },
                ]
              ).map((item) => {
                const Icon = item.icon;
                const active = scenario === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    className={`ai-scenario-card micro-press ${active ? 'is-active' : ''}`}
                    onClick={() => setScenario(item.id)}
                    id={`btn-ai-scenario-${item.id}`}
                  >
                    <span className="ai-scenario-title">
                      <Icon size={14} color={active ? 'var(--accent-primary)' : 'var(--text-muted)'} />
                      <span>{item.title}</span>
                    </span>
                    <span className="ai-scenario-desc">{item.desc}</span>
                  </button>
                );
              })}
            </div>

            {/* Context Options */}
            <div className="ai-options-bar">
              <label className="ai-check-label">
                <input
                  type="checkbox"
                  checked={includePrices}
                  onChange={(e) => setIncludePrices(e.target.checked)}
                />
                <span>{t('ai_opt_include_prices')}</span>
              </label>

              <button
                type="button"
                className="calm-pill-btn micro-press"
                onClick={handleScanHardware}
                disabled={isScanningHw}
                id="btn-ai-scan-hw"
              >
                <Cpu size={13} />
                <span>{isScanningHw ? t('ai_btn_scanning_hw') : t('ai_btn_scan_hw')}</span>
                {includeHwScan && detectedHw.length > 0 && (
                  <span className="ai-pill-badge">
                    {t('ai_hw_attached_badge', { count: detectedHw.length })}
                  </span>
                )}
              </button>

              <button
                type="button"
                className="calm-pill-btn micro-press"
                onClick={handleCaptureDiagnostics}
                disabled={isScanningDiag}
                id="btn-ai-scan-diag"
              >
                <Activity size={13} />
                <span>{isScanningDiag ? t('ai_btn_scanning_diag') : t('ai_btn_scan_diag')}</span>
                {includeDiagnostics && capturedFacts && (
                  <span className="ai-pill-badge">{t('ai_diag_attached_badge')}</span>
                )}
              </button>
            </div>

            {/* Live Prompt Preview */}
            <div className="ai-code-box">
              <div className="ai-code-header">
                <span className="ai-section-label">{t('ai_prompt_preview_title')}</span>
                <span className="ai-pill-badge">
                  {t('ai_prompt_chars', { count: generatedPrompt.length })}
                </span>
              </div>
              <pre className="ai-code-pre">{generatedPrompt}</pre>
            </div>

            {/* 3-Step Micro Guide */}
            <div className="ai-steps-strip">
              <span>{t('ai_how_it_works_step1')}</span>
              <span>{t('ai_how_it_works_step2')}</span>
              <span>{t('ai_how_it_works_step3')}</span>
            </div>

            {/* Actions */}
            <div className="ai-action-row">
              <div className="ai-action-group">
                <button
                  type="button"
                  className="btn btn-primary micro-press"
                  onClick={handleCopyPrompt}
                  id="btn-ai-copy-prompt"
                >
                  {hasCopiedPrompt ? <Check size={15} /> : <Copy size={15} />}
                  <span>{hasCopiedPrompt ? t('ai_btn_copied') : t('ai_btn_copy_prompt')}</span>
                </button>

                <button
                  type="button"
                  className="btn btn-secondary micro-press"
                  onClick={() => setActiveTab('import')}
                  id="btn-ai-goto-import"
                >
                  <span>{t('ai_btn_goto_import')}</span>
                  <ArrowRight size={14} />
                </button>
              </div>
            </div>
          </div>
        )}

        {/* TAB 2: DETERMINISTIC IMPORT & DIFF PREVIEW */}
        {activeTab === 'import' && (
          <>
            {planResult && planResult.isValid ? (
              <AiPatchPreviewView
                plan={planResult}
                selectedKeys={selectedKeys}
                selectionIssues={selectionIssues}
                onToggleItem={handleToggleItem}
                onSelectAll={() => {
                  setSelectionIssues([]);
                  setSelectedKeys(new Set(planResult.items.map((i) => i.itemKey)));
                }}
                onDeselectAll={() => {
                  setSelectionIssues([]);
                  setSelectedKeys(new Set());
                }}
                onBackToPaste={() => {
                  setSelectionIssues([]);
                  setPlanResult(null);
                }}
                onConfirmApply={handleConfirmApply}
                isApplying={isApplying}
              />
            ) : (
              <div className="ai-hub-root">
                <textarea
                  className="ai-textarea"
                  value={rawImportText}
                  onChange={(e) => setRawImportText(e.target.value)}
                  placeholder={t('ai_import_placeholder')}
                  aria-label={t('ai_tab_import')}
                  id="textarea-ai-patch-input"
                />

                {planResult && !planResult.isValid && (
                  <div className="ai-issues-box">
                    <div className="ai-issues-title">
                      <AlertCircle size={15} />
                      <span>
                        {t('ai_validation_failed_title', { count: planResult.issues.length })}
                      </span>
                    </div>
                    <ul className="ai-issues-list">
                      {planResult.issues.map((issue, idx) => (
                        <li key={idx}>
                          <code className="font-mono">[{issue.path}]</code> {issue.message}
                        </li>
                      ))}
                    </ul>
                    <div>
                      <button
                        type="button"
                        className="calm-pill-btn micro-press"
                        onClick={handleCopyRepairPrompt}
                        id="btn-ai-copy-repair"
                      >
                        {hasCopiedRepair ? <Check size={13} /> : <Copy size={13} />}
                        <span>
                          {hasCopiedRepair ? t('ai_btn_copied') : t('ai_btn_copy_repair_prompt')}
                        </span>
                      </button>
                    </div>
                  </div>
                )}

                <div className="ai-action-row">
                  <div className="ai-action-group">
                    <button
                      type="button"
                      className="btn btn-secondary micro-press"
                      onClick={handleLoadPatchFile}
                      id="btn-ai-load-patch-file"
                    >
                      <FileUp size={14} />
                      <span>{t('ai_btn_load_patch_file')}</span>
                    </button>

                    {rawImportText.length > 0 && (
                      <button
                        type="button"
                        className="btn btn-secondary micro-press"
                        onClick={() => {
                          setRawImportText('');
                          setPlanResult(null);
                          setActiveInboxFileName(null);
                          setActiveMcpProposalId(null);
                        }}
                      >
                        <Trash2 size={14} />
                        <span>{t('ai_btn_clear_input')}</span>
                      </button>
                    )}
                  </div>

                  <button
                    type="button"
                    className="btn btn-primary micro-press"
                    onClick={handleValidateClick}
                    id="btn-ai-validate-patch"
                  >
                    <Sparkles size={14} />
                    <span>{t('ai_btn_validate_patch')}</span>
                  </button>
                </div>
              </div>
            )}

            <input
              ref={fileInputRef}
              type="file"
              accept=".json,application/json"
              onChange={handleWebFileSelect}
              style={{ display: 'none' }}
            />
          </>
        )}

        {/* TAB 3: CODING AGENTS (ANTIGRAVITY / CLAUDE CODE / CODEX) */}
        {activeTab === 'agents' && (
          <CodingAgentConnectTab
            scenario={scenario}
            includePrices={includePrices}
            onSelectInboxPatch={handleSelectInboxPatch}
          />
        )}

        {/* TAB 4: LIVE MCP BRIDGE (STDIO + NAMED PIPE) */}
        {activeTab === 'mcp' && (
          <LiveMcpBridgeTab
            scenario={scenario}
            bridgeStatus={mcpBridgeStatus}
            pendingPatches={mcpPendingProposals}
            pendingActions={mcpPendingActions}
            onToggleBridge={onToggleMcpBridge}
            onRefreshBridge={onRefreshMcpBridge}
            onReviewPatch={handleReviewMcpPatch}
            onDismissPatch={onDismissMcpPatch}
            onExecuteWindowsAction={onExecuteMcpWindowsAction}
            onDismissWindowsAction={onDismissMcpWindowsAction}
            onOpenWindowsToolsTab={onOpenWindowsToolsTab}
          />
        )}
      </div>
    </Modal>
  );
};
