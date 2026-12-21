import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Check,
  Copy,
  Play,
  Plug,
  RefreshCw,
  ShieldAlert,
  ShieldCheck,
  Terminal,
  Wrench,
  X,
} from 'lucide-react';
import {
  AiPromptScenario,
  CodingAgentTarget,
  McpBridgeStatus,
  McpPendingPatchProposal,
  McpPendingWindowsAction,
} from '../../types';
import { usePCStore } from '../../store';
import { useTranslation } from '../../locales';
import {
  buildMcpClientConfig,
  buildMcpLivePrompt,
  CODING_AGENT_TARGETS,
  getMcpWindowsActionMeta,
} from '../../domain';
import { isDesktopApp } from '../../services';

interface LiveMcpBridgeTabProps {
  scenario: AiPromptScenario;
  bridgeStatus: McpBridgeStatus | null;
  pendingPatches: McpPendingPatchProposal[];
  pendingActions: McpPendingWindowsAction[];
  onToggleBridge: (enabled: boolean) => Promise<void>;
  onRefreshBridge: () => Promise<void>;
  onReviewPatch: (proposal: McpPendingPatchProposal) => void;
  onDismissPatch: (proposalId: string) => Promise<void>;
  onExecuteWindowsAction: (action: McpPendingWindowsAction) => Promise<void>;
  onDismissWindowsAction: (actionProposalId: string) => Promise<void>;
  onOpenWindowsToolsTab: () => void;
}

const AGENT_LIST: CodingAgentTarget[] = ['antigravity', 'claude_code', 'codex'];

