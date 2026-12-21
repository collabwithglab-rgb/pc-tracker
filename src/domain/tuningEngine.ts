import {
  TuningProfile,
  TuningType,
  TUNING_TYPE_LABELS,
  TuningStability,
  TUNING_STABILITY_LABELS,
  ComponentCategory,
  SupportedLocale,
} from '../types';
import { translate } from '../locales/translator';
import { getTuningTypeLabel } from '../locales/domainLabels';
import { TranslationKey, TranslationParams } from '../locales/types';
import { isValidISODateString } from './validators';

/**
 * Ordina i profili di tuning:
 * - Primario: data decrescente (i più recenti per primi)
 * - Secondario: nome alfabetico
 * - Tie-breaker: ID univoco
 */
export function sortTuningProfiles(profiles: TuningProfile[]): TuningProfile[] {
  return [...profiles].sort((a, b) => {
    const dateComp = b.date.localeCompare(a.date);
    if (dateComp !== 0) return dateComp;
    const nameComp = a.name.localeCompare(b.name);
    if (nameComp !== 0) return nameComp;
    return a.id.localeCompare(b.id);
  });
}

/**
 * Filtra i profili di tuning per componente collegato.
 */
export function getTuningProfilesByComponent(
  profiles: TuningProfile[],
  componentId: string
): TuningProfile[] {
  if (!componentId) return [];
  return profiles.filter((p) => p.componentId === componentId);
}

/**
 * Raggruppa i profili di tuning per categoria hardware (cpu, gpu, ram, cooling, other).
 */
export function groupTuningProfilesByCategory(
  profiles: TuningProfile[]
): Record<string, TuningProfile[]> {
  const groups: Record<string, TuningProfile[]> = {
    cpu: [],
    gpu: [],
    ram: [],
    cooling: [],
    other: [],
  };

  for (const profile of profiles) {
    const cat = profile.category || 'other';
    if (!groups[cat]) {
      groups[cat] = [];
    }
    groups[cat].push(profile);
  }

  return groups;
}

/**
 * Valida un profilo di tuning prima del salvataggio.
 */
export function validateTuningProfile(
  profile: Partial<TuningProfile>,
  locale: SupportedLocale = 'it'
): { isValid: boolean; errors: Record<string, string> } {
  const errors: Record<string, string> = {};

  if (!profile.name || typeof profile.name !== 'string' || profile.name.trim().length === 0) {
    errors.name = translate(locale, 'tuning_err_name_required');
  } else if (profile.name.trim().length > 100) {
    errors.name = translate(locale, 'tuning_err_name_max');
  }

  if (!profile.date || !isValidISODateString(profile.date)) {
    errors.date = translate(locale, 'tuning_err_date_invalid');
  }

  if (!profile.type || !(profile.type in TUNING_TYPE_LABELS)) {
    errors.type = translate(locale, 'tuning_err_type_invalid');
  }

  if (!profile.stability || !(profile.stability in TUNING_STABILITY_LABELS)) {
    errors.stability = translate(locale, 'tuning_err_stab_invalid');
  }

  if (profile.observedPowerWatts !== undefined && profile.observedPowerWatts !== null) {
    if (typeof profile.observedPowerWatts !== 'number' || !Number.isFinite(profile.observedPowerWatts) || profile.observedPowerWatts < 0) {
      errors.observedPowerWatts = translate(locale, 'tuning_err_power_positive');
    }
  }

  if (profile.biosVersion !== undefined && profile.biosVersion !== null) {
    if (typeof profile.biosVersion !== 'string') {
      errors.biosVersion = translate(locale, 'tuning_err_bios_string');
    } else if (profile.biosVersion.trim().length > 60) {
      errors.biosVersion = translate(locale, 'tuning_err_bios_max');
    }
  }

  if (profile.temperatures) {
    if (profile.temperatures.idle !== undefined && (typeof profile.temperatures.idle !== 'number' || !Number.isFinite(profile.temperatures.idle))) {
      errors.idleTemp = translate(locale, 'tuning_err_idle_temp');
    }
    if (profile.temperatures.load !== undefined && (typeof profile.temperatures.load !== 'number' || !Number.isFinite(profile.temperatures.load))) {
      errors.loadTemp = translate(locale, 'tuning_err_load_temp');
    }
  }

  return {
    isValid: Object.keys(errors).length === 0,
    errors,
  };
}

