import { describe, it, expect, vi } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import * as fs from 'fs';
import * as path from 'path';

vi.mock('../../../store', () => ({
  usePCStore: () => ({
    components: [],
    events: [],
    upgrades: [],
    maintenanceEntries: [],
    tuningProfiles: [],
    settings: {
      rigName: 'Test Rig',
      rigDescription: '',
      language: 'en',
      currency: 'EUR',
      currencySymbol: '€',
      dateFormat: 'DD/MM/YYYY',
      uiDensity: 'comfortable',
      reducedMotion: 'system',
      accentColor: 'cyan',
      environmentTheme: 'obsidian',
      typographyPreset: 'default',
      defaultStartSection: 'dashboard',
      dashboardRecentCount: 7,
      showRigSynthesis: true,
      archiveDefaultSort: 'purchase_date_desc',
      archiveDefaultView: 'cards',
      confirmEventDeletion: true,
      autoCloseMovementModal: true,
      mcpBridgeEnabled: true,
    },
    applyAiPatch: vi.fn(async () => {}),
    updateSettings: vi.fn(async () => {}),
    showNotification: vi.fn(),
  }),
}));

import { AiAssistantModal } from '../AiAssistantModal';
import { LiveMcpBridgeTab } from '../LiveMcpBridgeTab';
import { I18nProvider } from '../../../locales';

describe('Live MCP Bridge UI & AiAssistantModal Integration', () => {
  it('renders 4 tabs including Live MCP with pending badge count', () => {
    const html = renderToStaticMarkup(
      <I18nProvider initialLocale="en">
        <AiAssistantModal
          isOpen={true}
          onClose={vi.fn()}
          initialTab="mcp"
          mcpPendingProposals={[
            {
              proposalId: 'mcp-patch-1',
              receivedAt: '2026-12-14T21:00:00Z',
              agentName: 'Claude Code',
              summary: 'Add Seasonic PSU',
              patchJson: '{"patchVersion":1}',
            },
          ]}
          mcpPendingActions={[
            {
              actionProposalId: 'mcp-act-1',
              receivedAt: '2026-12-14T21:01:00Z',
              agentName: 'Antigravity',
              action: 'run_ssd_trim',
              reason: 'Optimize primary NVMe volume',
              driveLetter: 'C',
              requiresElevation: true,
            },
          ]}
        />
      </I18nProvider>
    );

    expect(html).toContain('tab-ai-ask');
    expect(html).toContain('tab-ai-import');
    expect(html).toContain('tab-ai-agents');
    expect(html).toContain('tab-ai-mcp');
    expect(html).toContain('>2<');
    expect(html).toContain('mcp-bridge-status-pill');
    expect(html).toContain('btn-mcp-review-mcp-patch-1');
    expect(html).toContain('btn-mcp-run-mcp-act-1');
    expect(html).toContain('Optimize primary NVMe volume');
  });

  it('renders pipe name, executable path, switch control, and client selector buttons in LiveMcpBridgeTab', () => {
    const html = renderToStaticMarkup(
      <I18nProvider initialLocale="en">
        <LiveMcpBridgeTab
          scenario="setup_rig"
          bridgeStatus={{
            supported: true,
            enabled: true,
            listening: true,
            pipeName: '\\\\.\\pipe\\pc-tracker-mcp-demo',
            executablePath: 'C:\\Apps\\PC Tracker\\pc-tracker.exe',
            serverName: 'pc-tracker-mcp',
            serverVersion: '1.0.2',
            pendingProposalsCount: 0,
            pendingActionsCount: 0,
            totalRequestsServed: 12,
            rigStateSynced: true,
          }}
          pendingPatches={[]}
          pendingActions={[]}
          onToggleBridge={vi.fn(async () => {})}
          onRefreshBridge={vi.fn(async () => {})}
          onReviewPatch={vi.fn()}
          onDismissPatch={vi.fn(async () => {})}
          onExecuteWindowsAction={vi.fn(async () => {})}
          onDismissWindowsAction={vi.fn(async () => {})}
          onOpenWindowsToolsTab={vi.fn()}
        />
      </I18nProvider>
    );

    expect(html).toContain('switch-mcp-bridge-enabled');
    expect(html).toContain('role="switch"');
    expect(html).toContain('\\\\.\\pipe\\pc-tracker-mcp-demo');
    expect(html).toContain('C:\\Apps\\PC Tracker\\pc-tracker.exe');
    expect(html).toContain('btn-mcp-agent-antigravity');
    expect(html).toContain('btn-mcp-agent-claude_code');
    expect(html).toContain('btn-mcp-agent-codex');
    expect(html).toContain('btn-mcp-copy-config');
    expect(html).toContain('btn-mcp-copy-live-prompt');
  });

  it('keeps MCP Vanilla CSS free of left vertical colored border stripes', () => {
    const css = fs.readFileSync(path.join(process.cwd(), 'src', 'styles', 'components.css'), 'utf8');
    const mcpSection = css.slice(css.indexOf('.ai-mcp-status-pill'));
    expect(mcpSection).not.toMatch(/border-left\s*:/i);
  });
});
