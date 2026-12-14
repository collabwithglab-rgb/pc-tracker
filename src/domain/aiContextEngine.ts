import {
  AiPromptScenario,
  AiPatchValidationIssue,
  AppSettings,
  Component,
  ComponentEvent,
  MaintenanceEntry,
  MaintenanceRoutine,
  SupportedLocale,
  TuningProfile,
  Upgrade,
  SystemHealthReport,
  SystemFactsInput,
} from '../types';
import type { DetectedComponent } from '../services/hardwareDetectionService';
import { computeComponentComputedState, getLocalDateISO } from './lifecycleEngine';
import {
  computeTotalPurchased,
  computeTotalRecovered,
  computeHistoricalNetCost,
  computeCurrentRigCost,
} from './financialEngine';
import { translate } from '../locales/translator';

export interface BuildAiContextSnapshotInput {
  components: Component[];
  events: ComponentEvent[];
  upgrades: Upgrade[];
  maintenance?: MaintenanceEntry[];
  tuningProfiles?: TuningProfile[];
  settings: AppSettings;
  includePrices?: boolean;
  detectedHardware?: DetectedComponent[];
  healthReport?: SystemHealthReport | null;
  systemFacts?: SystemFactsInput | null;
  todayIso?: string;
}

export interface BuildAiPromptInput extends BuildAiContextSnapshotInput {
  scenario: AiPromptScenario;
  locale?: SupportedLocale;
}

export interface CompactRigStateExport {
  exportedAt: string;
  rig: {
    name: string;
    description: string;
    buildYear?: number;
    currency: string;
    uiMode: string;
    language: string;
    accentColor: string;
    environmentTheme: string;
    scheduler?: AppSettings['scheduler'];
  };
  financialSummary?: {
    totalPurchased: number;
    totalRecovered: number;
    historicalNetCost: number;
    currentRigCost: number;
    currency: string;
  };
  components: Array<{
    id: string;
    category: string;
    brand: string;
    name: string;
    model: string;
    status: string;
    slotOrLocation?: string;
    purchaseDate?: string;
    purchasePrice?: number;
    powerRating?: number;
    notes?: string;
  }>;
  upgradesCount: number;
  recentMaintenance: Array<{
    id: string;
    date: string;
    type: string;
    title: string;
    nextDueDate?: string;
  }>;
  maintenanceRoutines: MaintenanceRoutine[];
  tuningProfiles: Array<{
    id: string;
    name: string;
    category: string;
    type: string;
    stability: string;
    date: string;
  }>;
}

/**
 * Builds a compact, token-efficient, privacy-aware JSON summary of the current PC Tracker state.
 * Deliberately excludes binary receipt blobs (receipts) to protect privacy and keep context lean.
 */
export function buildCompactRigState(input: BuildAiContextSnapshotInput): CompactRigStateExport {
  const {
    components,
    events,
    upgrades,
    maintenance = [],
    tuningProfiles = [],
    settings,
    includePrices = true,
  } = input;

  const eventsByComp = new Map<string, ComponentEvent[]>();
  for (const ev of events) {
    const list = eventsByComp.get(ev.componentId) || [];
    list.push(ev);
    eventsByComp.set(ev.componentId, list);
  }

  const compactComponents = components.map((comp) => {
    const compEvents = eventsByComp.get(comp.id) || [];
    const computed = computeComponentComputedState(comp, compEvents);
    const lastInstall = [...compEvents]
      .filter((e) => e.type === 'INSTALL')
      .sort((a, b) => b.date.localeCompare(a.date))[0];

    return {
      id: comp.id,
      category: comp.category,
      brand: comp.brand,
      name: comp.name,
      model: comp.model,
      status: computed.status,
      ...(lastInstall && lastInstall.type === 'INSTALL' && lastInstall.slotOrLocation
        ? { slotOrLocation: lastInstall.slotOrLocation }
        : {}),
      ...(computed.purchaseDate ? { purchaseDate: computed.purchaseDate } : {}),
      ...(includePrices && computed.totalPurchaseCost > 0
        ? { purchasePrice: Math.round(computed.totalPurchaseCost * 100) / 100 }
        : {}),
      ...(comp.powerRating !== undefined ? { powerRating: comp.powerRating } : {}),
      ...(comp.notes ? { notes: comp.notes } : {}),
    };
  });

  const sortedMaintenance = [...maintenance]
    .sort((a, b) => b.date.localeCompare(a.date))
    .slice(0, 12)
    .map((m) => ({
      id: m.id,
      date: m.date,
      type: m.type,
      title: m.title,
      ...(m.nextDueDate ? { nextDueDate: m.nextDueDate } : {}),
    }));

  const sortedTuning = [...tuningProfiles]
    .sort((a, b) => b.date.localeCompare(a.date))
    .slice(0, 12)
    .map((tp) => ({
      id: tp.id,
      name: tp.name,
      category: tp.category,
      type: tp.type,
      stability: tp.stability,
      date: tp.date,
    }));

  return {
    exportedAt: new Date().toISOString(),
    rig: {
      name: settings.rigName || 'PC Desktop',
      description: settings.rigDescription || '',
      ...(settings.buildYear ? { buildYear: settings.buildYear } : {}),
      currency: settings.currency || 'EUR',
      uiMode: settings.uiMode || 'overview',
      language: settings.language || 'it',
      accentColor: settings.accentColor || 'cyan',
      environmentTheme: settings.environmentTheme || 'obsidian',
      ...(settings.scheduler ? { scheduler: settings.scheduler } : {}),
    },
    ...(includePrices
      ? {
          financialSummary: {
            totalPurchased: Math.round(computeTotalPurchased(events) * 100) / 100,
            totalRecovered: Math.round(computeTotalRecovered(events) * 100) / 100,
            historicalNetCost: Math.round(computeHistoricalNetCost(events) * 100) / 100,
            currentRigCost: Math.round(computeCurrentRigCost(components, events) * 100) / 100,
            currency: settings.currency || 'EUR',
          },
        }
      : {}),
    components: compactComponents,
    upgradesCount: upgrades.length,
    recentMaintenance: sortedMaintenance,
    maintenanceRoutines: settings.maintenanceRoutines || [],
    tuningProfiles: sortedTuning,
  };
}

