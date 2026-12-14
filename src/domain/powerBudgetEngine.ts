import {
  Component,
  ComponentCategory,
  ComponentEvent,
  SupportedLocale,
} from '../types';
import {
  ComponentPowerEstimate,
  CategoryPowerBreakdown,
  RigPowerBudget,
  PowerSource,
  HeadroomStatus,
} from '../types/power';
import { computeComponentStatus } from './lifecycleEngine';
import { translate, TranslationKey, TranslationParams } from '../locales/translator';
import { getCategoryLabel } from '../locales/domainLabels';

/**
 * Tabella di riferimento per i TDP di fabbrica dichiarati per le GPU più diffuse (valori ufficiali di riferimento).
 * Chiavi normalizzate in minuscolo senza spazi o trattini per matching robusto.
 */
const KNOWN_GPU_TDP: Array<{ pattern: RegExp; tdp: number; model: string }> = [
  // NVIDIA RTX 40 Series
  { pattern: /rtx\s*4090/i, tdp: 450, model: 'NVIDIA RTX 4090' },
  { pattern: /rtx\s*4080\s*super/i, tdp: 320, model: 'NVIDIA RTX 4080 Super' },
  { pattern: /rtx\s*4080/i, tdp: 320, model: 'NVIDIA RTX 4080' },
  { pattern: /rtx\s*4070\s*ti\s*super/i, tdp: 285, model: 'NVIDIA RTX 4070 Ti Super' },
  { pattern: /rtx\s*4070\s*ti/i, tdp: 285, model: 'NVIDIA RTX 4070 Ti' },
  { pattern: /rtx\s*4070\s*super/i, tdp: 220, model: 'NVIDIA RTX 4070 Super' },
  { pattern: /rtx\s*4070/i, tdp: 200, model: 'NVIDIA RTX 4070' },
  { pattern: /rtx\s*4060\s*ti/i, tdp: 160, model: 'NVIDIA RTX 4060 Ti' },
  { pattern: /rtx\s*4060/i, tdp: 115, model: 'NVIDIA RTX 4060' },

  // NVIDIA RTX 30 Series
  { pattern: /rtx\s*3090\s*ti/i, tdp: 450, model: 'NVIDIA RTX 3090 Ti' },
  { pattern: /rtx\s*3090/i, tdp: 350, model: 'NVIDIA RTX 3090' },
  { pattern: /rtx\s*3080\s*ti/i, tdp: 350, model: 'NVIDIA RTX 3080 Ti' },
  { pattern: /rtx\s*3080/i, tdp: 320, model: 'NVIDIA RTX 3080' },
  { pattern: /rtx\s*3070\s*ti/i, tdp: 290, model: 'NVIDIA RTX 3070 Ti' },
  { pattern: /rtx\s*3070/i, tdp: 220, model: 'NVIDIA RTX 3070' },
  { pattern: /rtx\s*3060\s*ti/i, tdp: 200, model: 'NVIDIA RTX 3060 Ti' },
  { pattern: /rtx\s*3060/i, tdp: 170, model: 'NVIDIA RTX 3060' },
  { pattern: /rtx\s*3050/i, tdp: 130, model: 'NVIDIA RTX 3050' },

  // AMD Radeon RX 7000 Series
  { pattern: /rx\s*7900\s*xtx/i, tdp: 355, model: 'AMD RX 7900 XTX' },
  { pattern: /rx\s*7900\s*xt/i, tdp: 315, model: 'AMD RX 7900 XT' },
  { pattern: /rx\s*7900\s*gre/i, tdp: 260, model: 'AMD RX 7900 GRE' },
  { pattern: /rx\s*7800\s*xt/i, tdp: 263, model: 'AMD RX 7800 XT' },
  { pattern: /rx\s*7700\s*xt/i, tdp: 245, model: 'AMD RX 7700 XT' },
  { pattern: /rx\s*7600\s*xt/i, tdp: 190, model: 'AMD RX 7600 XT' },
  { pattern: /rx\s*7600/i, tdp: 165, model: 'AMD RX 7600' },

  // AMD Radeon RX 6000 Series
  { pattern: /rx\s*6950\s*xt/i, tdp: 335, model: 'AMD RX 6950 XT' },
  { pattern: /rx\s*6900\s*xt/i, tdp: 300, model: 'AMD RX 6900 XT' },
  { pattern: /rx\s*6800\s*xt/i, tdp: 300, model: 'AMD RX 6800 XT' },
  { pattern: /rx\s*6800/i, tdp: 250, model: 'AMD RX 6800' },
  { pattern: /rx\s*6750\s*xt/i, tdp: 250, model: 'AMD RX 6750 XT' },
  { pattern: /rx\s*6700\s*xt/i, tdp: 230, model: 'AMD RX 6700 XT' },
  { pattern: /rx\s*6650\s*xt/i, tdp: 180, model: 'AMD RX 6650 XT' },
  { pattern: /rx\s*6600\s*xt/i, tdp: 160, model: 'AMD RX 6600 XT' },
  { pattern: /rx\s*6600/i, tdp: 132, model: 'AMD RX 6600' },
];

