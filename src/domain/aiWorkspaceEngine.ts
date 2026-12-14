import {
  AI_PATCH_SCHEMA_VERSION,
  AiPromptScenario,
  CodingAgentTarget,
  SupportedLocale,
  SystemHealthReport,
  SystemFactsInput,
  MonitoringSnapshot,
  SystemDiagnosticsSnapshot,
} from '../types';
import type { DetectedComponent } from '../services/hardwareDetectionService';
import { buildCompactRigState, BuildAiContextSnapshotInput } from './aiContextEngine';
import { translate } from '../locales/translator';
import { APP_VERSION } from '../constants/version';

export interface BuildAiWorkspaceInput extends BuildAiContextSnapshotInput {
  detectedHardware?: DetectedComponent[];
  diagnosticsSnapshot?: SystemDiagnosticsSnapshot | null;
  monitoringSnapshot?: MonitoringSnapshot | null;
  healthReport?: SystemHealthReport | null;
  systemFacts?: SystemFactsInput | null;
}

export interface CodingAgentMeta {
  id: CodingAgentTarget;
  displayName: string;
  instructionFile: string;
}

export const CODING_AGENT_TARGETS: Record<CodingAgentTarget, CodingAgentMeta> = {
  antigravity: {
    id: 'antigravity',
    displayName: 'Antigravity',
    instructionFile: 'AGENTS.md',
  },
  claude_code: {
    id: 'claude_code',
    displayName: 'Claude Code',
    instructionFile: 'CLAUDE.md',
  },
  codex: {
    id: 'codex',
    displayName: 'Codex',
    instructionFile: 'AGENTS.md',
  },
};

/**
 * Generates the formal JSON Schema (Draft 2020-12) for AiChangeSet v1.
 * Produced programmatically so zero static .json files live under public/ or dist/.
 */
