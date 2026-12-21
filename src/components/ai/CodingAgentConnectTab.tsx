import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  FolderOpen,
  RefreshCw,
  Copy,
  Check,
  Inbox,
  ShieldCheck,
  Terminal,
  Download,
  FileJson,
} from 'lucide-react';
import {
  AiInboxPatchFile,
  AiPromptScenario,
  CodingAgentTarget,
} from '../../types';
import { usePCStore } from '../../store';
import { useTranslation } from '../../locales';
import {
  buildAiWorkspaceFiles,
  buildCodingAgentPrompt,
  buildWebStarterBundleMarkdown,
  CODING_AGENT_TARGETS,
} from '../../domain';
import {
  isDesktopApp,
  pickAiWorkspaceDirectory,
  syncAiWorkspaceToDisk,
  scanAiWorkspaceInbox,
  collectDesktopSystemFacts,
  triggerWebDownload,
} from '../../services';

interface CodingAgentConnectTabProps {
  scenario: AiPromptScenario;
  includePrices: boolean;
  onSelectInboxPatch: (file: AiInboxPatchFile) => void;
}

const AGENT_LIST: CodingAgentTarget[] = ['antigravity', 'claude_code', 'codex'];

export const CodingAgentConnectTab: React.FC<CodingAgentConnectTabProps> = ({
  scenario,
  includePrices,
  onSelectInboxPatch,
}) => {
  const {
    components,
    events,
    upgrades,
    maintenanceEntries,
    tuningProfiles,
    settings,
    updateSettings,
    showNotification,
  } = usePCStore();
  const { t, currentLocale } = useTranslation();

  const [selectedAgent, setSelectedAgent] = useState<CodingAgentTarget>('antigravity');
  const [isSyncing, setIsSyncing] = useState(false);
  const [isScanningInbox, setIsScanningInbox] = useState(false);
  const [inboxFiles, setInboxFiles] = useState<AiInboxPatchFile[]>([]);
  const [hasCheckedInbox, setHasCheckedInbox] = useState(false);
  const [copiedPrompt, setCopiedPrompt] = useState(false);

  const desktop = isDesktopApp();
  const workspacePath = settings.aiWorkspacePath || '';
  const agentMeta = CODING_AGENT_TARGETS[selectedAgent];

  const agentPrompt = useMemo(
    () =>
      buildCodingAgentPrompt({
        agent: selectedAgent,
        workspacePath,
        scenario,
        locale: currentLocale,
      }),
    [selectedAgent, workspacePath, scenario, currentLocale]
  );

  const handleChooseFolder = async () => {
    const res = await pickAiWorkspaceDirectory();
    if (res.canceled) return;
    if (!res.success || !res.path) {
      if (res.error) showNotification('error', t('ai_agents_sync_error', { error: res.error }));
      return;
    }
    await updateSettings({ aiWorkspacePath: res.path });
    await handleSyncWorkspace(res.path);
  };

  const handleSyncWorkspace = async (overridePath?: string) => {
    const targetPath = overridePath || workspacePath;
    if (!targetPath) {
      await handleChooseFolder();
      return;
    }

    setIsSyncing(true);
    try {
      const factsBundle = await collectDesktopSystemFacts();
      const files = buildAiWorkspaceFiles({
        components,
        events,
        upgrades,
        maintenance: maintenanceEntries,
        tuningProfiles,
        settings,
        includePrices,
        detectedHardware: factsBundle.detectedHardware,
        diagnosticsSnapshot: factsBundle.diagnosticsSnapshot,
        monitoringSnapshot: factsBundle.monitoringSnapshot,
        systemFacts: factsBundle.systemFacts,
      });

      const syncRes = await syncAiWorkspaceToDisk(targetPath, files);
      if (!syncRes.success) {
        showNotification('error', t('ai_agents_sync_error', { error: syncRes.error || '' }));
        return;
      }

      showNotification('success', t('ai_agents_sync_success', { count: syncRes.writtenCount }));
    } catch (err) {
      showNotification('error', t('ai_agents_sync_error', { error: (err as Error).message }));
    } finally {
      setIsSyncing(false);
    }
  };

  const handleDownloadWebPack = () => {
    const files = buildAiWorkspaceFiles({
      components,
      events,
      upgrades,
      maintenance: maintenanceEntries,
      tuningProfiles,
      settings,
      includePrices,
    });
    const bundle = buildWebStarterBundleMarkdown(files);
    const today = new Date().toISOString().slice(0, 10);
    triggerWebDownload(`pc-tracker-ai-workspace-${today}.md`, bundle, 'text/markdown;charset=utf-8');
    showNotification('success', t('ai_agents_sync_success', { count: Object.keys(files).length }));
  };

  const handleScanInbox = async () => {
    if (!workspacePath) return;
    setIsScanningInbox(true);
    try {
      const res = await scanAiWorkspaceInbox(workspacePath);
      setHasCheckedInbox(true);
      if (!res.success) {
        showNotification('error', t('ai_agents_sync_error', { error: res.error || '' }));
        return;
      }
      setInboxFiles(res.files);
    } finally {
      setIsScanningInbox(false);
    }
  };

  const copyTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    return () => {
      if (copyTimerRef.current) clearTimeout(copyTimerRef.current);
    };
  }, []);

  const handleCopyAgentPrompt = async () => {
    try {
      await navigator.clipboard.writeText(agentPrompt);
      setCopiedPrompt(true);
      if (copyTimerRef.current) clearTimeout(copyTimerRef.current);
      copyTimerRef.current = setTimeout(() => setCopiedPrompt(false), 2000);
      showNotification('success', t('ai_toast_agent_prompt_copied', { agent: agentMeta.displayName }));
    } catch {
      showNotification('error', t('ai_agents_sync_error', { error: 'Clipboard unavailable' }));
    }
  };

  return (
    <div className="ai-hub-root">
      <p style={{ margin: 0, fontSize: '12.5px', color: 'var(--text-secondary)', lineHeight: 1.5 }}>
        {t('ai_agents_intro')}
      </p>

      {/* Client Selector */}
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
                id={`btn-ai-agent-${id}`}
              >
                <Terminal size={14} />
                <span>{meta.displayName}</span>
                <span className="ai-pill-badge">{meta.instructionFile}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Workspace Card */}
      <div className="ai-workspace-card">
        <div className="ai-action-row">
          <span className="ai-section-label">{t('ai_agents_workspace_title')}</span>
          <div className="ai-action-group">
            {desktop ? (
              <>
                <button
                  type="button"
                  className="calm-pill-btn micro-press"
                  onClick={handleChooseFolder}
                  disabled={isSyncing}
                  id="btn-ai-pick-workspace"
                >
                  <FolderOpen size={14} />
                  <span>{t('ai_agents_btn_pick_folder')}</span>
                </button>
                <button
                  type="button"
                  className="calm-pill-btn-primary micro-press"
                  onClick={() => handleSyncWorkspace()}
                  disabled={isSyncing}
                  id="btn-ai-sync-workspace"
                >
                  <RefreshCw size={14} className={isSyncing ? 'spin' : ''} />
                  <span>
                    {isSyncing ? t('ai_agents_btn_syncing') : t('ai_agents_btn_sync_workspace')}
                  </span>
                </button>
              </>
            ) : (
              <button
                type="button"
                className="calm-pill-btn-primary micro-press"
                onClick={handleDownloadWebPack}
                id="btn-ai-download-web-pack"
              >
                <Download size={14} />
                <span>{t('ai_agents_btn_download_pack')}</span>
              </button>
            )}
          </div>
        </div>

        {desktop ? (
          <div className="ai-workspace-path">
            {workspacePath || t('ai_agents_workspace_not_set')}
          </div>
        ) : (
          <div style={{ fontSize: '12px', color: 'var(--text-muted)', lineHeight: 1.45 }}>
            {t('ai_agents_web_notice')}
          </div>
        )}
      </div>

      {/* Ready-to-Run Agent Prompt */}
      <div className="ai-code-box">
        <div className="ai-code-header">
          <span className="ai-section-label">
            {t('ai_agents_prompt_title', { agent: agentMeta.displayName })}
          </span>
          <button
            type="button"
            className="calm-pill-btn micro-press"
            onClick={handleCopyAgentPrompt}
            id="btn-ai-copy-agent-prompt"
          >
            {copiedPrompt ? <Check size={13} color="var(--accent-emerald)" /> : <Copy size={13} />}
            <span>{copiedPrompt ? t('ai_btn_copied') : t('ai_agents_btn_copy_agent_prompt')}</span>
          </button>
        </div>
        <pre className="ai-code-pre">{agentPrompt}</pre>
      </div>

      {/* Inbox Proposals (Desktop) */}
      {desktop && workspacePath && (
        <div className="ai-workspace-card">
          <div className="ai-action-row">
            <span className="ai-section-label">{t('ai_agents_inbox_title')}</span>
            <button
              type="button"
              className="calm-pill-btn micro-press"
              onClick={handleScanInbox}
              disabled={isScanningInbox}
              id="btn-ai-scan-inbox"
            >
              <Inbox size={14} />
              <span>{t('ai_agents_btn_scan_inbox')}</span>
            </button>
          </div>

          {inboxFiles.length > 0 ? (
            <div className="ai-inbox-list">
              {inboxFiles.map((file) => (
                <div key={file.fileName} className="ai-inbox-row">
                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px', minWidth: 0 }}>
                    <FileJson size={15} color="var(--accent-primary)" style={{ flexShrink: 0 }} />
                    <span className="ai-diff-title font-mono">{file.fileName}</span>
                  </div>
                  <button
                    type="button"
                    className="calm-pill-btn-primary micro-press"
                    onClick={() => onSelectInboxPatch(file)}
                  >
                    {t('ai_agents_inbox_review_btn')}
                  </button>
                </div>
              ))}
            </div>
          ) : (
            hasCheckedInbox && (
              <span style={{ fontSize: '12px', color: 'var(--text-muted)' }}>
                {t('ai_agents_inbox_empty')}
              </span>
            )
          )}
        </div>
      )}

      {/* Human-in-the-Loop Safety Guarantee */}
      <div className="ai-safety-note">
        <ShieldCheck size={16} color="var(--accent-emerald)" style={{ flexShrink: 0, marginTop: '1px' }} />
        <span>{t('ai_agents_human_loop_note')}</span>
      </div>
    </div>
  );
};