/**
 * Filtro polivalente per i profili di tuning.
 */
export function filterTuningProfiles(
  profiles: TuningProfile[],
  filter: {
    category?: string | 'ALL';
    stability?: TuningStability | 'ALL';
    searchQuery?: string;
  }
): TuningProfile[] {
  return profiles.filter((p) => {
    if (filter.category && filter.category !== 'ALL' && p.category !== filter.category) {
      return false;
    }
    if (filter.stability && filter.stability !== 'ALL' && p.stability !== filter.stability) {
      return false;
    }
    if (filter.searchQuery && filter.searchQuery.trim().length > 0) {
      const q = filter.searchQuery.toLowerCase().trim();
      const matchName = p.name.toLowerCase().includes(q);
      const matchNotes = p.notes ? p.notes.toLowerCase().includes(q) : false;
      const matchBench = p.benchmarks ? p.benchmarks.some((b) => b.name.toLowerCase().includes(q)) : false;
      const matchBios = p.biosVersion ? p.biosVersion.toLowerCase().includes(q) : false;
      if (!matchName && !matchNotes && !matchBench && !matchBios) {
        return false;
      }
    }
    return true;
  });
}

/**
 * Restituisce la classe badge CSS per il livello di stabilità del profilo.
 */
export function getTuningStabilityBadgeClass(stability: TuningStability): string {
  switch (stability) {
    case 'daily':
      return 'badge-emerald';
    case 'stable':
      return 'badge-cyan';
    case 'testing':
      return 'badge-amber';
    case 'unstable':
      return 'badge-ruby';
    default:
      return 'badge-gray';
  }
}

export interface TuningTemplate {
  id: string;
  name: string;
  category: ComponentCategory;
  type: TuningType;
  defaultParameters: Record<string, string | number>;
  description: string;
}

/**
 * Genera i template contestuali localizzati per la compilazione rapida dei parametri di tuning.
 */
export function getTuningTemplates(
  locale: SupportedLocale = 'it'
): Record<string, TuningTemplate> {
  return {
    cpu_curve_optimizer: {
      id: 'cpu_curve_optimizer',
      name: translate(locale, 'tuning_tpl_cpu_co_name'),
      category: 'cpu',
      type: 'curve_optimizer',
      defaultParameters: {
        'Curve Optimizer Offset': '-25',
        'Boost Clock Override (MHz)': '+100',
        'PPT (W)': '142',
        'TDC (A)': '110',
        'EDC (A)': '150',
        'Core Voltage Offset (mV)': '0',
      },
      description: translate(locale, 'tuning_tpl_cpu_co_desc'),
    },
    cpu_intel_undervolt: {
      id: 'cpu_intel_undervolt',
      name: translate(locale, 'tuning_tpl_intel_uv_name'),
      category: 'cpu',
      type: 'cpu_undervolt',
      defaultParameters: {
        'Vcore Offset (mV)': '-80',
        'PL1 / Long Duration (W)': '125',
        'PL2 / Short Duration (W)': '253',
        'Tau (s)': '56',
        'LLC (Load-Line Calibration)': 'Level 4',
      },
      description: translate(locale, 'tuning_tpl_intel_uv_desc'),
    },
    gpu_undervolt: {
      id: 'gpu_undervolt',
      name: translate(locale, 'tuning_tpl_gpu_uv_name'),
      category: 'gpu',
      type: 'gpu_undervolt',
      defaultParameters: {
        'Target Voltage (mV)': '950',
        'Core Clock (MHz)': '2650',
        'Power Limit (%)': '100',
        'VRAM Clock Offset (MHz)': '+1000',
        'V/F Note': translate(locale, 'tuning_tpl_gpu_vf_note'),
      },
      description: translate(locale, 'tuning_tpl_gpu_uv_desc'),
    },
    ram_timings: {
      id: 'ram_timings',
      name: translate(locale, 'tuning_tpl_ram_name'),
      category: 'ram',
      type: 'memory_xmp_expo',
      defaultParameters: {
        'Frequency (MT/s)': '6000',
        'Profile': 'EXPO I',
        'tCL': '30',
        'tRCD': '38',
        'tRP': '38',
        'tRAS': '96',
        'VDD (V)': '1.35',
        'VDDQ (V)': '1.35',
        'SoC Voltage (V)': '1.20',
      },
      description: translate(locale, 'tuning_tpl_ram_desc'),
    },
    fan_curve: {
      id: 'fan_curve',
      name: translate(locale, 'tuning_tpl_fan_name'),
      category: 'cooling',
      type: 'fan_profile',
      defaultParameters: {
        'Target Temp (°C)': '65',
        'PWM Min (%)': '35',
        'PWM Max (%)': '80',
        'Profile': 'Silent / Custom',
      },
      description: translate(locale, 'tuning_tpl_fan_desc'),
    },
  };
}