/**
 * Tabella di riferimento per i TDP di picco turbo (PL2/MTP) o TDP dichiarati per le CPU più diffuse.
 */
const KNOWN_CPU_TDP: Array<{
  pattern: RegExp;
  tdp: number;
  model: string;
  kind: 'pl2' | 'declared';
  baseTdp?: number;
}> = [
  // Intel Core 14th Gen
  { pattern: /i9-?14900/i, tdp: 253, model: 'Intel Core i9-14900', kind: 'pl2' },
  { pattern: /i7-?14700/i, tdp: 253, model: 'Intel Core i7-14700', kind: 'pl2' },
  { pattern: /i5-?14600/i, tdp: 181, model: 'Intel Core i5-14600', kind: 'pl2' },
  { pattern: /\b(?:i5-?)?14500\b/i, tdp: 154, model: 'Intel Core 14500', kind: 'pl2', baseTdp: 65 },
  { pattern: /i5-?14400/i, tdp: 148, model: 'Intel Core i5-14400', kind: 'pl2', baseTdp: 65 },

  // Intel Core 13th Gen
  { pattern: /i9-?13900/i, tdp: 253, model: 'Intel Core i9-13900', kind: 'pl2' },
  { pattern: /i7-?13700/i, tdp: 253, model: 'Intel Core i7-13700', kind: 'pl2' },
  { pattern: /i5-?13600/i, tdp: 181, model: 'Intel Core i5-13600', kind: 'pl2' },
  { pattern: /i5-?13500/i, tdp: 154, model: 'Intel Core i5-13500', kind: 'pl2' },
  { pattern: /i5-?13400/i, tdp: 148, model: 'Intel Core i5-13400', kind: 'pl2' },

  // Intel Core 12th Gen
  { pattern: /i9-?12900/i, tdp: 241, model: 'Intel Core i9-12900', kind: 'pl2' },
  { pattern: /i7-?12700/i, tdp: 190, model: 'Intel Core i7-12700', kind: 'pl2' },
  { pattern: /i5-?12600/i, tdp: 150, model: 'Intel Core i5-12600', kind: 'pl2' },
  { pattern: /i5-?12400/i, tdp: 117, model: 'Intel Core i5-12400', kind: 'pl2' },

  // AMD Ryzen 9000 & 7000 Series
  { pattern: /ryzen\s*9\s*9950x/i, tdp: 170, model: 'AMD Ryzen 9 9950X', kind: 'declared' },
  { pattern: /ryzen\s*9\s*9900x/i, tdp: 120, model: 'AMD Ryzen 9 9900X', kind: 'declared' },
  { pattern: /ryzen\s*7\s*9800x3d/i, tdp: 120, model: 'AMD Ryzen 7 9800X3D', kind: 'declared' },
  { pattern: /ryzen\s*7\s*9700x/i, tdp: 65, model: 'AMD Ryzen 7 9700X', kind: 'declared' },
  { pattern: /ryzen\s*5\s*9600x/i, tdp: 65, model: 'AMD Ryzen 5 9600X', kind: 'declared' },

  { pattern: /ryzen\s*9\s*7950x3d/i, tdp: 120, model: 'AMD Ryzen 9 7950X3D', kind: 'declared' },
  { pattern: /ryzen\s*9\s*7950x/i, tdp: 170, model: 'AMD Ryzen 9 7950X', kind: 'declared' },
  { pattern: /ryzen\s*9\s*7900x3d/i, tdp: 120, model: 'AMD Ryzen 9 7900X3D', kind: 'declared' },
  { pattern: /ryzen\s*9\s*7900x/i, tdp: 170, model: 'AMD Ryzen 9 7900X', kind: 'declared' },
  { pattern: /ryzen\s*7\s*7800x3d/i, tdp: 120, model: 'AMD Ryzen 7 7800X3D', kind: 'declared' },
  { pattern: /ryzen\s*7\s*7700x/i, tdp: 105, model: 'AMD Ryzen 7 7700X', kind: 'declared' },
  { pattern: /ryzen\s*5\s*7600x/i, tdp: 105, model: 'AMD Ryzen 5 7600X', kind: 'declared' },
  { pattern: /ryzen\s*5\s*7600/i, tdp: 65, model: 'AMD Ryzen 5 7600', kind: 'declared' },

  // AMD Ryzen 5000 Series
  { pattern: /ryzen\s*7\s*5800x3d/i, tdp: 105, model: 'AMD Ryzen 7 5800X3D', kind: 'declared' },
  { pattern: /ryzen\s*9\s*5950x/i, tdp: 105, model: 'AMD Ryzen 9 5950X', kind: 'declared' },
  { pattern: /ryzen\s*9\s*5900x/i, tdp: 105, model: 'AMD Ryzen 9 5900X', kind: 'declared' },
  { pattern: /ryzen\s*7\s*5800x/i, tdp: 105, model: 'AMD Ryzen 7 5800X', kind: 'declared' },
  { pattern: /ryzen\s*7\s*5700x/i, tdp: 65, model: 'AMD Ryzen 7 5700X', kind: 'declared' },
  { pattern: /ryzen\s*5\s*5600x/i, tdp: 65, model: 'AMD Ryzen 5 5600X', kind: 'declared' },
  { pattern: /ryzen\s*5\s*5600/i, tdp: 65, model: 'AMD Ryzen 5 5600', kind: 'declared' },
];

