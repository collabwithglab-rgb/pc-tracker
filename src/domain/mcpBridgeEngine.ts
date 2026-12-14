import {
  AiPromptScenario,
  CodingAgentTarget,
  ComponentEvent,
  McpClientConfigBundle,
  McpSyncedRigState,
  McpWindowsActionId,
  SupportedLocale,
} from '../types';
import { translate, type TranslationKey } from '../locales/translator';
import { buildCompactRigState, BuildAiContextSnapshotInput } from './aiContextEngine';
import { sortEventsChronologically } from './lifecycleEngine';
import { CODING_AGENT_TARGETS } from './aiWorkspaceEngine';

export const DEFAULT_MCP_WINDOWS_EXE_FALLBACK = '%LOCALAPPDATA%\\PC Tracker\\pc-tracker.exe';

export interface McpWindowsActionMeta {
  labelKey: TranslationKey;
  requiresElevation: boolean;
}

export const MCP_WINDOWS_ACTION_CATALOG: Record<McpWindowsActionId, McpWindowsActionMeta> = {
  run_ssd_trim: { labelKey: 'ai_mcp_act_run_ssd_trim', requiresElevation: true },
  clean_gpu_shader_cache: { labelKey: 'ai_mcp_act_clean_gpu_shader_cache', requiresElevation: false },
  verify_system_files: { labelKey: 'ai_mcp_act_verify_system_files', requiresElevation: true },
  check_disk_readonly: { labelKey: 'ai_mcp_act_check_disk_readonly', requiresElevation: true },
  create_restore_point: { labelKey: 'ai_mcp_act_create_restore_point', requiresElevation: true },
  clean_component_store: { labelKey: 'ai_mcp_act_clean_component_store', requiresElevation: true },
  enable_ultimate_performance: { labelKey: 'ai_mcp_act_enable_ultimate_performance', requiresElevation: true },
  empty_recycle_bin: { labelKey: 'ai_mcp_act_empty_recycle_bin', requiresElevation: false },
  set_hibernate_enabled: { labelKey: 'ai_mcp_act_set_hibernate_enabled', requiresElevation: true },
  open_disk_cleanup: { labelKey: 'ai_mcp_act_open_disk_cleanup', requiresElevation: false },
  open_display_settings: { labelKey: 'ai_mcp_act_open_display_settings', requiresElevation: false },
  open_sound_settings: { labelKey: 'ai_mcp_act_open_sound_settings', requiresElevation: false },
  open_startup_settings: { labelKey: 'ai_mcp_act_open_startup_settings', requiresElevation: false },
  reboot_to_uefi: { labelKey: 'ai_mcp_act_reboot_to_uefi', requiresElevation: true },
};

export function getMcpWindowsActionMeta(action: string): McpWindowsActionMeta | null {
  return (MCP_WINDOWS_ACTION_CATALOG as Record<string, McpWindowsActionMeta>)[action] || null;
}

/**
 * Builds the sanitized compact state snapshot synced from IndexedDB to the Rust Named Pipe IPC cache.
 * Binary receipt blobs are strictly excluded.
 */
export function buildMcpSyncedRigState(input: BuildAiContextSnapshotInput): McpSyncedRigState {
  const compact = buildCompactRigState({
    ...input,
    includePrices: true,
  });

  const eventsByComp = new Map<string, ComponentEvent[]>();
  for (const ev of input.events) {
    const arr = eventsByComp.get(ev.componentId) || [];
    arr.push(ev);
    eventsByComp.set(ev.componentId, arr);
  }

  const enrichedComponents = compact.components.map((c) => {
    const compEvents = sortEventsChronologically(eventsByComp.get(c.id) || []).map((ev) => ({
      id: ev.id,
      type: ev.type,
      date: ev.date,
      ...(ev.type === 'PURCHASE' || ev.type === 'SALE' ? { price: ev.price } : {}),
      ...(ev.type === 'EXTRA_EXPENSE' ? { amount: ev.amount } : {}),
      ...(ev.type === 'INSTALL' && ev.slotOrLocation ? { slotOrLocation: ev.slotOrLocation } : {}),
      ...(ev.type === 'UNINSTALL' ? { reason: ev.reason } : {}),
      ...(ev.type === 'PURCHASE' && ev.store ? { store: ev.store } : {}),
      ...(ev.type === 'PURCHASE' && ev.warrantyExpiryDate
        ? { warrantyExpiryDate: ev.warrantyExpiryDate }
        : {}),
      ...(ev.type === 'SALE' && ev.platform ? { platform: ev.platform } : {}),
    }));

    return {
      ...c,
      events: compEvents,
    };
  });

  return {
    exportedAt: compact.exportedAt,
    rig: compact.rig as unknown as Record<string, unknown>,
    financialSummary: compact.financialSummary as unknown as Record<string, unknown> | undefined,
    components: enrichedComponents,
    upgradesCount: compact.upgradesCount,
    recentMaintenance: compact.recentMaintenance as unknown as Array<Record<string, unknown>>,
    maintenanceRoutines: compact.maintenanceRoutines as unknown as Array<Record<string, unknown>>,
    tuningProfiles: compact.tuningProfiles as unknown as Array<Record<string, unknown>>,
    healthSummary: input.healthReport
      ? {
          healthScore: input.healthReport.healthScore,
          overallStatus: input.healthReport.overallStatus,
          findingsCount: input.healthReport.findings.length,
        }
      : null,
  };
}

