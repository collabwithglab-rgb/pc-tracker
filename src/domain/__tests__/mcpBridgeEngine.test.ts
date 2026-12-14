import { describe, it, expect } from 'vitest';
import {
  buildMcpClientConfig,
  buildMcpLivePrompt,
  buildMcpSyncedRigState,
  getMcpWindowsActionMeta,
  MCP_WINDOWS_ACTION_CATALOG,
} from '../mcpBridgeEngine';
import { DEFAULT_SETTINGS, normalizeSettings } from '../../storage/storageService';
import { SUPPORTED_LOCALES } from '../../locales/registry';

describe('MCP Bridge Pure Domain Engine (Phase 3)', () => {
  it('builds sanitized McpSyncedRigState with chronological events and zero receipt blobs', () => {
    const synced = buildMcpSyncedRigState({
      components: [
        {
          id: 'cpu-1',
          name: 'Ryzen 7 9800X3D',
          brand: 'AMD',
          model: '9800X3D',
          category: 'cpu',
          powerRating: 120,
          createdAt: '2026-01-01T00:00:00.000Z',
          updatedAt: '2026-01-01T00:00:00.000Z',
        },
      ],
      events: [
        {
          id: 'ev-inst',
          componentId: 'cpu-1',
          type: 'INSTALL',
          date: '2026-01-05',
          slotOrLocation: 'AM5 Socket',
          createdAt: '2026-01-05T00:00:00.000Z',
        },
        {
          id: 'ev-buy',
          componentId: 'cpu-1',
          type: 'PURCHASE',
          date: '2026-01-02',
          price: 499,
          store: 'Amazon',
          createdAt: '2026-01-02T00:00:00.000Z',
        },
      ],
      upgrades: [],
      settings: {
        ...DEFAULT_SETTINGS,
        rigName: 'MCP Rig',
      },
    });

    expect(synced.rig.name).toBe('MCP Rig');
    expect(synced.components).toHaveLength(1);
    expect(synced.components[0].status).toBe('IN_USE');
    expect(synced.components[0].events?.map((e) => e.id)).toEqual(['ev-buy', 'ev-inst']);
    expect((synced as unknown as Record<string, unknown>).receipts).toBeUndefined();
  });

  it('generates valid 1-click MCP configs for Antigravity, Claude Code, and Codex with escaped Windows paths', () => {
    const exePath = 'C:\\Users\\Demo\\AppData\\Local\\PC Tracker\\pc-tracker.exe';

    const anti = buildMcpClientConfig({ agent: 'antigravity', executablePath: exePath });
    expect(anti.format).toBe('json');
    const antiParsed = JSON.parse(anti.snippet);
    expect(antiParsed.mcpServers['pc-tracker'].command).toBe(exePath);
    expect(antiParsed.mcpServers['pc-tracker'].args).toEqual(['--mcp-server']);

    const claude = buildMcpClientConfig({ agent: 'claude_code', executablePath: exePath });
    expect(claude.format).toBe('json');
    const claudeParsed = JSON.parse(claude.snippet);
    expect(claudeParsed.mcpServers['pc-tracker'].type).toBe('stdio');
    expect(claudeParsed.mcpServers['pc-tracker'].command).toBe(exePath);
    expect(claude.cliCommand).toContain('claude mcp add pc-tracker');

    const codex = buildMcpClientConfig({ agent: 'codex', executablePath: exePath });
    expect(codex.format).toBe('toml');
    expect(codex.snippet).toContain('[mcp_servers.pc-tracker]');
    expect(codex.snippet).toContain('args = ["--mcp-server"]');
    expect(codex.snippet).toContain('C:\\\\Users\\\\Demo\\\\AppData\\\\Local\\\\PC Tracker\\\\pc-tracker.exe');
    const codexStdJson = JSON.parse(codex.standardJsonSnippet);
    expect(codexStdJson.mcpServers['pc-tracker'].command).toBe(exePath);
    expect(codex.cliCommand).toContain('codex mcp add pc-tracker');
  });

  it('builds localized Live MCP session prompts across all 6 languages', () => {
    const prompts = SUPPORTED_LOCALES.map((locale) =>
      buildMcpLivePrompt({
        agent: 'claude_code',
        scenario: 'diagnostics_and_care',
        locale,
      })
    );

    expect(new Set(prompts).size).toBe(6);
    for (const p of prompts) {
      expect(p).toContain('propose_changeset');
      expect(p).toContain('propose_windows_action');
      expect(p).toContain('get_monitoring_snapshot');
    }
  });

  it('resolves all 14 allowlisted Windows actions and rejects unknown actions', () => {
    const keys = Object.keys(MCP_WINDOWS_ACTION_CATALOG);
    expect(keys).toHaveLength(14);
    expect(getMcpWindowsActionMeta('run_ssd_trim')?.requiresElevation).toBe(true);
    expect(getMcpWindowsActionMeta('clean_gpu_shader_cache')?.requiresElevation).toBe(false);
    expect(getMcpWindowsActionMeta('unknown_danger_tool')).toBeNull();
  });

  it('defaults AppSettings.mcpBridgeEnabled to true and normalizes explicit booleans', () => {
    expect(DEFAULT_SETTINGS.mcpBridgeEnabled).toBe(true);
    expect(normalizeSettings({}).mcpBridgeEnabled).toBe(true);
    expect(normalizeSettings({ mcpBridgeEnabled: false }).mcpBridgeEnabled).toBe(false);
    expect(normalizeSettings({ mcpBridgeEnabled: 'yes' as unknown as boolean }).mcpBridgeEnabled).toBe(true);
  });
});