function formatCpuTdpLabel(
  entry: (typeof KNOWN_CPU_TDP)[number],
  locale: SupportedLocale
): string {
  if (entry.kind === 'pl2') {
    return entry.baseTdp !== undefined
      ? translate(locale, 'power_cpu_pl2_base_label', {
          model: entry.model,
          tdp: entry.tdp,
          baseTdp: entry.baseTdp,
        })
      : translate(locale, 'power_cpu_pl2_label', { model: entry.model, tdp: entry.tdp });
  }
  return translate(locale, 'power_cpu_declared_tdp_label', {
    model: entry.model,
    tdp: entry.tdp,
  });
}

/**
 * Tenta di estrarre la potenza nominale in Watt dichiarata per un alimentatore (PSU).
 * Riconosce formati standard: "750W", "850 W", "1000W", "C750", "RM850x", ecc.
 */
export function extractPsuWattage(
  component: Component,
  locale: SupportedLocale = 'it'
): { watts: number | null; label: string } {
  if (component.powerRating && component.powerRating > 0) {
    const watts = Math.round(component.powerRating);
    return {
      watts,
      label: translate(locale, 'power_psu_declared_capacity', { watts }),
    };
  }

  const combinedText = `${component.name} ${component.model} ${component.notes || ''}`;

  // 1. Cerca esplicito "X W" o "XW" (con range verosimile per PSU PC: 250W - 2400W)
  const explicitWattMatch = combinedText.match(/\b(2[5-9]\d|[3-9]\d{2}|1\d{3}|2[0-4]\d{2})\s*[wW]\b/);
  if (explicitWattMatch) {
    const val = parseInt(explicitWattMatch[1], 10);
    return {
      watts: val,
      label: translate(locale, 'power_psu_declared_capacity', { watts: val }),
    };
  }

  // 2. Cerca prefissi modello diffusi (es. C750, RM850, Focus 650, Seasonic 750, SF750, CX650, etc.)
  const modelWattMatch = combinedText.match(/\b(?:C|RM|SF|CX|GX|TX|HX|AX|Focus|Core|Leadex|V)?\s*(450|500|550|600|650|700|750|800|850|1000|1050|1200|1300|1500|1600)\b/i);
  if (modelWattMatch) {
    const val = parseInt(modelWattMatch[1], 10);
    return {
      watts: val,
      label: translate(locale, 'power_psu_inferred_capacity', { watts: val }),
    };
  }

  return { watts: null, label: translate(locale, 'power_psu_mounted_unspecified') };
}