export const LiveMcpBridgeTab: React.FC<LiveMcpBridgeTabProps> = ({
  scenario,
  bridgeStatus,
  pendingPatches,
  pendingActions,
  onToggleBridge,
  onRefreshBridge,
  onReviewPatch,
  onDismissPatch,
  onExecuteWindowsAction,
  onDismissWindowsAction,
  onOpenWindowsToolsTab,
}) => {
  const { settings, showNotification } = usePCStore();
  const { t, currentLocale } = useTranslation();

  const [selectedAgent, setSelectedAgent] = useState<CodingAgentTarget>('antigravity');
  const [isToggling, setIsToggling] = useState(false);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [armedActionId, setArmedActionId] = useState<string | null>(null);
  const [runningActionId, setRunningActionId] = useState<string | null>(null);

  const desktop = isDesktopApp();
  const isEnabled = settings.mcpBridgeEnabled !== false;
  const isListening = Boolean(desktop && isEnabled && bridgeStatus?.listening);
  const agentMeta = CODING_AGENT_TARGETS[selectedAgent];

  const clientConfig = useMemo(
    () =>
      buildMcpClientConfig({
        agent: selectedAgent,
        executablePath: bridgeStatus?.executablePath,
      }),
    [selectedAgent, bridgeStatus?.executablePath]
  );

  const livePrompt = useMemo(
    () =>
      buildMcpLivePrompt({
        agent: selectedAgent,
        scenario,
        locale: currentLocale,
      }),
    [selectedAgent, scenario, currentLocale]
  );

  const totalPending = pendingPatches.length + pendingActions.length;
  const copyTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    return () => {
      if (copyTimerRef.current) clearTimeout(copyTimerRef.current);
    };
  }, []);

  const copyText = async (key: string, value: string, toastMessage: string) => {
    try {
      await navigator.clipboard.writeText(value);
      setCopiedKey(key);
      if (copyTimerRef.current) clearTimeout(copyTimerRef.current);
      copyTimerRef.current = setTimeout(() => setCopiedKey((prev) => (prev === key ? null : prev)), 2000);
      showNotification('success', toastMessage);
    } catch {
      showNotification('error', t('ai_toast_patch_error', { error: 'Clipboard unavailable' }));
    }
  };

  const handleToggle = async () => {
    setIsToggling(true);
    try {
      await onToggleBridge(!isEnabled);
    } finally {
      setIsToggling(false);
    }
  };

  const handleRefresh = async () => {
    setIsRefreshing(true);
    try {
      await onRefreshBridge();
    } finally {
      setIsRefreshing(false);
    }
  };

  const handleConfirmAction = async (actionItem: McpPendingWindowsAction) => {
    if (armedActionId !== actionItem.actionProposalId) {
      setArmedActionId(actionItem.actionProposalId);
      return;
    }
    setRunningActionId(actionItem.actionProposalId);
    try {
      await onExecuteWindowsAction(actionItem);
      setArmedActionId(null);
    } finally {
      setRunningActionId(null);
    }
  };

  return (
    <div className="ai-hub-root">
      <p style={{ margin: 0, fontSize: '12.5px', color: 'var(--text-secondary)', lineHeight: 1.5 }}>
        {t('ai_mcp_intro')}
      </p>

      {/* Status & Local Pipe Card */}
      <div className="ai-workspace-card">
        <div className="ai-action-row">
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
            <Plug size={15} color={isListening ? 'var(--accent-emerald)' : 'var(--accent-primary)'} />
            <span className="ai-section-label">{t('ai_mcp_status_title')}</span>
            <span
              className={`ai-mcp-status-pill ${
                isListening ? 'is-online' : !desktop ? 'is-web' : 'is-offline'
              }`}
              id="mcp-bridge-status-pill"
            >
              <span className="ai-mcp-status-dot" />
              <span>
                {!desktop
                  ? t('ai_mcp_status_web')
                  : isListening
                  ? t('ai_mcp_status_listening')
                  : t('ai_mcp_status_disabled')}
              </span>
            </span>
          </div>

          <div className="ai-action-group">
            {bridgeStatus && bridgeStatus.totalRequestsServed > 0 && (
              <span className="ai-pill-badge">
                {t('ai_mcp_requests_served', { count: bridgeStatus.totalRequestsServed })}
              </span>
            )}
            <button
              type="button"
              className="calm-pill-btn micro-press"
              onClick={handleRefresh}
              disabled={isRefreshing}
              id="btn-mcp-refresh"
            >
              <RefreshCw size={13} className={isRefreshing ? 'spin' : ''} />
              <span>{t('ai_mcp_btn_refresh')}</span>
            </button>
          </div>
        </div>

        {/* Enable/Disable Toggle */}
        <div className="ai-mcp-switch-row">
          <div style={{ minWidth: 0 }}>
            <span style={{ fontSize: '13px', fontWeight: 600, color: 'var(--text-primary)', display: 'block' }}>
              {t('ai_mcp_toggle_label')}
            </span>
            <span style={{ fontSize: '11.5px', color: 'var(--text-muted)', display: 'block', marginTop: '2px' }}>
              {t('ai_mcp_toggle_desc')}
            </span>
          </div>
          <button
            type="button"
            role="switch"
            aria-checked={isEnabled}
            aria-label={t('ai_mcp_toggle_label')}
            className="settings-switch-btn"
            disabled={isToggling}
            onClick={handleToggle}
            id="switch-mcp-bridge-enabled"
          >
            <span className="settings-switch-track" aria-hidden="true">
              <span className="settings-switch-thumb" />
            </span>
            <span>{isEnabled ? 'ON' : 'OFF'}</span>
          </button>
        </div>

        {/* Pipe & Executable Metadata */}
        <div className="ai-mcp-meta-grid">
          <div className="ai-mcp-meta-item">
            <span className="ai-section-label">{t('ai_mcp_pipe_label')}</span>
            <code className="ai-workspace-path">{bridgeStatus?.pipeName || '\\\\.\\pipe\\pc-tracker-mcp-local'}</code>
          </div>
          <div className="ai-mcp-meta-item">
            <span className="ai-section-label">{t('ai_mcp_exe_label')}</span>
            <code className="ai-workspace-path">{clientConfig.standardJsonSnippet ? bridgeStatus?.executablePath || '%LOCALAPPDATA%\\PC Tracker\\pc-tracker.exe' : ''}</code>
          </div>
        </div>

        {bridgeStatus?.lastError && (
          <div className="ai-issues-box" style={{ padding: '8px 12px' }}>
            <span style={{ fontSize: '12px', color: 'var(--accent-ruby)' }}>{bridgeStatus.lastError}</span>
          </div>
        )}
      </div>

      {/* Live Incoming Queue (Tier 2 Patches & Tier 3 Windows Actions) */}
      <div className="ai-workspace-card">
        <div className="ai-action-row">
          <span className="ai-section-label">
            {t('ai_mcp_queue_title', { count: totalPending })}
          </span>
        </div>

        {totalPending === 0 ? (
          <span style={{ fontSize: '12px', color: 'var(--text-muted)', lineHeight: 1.45 }}>
            {t('ai_mcp_queue_empty')}
          </span>
        ) : (
          <div className="ai-inbox-list">
            {pendingPatches.map((patch) => (
              <div key={patch.proposalId} className="ai-mcp-queue-row">
                <div className="ai-diff-info">
                  <div style={{ display: 'flex', alignItems: 'center', gap: '6px', flexWrap: 'wrap' }}>
                    <span className="ai-kind-tag" data-kind="component_create">
                      {t('ai_mcp_badge_patch')}
                    </span>
                    {patch.agentName && <span className="ai-pill-badge">{patch.agentName}</span>}
                    <span className="ai-diff-title">{patch.summary || patch.proposalId}</span>
                  </div>
                  <span className="ai-diff-sub">{patch.receivedAt}</span>
                </div>

                <div className="ai-action-group">
                  <button
                    type="button"
                    className="calm-pill-btn micro-press"
                    onClick={() => onDismissPatch(patch.proposalId)}
                    title={t('ai_mcp_btn_dismiss')}
                  >
                    <X size={13} />
                    <span>{t('ai_mcp_btn_dismiss')}</span>
                  </button>
                  <button
                    type="button"
                    className="calm-pill-btn-primary micro-press"
                    onClick={() => onReviewPatch(patch)}
                    id={`btn-mcp-review-${patch.proposalId}`}
                  >
                    <span>{t('ai_mcp_btn_review_patch')}</span>
                  </button>
                </div>
              </div>
            ))}

            {pendingActions.map((act) => {
              const meta = getMcpWindowsActionMeta(act.action);
              const label = meta ? t(meta.labelKey) : act.action;
              const isArmed = armedActionId === act.actionProposalId;
              const isRunning = runningActionId === act.actionProposalId;
              return (
                <div key={act.actionProposalId} className="ai-mcp-queue-row is-action">
                  <div className="ai-diff-info">
                    <div style={{ display: 'flex', alignItems: 'center', gap: '6px', flexWrap: 'wrap' }}>
                      <span
                        className="ai-kind-tag"
                        data-kind={act.requiresElevation ? 'maintenance_add' : 'settings'}
                      >
                        {act.requiresElevation ? t('ai_mcp_badge_uac') : t('ai_mcp_badge_safe_action')}
                      </span>
                      {act.agentName && <span className="ai-pill-badge">{act.agentName}</span>}
                      <span className="ai-diff-title">
                        {label}
                        {act.driveLetter ? ` (${act.driveLetter}:)` : ''}
                      </span>
                    </div>
                    <span className="ai-mcp-action-reason">{act.reason}</span>
                    {act.description && (
                      <span className="ai-diff-sub">
                        {t('ai_mcp_action_description_label', { description: act.description })}
                      </span>
                    )}
                    {typeof act.enabled === 'boolean' && (
                      <span className="ai-diff-sub">
                        {act.enabled
                          ? t('ai_mcp_action_target_state_on')
                          : t('ai_mcp_action_target_state_off')}
                      </span>
                    )}
                    <span className="ai-diff-sub">{act.receivedAt}</span>
                  </div>

                  <div className="ai-action-group">
                    <button
                      type="button"
                      className="calm-pill-btn micro-press"
                      onClick={onOpenWindowsToolsTab}
                      title={t('ai_mcp_btn_open_care')}
                    >
                      <Wrench size={13} />
                      <span>{t('ai_mcp_btn_open_care')}</span>
                    </button>
                    <button
                      type="button"
                      className="calm-pill-btn micro-press"
                      onClick={() => {
                        setArmedActionId(null);
                        onDismissWindowsAction(act.actionProposalId);
                      }}
                    >
                      <X size={13} />
                      <span>{t('ai_mcp_btn_dismiss')}</span>
                    </button>
                    <button
                      type="button"
                      className={isArmed ? 'btn btn-primary micro-press' : 'calm-pill-btn-primary micro-press'}
                      disabled={isRunning || !desktop}
                      onClick={() => handleConfirmAction(act)}
                      id={`btn-mcp-run-${act.actionProposalId}`}
                    >
                      {isArmed ? <ShieldAlert size={13} /> : <Play size={13} />}
                      <span>{isArmed ? t('ai_mcp_btn_confirm_run') : t('ai_mcp_btn_run_action')}</span>
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* 1-Click MCP Client Registration */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
        <span className="ai-section-label">{t('ai_agents_select_client')}</span>
        <div className="ai-agent-pills" role="radiogroup" aria-label={t('ai_agents_select_client')}>
          {AGENT_LIST.map((id) => {
            const meta = CODING_AGENT_TARGETS[id];
            const active = selectedAgent === id;
            return (
              <button
                key={id}
                type="button"
                role="radio"
                aria-checked={active}
                className={`ai-agent-pill micro-press ${active ? 'is-active' : ''}`}
                onClick={() => setSelectedAgent(id)}
                id={`btn-mcp-agent-${id}`}
              >
                <Terminal size={14} />
                <span>{meta.displayName}</span>
              </button>
            );
          })}
        </div>
      </div>

      <div className="ai-code-box">
        <div className="ai-code-header">
          <div style={{ display: 'flex', flexDirection: 'column', gap: '2px', minWidth: 0 }}>
            <span className="ai-section-label">
              {t('ai_mcp_config_title', { agent: agentMeta.displayName })}
            </span>
            <span style={{ fontSize: '11px', color: 'var(--text-muted)', fontFamily: 'var(--font-mono)' }}>
              {t('ai_mcp_config_path_hint', { path: clientConfig.configPathHint })}
            </span>
          </div>

          <div className="ai-action-group">
            {clientConfig.format !== 'json' && (
              <button
                type="button"
                className="calm-pill-btn micro-press"
                onClick={() =>
                  copyText(
                    'std-json',
                    clientConfig.standardJsonSnippet,
                    t('ai_mcp_toast_config_copied', { agent: agentMeta.displayName })
                  )
                }
                id="btn-mcp-copy-std-json"
              >
                {copiedKey === 'std-json' ? <Check size={13} color="var(--accent-emerald)" /> : <Copy size={13} />}
                <span>{copiedKey === 'std-json' ? t('ai_btn_copied') : t('ai_mcp_btn_copy_json')}</span>
              </button>
            )}

            {clientConfig.cliCommand && (
              <button
                type="button"
                className="calm-pill-btn micro-press"
                onClick={() =>
                  copyText(
                    'cli',
                    clientConfig.cliCommand!,
                    t('ai_mcp_toast_config_copied', { agent: agentMeta.displayName })
                  )
                }
                id="btn-mcp-copy-cli"
              >
                {copiedKey === 'cli' ? <Check size={13} color="var(--accent-emerald)" /> : <Terminal size={13} />}
                <span>{copiedKey === 'cli' ? t('ai_btn_copied') : t('ai_mcp_btn_copy_cli')}</span>
              </button>
            )}

            <button
              type="button"
              className="calm-pill-btn-primary micro-press"
              onClick={() =>
                copyText(
                  'config',
                  clientConfig.snippet,
                  t('ai_mcp_toast_config_copied', { agent: agentMeta.displayName })
                )
              }
              id="btn-mcp-copy-config"
            >
              {copiedKey === 'config' ? <Check size={13} /> : <Copy size={13} />}
              <span>{copiedKey === 'config' ? t('ai_btn_copied') : t('ai_mcp_btn_copy_config')}</span>
            </button>
          </div>
        </div>
        <pre className="ai-code-pre">{clientConfig.snippet}</pre>
      </div>

      {/* Live MCP Session Prompt */}
      <div className="ai-code-box">
        <div className="ai-code-header">
          <span className="ai-section-label">
            {t('ai_mcp_live_prompt_title', { agent: agentMeta.displayName })}
          </span>
          <button
            type="button"
            className="calm-pill-btn micro-press"
            onClick={() =>
              copyText(
                'live-prompt',
                livePrompt,
                t('ai_toast_agent_prompt_copied', { agent: agentMeta.displayName })
              )
            }
            id="btn-mcp-copy-live-prompt"
          >
            {copiedKey === 'live-prompt' ? <Check size={13} color="var(--accent-emerald)" /> : <Copy size={13} />}
            <span>{copiedKey === 'live-prompt' ? t('ai_btn_copied') : t('ai_mcp_btn_copy_live_prompt')}</span>
          </button>
        </div>
        <pre className="ai-code-pre">{livePrompt}</pre>
      </div>

      {/* Human-in-the-Loop Safety Invariant */}
      <div className="ai-safety-note">
        <ShieldCheck size={16} color="var(--accent-emerald)" style={{ flexShrink: 0, marginTop: '1px' }} />
        <span>{t('ai_mcp_safety_note')}</span>
      </div>
    </div>
  );
};