export function buildAiChangeSetJsonSchema(): string {
  const schema = {
    $schema: 'https://json-schema.org/draft/2020-12/schema',
    $id: 'https://pc-tracker.local/schema/ai-changeset-v1.schema.json',
    title: 'PC Tracker AiChangeSet v1',
    description:
      'Deterministic patch payload consumed by PC Tracker to safely update IndexedDB via user-approved preview.',
    type: 'object',
    required: ['patchVersion'],
    additionalProperties: false,
    properties: {
      patchVersion: { const: AI_PATCH_SCHEMA_VERSION },
      mode: {
        type: 'string',
        enum: ['merge', 'replace_rig_data'],
        default: 'merge',
      },
      summary: { type: 'string', maxLength: 240 },
      generatedBy: { type: 'string', maxLength: 80 },
      settingsPatch: {
        type: 'object',
        additionalProperties: false,
        properties: {
          rigName: { type: 'string', maxLength: 80 },
          rigDescription: { type: 'string', maxLength: 200 },
          buildYear: { type: 'integer', minimum: 1990, maximum: 2100 },
          uiMode: { type: 'string', enum: ['overview', 'detailed'] },
          language: { type: 'string', enum: ['it', 'en', 'es', 'fr', 'de', 'zh'] },
          currency: { type: 'string', enum: ['EUR', 'USD', 'GBP', 'CHF', 'JPY', 'CNY', 'CAD', 'AUD'] },
          dateFormat: { type: 'string', enum: ['DD/MM/YYYY', 'YYYY-MM-DD'] },
          uiDensity: { type: 'string', enum: ['comfortable', 'compact'] },
          reducedMotion: { type: 'string', enum: ['system', 'always', 'never'] },
          accentColor: { type: 'string', enum: ['cyan', 'arctic', 'violet', 'emerald', 'amber', 'crimson'] },
          environmentTheme: { type: 'string', enum: ['obsidian', 'graphite', 'slate', 'midnight', 'carbon'] },
          typographyPreset: { type: 'string', enum: ['default', 'minimal', 'system'] },
          defaultStartSection: { type: 'string', enum: ['dashboard', 'current-rig', 'archive'] },
          dashboardRecentCount: { type: 'integer', enum: [5, 7, 10, 15] },
          showRigSynthesis: { type: 'boolean' },
          archiveDefaultSort: { type: 'string', enum: ['purchase_date_desc', 'name_asc', 'cost_desc'] },
          archiveDefaultView: { type: 'string', enum: ['cards', 'table'] },
          confirmEventDeletion: { type: 'boolean' },
          autoCloseMovementModal: { type: 'boolean' },
          scheduler: {
            type: 'object',
            additionalProperties: false,
            properties: {
              enabled: { type: 'boolean' },
              notificationMode: {
                type: 'string',
                enum: ['all', 'important_only', 'verification_only', 'none'],
              },
              leadTimeDays: { type: 'integer', enum: [0, 1, 3, 7] },
            },
          },
        },
      },
      upsertComponents: {
        type: 'array',
        items: {
          type: 'object',
          required: ['name', 'category'],
          properties: {
            ref: { type: 'string' },
            componentId: { type: 'string' },
            name: { type: 'string', minLength: 2 },
            brand: { type: 'string' },
            model: { type: 'string' },
            category: {
              type: 'string',
              enum: [
                'cpu',
                'gpu',
                'motherboard',
                'ram',
                'storage',
                'psu',
                'case',
                'cooling',
                'monitor',
                'peripherals',
                'accessories',
                'other',
              ],
            },
            serialNumber: { type: 'string' },
            notes: { type: 'string' },
            powerRating: { type: 'number', minimum: 0 },
            powerRatingSource: { type: 'string', enum: ['declared', 'estimated', 'userDefined'] },
            events: {
              type: 'array',
              items: { $ref: '#/$defs/eventDraft' },
            },
          },
        },
      },
      addEvents: {
        type: 'array',
        items: {
          allOf: [
            { $ref: '#/$defs/eventDraft' },
            {
              type: 'object',
              properties: {
                componentId: { type: 'string' },
                componentRef: { type: 'string' },
              },
            },
          ],
        },
      },
      recordUpgrades: {
        type: 'array',
        items: {
          type: 'object',
          required: ['date'],
          properties: {
            date: { type: 'string', pattern: '^\\d{4}-\\d{2}-\\d{2}$' },
            category: { type: 'string' },
            oldComponentId: { type: 'string' },
            oldComponentRef: { type: 'string' },
            newComponentId: { type: 'string' },
            newComponentRef: { type: 'string' },
            slotOrLocation: { type: 'string' },
            uninstallReason: { type: 'string', enum: ['upgrade', 'maintenance', 'storage', 'defect', 'other'] },
            notes: { type: 'string' },
            saleOldComponent: {
              type: 'object',
              required: ['price'],
              properties: {
                price: { type: 'number', minimum: 0 },
                platform: { type: 'string' },
                buyer: { type: 'string' },
                shippingCost: { type: 'number', minimum: 0 },
                fees: { type: 'number', minimum: 0 },
                notes: { type: 'string' },
              },
            },
          },
        },
      },
      addMaintenance: {
        type: 'array',
        items: {
          type: 'object',
          required: ['date', 'type', 'title'],
          properties: {
            date: { type: 'string', pattern: '^\\d{4}-\\d{2}-\\d{2}$' },
            type: {
              type: 'string',
              enum: [
                'cleaning',
                'filter_cleaning',
                'fan_cleaning',
                'thermal_paste',
                'thermal_pad',
                'storage_maintenance',
                'inspection',
                'system_maintenance',
                'other',
              ],
            },
            title: { type: 'string', minLength: 1, maxLength: 120 },
            description: { type: 'string' },
            componentIds: { type: 'array', items: { type: 'string' } },
            componentRefs: { type: 'array', items: { type: 'string' } },
            cost: { type: 'number', minimum: 0 },
            productUsed: { type: 'string' },
            notes: { type: 'string' },
            nextDueDate: { type: 'string', pattern: '^\\d{4}-\\d{2}-\\d{2}$' },
          },
        },
      },
      addTuningProfiles: {
        type: 'array',
        items: {
          type: 'object',
          required: ['name', 'category', 'date', 'type', 'stability'],
          properties: {
            name: { type: 'string', minLength: 1, maxLength: 100 },
            componentId: { type: 'string' },
            componentRef: { type: 'string' },
            category: { type: 'string' },
            date: { type: 'string', pattern: '^\\d{4}-\\d{2}-\\d{2}$' },
            type: {
              type: 'string',
              enum: [
                'cpu_undervolt',
                'curve_optimizer',
                'gpu_undervolt',
                'power_limit',
                'memory_xmp_expo',
                'fan_profile',
                'custom',
              ],
            },
            parameters: { type: 'object', additionalProperties: { type: ['string', 'number'] } },
            stability: { type: 'string', enum: ['daily', 'stable', 'testing', 'unstable'] },
            biosVersion: { type: 'string', maxLength: 60 },
            observedPowerWatts: { type: 'number', minimum: 0 },
            notes: { type: 'string' },
          },
        },
      },
      upsertRoutines: {
        type: 'array',
        items: {
          type: 'object',
          required: ['title', 'type', 'intervalDays'],
          properties: {
            id: { type: 'string' },
            title: { type: 'string', minLength: 1, maxLength: 120 },
            type: { type: 'string' },
            intervalDays: { type: 'integer', minimum: 1, maximum: 1825 },
            enabled: { type: 'boolean' },
            notes: { type: 'string' },
            lastCompletedDate: { type: 'string', pattern: '^\\d{4}-\\d{2}-\\d{2}$' },
            componentIds: { type: 'array', items: { type: 'string' } },
            componentRefs: { type: 'array', items: { type: 'string' } },
          },
        },
      },
    },
    $defs: {
      eventDraft: {
        type: 'object',
        required: ['type', 'date'],
        properties: {
          type: {
            type: 'string',
            enum: ['PURCHASE', 'INSTALL', 'UNINSTALL', 'SALE', 'EXTRA_EXPENSE', 'GIFT', 'DISPOSAL'],
          },
          date: { type: 'string', pattern: '^\\d{4}-\\d{2}-\\d{2}$' },
          notes: { type: 'string' },
          price: { type: 'number', minimum: 0 },
          store: { type: 'string' },
          orderNumber: { type: 'string' },
          link: { type: 'string' },
          condition: { type: 'string', enum: ['new', 'used'] },
          warrantyExpiryDate: { type: 'string', pattern: '^\\d{4}-\\d{2}-\\d{2}$' },
          slotOrLocation: { type: 'string' },
          reason: { type: 'string', enum: ['upgrade', 'maintenance', 'storage', 'defect', 'other'] },
          platform: { type: 'string' },
          buyer: { type: 'string' },
          shippingCost: { type: 'number', minimum: 0 },
          fees: { type: 'number', minimum: 0 },
          amount: { type: 'number', exclusiveMinimum: 0 },
          description: { type: 'string' },
          recipient: { type: 'string' },
          disposalMethod: { type: 'string', enum: ['recycled', 'broken_discarded', 'eco_center'] },
        },
      },
    },
  };

  return JSON.stringify(schema, null, 2);
}