function normalizeExePath(executablePath?: string): string {
  const trimmed = (executablePath || '').trim();
  return trimmed.length > 0 ? trimmed : DEFAULT_MCP_WINDOWS_EXE_FALLBACK;
}

function escapeTomlBasicString(value: string): string {
  return value.replace(/\\/g, '\\\\').replace(/"/g, '\\"');
}

/**
 * Generates ready-to-paste MCP server registration snippets for Antigravity, Claude Code, and Codex.
 */
export function buildMcpClientConfig(options: {
  agent: CodingAgentTarget;
  executablePath?: string;
}): McpClientConfigBundle {
  const exePath = normalizeExePath(options.executablePath);
  const meta = CODING_AGENT_TARGETS[options.agent];

  const standardJsonSnippet = JSON.stringify(
    {
      mcpServers: {
        'pc-tracker': {
          command: exePath,
          args: ['--mcp-server'],
        },
      },
    },
    null,
    2
  );

  if (options.agent === 'antigravity') {
    return {
      agent: 'antigravity',
      displayName: meta.displayName,
      configPathHint: '~/.gemini/antigravity/mcp_config.json',
      format: 'json',
      snippet: standardJsonSnippet,
      standardJsonSnippet,
    };
  }

  if (options.agent === 'claude_code') {
    const claudeSnippet = JSON.stringify(
      {
        mcpServers: {
          'pc-tracker': {
            type: 'stdio',
            command: exePath,
            args: ['--mcp-server'],
          },
        },
      },
      null,
      2
    );

    return {
      agent: 'claude_code',
      displayName: meta.displayName,
      configPathHint: '.mcp.json / ~/.claude.json',
      format: 'json',
      snippet: claudeSnippet,
      standardJsonSnippet,
      cliCommand: `claude mcp add pc-tracker -- "${exePath}" --mcp-server`,
    };
  }

  const codexToml = [
    '[mcp_servers.pc-tracker]',
    `command = "${escapeTomlBasicString(exePath)}"`,
    'args = ["--mcp-server"]',
  ].join('\n');

  return {
    agent: 'codex',
    displayName: meta.displayName,
    configPathHint: '~/.codex/config.toml',
    format: 'toml',
    snippet: codexToml,
    standardJsonSnippet,
    cliCommand: `codex mcp add pc-tracker -- "${exePath}" --mcp-server`,
  };
}

/**
 * Generates a 1-click prompt instructing Antigravity, Claude Code, or Codex to query PC Tracker's Live MCP tools.
 */
export function buildMcpLivePrompt(options: {
  agent: CodingAgentTarget;
  scenario: AiPromptScenario;
  locale?: SupportedLocale;
}): string {
  const locale = options.locale || 'it';
  const goalKey: TranslationKey =
    options.scenario === 'setup_rig'
      ? 'ai_scenario_setup_desc'
      : options.scenario === 'update_and_upgrades'
      ? 'ai_scenario_updates_desc'
      : options.scenario === 'diagnostics_and_care'
      ? 'ai_scenario_care_desc'
      : 'ai_scenario_prefs_desc';

  const goal = translate(locale, goalKey);
  const meta = CODING_AGENT_TARGETS[options.agent];
  const body = translate(locale, 'ai_mcp_live_prompt_template', { goal });

  return `[${meta.displayName} | Live MCP Bridge: pc-tracker]\n${body}`;
}
