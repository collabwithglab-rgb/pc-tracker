import {
  CommandActionId,
  CommandItem,
  Component,
  ComponentComputedState,
  ComponentStatus,
  NavigationTarget,
  SupportedLocale,
} from '../types';
import { translate, TranslationKey, TranslationParams } from '../locales/translator';
import { getCategoryLabel, getComponentStatusLabel } from '../locales/domainLabels';

interface StaticCommandSpec {
  id: string;
  labelKey: TranslationKey;
  subtitleKey: TranslationKey;
  category: 'navigation' | 'deep-navigation' | 'actions';
  keywordsKey: TranslationKey;
  extraKeywords?: string[];
  shortcutHintKey?: TranslationKey;
  shortcutHintLiteral?: string;
  target?: NavigationTarget;
  actionId?: CommandActionId;
}

const STATIC_NAVIGATION_SPECS: StaticCommandSpec[] = [
  // 1. Sezioni Principali
  {
    id: 'nav-dashboard',
    labelKey: 'cmd_nav_dashboard_label',
    subtitleKey: 'cmd_nav_dashboard_sub',
    category: 'navigation',
    keywordsKey: 'cmd_nav_dashboard_kw',
    extraKeywords: ['dashboard', 'kpi', 'rig'],
    target: { section: 'dashboard' },
  },
  {
    id: 'nav-current-rig',
    labelKey: 'nav_current_rig',
    subtitleKey: 'cmd_nav_current_rig_sub',
    category: 'navigation',
    keywordsKey: 'cmd_nav_current_rig_kw',
    extraKeywords: ['pc', 'rig', 'hardware'],
    target: { section: 'current-rig' },
  },
  {
    id: 'nav-time-travel',
    labelKey: 'nav_time_travel',
    subtitleKey: 'cmd_nav_time_travel_sub',
    category: 'navigation',
    keywordsKey: 'cmd_nav_time_travel_kw',
    extraKeywords: ['time travel', 'checkpoint', 'timeline'],
    target: { section: 'time-travel' },
  },
  {
    id: 'nav-upgrades',
    labelKey: 'cmd_nav_upgrades_label',
    subtitleKey: 'cmd_nav_upgrades_sub',
    category: 'navigation',
    keywordsKey: 'cmd_nav_upgrades_kw',
    extraKeywords: ['upgrade'],
    target: { section: 'upgrades' },
  },
  {
    id: 'nav-archive',
    labelKey: 'cmd_nav_archive_label',
    subtitleKey: 'cmd_nav_archive_sub',
    category: 'navigation',
    keywordsKey: 'cmd_nav_archive_kw',
    target: { section: 'archive' },
  },
  {
    id: 'nav-marketplace',
    labelKey: 'cmd_nav_marketplace_label',
    subtitleKey: 'cmd_nav_marketplace_sub',
    category: 'navigation',
    keywordsKey: 'cmd_nav_marketplace_kw',
    extraKeywords: ['marketplace', 'subito', 'ebay', 'vinted'],
    target: { section: 'marketplace' },
  },
  {
    id: 'nav-stats',
    labelKey: 'cmd_nav_stats_label',
    subtitleKey: 'cmd_nav_stats_sub',
    category: 'navigation',
    keywordsKey: 'cmd_nav_stats_kw',
    target: { section: 'stats' },
  },
  {
    id: 'nav-maintenance',
    labelKey: 'nav_maintenance',
    subtitleKey: 'cmd_nav_maintenance_sub',
    category: 'navigation',
    keywordsKey: 'cmd_nav_maintenance_kw',
    extraKeywords: ['maintenance', 'windows', 'tuning'],
    target: { section: 'maintenance' },
  },
  {
    id: 'nav-wiki',
    labelKey: 'cmd_nav_wiki_label',
    subtitleKey: 'cmd_nav_wiki_sub',
    category: 'navigation',
    keywordsKey: 'cmd_nav_wiki_kw',
    extraKeywords: ['wiki', 'faq'],
    target: { section: 'wiki' },
  },
  {
    id: 'nav-settings',
    labelKey: 'nav_settings',
    subtitleKey: 'cmd_nav_settings_sub',
    category: 'navigation',
    keywordsKey: 'cmd_nav_settings_kw',
    extraKeywords: ['settings'],
    target: { section: 'settings' },
  },

  // 2. Deep Navigation (Sub-Tabs)
  {
    id: 'deep-maintenance-panoramica',
    labelKey: 'cmd_deep_maint_overview_label',
    subtitleKey: 'cmd_deep_maint_overview_sub',
    category: 'deep-navigation',
    keywordsKey: 'cmd_deep_maint_overview_kw',
    extraKeywords: ['health', 'score'],
    target: { section: 'maintenance', subTab: 'panoramica' },
  },
  {
    id: 'deep-maintenance-live',
    labelKey: 'cmd_deep_maint_live_label',
    subtitleKey: 'cmd_deep_maint_live_sub',
    category: 'deep-navigation',
    keywordsKey: 'cmd_deep_maint_live_kw',
    extraKeywords: ['live', 'nvml', 'gpu', 'cpu', 'ram', 'smart pause'],
    target: { section: 'maintenance', subTab: 'live' },
  },
  {
    id: 'deep-maintenance-registro',
    labelKey: 'cmd_deep_maint_log_label',
    subtitleKey: 'cmd_deep_maint_log_sub',
    category: 'deep-navigation',
    keywordsKey: 'cmd_deep_maint_log_kw',
    target: { section: 'maintenance', subTab: 'registro' },
  },
  {
    id: 'deep-maintenance-windows',
    labelKey: 'cmd_deep_maint_windows_label',
    subtitleKey: 'cmd_deep_maint_windows_sub',
    category: 'deep-navigation',
    keywordsKey: 'cmd_deep_maint_windows_kw',
    extraKeywords: ['windows', 'tools', 'trim', 'sfc', 'chkdsk'],
    target: { section: 'maintenance', subTab: 'windows' },
  },
  {
    id: 'deep-maintenance-tuning',
    labelKey: 'cmd_deep_maint_tuning_label',
    subtitleKey: 'cmd_deep_maint_tuning_sub',
    category: 'deep-navigation',
    keywordsKey: 'cmd_deep_maint_tuning_kw',
    extraKeywords: ['tuning', 'overclock', 'undervolt', 'benchmark'],
    target: { section: 'maintenance', subTab: 'tuning' },
  },
  {
    id: 'deep-settings-preferences',
    labelKey: 'cmd_deep_settings_pref_label',
    subtitleKey: 'cmd_deep_settings_pref_sub',
    category: 'deep-navigation',
    keywordsKey: 'cmd_deep_settings_pref_kw',
    target: { section: 'settings', subTab: 'preferences' },
  },
  {
    id: 'deep-settings-appearance',
    labelKey: 'cmd_deep_settings_app_label',
    subtitleKey: 'cmd_deep_settings_app_sub',
    category: 'deep-navigation',
    keywordsKey: 'cmd_deep_settings_app_kw',
    extraKeywords: ['dark', 'font', 'accent'],
    target: { section: 'settings', subTab: 'appearance' },
  },
  {
    id: 'deep-settings-backup',
    labelKey: 'cmd_deep_settings_backup_label',
    subtitleKey: 'cmd_deep_settings_backup_sub',
    category: 'deep-navigation',
    keywordsKey: 'cmd_deep_settings_backup_kw',
    extraKeywords: ['backup', 'json', 'csv'],
    target: { section: 'settings', subTab: 'backup' },
  },
  {
    id: 'deep-settings-data',
    labelKey: 'cmd_deep_settings_data_label',
    subtitleKey: 'cmd_deep_settings_data_sub',
    category: 'deep-navigation',
    keywordsKey: 'cmd_deep_settings_data_kw',
    extraKeywords: ['indexeddb', 'reset'],
    target: { section: 'settings', subTab: 'data' },
  },
  {
    id: 'deep-marketplace-storage',
    labelKey: 'cmd_deep_mkt_storage_label',
    subtitleKey: 'cmd_deep_mkt_storage_sub',
    category: 'deep-navigation',
    keywordsKey: 'cmd_deep_mkt_storage_kw',
    extraKeywords: ['storage'],
    target: { section: 'marketplace', subTab: 'storage' },
  },
  {
    id: 'deep-marketplace-sold',
    labelKey: 'cmd_deep_mkt_sold_label',
    subtitleKey: 'cmd_deep_mkt_sold_sub',
    category: 'deep-navigation',
    keywordsKey: 'cmd_deep_mkt_sold_kw',
    extraKeywords: ['sold'],
    target: { section: 'marketplace', subTab: 'sold' },
  },
];

