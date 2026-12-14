import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import {
  buildWebFallbackMcpStatus,
  executeApprovedMcpWindowsAction,
  getMcpBridgeStatus,
  listMcpPendingProposals,
  listenToMcpBridgeEvents,
  resolveMcpPatchProposal,
  resolveMcpWindowsAction,
  setMcpBridgeEnabled,
  syncRigStateToMcpBridge,
} from '../mcpBridgeService';

const invokeMock = vi.fn();
const listenMock = vi.fn();

vi.mock('@tauri-apps/api/core', () => ({
  invoke: (...args: unknown[]) => invokeMock(...args),
}));

vi.mock('@tauri-apps/api/event', () => ({
  listen: (...args: unknown[]) => listenMock(...args),
}));

describe('MCP Bridge Service Adapter (Web Fallback & Desktop IPC)', () => {
  const win = globalThis as unknown as { window?: Record<string, unknown> };

  beforeEach(() => {
    invokeMock.mockReset();
    listenMock.mockReset();
    if (!win.window) win.window = {};
    delete win.window.__TAURI_INTERNALS__;
    delete win.window.__TAURI__;
  });

  afterEach(() => {
    if (win.window) {
      delete win.window.__TAURI_INTERNALS__;
      delete win.window.__TAURI__;
    }
  });

  it('returns deterministic Web fallbacks when running outside Tauri Desktop', async () => {
    const status = await getMcpBridgeStatus();
    expect(status.supported).toBe(false);
    expect(status.listening).toBe(false);
    expect(status.serverName).toBe('pc-tracker-mcp');

    const pending = await listMcpPendingProposals();
    expect(pending).toEqual({ patches: [], windowsActions: [] });

    expect(await resolveMcpPatchProposal('p-1')).toBe(false);
    expect(await resolveMcpWindowsAction('a-1')).toBe(false);

    const unlisten = await listenToMcpBridgeEvents({});
    expect(typeof unlisten).toBe('function');
    unlisten();
    expect(invokeMock).not.toHaveBeenCalled();
  });

  it('invokes Rust Tauri MCP commands and binds event listeners on Desktop', async () => {
    win.window!.__TAURI_INTERNALS__ = {};

    const mockStatus = {
      ...buildWebFallbackMcpStatus(),
      supported: true,
      enabled: true,
      listening: true,
    };
    invokeMock.mockResolvedValueOnce(undefined); // syncRigState
    invokeMock.mockResolvedValueOnce(mockStatus); // getStatus
    invokeMock.mockResolvedValueOnce({ ...mockStatus, enabled: false, listening: false }); // setEnabled
    invokeMock.mockResolvedValueOnce({ patches: [], windowsActions: [] }); // listPending
    invokeMock.mockResolvedValueOnce(true); // resolvePatch
    invokeMock.mockResolvedValueOnce(true); // resolveAction

    await syncRigStateToMcpBridge({
      exportedAt: '2026-12-14T21:00:00Z',
      rig: { name: 'Desktop Rig' },
      components: [],
      upgradesCount: 0,
      recentMaintenance: [],
      maintenanceRoutines: [],
      tuningProfiles: [],
    });
    expect(invokeMock).toHaveBeenCalledWith('mcp_sync_rig_state', expect.any(Object));

    expect((await getMcpBridgeStatus()).listening).toBe(true);
    expect((await setMcpBridgeEnabled(false)).enabled).toBe(false);
    expect(await listMcpPendingProposals()).toEqual({ patches: [], windowsActions: [] });
    expect(await resolveMcpPatchProposal('p-1')).toBe(true);
    expect(await resolveMcpWindowsAction('a-1')).toBe(true);

    const unsubMock = vi.fn();
    listenMock.mockResolvedValue(unsubMock);
    const cleanup = await listenToMcpBridgeEvents({
      onPatchProposal: vi.fn(),
      onWindowsAction: vi.fn(),
      onStatusChanged: vi.fn(),
    });
    expect(listenMock).toHaveBeenCalledTimes(3);
    cleanup();
    expect(unsubMock).toHaveBeenCalledTimes(3);
  });

  it('maps approved Tier 3 Windows actions safely and rejects unsupported ones', async () => {
    const okRes = await executeApprovedMcpWindowsAction(
      {
        actionProposalId: 'act-1',
        receivedAt: '2026-12-14T21:00:00Z',
        action: 'clean_gpu_shader_cache',
        reason: 'Clear shader cache',
        requiresElevation: false,
      },
      'en'
    );
    expect(okRes.status).toBe('success');

    const badRes = await executeApprovedMcpWindowsAction(
      {
        actionProposalId: 'act-bad',
        receivedAt: '2026-12-14T21:00:00Z',
        action: 'not_an_allowed_action',
        reason: 'Test',
        requiresElevation: true,
      },
      'en'
    );
    expect(badRes.status).toBe('not_supported');
  });
});
