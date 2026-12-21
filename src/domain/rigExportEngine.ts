import { ComponentCategory } from '../types/component';
import { SupportedLocale } from '../types';
import { InstalledComponentItem } from '../types';

function escapeMarkdownCell(val: string): string {
  return String(val ?? '')
    .replace(/\r?\n/g, ' ')
    .replace(/\|/g, '\\|')
    .replace(/`/g, '\\`');
}
import { translate } from '../locales/translator';
import { getCategoryLabel } from '../locales/domainLabels';
import { getBcp47 } from '../locales/registry';
import { TranslationKey, TranslationParams } from '../locales/types';

export type ExportDetailLevel = 'quick' | 'detailed';
export type GeminiPromptPreset = 'upgrade' | 'bottleneck' | 'specs_only';

export interface RigExportOptions {
  detailLevel: ExportDetailLevel;
  geminiPreset?: GeminiPromptPreset;
  rigName?: string;
  rigDescription?: string;
  buildYear?: number;
  includeCost?: boolean;
}

export const CATEGORY_ORDER: ComponentCategory[] = [
  'cpu',
  'cooling',
  'motherboard',
  'ram',
  'gpu',
  'storage',
  'psu',
  'case',
  'monitor',
  'peripherals',
  'accessories',
  'other',
];

export const CATEGORY_EMOJI: Record<ComponentCategory, string> = {
  cpu: '🧠',
  cooling: '❄️',
  motherboard: '🔲',
  ram: '⚡',
  gpu: '🎮',
  storage: '💾',
  psu: '🔌',
  case: '📦',
  monitor: '🖥️',
  peripherals: '⌨️',
  accessories: '🎛️',
  other: '🧩',
};

export const CATEGORY_DISCORD_LABEL: Record<ComponentCategory, string> = {
  cpu: 'CPU',
  cooling: 'COOLING',
  motherboard: 'MOBO',
  ram: 'RAM',
  gpu: 'GPU',
  storage: 'STORAGE',
  psu: 'PSU',
  case: 'CASE',
  monitor: 'MONITOR',
  peripherals: 'PERIPHERALS',
  accessories: 'ACCESSORIES',
  other: 'OTHER',
};

/**
 * Ordina i componenti montati per importanza logica hardware
 */
export function sortInstalledComponents(items: InstalledComponentItem[]): InstalledComponentItem[] {
  return [...items].sort((a, b) => {
    const idxA = CATEGORY_ORDER.indexOf(a.component.category);
    const idxB = CATEGORY_ORDER.indexOf(b.component.category);
    const pA = idxA === -1 ? 99 : idxA;
    const pB = idxB === -1 ? 99 : idxB;
    if (pA !== pB) return pA - pB;
    return a.component.name.localeCompare(b.component.name);
  });
}

/**
 * Format string per un componente in modalità sintetica (marca + nome/modello)
 */
function formatQuickItem(item: InstalledComponentItem): string {
  const { component } = item;
  let title = component.name;
  if (component.model && !title.toLowerCase().includes(component.model.toLowerCase())) {
    title += ` - ${component.model}`;
  }
  return title;
}

/**
 * Genera il prompt Markdown formattato per Gemini / ChatGPT / Claude
 */
export function generateGeminiPrompt(
  items: InstalledComponentItem[],
  options: RigExportOptions,
  locale: SupportedLocale = 'it',
  currencySymbol = '€'
): string {
  const t = (key: TranslationKey, params?: TranslationParams): string =>
    translate(locale, key, params);
  const sorted = sortInstalledComponents(items);
  const rigTitle = options.rigName || 'PC Desktop';
  const detail = options.detailLevel;
  const preset = options.geminiPreset || 'upgrade';

  const lines: string[] = [];

  // Intestazione prompt
  lines.push(t('exp_gemini_intro', { rigTitle }));
  lines.push('');

  if (sorted.length === 0) {
    lines.push(t('exp_gemini_empty'));
  } else {
    for (const item of sorted) {
      const catLabel = getCategoryLabel(item.component.category, t);
      if (detail === 'quick') {
        lines.push(`- **${catLabel}**: ${formatQuickItem(item)}`);
      } else {
        const parts: string[] = [`- **${catLabel}**: ${formatQuickItem(item)}`];
        const extras: string[] = [];
        if (item.lastInstallEvent?.slotOrLocation) {
          extras.push(t('exp_gemini_slot', { slot: item.lastInstallEvent.slotOrLocation }));
        }
        if (options.includeCost && item.computed.totalPurchaseCost > 0) {
          extras.push(
            t('exp_gemini_cost', {
              currency: currencySymbol,
              amount: item.computed.totalPurchaseCost.toFixed(2),
            })
          );
        }
        if (item.component.notes) {
          extras.push(t('exp_gemini_notes', { notes: item.component.notes }));
        }
        if (extras.length > 0) {
          parts.push(`  *${extras.join(' | ')}*`);
        }
        lines.push(parts.join('\n  '));
      }
    }
  }

  lines.push('');

  // Coda del prompt a seconda del preset scelto
  switch (preset) {
    case 'upgrade':
      lines.push(t('exp_gemini_upgrade_q'));
      break;
    case 'bottleneck':
      lines.push(t('exp_gemini_bottleneck_q'));
      break;
    case 'specs_only':
      // Nessuna domanda aggiuntiva
      break;
  }

  return lines.join('\n').trim();
}

/**
 * Genera il testo ottimizzato per Discord e Forum con emoji hardware e markdown
 */
export function generateDiscordMarkdown(
  items: InstalledComponentItem[],
  options: RigExportOptions,
  locale: SupportedLocale = 'it',
  currencySymbol = '€'
): string {
  const t = (key: TranslationKey, params?: TranslationParams): string =>
    translate(locale, key, params);
  const sorted = sortInstalledComponents(items);
  const rigTitle = (options.rigName || 'PC SPECIFICATIONS').toUpperCase();
  const detail = options.detailLevel;

  const lines: string[] = [];
  lines.push(`🖥️ **${rigTitle}**`);
  if (options.buildYear) {
    lines.push(t('exp_discord_build_year', { year: options.buildYear }));
  }
  lines.push('━━━━━━━━━━━━━━━━━━━━━━━━━━━━');

  if (sorted.length === 0) {
    lines.push(t('exp_discord_empty'));
  } else {
    for (const item of sorted) {
      const emoji = CATEGORY_EMOJI[item.component.category] || '▫️';
      const label = CATEGORY_DISCORD_LABEL[item.component.category] || item.component.category.toUpperCase();
      const mainText = formatQuickItem(item);

      if (detail === 'quick') {
        lines.push(`▫️ ${emoji} **${label}:** ${mainText}`);
      } else {
        let line = `▫️ ${emoji} **${label}:** ${mainText}`;
        const meta: string[] = [];
        if (item.lastInstallEvent?.slotOrLocation) {
          meta.push(t('exp_gemini_slot', { slot: item.lastInstallEvent.slotOrLocation }));
        }
        if (options.includeCost && item.computed.totalPurchaseCost > 0) {
          meta.push(`${currencySymbol}${item.computed.totalPurchaseCost.toFixed(2)}`);
        }
        if (meta.length > 0) {
          line += ` _(${meta.join(' • ')})_`;
        }
        lines.push(line);
      }
    }
  }

  lines.push('━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
  if (options.includeCost && detail === 'detailed') {
    const totalCost = sorted.reduce((sum, i) => sum + i.computed.totalPurchaseCost, 0);
    if (totalCost > 0) {
      lines.push(
        t('exp_discord_total_cost', {
          currency: currencySymbol,
          amount: totalCost.toLocaleString(getBcp47(locale), { minimumFractionDigits: 2 }),
        })
      );
    }
  }

  return lines.join('\n').trim();
}

/**
 * Genera il testo per WhatsApp con grassetti nativi (*testo*) ed emoji
 */
export function generateWhatsAppText(
  items: InstalledComponentItem[],
  options: RigExportOptions,
  locale: SupportedLocale = 'it',
  currencySymbol = '€'
): string {
  const t = (key: TranslationKey, params?: TranslationParams): string =>
    translate(locale, key, params);
  const sorted = sortInstalledComponents(items);
  const rigTitle = options.rigName || t('exp_wa_default_title');
  const detail = options.detailLevel;

  const lines: string[] = [];
  lines.push(t('exp_wa_header', { rigTitle }));
  if (options.buildYear) {
    lines.push(t('exp_wa_build_year', { year: options.buildYear }));
  }
  lines.push('');

  if (sorted.length === 0) {
    lines.push(t('exp_wa_empty'));
  } else {
    for (const item of sorted) {
      const emoji = CATEGORY_EMOJI[item.component.category] || '•';
      const label = getCategoryLabel(item.component.category, t);
      const mainText = formatQuickItem(item);

      if (detail === 'quick') {
        lines.push(`${emoji} *${label}:* ${mainText}`);
      } else {
        let line = `${emoji} *${label}:* ${mainText}`;
        const meta: string[] = [];
        if (item.lastInstallEvent?.slotOrLocation) {
          meta.push(t('exp_wa_pos', { slot: item.lastInstallEvent.slotOrLocation }));
        }
        if (options.includeCost && item.computed.totalPurchaseCost > 0) {
          meta.push(`${currencySymbol} ${item.computed.totalPurchaseCost.toFixed(2)}`);
        }
        if (meta.length > 0) {
          line += `\n   ↳ _${meta.join(' | ')}_`;
        }
        lines.push(line);
      }
    }
  }

  if (options.includeCost && detail === 'detailed') {
    const totalCost = sorted.reduce((sum, i) => sum + i.computed.totalPurchaseCost, 0);
    if (totalCost > 0) {
      lines.push('');
      lines.push(
        t('exp_wa_total_cost', {
          currency: currencySymbol,
          amount: totalCost.toLocaleString(getBcp47(locale), { minimumFractionDigits: 2 }),
        })
      );
    }
  }

  return lines.join('\n').trim();
}

/**
 * Genera il documento Markdown completo pronto per download come file (.md)
 */
export function generatePlainMarkdown(
  items: InstalledComponentItem[],
  options: RigExportOptions,
  locale: SupportedLocale = 'it',
  currencySymbol = '€'
): string {
  const t = (key: TranslationKey, params?: TranslationParams): string =>
    translate(locale, key, params);
  const sorted = sortInstalledComponents(items);
  const rigTitle = options.rigName || t('exp_md_default_title');
  const detail = options.detailLevel;
  const dateStr = new Date().toLocaleDateString(getBcp47(locale), {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  });

  const lines: string[] = [];
  lines.push(`# ${rigTitle}`);
  lines.push(t('exp_md_generated', { date: dateStr }));
  if (options.rigDescription) {
    lines.push(`> ${options.rigDescription}`);
  }
  lines.push('');

  if (sorted.length === 0) {
    lines.push(t('exp_md_empty'));
    return lines.join('\n');
  }

  if (detail === 'quick') {
    lines.push(t('exp_md_quick_heading'));
    lines.push('');
    for (const item of sorted) {
      const catLabel = getCategoryLabel(item.component.category, t);
      lines.push(`- **${catLabel}**: ${formatQuickItem(item)}`);
    }
  } else {
    lines.push(t('exp_md_table_heading'));
    lines.push('');
    lines.push(t('exp_md_table_header'));
    lines.push('| :--- | :--- | :--- | :--- |');
    for (const item of sorted) {
      const catLabel = escapeMarkdownCell(getCategoryLabel(item.component.category, t));
      const name = escapeMarkdownCell(`${item.component.brand} ${item.component.name}`.trim());
      const notes = escapeMarkdownCell(item.component.notes || item.component.model || '-');
      const slot = escapeMarkdownCell(item.lastInstallEvent?.slotOrLocation || '-');
      lines.push(`| **${catLabel}** | ${name} | ${notes} | ${slot} |`);
    }

    if (options.includeCost) {
      const totalCost = sorted.reduce((sum, i) => sum + i.computed.totalPurchaseCost, 0);
      lines.push('');
      lines.push(
        t('exp_md_total_cost', {
          currency: currencySymbol,
          amount: totalCost.toLocaleString(getBcp47(locale), { minimumFractionDigits: 2 }),
        })
      );
    }
  }

  return lines.join('\n').trim();
}

/**
 * Genera l'URL di condivisione WhatsApp Web/App
 */
export function getWhatsAppShareUrl(text: string): string {
  return `https://api.whatsapp.com/send?text=${encodeURIComponent(text)}`;
}
