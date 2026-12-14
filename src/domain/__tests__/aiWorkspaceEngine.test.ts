import { describe, it, expect } from 'vitest';
import {
  buildAiChangeSetJsonSchema,
  buildAiWorkspaceFiles,
  buildCodingAgentPrompt,
  buildWebStarterBundleMarkdown,
  CODING_AGENT_TARGETS,
} from '../aiWorkspaceEngine';
import { DEFAULT_SETTINGS } from '../../storage/storageService';

describe('AI Workspace Engine (Coding Agents Bridge)', () => {
  it('generates a valid JSON Schema for AiChangeSet v1', () => {
    const schemaStr = buildAiChangeSetJsonSchema();
    const parsed = JSON.parse(schemaStr);

    expect(parsed.$schema).toContain('2020-12');
    expect(parsed.required).toContain('patchVersion');
    expect(parsed.properties.patchVersion.const).toBe(1);
    expect(parsed.properties.upsertComponents).toBeDefined();
    expect(parsed.properties.recordUpgrades).toBeDefined();
    expect(parsed.properties.upsertRoutines).toBeDefined();
    expect(parsed.$defs.eventDraft.properties.type.enum).toContain('PURCHASE');
    expect(parsed.$defs.eventDraft.properties.type.enum).toContain('DISPOSAL');
  });

  it('builds all required workspace files (AGENTS.md, CLAUDE.md, schema, context, skills, inbox) without receipts', () => {
    const files = buildAiWorkspaceFiles({
      components: [
        {
          id: 'cpu-1',
          name: 'Ryzen 7 9800X3D',
          brand: 'AMD',
          model: '9800X3D',
          category: 'cpu',
          createdAt: '2026-01-01T00:00:00.000Z',
          updatedAt: '2026-01-01T00:00:00.000Z',
        },
      ],
      events: [
        {
          id: 'ev-1',
          componentId: 'cpu-1',
          type: 'INSTALL',
          date: '2026-01-02',
          createdAt: '2026-01-02T00:00:00.000Z',
        },
      ],
      upgrades: [],
      settings: {
        ...DEFAULT_SETTINGS,
        rigName: 'Agent Test Rig',
      },
      includePrices: false,
    });

    expect(files['AGENTS.md']).toContain('Human-in-the-Loop');
    expect(files['AGENTS.md']).toContain('NEVER access or edit WebView2 IndexedDB binaries');
    expect(files['CLAUDE.md']).toContain('AGENTS.md');
    expect(files['schema/ai-changeset.schema.json']).toContain('"patchVersion"');
    expect(files['skills/setup-and-enrich-rig.md']).toContain('psu');
    expect(files['skills/diagnose-and-optimize.md']).toContain('upsertRoutines');
    expect(files['skills/log-upgrade-or-movement.md']).toContain('recordUpgrades');
    expect(files['inbox/README.md']).toContain('.pctracker-patch.json');

    const rigState = JSON.parse(files['context/rig-state.json']);
    expect(rigState.rig.name).toBe('Agent Test Rig');
    expect(rigState.components[0].id).toBe('cpu-1');
    expect(rigState.components[0].status).toBe('IN_USE');
    expect(rigState.financialSummary).toBeUndefined();
    expect(rigState.receipts).toBeUndefined();
  });

  it('generates agent-specific prompts for Antigravity, Claude Code and Codex', () => {
    for (const target of Object.keys(CODING_AGENT_TARGETS) as Array<keyof typeof CODING_AGENT_TARGETS>) {
      const prompt = buildCodingAgentPrompt({
        agent: target,
        workspacePath: 'C:\\Users\\Demo\\Documents\\PC-Tracker-AI',
        scenario: 'setup_rig',
        locale: 'en',
      });
      expect(prompt).toContain(CODING_AGENT_TARGETS[target].displayName);
      expect(prompt).toContain('C:\\Users\\Demo\\Documents\\PC-Tracker-AI');
      expect(prompt).toContain('AGENTS.md');
      expect(prompt).toContain('inbox/');
    }
  });

  it('packages workspace files cleanly into a single Web starter Markdown bundle', () => {
    const files = buildAiWorkspaceFiles({
      components: [],
      events: [],
      upgrades: [],
      settings: DEFAULT_SETTINGS,
    });
    const md = buildWebStarterBundleMarkdown(files);
    expect(md).toContain('## File: `AGENTS.md`');
    expect(md).toContain('## File: `schema/ai-changeset.schema.json`');
    expect(md).toContain('## File: `context/rig-state.json`');
  });
});