function getScenarioGoalText(scenario: AiPromptScenario, locale: SupportedLocale): string {
  switch (scenario) {
    case 'setup_rig':
      return translate(locale, 'ai_prompt_goal_setup');
    case 'update_and_upgrades':
      return translate(locale, 'ai_prompt_goal_updates');
    case 'diagnostics_and_care':
      return translate(locale, 'ai_prompt_goal_care');
    case 'preferences_and_routines':
      return translate(locale, 'ai_prompt_goal_prefs');
  }
}

function getScenarioSchemaExample(scenario: AiPromptScenario, today: string): string {
  if (scenario === 'setup_rig') {
    return JSON.stringify(
      {
        patchVersion: 1,
        mode: 'merge',
        summary: 'Initial PC setup',
        settingsPatch: {
          rigName: 'My Gaming PC',
          buildYear: Number(today.slice(0, 4)),
          currency: 'EUR',
        },
        upsertComponents: [
          {
            ref: 'psu-1',
            category: 'psu',
            brand: 'Seasonic',
            name: 'Focus GX-850',
            model: '850W 80+ Gold ATX 3.0',
            powerRating: 850,
            events: [
              { type: 'PURCHASE', date: today, price: 139.9, store: 'Amazon', condition: 'new' },
              { type: 'INSTALL', date: today, slotOrLocation: 'PSU Bay' },
            ],
          },
        ],
      },
      null,
      2
    );
  }

  if (scenario === 'update_and_upgrades') {
    return JSON.stringify(
      {
        patchVersion: 1,
        mode: 'merge',
        summary: 'GPU upgrade + sale of old GPU',
        upsertComponents: [
          {
            ref: 'new-gpu-1',
            category: 'gpu',
            brand: 'MSI',
            name: 'GeForce RTX 5070 Ti',
            model: 'Gaming Trio OC 16GB',
            powerRating: 300,
            events: [{ type: 'PURCHASE', date: today, price: 899, store: 'Amazon', condition: 'new' }],
          },
        ],
        recordUpgrades: [
          {
            date: today,
            category: 'gpu',
            oldComponentId: '<EXISTING_COMPONENT_ID>',
            newComponentRef: 'new-gpu-1',
            slotOrLocation: 'PCIe x16 Slot 1',
            notes: 'Generational GPU upgrade',
            saleOldComponent: { price: 420, platform: 'eBay', shippingCost: 15, fees: 25 },
          },
        ],
      },
      null,
      2
    );
  }

  if (scenario === 'diagnostics_and_care') {
    return JSON.stringify(
      {
        patchVersion: 1,
        mode: 'merge',
        summary: 'Maintenance plan and CPU undervolt profile',
        addMaintenance: [
          {
            date: today,
            type: 'filter_cleaning',
            title: 'Dust filters cleaning',
            description: 'Cleaned front and bottom mesh filters',
            nextDueDate: today,
          },
        ],
        upsertRoutines: [
          {
            id: 'routine-dust-filters',
            title: 'Clean PC dust filters',
            type: 'filter_cleaning',
            intervalDays: 90,
            enabled: true,
          },
        ],
        addTuningProfiles: [
          {
            name: 'Daily CPU Undervolt -20',
            category: 'cpu',
            date: today,
            type: 'curve_optimizer',
            parameters: { allCoreOffset: -20 },
            stability: 'testing',
            notes: 'Verify with Cinebench + OCCT',
          },
        ],
      },
      null,
      2
    );
  }

  return JSON.stringify(
    {
      patchVersion: 1,
      mode: 'merge',
      summary: 'Update app preferences and reminder routines',
      settingsPatch: {
        rigName: 'Workstation & Gaming Rig',
        uiMode: 'overview',
        accentColor: 'cyan',
        environmentTheme: 'obsidian',
        scheduler: {
          enabled: true,
          notificationMode: 'important_only',
          leadTimeDays: 3,
        },
      },
      upsertRoutines: [
        {
          id: 'routine-thermal-paste',
          title: 'Thermal paste check',
          type: 'thermal_paste',
          intervalDays: 730,
          enabled: true,
        },
      ],
    },
    null,
    2
  );
}