const STATIC_ACTION_SPECS: StaticCommandSpec[] = [
  {
    id: 'action-new-movement',
    labelKey: 'cmd_act_new_movement_label',
    subtitleKey: 'cmd_act_new_movement_sub',
    category: 'actions',
    keywordsKey: 'cmd_act_new_movement_kw',
    actionId: 'new-movement',
    shortcutHintKey: 'cmd_act_quick_hint',
  },
  {
    id: 'action-new-maintenance',
    labelKey: 'cmd_act_new_maint_label',
    subtitleKey: 'cmd_act_new_maint_sub',
    category: 'actions',
    keywordsKey: 'cmd_act_new_maint_kw',
    actionId: 'new-maintenance',
  },
  {
    id: 'action-new-tuning',
    labelKey: 'cmd_act_new_tuning_label',
    subtitleKey: 'cmd_act_new_tuning_sub',
    category: 'actions',
    keywordsKey: 'cmd_act_new_tuning_kw',
    extraKeywords: ['curve optimizer', 'ram', 'expo', 'xmp'],
    actionId: 'new-tuning',
  },
  {
    id: 'action-add-component',
    labelKey: 'cmd_act_add_comp_label',
    subtitleKey: 'cmd_act_add_comp_sub',
    category: 'actions',
    keywordsKey: 'cmd_act_add_comp_kw',
    actionId: 'add-component',
  },
  {
    id: 'action-quick-backup',
    labelKey: 'cmd_act_quick_backup_label',
    subtitleKey: 'cmd_act_quick_backup_sub',
    category: 'actions',
    keywordsKey: 'cmd_act_quick_backup_kw',
    extraKeywords: ['json', 'backup'],
    actionId: 'quick-backup',
  },
  {
    id: 'action-import-backup',
    labelKey: 'cmd_act_import_backup_label',
    subtitleKey: 'cmd_act_import_backup_sub',
    category: 'actions',
    keywordsKey: 'cmd_act_import_backup_kw',
    extraKeywords: ['json', 'restore'],
    actionId: 'import-backup',
  },
  {
    id: 'action-create-checkpoint',
    labelKey: 'cmd_act_checkpoint_label',
    subtitleKey: 'cmd_act_checkpoint_sub',
    category: 'actions',
    keywordsKey: 'cmd_act_checkpoint_kw',
    extraKeywords: ['checkpoint', 'snapshot'],
    actionId: 'create-checkpoint',
  },
  {
    id: 'action-compare-rigs',
    labelKey: 'cmd_act_compare_label',
    subtitleKey: 'cmd_act_compare_sub',
    category: 'actions',
    keywordsKey: 'cmd_act_compare_kw',
    extraKeywords: ['compare', 'diff'],
    actionId: 'compare-rigs',
  },
  {
    id: 'action-ai-assistant',
    labelKey: 'ai_cmd_label',
    subtitleKey: 'ai_cmd_subtitle',
    category: 'actions',
    keywordsKey: 'ai_cmd_subtitle',
    extraKeywords: ['ai', 'assistant', 'gemini', 'chatgpt', 'claude', 'codex', 'antigravity', 'agent', 'prompt', 'patch', 'workspace'],
    actionId: 'open-ai-assistant',
  },
  {
    id: 'action-open-wiki',
    labelKey: 'cmd_act_wiki_label',
    subtitleKey: 'cmd_act_wiki_sub',
    category: 'actions',
    keywordsKey: 'cmd_act_wiki_kw',
    extraKeywords: ['wiki'],
    actionId: 'open-wiki',
  },
  {
    id: 'action-open-settings',
    labelKey: 'cmd_act_settings_label',
    subtitleKey: 'cmd_act_settings_sub',
    category: 'actions',
    keywordsKey: 'cmd_act_settings_kw',
    extraKeywords: ['settings'],
    actionId: 'open-settings',
  },
  {
    id: 'action-toggle-fullscreen',
    labelKey: 'cmd_act_fullscreen_label',
    subtitleKey: 'cmd_act_fullscreen_sub',
    category: 'actions',
    keywordsKey: 'cmd_act_fullscreen_kw',
    extraKeywords: ['fullscreen', 'f11', 'screen'],
    shortcutHintLiteral: 'F11',
    actionId: 'toggle-fullscreen',
  },
];

