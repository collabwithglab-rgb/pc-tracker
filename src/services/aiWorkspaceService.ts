import { AiInboxPatchFile } from '../types';
import { isDesktopApp } from './desktopService';
import { detectHardware, DetectedComponent } from './hardwareDetectionService';
import { getSystemDiagnosticsSnapshot } from './diagnosticsService';
import { getMonitoringSnapshot } from './monitoringService';
import { scanStorageVolumes, getStorageSmartHealth } from './windowsToolsService';
import type { SystemDiagnosticsSnapshot, MonitoringSnapshot, SystemFactsInput } from '../types';

export interface WorkspaceDirectoryPickResult {
  success: boolean;
  canceled?: boolean;
  path?: string;
  error?: string;
}

export interface WorkspaceSyncResult {
  success: boolean;
  writtenCount: number;
  error?: string;
}

export interface WorkspaceInboxScanResult {
  success: boolean;
  files: AiInboxPatchFile[];
  error?: string;
}

export interface CollectedSystemFactsBundle {
  detectedHardware: DetectedComponent[];
  diagnosticsSnapshot: SystemDiagnosticsSnapshot | null;
  monitoringSnapshot: MonitoringSnapshot | null;
  systemFacts: SystemFactsInput | null;
}

function joinPath(base: string, ...segments: string[]): string {
  const sep = base.includes('\\') ? '\\' : '/';
  const cleanBase = base.replace(/[\\/]+$/, '');
  const cleanSegs = segments.map((s) => s.replace(/^[\\/]+|[\\/]+$/g, '').replace(/[\\/]+/g, sep));
  return [cleanBase, ...cleanSegs].filter(Boolean).join(sep);
}

/**
 * Opens native Windows directory chooser (Tauri) so the user selects their authorized AI Workspace folder.
 */
export async function pickAiWorkspaceDirectory(): Promise<WorkspaceDirectoryPickResult> {
  if (!isDesktopApp()) {
    return { success: false, canceled: false, error: 'Desktop environment required.' };
  }

  try {
    const { open } = await import('@tauri-apps/plugin-dialog');
    const selected = await open({
      directory: true,
      multiple: false,
    });
    if (!selected) {
      return { success: false, canceled: true };
    }
    const dirPath = typeof selected === 'string' ? selected : (selected as { path?: string })?.path || '';
    if (!dirPath) {
      return { success: false, canceled: true };
    }
    return { success: true, path: dirPath };
  } catch (err) {
    return { success: false, error: (err as Error).message };
  }
}

/**
 * Writes the generated AI Workspace files (AGENTS.md, CLAUDE.md, schema/, context/, skills/, inbox/) to disk.
 */
export async function syncAiWorkspaceToDisk(
  dirPath: string,
  files: Record<string, string>
): Promise<WorkspaceSyncResult> {
  if (!isDesktopApp()) {
    return { success: false, writtenCount: 0, error: 'Desktop environment required.' };
  }

  try {
    const { invoke } = await import('@tauri-apps/api/core');
    const written = await invoke<string[]>('ai_workspace_sync', {
      rootPath: dirPath,
      files,
    });
    return { success: true, writtenCount: Array.isArray(written) ? written.length : 0 };
  } catch (err) {
    return { success: false, writtenCount: 0, error: String((err as Error)?.message || err) };
  }
}

/**
 * Scans `<dirPath>/inbox` for pending `.pctracker-patch.json` (or `.json`) proposals created by a coding agent.
 */
export async function scanAiWorkspaceInbox(dirPath: string): Promise<WorkspaceInboxScanResult> {
  if (!isDesktopApp()) {
    return { success: false, files: [], error: 'Desktop environment required.' };
  }

  try {
    const { invoke } = await import('@tauri-apps/api/core');
    const entries = await invoke<Array<{ fileName: string; content: string }>>(
      'ai_workspace_scan_inbox',
      { rootPath: dirPath }
    );
    const patchFiles: AiInboxPatchFile[] = (entries || []).map((entry) => ({
      fileName: entry.fileName,
      filePath: joinPath(dirPath, 'inbox', entry.fileName),
      content: entry.content,
    }));

    patchFiles.sort((a, b) => b.fileName.localeCompare(a.fileName));
    return { success: true, files: patchFiles };
  } catch (err) {
    return { success: false, files: [], error: String((err as Error)?.message || err) };
  }
}

/**
 * Archives an applied inbox patch from `inbox/<fileName>` to `inbox/applied/<fileName>`.
 */
export async function archiveAppliedInboxPatch(dirPath: string, fileName: string): Promise<boolean> {
  if (!isDesktopApp() || !dirPath || !fileName) return false;
  try {
    const { invoke } = await import('@tauri-apps/api/core');
    await invoke<string>('ai_workspace_archive_patch', {
      rootPath: dirPath,
      fileName,
    });
    return true;
  } catch (err) {
    console.warn('[AI Workspace] Failed to archive applied patch:', err);
    return false;
  }
}

/**
 * Picks and reads a `.pctracker-patch.json` file using native Tauri dialog (or delegates to HTML input on web).
 */
export async function pickAiPatchFileWithDialog(): Promise<{
  success: boolean;
  canceled?: boolean;
  fileName?: string;
  content?: string;
  error?: string;
}> {
  if (!isDesktopApp()) {
    return { success: false, canceled: false };
  }

  try {
    const { open } = await import('@tauri-apps/plugin-dialog');
    const { readTextFile } = await import('@tauri-apps/plugin-fs');
    const selected = await open({
      multiple: false,
      directory: false,
      filters: [{ name: 'PC Tracker AI Patch (*.json)', extensions: ['json'] }],
    });
    if (!selected) {
      return { success: false, canceled: true };
    }
    const filePath = typeof selected === 'string' ? selected : (selected as { path?: string })?.path || '';
    if (!filePath) return { success: false, canceled: true };
    const content = await readTextFile(filePath);
    const fileName = filePath.split(/[\\/]/).pop() || 'patch.pctracker-patch.json';
    return { success: true, fileName, content };
  } catch (err) {
    return { success: false, error: (err as Error).message };
  }
}

/**
 * Collects real local hardware detection and read-only diagnostics/monitoring snapshots safely.
 */
export async function collectDesktopSystemFacts(): Promise<CollectedSystemFactsBundle> {
  const [detectedHardware, diagnosticsSnapshot, monitoringSnapshot, volumesRes, smartRes] =
    await Promise.all([
      detectHardware().catch(() => [] as DetectedComponent[]),
      getSystemDiagnosticsSnapshot().catch(() => null),
      getMonitoringSnapshot().catch(() => null),
      scanStorageVolumes().catch(() => null),
      getStorageSmartHealth(false).catch(() => null),
    ]);

  const systemFacts: SystemFactsInput = {
    drives: volumesRes?.data || [],
    smartDisks: smartRes?.data || [],
    diagnostics: diagnosticsSnapshot || undefined,
    monitoring: monitoringSnapshot || undefined,
  };

  return {
    detectedHardware,
    diagnosticsSnapshot,
    monitoringSnapshot,
    systemFacts,
  };
}
