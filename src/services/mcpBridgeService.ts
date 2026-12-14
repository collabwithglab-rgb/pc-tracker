import {
  McpBridgeStatus,
  McpPendingPatchProposal,
  McpPendingProposalsBundle,
  McpPendingWindowsAction,
  McpSyncedRigState,
  SupportedLocale,
  WindowsToolResult,
} from '../types';
import { APP_VERSION } from '../constants/version';
import { DEFAULT_MCP_WINDOWS_EXE_FALLBACK } from '../domain/mcpBridgeEngine';
import { isDesktopApp } from './desktopService';
import {
  runSsdTrim,
  cleanGpuShaderCache,
  verifySystemFiles,
  checkDiskReadonly,
  createRestorePoint,
  cleanComponentStore,
  enableUltimatePerformance,
  emptyRecycleBin,
  setHibernateEnabled,
  openDiskCleanup,
  openDisplaySettings,
  openSoundSettings,
  openStartupSettings,
  rebootToUefi,
} from './windowsToolsService';
import { translate } from '../locales/translator';

export function buildWebFallbackMcpStatus(): McpBridgeStatus {
  return {
    supported: false,
    enabled: false,
    listening: false,
    pipeName: '\\\\.\\pipe\\pc-tracker-mcp-local',
    executablePath: DEFAULT_MCP_WINDOWS_EXE_FALLBACK,
    serverName: 'pc-tracker-mcp',
    serverVersion: APP_VERSION,
    pendingProposalsCount: 0,
    pendingActionsCount: 0,
    totalRequestsServed: 0,
    lastRequestAt: null,
    lastError: null,
    rigStateSynced: false,
  };
}

export async function syncRigStateToMcpBridge(rigState: McpSyncedRigState): Promise<void> {
  if (!isDesktopApp()) return;
  try {
    const { invoke } = await import('@tauri-apps/api/core');
    await invoke<void>('mcp_sync_rig_state', { rigState });
  } catch (err) {
    console.warn('[MCP Bridge] Failed to sync rig state:', err);
  }
}

export async function getMcpBridgeStatus(): Promise<McpBridgeStatus> {
  if (!isDesktopApp()) {
    return buildWebFallbackMcpStatus();
  }
  try {
    const { invoke } = await import('@tauri-apps/api/core');
    return await invoke<McpBridgeStatus>('mcp_get_bridge_status');
  } catch (err) {
    return {
      ...buildWebFallbackMcpStatus(),
      supported: true,
      lastError: (err as Error).message,
    };
  }
}

export async function setMcpBridgeEnabled(enabled: boolean): Promise<McpBridgeStatus> {
  if (!isDesktopApp()) {
    return {
      ...buildWebFallbackMcpStatus(),
      enabled,
    };
  }
  try {
    const { invoke } = await import('@tauri-apps/api/core');
    return await invoke<McpBridgeStatus>('mcp_set_bridge_enabled', { enabled });
  } catch (err) {
    return {
      ...buildWebFallbackMcpStatus(),
      supported: true,
      enabled,
      lastError: (err as Error).message,
    };
  }
}

export async function listMcpPendingProposals(): Promise<McpPendingProposalsBundle> {
  if (!isDesktopApp()) {
    return { patches: [], windowsActions: [] };
  }
  try {
    const { invoke } = await import('@tauri-apps/api/core');
    return await invoke<McpPendingProposalsBundle>('mcp_list_pending_proposals');
  } catch {
    return { patches: [], windowsActions: [] };
  }
}

export async function resolveMcpPatchProposal(proposalId: string): Promise<boolean> {
  if (!isDesktopApp() || !proposalId) return false;
  try {
    const { invoke } = await import('@tauri-apps/api/core');
    return await invoke<boolean>('mcp_resolve_patch_proposal', { proposalId });
  } catch {
    return false;
  }
}

export async function resolveMcpWindowsAction(actionProposalId: string): Promise<boolean> {
  if (!isDesktopApp() || !actionProposalId) return false;
  try {
    const { invoke } = await import('@tauri-apps/api/core');
    return await invoke<boolean>('mcp_resolve_windows_action', { actionProposalId });
  } catch {
    return false;
  }
}

export interface McpBridgeEventHandlers {
  onPatchProposal?: (proposal: McpPendingPatchProposal) => void;
  onWindowsAction?: (action: McpPendingWindowsAction) => void;
  onStatusChanged?: (status: McpBridgeStatus) => void;
}

export async function listenToMcpBridgeEvents(
  handlers: McpBridgeEventHandlers
): Promise<() => void> {
  if (!isDesktopApp()) {
    return () => {};
  }

  try {
    const { listen } = await import('@tauri-apps/api/event');
    const unlisteners = await Promise.all([
      listen<McpPendingPatchProposal>('mcp://proposal-received', (ev) => {
        if (ev.payload) handlers.onPatchProposal?.(ev.payload);
      }),
      listen<McpPendingWindowsAction>('mcp://windows-action-proposed', (ev) => {
        if (ev.payload) handlers.onWindowsAction?.(ev.payload);
      }),
      listen<McpBridgeStatus>('mcp://bridge-status-changed', (ev) => {
        if (ev.payload) handlers.onStatusChanged?.(ev.payload);
      }),
    ]);

    return () => {
      for (const unlisten of unlisteners) {
        try {
          unlisten();
        } catch {
          // Ignore already disposed listener
        }
      }
    };
  } catch (err) {
    console.warn('[MCP Bridge] Event listener setup failed:', err);
    return () => {};
  }
}

/**
 * Executes an allowlisted Windows action ONLY after explicit user confirmation inside the PC Tracker UI.
 */
export async function executeApprovedMcpWindowsAction(
  proposal: McpPendingWindowsAction,
  locale: SupportedLocale = 'it'
): Promise<WindowsToolResult<unknown>> {
  const drive = proposal.driveLetter || 'C';

  switch (proposal.action) {
    case 'run_ssd_trim':
      return runSsdTrim(drive, locale);
    case 'clean_gpu_shader_cache':
      return cleanGpuShaderCache(locale);
    case 'verify_system_files':
      return verifySystemFiles(locale);
    case 'check_disk_readonly':
      return checkDiskReadonly(drive, locale);
    case 'create_restore_point':
      return createRestorePoint(proposal.description || undefined, locale);
    case 'clean_component_store':
      return cleanComponentStore(locale);
    case 'enable_ultimate_performance':
      return enableUltimatePerformance(locale);
    case 'empty_recycle_bin':
      return emptyRecycleBin(proposal.driveLetter || undefined, locale);
    case 'set_hibernate_enabled':
      return setHibernateEnabled(proposal.enabled ?? false, locale);
    case 'open_disk_cleanup':
      return openDiskCleanup(locale);
    case 'open_display_settings':
      return openDisplaySettings();
    case 'open_sound_settings':
      return openSoundSettings();
    case 'open_startup_settings':
      return openStartupSettings();
    case 'reboot_to_uefi':
      return rebootToUefi(locale);
    default:
      return {
        status: 'not_supported',
        message: translate(locale, 'ai_mcp_action_unsupported', { action: proposal.action }),
        durationMs: 0,
        requiresElevation: false,
      };
  }
}