/**
 * Template contestuali di default (locale 'it') per retrocompatibilità.
 */
export const TUNING_TEMPLATES: Record<string, TuningTemplate> = getTuningTemplates('it');

const BIOS_STABILITY_KEY_MAP: Record<TuningStability, TranslationKey> = {
  daily: 'bios_stab_daily',
  stable: 'bios_stab_stable',
  testing: 'bios_stab_testing',
  unstable: 'bios_stab_unstable',
};

/**
 * Genera la Scheda Parametri BIOS e Hardware in formato Markdown pulito e pronto per l'esportazione o stampa.
 * Include esclusivamente i dati realmente inseriti dall'utente senza inventare valori mancanti.
 */
export function generateBiosParameterCardMarkdown(
  profile: TuningProfile,
  componentName?: string,
  locale: SupportedLocale = 'it'
): string {
  const t = (key: TranslationKey, params?: TranslationParams): string =>
    translate(locale, key, params);
  const stabilityKey = BIOS_STABILITY_KEY_MAP[profile.stability];
  const stabilityLabel = stabilityKey ? t(stabilityKey) : profile.stability;

  const lines: string[] = [];
  lines.push(t('bios_md_title'));
  lines.push('');
  lines.push(t('bios_md_profile', { name: profile.name }));
  lines.push(t('bios_md_component', { component: componentName || t('common_not_specified') }));
  lines.push(t('bios_md_type', { type: getTuningTypeLabel(profile.type, t) }));
  lines.push(t('bios_md_stability', { stability: stabilityLabel }));
  lines.push(t('bios_md_date', { date: profile.date }));
  if (profile.biosVersion && profile.biosVersion.trim()) {
    lines.push(t('bios_md_bios_ver', { version: profile.biosVersion.trim() }));
  }
  lines.push('');

  const paramEntries = Object.entries(profile.parameters || {});
  if (paramEntries.length > 0) {
    lines.push(t('bios_md_params_sec'));
    lines.push('');
    lines.push(t('bios_md_table_header'));
    lines.push('| :--- | :--- |');
    for (const [k, v] of paramEntries) {
      lines.push(`| ${k} | ${String(v)} |`);
    }
    lines.push('');
  }

  const hasTemps = profile.temperatures && (
    profile.temperatures.idle !== undefined ||
    profile.temperatures.load !== undefined ||
    profile.temperatures.ambient !== undefined
  );
  const hasPower = profile.observedPowerWatts !== undefined && profile.observedPowerWatts !== null;
  const hasBench = profile.benchmarks && profile.benchmarks.length > 0;

  if (hasTemps || hasPower || hasBench) {
    lines.push(t('bios_md_telemetry_sec'));
    lines.push('');

    if (hasTemps) {
      const temps = profile.temperatures!;
      const parts: string[] = [];
      if (temps.idle !== undefined) parts.push(t('bios_md_temp_idle', { temp: temps.idle }));
      if (temps.load !== undefined) parts.push(t('bios_md_temp_load', { temp: temps.load }));
      if (temps.ambient !== undefined) parts.push(t('bios_md_temp_ambient', { temp: temps.ambient }));
      if (parts.length > 0) {
        lines.push(t('bios_md_temps', { parts: parts.join(' | ') }));
      }
    }

    if (hasPower) {
      lines.push(t('bios_md_power', { watts: profile.observedPowerWatts as number }));
    }

    if (hasBench) {
      lines.push(t('bios_md_bench_sec'));
      for (const b of profile.benchmarks!) {
        const n = b.notes ? ` (${b.notes})` : '';
        lines.push(`  - ${b.name}: **${b.score}**${n}`);
      }
    }
    lines.push('');
  }

  if (profile.notes && profile.notes.trim()) {
    lines.push(t('bios_md_notes_sec'));
    lines.push('');
    lines.push(profile.notes.trim());
    lines.push('');
  }

  lines.push('---');
  lines.push(t('bios_md_footer'));

  return lines.join('\n');
}