/**
 * Determina i metadati di potenza per un singolo componente hardware.
 * Rispetta rigorosamente la gerarchia:
 * 1. userDefined (se impostato manualmente)
 * 2. declared (se specificato in campo o rilevato da specifiche/note ufficiali)
 * 3. unknown (se non esiste un dato certo: MAI inventare valori arbitrari).
 */
export function getComponentPowerEstimate(
  component: Component,
  customOverride?: ComponentPowerEstimate,
  locale: SupportedLocale = 'it'
): ComponentPowerEstimate {
  // Override esterno esplicito
  if (customOverride) {
    return customOverride;
  }

  // 1. Valore pre-impostato nel componente
  if (component.powerRating !== undefined && component.powerRating !== null) {
    const src: PowerSource = component.powerRatingSource || 'userDefined';
    const rounded = Math.round(component.powerRating);
    return {
      componentId: component.id,
      componentName: component.name,
      category: component.category,
      watts: component.powerRating > 0 ? rounded : 0,
      source: src,
      label:
        src === 'userDefined'
          ? translate(locale, 'power_source_user_defined')
          : src === 'declared'
          ? translate(locale, 'power_source_declared', { watts: rounded })
          : translate(locale, 'power_source_estimated'),
      isPsu: component.category === 'psu',
    };
  }

  // 2. Categoria PSU
  if (component.category === 'psu') {
    const psuInfo = extractPsuWattage(component, locale);
    return {
      componentId: component.id,
      componentName: component.name,
      category: 'psu',
      watts: psuInfo.watts,
      source: psuInfo.watts ? 'declared' : 'unknown',
      label: psuInfo.label,
      isPsu: true,
    };
  }

  const combinedText = `${component.name} ${component.brand} ${component.model} ${component.notes || ''}`;

  // 3. Estrazione esplicita da stringa note (es. "TDP 65W/154W" o "TDP 200W")
  // In caso di dual TDP Intel (Base / Turbo PL2), il secondo valore è il picco energetico rilevante.
  const dualTdpMatch = combinedText.match(/tdp\s*(?:base\s*)?(\d{2,3})\s*[wW]?\s*[\/|e]\s*(?:turbo\s*|pl2\s*)?(\d{2,3})\s*[wW]/i);
  if (dualTdpMatch) {
    const peakW = parseInt(dualTdpMatch[2], 10);
    return {
      componentId: component.id,
      componentName: component.name,
      category: component.category,
      watts: peakW,
      source: 'declared',
      label: translate(locale, 'power_tdp_declared_pl2', { watts: peakW }),
    };
  }

  const singleTdpMatch = combinedText.match(/\btdp\s*[:=]?\s*(\d{2,3})\s*[wW]\b/i);
  if (singleTdpMatch) {
    const tdpW = parseInt(singleTdpMatch[1], 10);
    return {
      componentId: component.id,
      componentName: component.name,
      category: component.category,
      watts: tdpW,
      source: 'declared',
      label: translate(locale, 'power_tdp_declared', { watts: tdpW }),
    };
  }

  // 4. Se GPU, consultazione tabella ufficiale
  if (component.category === 'gpu') {
    for (const entry of KNOWN_GPU_TDP) {
      if (entry.pattern.test(combinedText)) {
        return {
          componentId: component.id,
          componentName: component.name,
          category: 'gpu',
          watts: entry.tdp,
          source: 'declared',
          label: translate(locale, 'power_ref_tdp_label', { model: entry.model, tdp: entry.tdp }),
        };
      }
    }
  }

  // 5. Se CPU, consultazione tabella ufficiale
  if (component.category === 'cpu') {
    for (const entry of KNOWN_CPU_TDP) {
      if (entry.pattern.test(combinedText)) {
        return {
          componentId: component.id,
          componentName: component.name,
          category: 'cpu',
          watts: entry.tdp,
          source: 'declared',
          label: formatCpuTdpLabel(entry, locale),
        };
      }
    }
  }

  // 6. Per qualsiasi altra categoria (Scheda Madre, RAM, Storage, Dissipatore, Case, ecc.):
  // REGOLA DI CORRETTEZZA: NON INVENTARE DATI. Restituisce unknown e watts: null.
  return {
    componentId: component.id,
    componentName: component.name,
    category: component.category,
    watts: null,
    source: 'unknown',
    label: translate(locale, 'power_data_unavailable'),
  };
}