/**
 * Generates a self-contained contextual prompt ready to copy into ChatGPT, Gemini, Claude, etc.
 */
export function buildAiPrompt(input: BuildAiPromptInput): string {
  const locale = input.locale || input.settings.language || 'it';
  const today = input.todayIso || getLocalDateISO();
  const compact = buildCompactRigState(input);
  const lines: string[] = [];

  lines.push(translate(locale, 'ai_prompt_role_header'));
  lines.push('');
  lines.push(getScenarioGoalText(input.scenario, locale));
  lines.push('');

  lines.push('--- CURRENT PC TRACKER CONTEXT ---');
  lines.push(`Rig: ${compact.rig.name}${compact.rig.buildYear ? ` (${compact.rig.buildYear})` : ''} | Currency: ${compact.rig.currency} | UI Mode: ${compact.rig.uiMode}`);
  if (compact.rig.description) {
    lines.push(`Notes: ${compact.rig.description}`);
  }
  lines.push('');

  lines.push(`Tracked Components (${compact.components.length}):`);
  if (compact.components.length === 0) {
    lines.push('- (none yet)');
  } else {
    for (const c of compact.components) {
      const pricePart = c.purchasePrice !== undefined ? ` | cost=${c.purchasePrice} ${compact.rig.currency}` : '';
      const slotPart = c.slotOrLocation ? ` | slot=${c.slotOrLocation}` : '';
      lines.push(`- [${c.category}] ${c.brand} ${c.name}${c.model ? ` (${c.model})` : ''} | status=${c.status} | componentId="${c.id}"${slotPart}${pricePart}`);
    }
  }

  if (input.detectedHardware && input.detectedHardware.length > 0) {
    lines.push('');
    lines.push(`Windows Detected Hardware (${input.detectedHardware.length}):`);
    for (const hw of input.detectedHardware) {
      const cap = hw.capacity ? ` (${hw.capacity})` : '';
      const extra = hw.extraDetails
        ? Object.entries(hw.extraDetails)
            .slice(0, 4)
            .map(([k, v]) => `${k}=${v}`)
            .join(', ')
        : '';
      lines.push(`- [${hw.category}] ${hw.manufacturer} ${hw.model}${cap}${extra ? ` | ${extra}` : ''}`);
    }
  }

  if (compact.maintenanceRoutines.length > 0) {
    lines.push('');
    lines.push(`Active Routines (${compact.maintenanceRoutines.length}):`);
    for (const r of compact.maintenanceRoutines) {
      lines.push(`- [${r.type}] ${r.title} (id="${r.id}", every ${r.intervalDays}d, enabled=${r.enabled})`);
    }
  }

  if (input.healthReport) {
    lines.push('');
    lines.push(`System Health Snapshot: score=${input.healthReport.healthScore}/100 (${input.healthReport.overallStatus}), findings=${input.healthReport.findings.length}`);
    for (const f of input.healthReport.findings.slice(0, 10)) {
      lines.push(`- [${f.severity}] (${f.area}) ${f.title}: ${f.evidence}`);
    }
  }

  if (input.systemFacts?.drives && input.systemFacts.drives.length > 0) {
    lines.push('');
    lines.push('Detected Storage Volumes:');
    for (const d of input.systemFacts.drives) {
      const totalGb = (d.totalBytes / 1024 ** 3).toFixed(0);
      const freeGb = (d.freeBytes / 1024 ** 3).toFixed(0);
      lines.push(`- ${d.driveLetter} ${d.friendlyName || d.label || d.mediaType} (${freeGb}/${totalGb} GB free, ${d.mediaType}, TRIM=${d.trimSupported})`);
    }
  }

  lines.push('');
  lines.push(translate(locale, 'ai_prompt_rules_header'));
  lines.push(translate(locale, 'ai_prompt_rules_body', { today }));
  lines.push('');
  lines.push('Example AiChangeSet v1 JSON:');
  lines.push('```json');
  lines.push(getScenarioSchemaExample(input.scenario, today));
  lines.push('```');

  return lines.join('\n').trim();
}

/**
 * Generates a concise self-repair prompt listing exact deterministic validation errors
 * so the user can paste it back to any AI chat and obtain a corrected JSON block in 1 turn.
 */
export function buildAiRepairPrompt(
  issues: AiPatchValidationIssue[],
  locale: SupportedLocale = 'it'
): string {
  const lines: string[] = [translate(locale, 'ai_repair_prompt_intro'), ''];
  for (const issue of issues) {
    lines.push(`- [${issue.path}] ${issue.message}`);
  }
  return lines.join('\n');
}