function buildWorkspaceAgentsMd(): string {
  return [
    '# AGENTS.md — PC Tracker Local AI Workspace',
    '',
    `Generated by **PC Tracker v${APP_VERSION}** (100% Local-First, IndexedDB Single Source of Truth).`,
    '',
    '## Purpose',
    'This folder is the safe bridge between your coding agent (**Antigravity**, **Claude Code**, **Codex**) and your personal **PC Tracker** installation.',
    '',
    '## Hard Safety Rules (Human-in-the-Loop)',
    '1. **NEVER access or edit WebView2 IndexedDB binaries directly** on disk.',
    '2. **NEVER invent hardware models, prices, purchase dates, or serial numbers.** Always read `context/` first and ask the user when values are missing.',
    '3. **NEVER execute destructive or UAC-elevated Windows actions silently** (TRIM, DISM, reboot to UEFI, registry modifications). Suggest them clearly to the user instead.',
    '4. **ALL database proposals MUST be written as `*.pctracker-patch.json` files inside `inbox/`**, strictly valid against `schema/ai-changeset.schema.json` (or submitted via the live `pc-tracker` MCP server tool `propose_changeset` when Live MCP Bridge is connected).',
    '5. The user reviews every diff item inside PC Tracker before atomic commit to IndexedDB. Receipt attachments are always protected.',
    '',
    '## Workspace Layout',
    '- `context/rig-state.json` — Compact current snapshot of tracked components (with exact `componentId`), derived statuses, routines, maintenance, tuning and settings (binary receipts omitted).',
    '- `context/system-facts.json` — Real Windows hardware scan and optional diagnostics/telemetry facts exported from PC Tracker.',
    '- `schema/ai-changeset.schema.json` — Formal JSON Schema for `AiChangeSet v1` (`patchVersion: 1`).',
    '- `skills/` — Task playbooks (`setup-and-enrich-rig.md`, `diagnose-and-optimize.md`, `log-upgrade-or-movement.md`).',
    '- `inbox/` — Write your final proposed patch here as `<YYYY-MM-DD>-<slug>.pctracker-patch.json`.',
    '- `inbox/applied/` — Archive of patches already confirmed and applied by the user.',
    '',
    '## Event-Driven Lifecycle Rules',
    '- Never set a static `status` field. PC Tracker derives `IN_USE`, `IN_STORAGE`, `SOLD`, `GIFTED`, `DISPOSED` from chronological events.',
    '- Do not emit two consecutive `INSTALL` events without an `UNINSTALL` in between.',
    '- Do not emit any event chronologically after `SALE`, `GIFT`, or `DISPOSAL`.',
    '- Use `"mode": "merge"` unless the user explicitly asks to wipe and replace existing rig entries.',
    '- Use symbolic `"ref"` keys (e.g. `"psu-1"`) for brand new components and link them with `componentRef` / `oldComponentRef` / `newComponentRef`.',
    '- Reuse exact `"componentId"` values from `context/rig-state.json` when updating or replacing existing components.',
    '',
  ].join('\n');
}