/**
 * Valuta lo stato del margine di alimentazione disponibile in base ai Watt rimanenti.
 * Terminologia cauta e rigorosamente non assertiva (nessuna "garanzia elettrica").
 */
export function evaluateHeadroomStatus(
  headroomWatts: number | null,
  psuCapacityWatts: number | null
): HeadroomStatus {
  if (headroomWatts === null || psuCapacityWatts === null || psuCapacityWatts <= 0) {
    return 'unknown';
  }
  if (headroomWatts >= 150) {
    return 'high';
  }
  if (headroomWatts >= 50) {
    return 'reduced';
  }
  return 'critical';
}

/**
 * Motore puro per il calcolo del Power Budget su una lista di componenti già identificati come IN_USE.
 * È deterministico, privo di side-effect e indipendente da React e IndexedDB.
 */
export function computeRigPowerBudgetFromInstalled(
  installedComponents: Component[],
  customOverrides?: Record<string, ComponentPowerEstimate>,
  locale: SupportedLocale = 'it'
): RigPowerBudget {
  const t = (key: TranslationKey, params?: TranslationParams) => translate(locale, key, params);
  const estimates: ComponentPowerEstimate[] = [];
  let psuComponent: Component | null = null;
  let psuCapacityWatts: number | null = null;
  let psuSource: PowerSource = 'unknown';

  let knownPowerWatts = 0;
  const unknownComponents: Component[] = [];
  let knownComponentsCount = 0;

  for (const comp of installedComponents) {
    const override = customOverrides ? customOverrides[comp.id] : undefined;
    const est = getComponentPowerEstimate(comp, override, locale);
    estimates.push(est);

    if (comp.category === 'psu') {
      // Memorizza la PSU montata
      if (!psuComponent) {
        psuComponent = comp;
        psuCapacityWatts = est.watts;
        psuSource = est.source;
      }
      // NOTA: la PSU non consuma watt come carico del sistema, fornisce capacità.
      // Non sommiamo la capacità della PSU nel carico di assorbimento del PC.
      continue;
    }

    if (est.watts !== null && est.watts > 0) {
      knownPowerWatts += est.watts;
      knownComponentsCount++;
    } else {
      unknownComponents.push(comp);
    }
  }

  const nonPsuComponents = installedComponents.filter((c) => c.category !== 'psu');
  const totalComponents = nonPsuComponents.length;
  const unknownComponentsCount = unknownComponents.length;
  const hasAnyPowerData = knownPowerWatts > 0;
  const isPartialEstimate = totalComponents > 0 && unknownComponentsCount > 0;
  const isCompleteEstimate = totalComponents > 0 && unknownComponentsCount === 0 && hasAnyPowerData;

  // 1. estimatedPeakWatts rappresenta il picco dell'intero sistema (null se stima parziale).
  const estimatedPeakWatts: number | null = isCompleteEstimate ? knownPowerWatts : null;

  // 2. Margine PSU (Headroom) e Percentuale di Utilizzo: SOLO quando il dataset del sistema è completo.
  let estimatedUtilizationPercent: number | null = null;
  let estimatedHeadroomWatts: number | null = null;

  if (
    isCompleteEstimate &&
    psuCapacityWatts !== null &&
    psuCapacityWatts > 0 &&
    estimatedPeakWatts !== null &&
    estimatedPeakWatts > 0
  ) {
    const rawPercent = (estimatedPeakWatts / psuCapacityWatts) * 100;
    estimatedUtilizationPercent = Number.isFinite(rawPercent) ? Math.round(rawPercent) : null;
    estimatedHeadroomWatts = psuCapacityWatts - estimatedPeakWatts;
  }

  // Se la stima è parziale o la PSU è assente, lo stato qualitativo è rigorosamente 'unknown'
  const headroomStatus: HeadroomStatus = isCompleteEstimate
    ? evaluateHeadroomStatus(estimatedHeadroomWatts, psuCapacityWatts)
    : 'unknown';

  // Scomposizione ordinata per categoria
  const categoriesPresent = Array.from(new Set(nonPsuComponents.map((c) => c.category)));
  const categoryPriority: Record<ComponentCategory, number> = {
    gpu: 1,
    cpu: 2,
    motherboard: 3,
    ram: 4,
    storage: 5,
    cooling: 6,
    case: 7,
    psu: 8,
    monitor: 9,
    peripherals: 10,
    accessories: 11,
    other: 12,
  };

  categoriesPresent.sort((a, b) => (categoryPriority[a] || 99) - (categoryPriority[b] || 99));

  const categoryBreakdown: CategoryPowerBreakdown[] = categoriesPresent.map((cat) => {
    const compEstimates = estimates.filter((e) => e.category === cat && !e.isPsu);
    let catWattsSum = 0;
    let hasKnown = false;
    let hasUnknowns = false;

    for (const ce of compEstimates) {
      if (ce.watts !== null && ce.watts > 0) {
        catWattsSum += ce.watts;
        hasKnown = true;
      } else {
        hasUnknowns = true;
      }
    }

    return {
      category: cat,
      categoryLabel: getCategoryLabel(cat, t),
      totalWatts: hasKnown ? catWattsSum : null,
      componentsCount: compEstimates.length,
      knownCount: compEstimates.filter((e) => e.watts !== null && e.watts > 0).length,
      hasUnknowns,
    };
  });

  // Frase di trasparenza della stima
  let completenessNotice: string;
  if (totalComponents === 0) {
    completenessNotice = t('power_notice_empty');
  } else if (!hasAnyPowerData) {
    completenessNotice = t('power_notice_unavailable');
  } else if (isPartialEstimate) {
    completenessNotice = t('power_notice_partial');
  } else {
    completenessNotice = t('power_notice_complete');
  }

  return {
    knownPowerWatts,
    estimatedPeakWatts,
    isPartialEstimate,
    isCompleteEstimate,
    hasAnyPowerData,
    totalComponents,
    knownComponentsCount,
    unknownComponentsCount,
    unknownComponents,
    estimates,
    categoryBreakdown,
    psuComponent,
    psuCapacityWatts,
    psuSource,
    hasPsu: psuComponent !== null,
    estimatedUtilizationPercent,
    estimatedHeadroomWatts,
    headroomStatus,
    completenessNotice,
  };
}

/**
 * Funzione di comodità che estrae i componenti IN_USE tramite la logica di lifecycle pura esistente
 * e ne calcola il Power Budget.
 */
export function computeRigPowerBudget(
  components: Component[],
  events: ComponentEvent[],
  customOverrides?: Record<string, ComponentPowerEstimate>,
  locale: SupportedLocale = 'it'
): RigPowerBudget {
  const installedComponents = components.filter((comp) => {
    const compEvents = events.filter((e) => e.componentId === comp.id);
    return computeComponentStatus(compEvents) === 'IN_USE';
  });

  return computeRigPowerBudgetFromInstalled(installedComponents, customOverrides, locale);
}