function materializeCommand(spec: StaticCommandSpec, locale: SupportedLocale): CommandItem {
  const localizedKeywords = translate(locale, spec.keywordsKey)
    .split(',')
    .map((kw) => kw.trim())
    .filter(Boolean);
  const keywords = Array.from(new Set([...localizedKeywords, ...(spec.extraKeywords ?? [])]));
  const shortcutHint =
    spec.shortcutHintLiteral ?? (spec.shortcutHintKey ? translate(locale, spec.shortcutHintKey) : undefined);

  return {
    id: spec.id,
    label: translate(locale, spec.labelKey),
    subtitle: translate(locale, spec.subtitleKey),
    category: spec.category,
    keywords,
    ...(shortcutHint ? { shortcutHint } : {}),
    ...(spec.target ? { target: spec.target } : {}),
    ...(spec.actionId ? { actionId: spec.actionId } : {}),
  };
}

/**
 * Restituisce i comandi statici di navigazione e deep-navigation localizzati.
 */
export function getStaticNavigationCommands(locale: SupportedLocale = 'it'): CommandItem[] {
  return STATIC_NAVIGATION_SPECS.map((spec) => materializeCommand(spec, locale));
}

/**
 * Restituisce i comandi statici di azione rapida localizzati.
 */
export function getStaticActionCommands(locale: SupportedLocale = 'it'): CommandItem[] {
  return STATIC_ACTION_SPECS.map((spec) => materializeCommand(spec, locale));
}