function buildWorkspaceClaudeMd(): string {
  return [
    '# CLAUDE.md — PC Tracker Local AI Workspace',
    '',
    'Follow all rules and workspace conventions defined in `AGENTS.md` in this same directory.',
    '',
    '## Quick Workflow for Claude Code',
    '1. Read `AGENTS.md`, `context/rig-state.json`, `context/system-facts.json`, and `schema/ai-changeset.schema.json`.',
    '2. Pick the matching playbook in `skills/` for the user request.',
    '3. Ask concise clarifying questions for any hardware, prices, or dates not present in `context/`.',
    '4. Validate your JSON against `schema/ai-changeset.schema.json` and save it into `inbox/<YYYY-MM-DD>-<topic>.pctracker-patch.json`.',
    '5. Tell the user to open **PC Tracker -> AI Assistant -> Coding Agents -> Check inbox/** to preview and apply atomically.',
    '',
  ].join('\n');
}

function buildSkillSetupMd(): string {
  return [
    '# Skill: Setup & Enrich PC Rig',
    '',
    '1. Read `context/rig-state.json` and `context/system-facts.json`.',
    '2. Compare detected Windows hardware (`cpu`, `motherboard`, `gpu`, `ram`, `storage`) with what is already tracked.',
    '3. Identify hardware that OS queries cannot detect reliably: `psu`, `case`, `cooling`, `monitor`, `peripherals`, plus historical purchase prices, dates, stores, warranties, and retired parts.',
    '4. Ask the user concisely for missing details (do not fabricate prices or dates).',
    '5. Produce `inbox/<date>-rig-setup.pctracker-patch.json` using `"patchVersion": 1`, `"mode": "merge"`, symbolic `"ref"` keys for new items, and valid ISO `YYYY-MM-DD` dates.',
    '',
  ].join('\n');
}

function buildSkillDiagnoseMd(): string {
  return [
    '# Skill: Diagnose, Tune & Plan Maintenance Routines',
    '',
    '1. Read `context/system-facts.json` and `context/rig-state.json`.',
    '2. Check health findings, storage SMART metrics, display/audio/network diagnostics, and Event Log anomalies.',
    '3. Present an objective technical analysis first (no speculative causes without evidence).',
    '4. If helpful, propose safe `addMaintenance`, `upsertRoutines` (recurring interval in days), and `addTuningProfiles` entries in `inbox/<date>-care-plan.pctracker-patch.json`.',
    '5. Never execute UAC system tools silently; list recommended PC Care Center actions for the user to run inside PC Tracker.',
    '',
  ].join('\n');
}

function buildSkillUpgradeMd(): string {
  return [
    '# Skill: Log Hardware Upgrade or Movement',
    '',
    '1. Read `context/rig-state.json` to locate the exact `componentId` of existing components.',
    '2. If a new component was bought, define it under `upsertComponents` with a symbolic `"ref"` and its `PURCHASE` event.',
    '3. Use `recordUpgrades` referencing `oldComponentId` and `newComponentRef` (PC Tracker automatically synthesizes matching `UNINSTALL`, `INSTALL`, and optional `SALE` events if not explicitly supplied).',
    '4. Verify chronological dates (`YYYY-MM-DD`) so no lifecycle conflict occurs.',
    '5. Write the patch to `inbox/<date>-upgrade.pctracker-patch.json`.',
    '',
  ].join('\n');
}