export const STATIC_NAVIGATION_COMMANDS: CommandItem[] = getStaticNavigationCommands('it');
export const STATIC_ACTION_COMMANDS: CommandItem[] = getStaticActionCommands('it');

/**
 * Trasforma la lista dei componenti reali del database in comandi cercabili per la palette.
 */
export function buildComponentCommands(
  components: Component[],
  getComputed?: (id: string) => ComponentComputedState | undefined,
  locale: SupportedLocale = 'it'
): CommandItem[] {
  const t = (key: TranslationKey, params?: TranslationParams) => translate(locale, key, params);

  return components.map((c) => {
    const computed = getComputed ? getComputed(c.id) : undefined;
    const status: ComponentStatus = computed?.status || 'IN_STORAGE';
    const statusLabel = getComponentStatusLabel(status, t);
    const catLabel = getCategoryLabel(c.category, t);

    const brandModel = `${c.brand} ${c.model}`.trim();
    const displayName = brandModel || c.name;

    return {
      id: `component-${c.id}`,
      label: displayName,
      subtitle: `${catLabel} • ${statusLabel}${c.name && c.name !== displayName ? ` (${c.name})` : ''}`,
      category: 'components',
      keywords: [
        c.name,
        c.brand,
        c.model,
        displayName,
        c.category,
        catLabel,
        status,
        statusLabel,
        c.serialNumber || '',
      ].filter(Boolean),
      target: {
        section: 'archive',
        componentId: c.id,
      },
      componentMeta: {
        id: c.id,
        brand: c.brand,
        model: c.model,
        category: c.category,
        status,
      },
    };
  });
}

/**
 * Calcola il punteggio di rilevanza deterministico per un comando rispetto alla query di ricerca.
 * 
 * Criteri di ranking (in ordine di priorità):
 * 1. Match esatto sulla label (100 punti)
 * 2. Label inizia con la query (80 punti)
 * 3. Label contiene la query come sottostringa (60 punti)
 * 4. Brand o modello contengono la query (50 punti per i componenti)
 * 5. Una keyword contiene la query (40 punti)
 * 6. Nome categoria contiene la query (30 punti)
 */
export function computeCommandScore(item: CommandItem, normalizedQuery: string): number {
  if (!normalizedQuery) return 0;

  const labelNorm = item.label.toLowerCase();

  // 1. Match Esatto Label
  if (labelNorm === normalizedQuery) {
    return 100;
  }

  // 2. Prefisso Label
  if (labelNorm.startsWith(normalizedQuery)) {
    return 80;
  }

  // 3. Substring Label
  if (labelNorm.includes(normalizedQuery)) {
    return 60;
  }

  // 4. Match Marca o Modello nei Componenti
  if (item.componentMeta) {
    const bm = `${item.componentMeta.brand} ${item.componentMeta.model}`.toLowerCase();
    if (bm.includes(normalizedQuery)) {
      return 50;
    }
  }

  // 5. Match Keywords
  const matchesKeyword = item.keywords.some((kw) => kw.toLowerCase().includes(normalizedQuery));
  if (matchesKeyword) {
    return 40;
  }

  // 6. Match Categoria
  if (item.category.toLowerCase().includes(normalizedQuery)) {
    return 30;
  }

  return 0;
}

/**
 * Ricerca e ordina deterministicamente i comandi registrati.
 * 
 * @param query Testo digitato dall'utente
 * @param allCommands Insieme completo di comandi statici e dinamici
 * @param limit Numero massimo di risultati restituiti (default: 15)
 */
export function searchCommands(
  query: string,
  allCommands: CommandItem[],
  limit: number = 15
): CommandItem[] {
  const q = query.trim().toLowerCase();

  if (!q) {
    // A query vuota mostra i comandi predefiniti (sezioni di navigazione + azioni rapide), fino al limite
    return allCommands.slice(0, limit);
  }

  // Calcola punteggio per ciascun comando
  const scoredItems: { item: CommandItem; score: number; originalIndex: number }[] = [];

  for (let i = 0; i < allCommands.length; i++) {
    const item = allCommands[i];
    const score = computeCommandScore(item, q);
    if (score > 0) {
      scoredItems.push({ item, score, originalIndex: i });
    }
  }

  // Ordinamento deterministico: punteggio decrescente, poi indice originale crescente (stable sort)
  scoredItems.sort((a, b) => {
    if (b.score !== a.score) {
      return b.score - a.score;
    }
    return a.originalIndex - b.originalIndex;
  });

  return scoredItems.slice(0, limit).map((s) => s.item);
}