function buildInboxReadmeMd(): string {
  return [
    '# PC Tracker AI Inbox',
    '',
    'Save agent-generated proposals here using the `.pctracker-patch.json` extension (example: `2026-12-14-gpu-upgrade.pctracker-patch.json`).',
    '',
    'Inside PC Tracker:',
    '1. Open **AI Assistant & Coding Agents** (`Ctrl+K` -> AI Assistant).',
    '2. Switch to **Coding Agents** and click **Check inbox/**.',
    '3. Review the deterministic diff preview and confirm atomic application to IndexedDB.',
    '',
    'Applied files are archived into `inbox/applied/`.',
    '',
  ].join('\n');
}

/**
 * Generates the complete set of local AI Workspace files (relative path -> UTF-8 string).
 */
export function buildAiWorkspaceFiles(input: BuildAiWorkspaceInput): Record<string, string> {
  const compactState = buildCompactRigState(input);
  const systemFactsPayload = {
    exportedAt: new Date().toISOString(),
    appVersion: APP_VERSION,
    detectedHardware: input.detectedHardware || [],
    diagnosticsSnapshot: input.diagnosticsSnapshot || null,
    monitoringSnapshot: input.monitoringSnapshot || null,
    healthReport: input.healthReport || null,
    systemFacts: input.systemFacts
      ? {
          drives: input.systemFacts.drives || [],
          smartDisks: input.systemFacts.smartDisks || [],
          securityAudit: input.systemFacts.securityAudit || null,
          windowsUpdate: input.systemFacts.windowsUpdate || null,
          displayDiagnostics: input.systemFacts.displayDiagnostics || null,
          audioDiagnostics: input.systemFacts.audioDiagnostics || null,
          networkAdapter: input.systemFacts.networkAdapter || null,
          wifiSignal: input.systemFacts.wifiSignal || null,
        }
      : null,
  };

  return {
    'AGENTS.md': buildWorkspaceAgentsMd(),
    'CLAUDE.md': buildWorkspaceClaudeMd(),
    'schema/ai-changeset.schema.json': buildAiChangeSetJsonSchema(),
    'context/rig-state.json': JSON.stringify(compactState, null, 2),
    'context/system-facts.json': JSON.stringify(systemFactsPayload, null, 2),
    'skills/setup-and-enrich-rig.md': buildSkillSetupMd(),
    'skills/diagnose-and-optimize.md': buildSkillDiagnoseMd(),
    'skills/log-upgrade-or-movement.md': buildSkillUpgradeMd(),
    'inbox/README.md': buildInboxReadmeMd(),
  };
}

/**
 * Builds a 1-click copyable prompt tailored to Antigravity, Claude Code, or Codex.
 */
export function buildCodingAgentPrompt(options: {
  agent: CodingAgentTarget;
  workspacePath: string;
  scenario: AiPromptScenario;
  locale?: SupportedLocale;
}): string {
  const locale = options.locale || 'it';
  const goalKey =
    options.scenario === 'setup_rig'
      ? 'ai_scenario_setup_desc'
      : options.scenario === 'update_and_upgrades'
      ? 'ai_scenario_updates_desc'
      : options.scenario === 'diagnostics_and_care'
      ? 'ai_scenario_care_desc'
      : 'ai_scenario_prefs_desc';

  const workspacePath = options.workspacePath.trim() || '<PC_TRACKER_AI_WORKSPACE_PATH>';
  const goal = translate(locale, goalKey);
  const agentMeta = CODING_AGENT_TARGETS[options.agent];

  const base = translate(locale, 'ai_agents_prompt_template', {
    workspacePath,
    goal,
  });

  return `[${agentMeta.displayName} | ${agentMeta.instructionFile}]\n${base}`;
}

/**
 * Packages the workspace map and context into a single Markdown starter file for Web/Browser mode.
 */
export function buildWebStarterBundleMarkdown(files: Record<string, string>): string {
  const sections: string[] = [
    '# PC Tracker — AI Workspace Starter Bundle',
    '',
    '> Exported from browser mode. Save or extract the sections below into a local folder if using Antigravity, Claude Code, or Codex.',
    '',
  ];

  for (const [relPath, content] of Object.entries(files)) {
    const lang = relPath.endsWith('.json') ? 'json' : 'markdown';
    sections.push(`## File: \`${relPath}\``);
    sections.push('');
    sections.push(`\`\`\`${lang}`);
    sections.push(content.trimEnd());
    sections.push('```');
    sections.push('');
  }

  return sections.join('\n');
}
