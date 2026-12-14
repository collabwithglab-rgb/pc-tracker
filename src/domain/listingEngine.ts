import {
  Component,
  ComponentComputedState,
  ComponentEvent,
  WarrantyInfo,
  ListingOptions,
  MarketplacePlatform,
  MarketplaceListingOutput,
  AllMarketplaceListings,
  SupportedLocale,
} from '../types';
import { translate } from '../locales/translator';
import {
  getCategoryLabel,
  getListingConditionLabel,
  getShippingOptionLabel,
} from '../locales/domainLabels';
import { formatDate } from '../locales/format';
import { TranslationKey, TranslationParams } from '../locales/types';
import { findPurchaseEvent } from './warrantyEngine';

/**
 * Mappatura delle chiavi brevi di condizione per i titoli degli annunci.
 */
const CONDITION_TITLE_KEY_MAP: Record<string, TranslationKey> = {
  like_new: 'listing_cond_title_like_new',
  excellent: 'listing_cond_title_excellent',
  good: 'listing_cond_title_good',
  fair: 'listing_cond_title_fair',
};

/**
 * Hashtag consigliati per Vinted suddivisi per categoria hardware (italiano).
 */
const CATEGORY_HASHTAGS_IT: Record<string, string[]> = {
  gpu: ['#gpu', '#schedavideo', '#graphicscard', '#pcgaming', '#gamingpc', '#hardware'],
  cpu: ['#cpu', '#processore', '#intel', '#amd', '#ryzen', '#pcgaming', '#hardware'],
  motherboard: ['#motherboard', '#schedamadre', '#pcgaming', '#hardware', '#pcbuild'],
  ram: ['#ram', '#ddr4', '#ddr5', '#pcgaming', '#hardware', '#memory'],
  storage: ['#ssd', '#nvme', '#storage', '#pcgaming', '#hardware'],
  psu: ['#psu', '#alimentatore', '#powersupply', '#pcgaming', '#hardware'],
  case: ['#casepc', '#pcgaming', '#gamingcase', '#hardware'],
  cooling: ['#cooling', '#aio', '#dissipatore', '#pcgaming', '#hardware'],
  monitor: ['#monitor', '#display', '#gamingmonitor', '#pcgaming'],
  peripherals: ['#peripherals', '#periferiche', '#tastiera', '#mouse', '#gaming'],
  accessories: ['#accessori', '#pcgaming', '#cavi', '#modding'],
  other: ['#hardware', '#pcgaming', '#tech'],
};

/**
 * Hashtag hardware internazionali per lingue non italiane.
 */
const CATEGORY_HASHTAGS_INTL: Record<string, string[]> = {
  gpu: ['#gpu', '#graphicscard', '#pcgaming', '#gamingpc', '#hardware'],
  cpu: ['#cpu', '#processor', '#intel', '#amd', '#ryzen', '#pcgaming', '#hardware'],
  motherboard: ['#motherboard', '#pcbuild', '#pcgaming', '#hardware'],
  ram: ['#ram', '#ddr4', '#ddr5', '#pcgaming', '#hardware', '#memory'],
  storage: ['#ssd', '#nvme', '#storage', '#pcgaming', '#hardware'],
  psu: ['#psu', '#powersupply', '#pcgaming', '#hardware'],
  case: ['#pccase', '#pcgaming', '#gamingcase', '#hardware'],
  cooling: ['#cooling', '#aio', '#cpucooler', '#pcgaming', '#hardware'],
  monitor: ['#monitor', '#display', '#gamingmonitor', '#pcgaming'],
  peripherals: ['#peripherals', '#keyboard', '#mouse', '#gaming'],
  accessories: ['#accessories', '#pcgaming', '#cables', '#modding'],
  other: ['#hardware', '#pcgaming', '#tech'],
};

/**
 * Converte i giorni di utilizzo reale calcolati da lifecycleEngine in una stringa discorsiva localizzata.
 */
export function formatUsageDuration(daysInUse: number, locale: SupportedLocale = 'it'): string {
  if (daysInUse <= 0) {
    return translate(locale, 'listing_usage_never');
  }
  if (daysInUse === 1) {
    return translate(locale, 'listing_usage_1d');
  }
  if (daysInUse < 30) {
    return translate(locale, 'listing_usage_days', { count: daysInUse });
  }
  const totalMonths = Math.round(daysInUse / 30.4375);
  if (totalMonths < 12) {
    return totalMonths <= 1
      ? translate(locale, 'listing_usage_1m')
      : translate(locale, 'listing_usage_months', { count: totalMonths });
  }
  const years = Math.floor(totalMonths / 12);
  const remMonths = totalMonths % 12;
  if (remMonths > 0) {
    if (years === 1 && remMonths === 1) {
      return translate(locale, 'listing_usage_1y_1m');
    }
    if (years === 1) {
      return translate(locale, 'listing_usage_1y_months', { months: remMonths });
    }
    if (remMonths === 1) {
      return translate(locale, 'listing_usage_years_1m', { years });
    }
    return translate(locale, 'listing_usage_years_months', { years, months: remMonths });
  }
  return years === 1
    ? translate(locale, 'listing_usage_1y')
    : translate(locale, 'listing_usage_years', { years });
}

/**
 * Accorcia intelligentemente una stringa al limite massimo di caratteri senza troncare parole a metà.
 */
export function clampText(text: string, maxLength: number): string {
  const trimmed = text.trim();
  if (trimmed.length <= maxLength) {
    return trimmed;
  }
  const sliced = trimmed.slice(0, maxLength);
  const lastSpace = sliced.lastIndexOf(' ');
  if (lastSpace > maxLength * 0.7) {
    return sliced.slice(0, lastSpace).trim();
  }
  return sliced.trim();
}

/**
 * Costruisce il nome pulito del componente evitando ripetizioni (es. se la marca è già inclusa nel nome).
 */
export function buildComponentCleanName(component: Component): string {
  const brand = component.brand?.trim() || '';
  const name = component.name?.trim() || '';
  const model = component.model?.trim() || '';

  let fullName = name;
  if (brand && !name.toLowerCase().includes(brand.toLowerCase())) {
    fullName = `${brand} ${name}`;
  }

  if (model && !fullName.toLowerCase().includes(model.toLowerCase())) {
    fullName = `${fullName} ${model}`;
  }

  return fullName.trim();
}

/**
 * Genera il titolo ottimizzato per marketplace entro i limiti di caratteri della piattaforma.
 * Limiti tipici:
 * - Subito.it: 100 caratteri
 * - eBay: 80 caratteri
 * - Vinted: 100 caratteri
 */
export function generateListingTitle(
  component: Component,
  options: ListingOptions,
  platform: MarketplacePlatform,
  warranty?: WarrantyInfo,
  locale: SupportedLocale = 'it'
): string {
  const cleanName = buildComponentCleanName(component);
  const conditionKey = CONDITION_TITLE_KEY_MAP[options.condition] || 'listing_cond_title_like_new';
  const conditionHighlight = translate(locale, conditionKey);

  let highlightPart = '';
  if (options.hasOriginalBox) {
    highlightPart =
      options.condition === 'like_new'
        ? translate(locale, 'listing_title_perfect_box')
        : translate(locale, 'listing_title_with_box');
  } else {
    highlightPart = conditionHighlight;
  }

  const warrantyTag = warranty?.isActive ? translate(locale, 'listing_title_under_warranty') : '';

  let candidate = `${cleanName} - ${highlightPart}`;
  if (warrantyTag) {
    candidate += ` ${warrantyTag}`;
  }

  const maxLen = platform === 'ebay' ? 80 : 100;
  if (candidate.length <= maxLen) {
    return candidate;
  }

  // Se supera la lunghezza per eBay o Subito, proviamo prima rimuovendo la garanzia
  candidate = `${cleanName} - ${highlightPart}`;
  if (candidate.length <= maxLen) {
    return candidate;
  }

  // Se ancora troppo lungo, tronchiamo intelligentemente
  return clampText(candidate, maxLen);
}

/**
 * Genera l'annuncio completo per Subito.it.
 * Stile: pulito, cordiale, con sezioni emoji chiare ed elenchi puntati ad alta trasparenza.
 */
export function generateSubitoListing(
  component: Component,
  computed: ComponentComputedState,
  events: ComponentEvent[],
  warranty: WarrantyInfo | undefined,
  receiptCount: number,
  options: ListingOptions,
  locale: SupportedLocale = 'it',
  currencySymbol = '€'
): MarketplaceListingOutput {
  const t = (key: TranslationKey, params?: TranslationParams): string =>
    translate(locale, key, params);
  const title = generateListingTitle(component, options, 'subito', warranty, locale);
  const cleanName = buildComponentCleanName(component);
  const categoryLabel = getCategoryLabel(component.category, t);
  const conditionLabel = getListingConditionLabel(options.condition, t);
  const usageText = formatUsageDuration(computed.daysInUse, locale);
  const purchaseEvent = findPurchaseEvent(events);

  const lines: string[] = [];

  // Intestazione
  lines.push(t('listing_subito_intro', { name: cleanName, category: categoryLabel }));
  if (options.askingPrice && options.askingPrice > 0) {
    lines.push(t('listing_subito_price', { currency: currencySymbol, price: options.askingPrice.toFixed(2) }));
  }
  lines.push('');

  // Sezione Stato e Utilizzo Reale
  lines.push(t('listing_subito_sec_state'));
  lines.push(t('listing_subito_cond', { condition: conditionLabel }));
  lines.push(t('listing_subito_usage', { usage: usageText }));
  if (options.smokeFreeNoMining) {
    lines.push(t('listing_subito_env'));
  }
  lines.push(t('listing_subito_working'));
  lines.push('');

  // Sezione Garanzia e Documenti
  lines.push(t('listing_subito_sec_warranty'));
  if (purchaseEvent?.store) {
    lines.push(t('listing_subito_store', { store: purchaseEvent.store }));
  }
  if (warranty?.isActive && warranty.expiryDate) {
    const formattedExpiry = formatDate(warranty.expiryDate, locale);
    const humanWarranty = locale === 'de' ? warranty.humanLabel : warranty.humanLabel.toLowerCase();
    lines.push(t('listing_subito_warranty_active', { date: formattedExpiry, human: humanWarranty }));
    if (receiptCount > 0) {
      lines.push(t('listing_subito_receipt_included'));
    }
  } else if (warranty?.isExpired) {
    lines.push(t('listing_subito_warranty_expired'));
    lines.push(t('listing_subito_warranty_expired_care'));
  } else {
    lines.push(t('listing_subito_warranty_none'));
    lines.push(t('listing_subito_warranty_none_care'));
  }
  lines.push('');

  // Sezione Confezione e Accessori
  lines.push(t('listing_subito_sec_box'));
  lines.push(options.hasOriginalBox ? t('listing_subito_box_yes') : t('listing_subito_box_no'));
  lines.push(options.hasAccessories ? t('listing_subito_acc_yes') : t('listing_subito_acc_no'));
  if (component.serialNumber) {
    lines.push(t('listing_subito_serial', { serial: component.serialNumber }));
  }
  lines.push('');

  // Note personalizzate o del componente
  if (options.customNotes?.trim() || component.notes?.trim()) {
    lines.push(t('listing_subito_sec_notes'));
    if (options.customNotes?.trim()) {
      lines.push(`• ${options.customNotes.trim()}`);
    }
    if (component.notes?.trim() && component.notes.trim() !== options.customNotes?.trim()) {
      lines.push(`• ${component.notes.trim()}`);
    }
    lines.push('');
  }

  // Sezione Consegna e Spedizione
  lines.push(t('listing_subito_sec_delivery'));
  const citySuffix = options.handDeliveryCity?.trim()
    ? t('listing_city_at', { city: options.handDeliveryCity.trim() })
    : '';
  if (options.shippingOption === 'both') {
    lines.push(t('listing_subito_hand_both', { city: citySuffix }));
    lines.push(t('listing_subito_ship_both'));
  } else if (options.shippingOption === 'hand_only') {
    lines.push(t('listing_subito_hand_only', { city: citySuffix }));
  } else {
    lines.push(t('listing_subito_ship_only'));
  }
  lines.push('');

  // Chiusura e trasparenza tra privati
  lines.push(t('listing_subito_sec_terms'));
  lines.push(t('listing_subito_terms_body'));

  const description = lines.join('\n');
  return {
    title,
    description,
    platform: 'subito',
    characterCount: description.length,
  };
}

/**
 * Genera l'annuncio per eBay.
 * Stile: layout strutturato a blocchi con separatori orizzontali e schede tecniche leggibili.
 */
export function generateEbayListing(
  component: Component,
  computed: ComponentComputedState,
  events: ComponentEvent[],
  warranty: WarrantyInfo | undefined,
  receiptCount: number,
  options: ListingOptions,
  locale: SupportedLocale = 'it',
  currencySymbol = '€'
): MarketplaceListingOutput {
  const t = (key: TranslationKey, params?: TranslationParams): string =>
    translate(locale, key, params);
  const title = generateListingTitle(component, options, 'ebay', warranty, locale);
  const cleanName = buildComponentCleanName(component);
  const categoryLabel = getCategoryLabel(component.category, t);
  const conditionLabel = getListingConditionLabel(options.condition, t);
  const usageText = formatUsageDuration(computed.daysInUse, locale);
  const purchaseEvent = findPurchaseEvent(events);

  const lines: string[] = [];

  lines.push(`=== ${cleanName.toUpperCase()} ===`);
  lines.push(t('listing_ebay_category', { category: categoryLabel }));
  if (options.askingPrice && options.askingPrice > 0) {
    lines.push(t('listing_ebay_price', { currency: currencySymbol, price: options.askingPrice.toFixed(2) }));
  }
  lines.push('');

  lines.push(t('listing_ebay_sec_specs'));
  lines.push(t('listing_ebay_brand', { brand: component.brand || t('common_na') }));
  lines.push(t('listing_ebay_model', { model: component.model || component.name }));
  lines.push(t('listing_ebay_cond', { condition: conditionLabel }));
  lines.push(t('listing_ebay_usage', { usage: usageText }));
  lines.push(options.hasOriginalBox ? t('listing_ebay_box_yes') : t('listing_ebay_box_no'));
  if (options.hasAccessories) {
    lines.push(t('listing_ebay_acc_yes'));
  }
  if (component.serialNumber) {
    lines.push(`• S/N: ${component.serialNumber}`);
  }
  lines.push('');

  lines.push(t('listing_ebay_sec_desc'));
  lines.push(t('listing_ebay_desc_intro', { name: cleanName }));
  lines.push(t('listing_ebay_desc_tested'));
  if (options.smokeFreeNoMining) {
    lines.push(t('listing_ebay_desc_env'));
  }
  lines.push('');

  lines.push(t('listing_ebay_sec_warranty'));
  if (purchaseEvent?.store) {
    lines.push(t('listing_ebay_store', { store: purchaseEvent.store }));
  }
  if (warranty?.isActive && warranty.expiryDate) {
    const humanWarranty = locale === 'de' ? warranty.humanLabel : warranty.humanLabel.toLowerCase();
    lines.push(
      t('listing_ebay_warranty_active', {
        date: formatDate(warranty.expiryDate, locale),
        human: humanWarranty,
      })
    );
    if (receiptCount > 0) {
      lines.push(t('listing_ebay_receipt'));
    }
  } else {
    lines.push(t('listing_ebay_warranty_expired'));
  }
  lines.push('');

  lines.push(t('listing_ebay_sec_ship'));
  const citySuffix = options.handDeliveryCity?.trim()
    ? t('listing_city_area', { city: options.handDeliveryCity.trim() })
    : '';
  if (options.shippingOption === 'both') {
    lines.push(t('listing_ebay_ship_both', { city: citySuffix }));
  } else if (options.shippingOption === 'hand_only') {
    lines.push(t('listing_ebay_ship_hand', { city: citySuffix }));
  } else {
    lines.push(t('listing_ebay_ship_only'));
  }
  lines.push(t('listing_ebay_pack'));
  lines.push('');

  lines.push(t('listing_ebay_sec_terms'));
  lines.push(t('listing_ebay_terms_1'));
  lines.push(t('listing_ebay_terms_2'));

  const description = lines.join('\n');
  return {
    title,
    description,
    platform: 'ebay',
    characterCount: description.length,
  };
}

/**
 * Genera l'annuncio per Vinted / Wallapop.
 * Stile: conciso, diretto, informale e con hashtag tematici in calce.
 */
export function generateVintedListing(
  component: Component,
  computed: ComponentComputedState,
  events: ComponentEvent[],
  warranty: WarrantyInfo | undefined,
  receiptCount: number,
  options: ListingOptions,
  locale: SupportedLocale = 'it',
  currencySymbol = '€'
): MarketplaceListingOutput {
  const t = (key: TranslationKey, params?: TranslationParams): string =>
    translate(locale, key, params);
  const title = generateListingTitle(component, options, 'vinted', warranty, locale);
  const cleanName = buildComponentCleanName(component);
  const conditionLabel = getListingConditionLabel(options.condition, t);
  const usageText = formatUsageDuration(computed.daysInUse, locale);
  const purchaseEvent = findPurchaseEvent(events);

  const lines: string[] = [];

  lines.push(t('listing_vinted_intro', { name: cleanName }));
  lines.push('');
  lines.push(t('listing_vinted_details'));
  lines.push(t('listing_vinted_cond', { condition: conditionLabel }));
  lines.push(t('listing_vinted_usage', { usage: usageText }));
  if (purchaseEvent?.store) {
    lines.push(t('listing_vinted_store', { store: purchaseEvent.store }));
  }
  lines.push(options.hasOriginalBox ? t('listing_vinted_box_yes') : t('listing_vinted_box_no'));
  lines.push(options.hasAccessories ? t('listing_vinted_acc_yes') : t('listing_vinted_acc_no'));

  if (warranty?.isActive && warranty.expiryDate) {
    const receiptSuffix = receiptCount > 0 ? ` ${t('listing_vinted_with_receipt')}` : '';
    lines.push(`${t('listing_vinted_warranty_active', { date: formatDate(warranty.expiryDate, locale) })}${receiptSuffix}`);
  } else {
    lines.push(t('listing_vinted_tested'));
  }

  if (options.smokeFreeNoMining) {
    lines.push(t('listing_vinted_env'));
  }

  if (options.askingPrice && options.askingPrice > 0) {
    lines.push(t('listing_vinted_price', { currency: currencySymbol, price: options.askingPrice.toFixed(2) }));
  }

  if (options.customNotes?.trim()) {
    lines.push('');
    lines.push(t('listing_vinted_note', { notes: options.customNotes.trim() }));
  }

  lines.push('');
  lines.push(t('listing_vinted_pack'));

  // Hashtag pertinenti in calce
  const hashtagMap = locale === 'it' ? CATEGORY_HASHTAGS_IT : CATEGORY_HASHTAGS_INTL;
  const categoryTags = hashtagMap[component.category] || ['#hardware', '#pcgaming'];
  const brandTag = component.brand ? `#${component.brand.toLowerCase().replace(/[^a-z0-9]/g, '')}` : '';
  const allTags = [...categoryTags];
  if (brandTag && !allTags.includes(brandTag)) {
    allTags.unshift(brandTag);
  }

  lines.push('');
  lines.push(allTags.join(' '));

  const description = lines.join('\n');
  return {
    title,
    description,
    platform: 'vinted',
    characterCount: description.length,
  };
}

/**
 * Genera il Super-Prompt ottimizzato per modelli IA di frontiera (ChatGPT, Claude, Gemini).
 * Consente all'utente di ottenere con un clic il testo completo da incollare nell'IA preferita,
 * con tutti i dati tecnici, cronologici e le direttive di copywriting senza richiedere API esterne o VRAM.
 */
export function generateAIPrompt(
  component: Component,
  computed: ComponentComputedState,
  events: ComponentEvent[],
  warranty: WarrantyInfo | undefined,
  receiptCount: number,
  options: ListingOptions,
  locale: SupportedLocale = 'it',
  currencySymbol = '€'
): MarketplaceListingOutput {
  const t = (key: TranslationKey, params?: TranslationParams): string =>
    translate(locale, key, params);
  const cleanName = buildComponentCleanName(component);
  const categoryLabel = getCategoryLabel(component.category, t);
  const conditionLabel = getListingConditionLabel(options.condition, t);
  const shippingLabel = getShippingOptionLabel(options.shippingOption, t);
  const usageText = formatUsageDuration(computed.daysInUse, locale);
  const purchaseEvent = findPurchaseEvent(events);

  const lines: string[] = [];

  lines.push(t('listing_ai_role_1'));
  lines.push(t('listing_ai_role_2'));
  lines.push('');
  lines.push(t('listing_ai_sec_data'));
  lines.push(t('listing_ai_comp', { name: cleanName }));
  lines.push(t('listing_ai_cat', { category: categoryLabel }));
  lines.push(t('listing_ai_brand', { brand: component.brand || t('common_not_specified') }));
  lines.push(t('listing_ai_model', { model: component.model || component.name }));
  if (purchaseEvent?.store) {
    lines.push(t('listing_ai_store', { store: purchaseEvent.store }));
  }
  if (component.serialNumber) {
    lines.push(t('listing_ai_serial', { serial: component.serialNumber }));
  }
  lines.push(t('listing_ai_cond', { condition: conditionLabel }));
  lines.push(t('listing_ai_usage', { usage: usageText }));
  lines.push(t('listing_ai_box', { box: options.hasOriginalBox ? t('listing_ai_box_yes') : t('listing_ai_box_no') }));
  lines.push(t('listing_ai_acc', { acc: options.hasAccessories ? t('listing_ai_acc_yes') : t('listing_ai_acc_no') }));
  lines.push(t('listing_ai_env', { env: options.smokeFreeNoMining ? t('listing_ai_env_yes') : t('listing_ai_env_no') }));

  if (warranty?.isActive && warranty.expiryDate) {
    lines.push(
      t('listing_ai_warranty_active', {
        date: formatDate(warranty.expiryDate, locale),
        human: warranty.humanLabel,
      })
    );
    lines.push(
      t('listing_ai_receipt', {
        receipt: receiptCount > 0 ? t('listing_ai_receipt_yes') : t('listing_ai_receipt_no'),
      })
    );
  } else if (warranty?.isExpired) {
    lines.push(t('listing_ai_warranty_expired'));
  } else {
    lines.push(t('listing_ai_warranty_none'));
  }

  if (options.askingPrice && options.askingPrice > 0) {
    lines.push(t('listing_ai_price', { currency: currencySymbol, price: options.askingPrice.toFixed(2) }));
  }
  const citySuffix = options.handDeliveryCity ? t('listing_city_area', { city: options.handDeliveryCity }) : '';
  lines.push(t('listing_ai_ship', { shipping: shippingLabel, city: citySuffix }));

  if (options.customNotes?.trim()) {
    lines.push(t('listing_ai_notes', { notes: options.customNotes.trim() }));
  }

  lines.push('');
  lines.push(t('listing_ai_sec_format'));
  lines.push(t('listing_ai_fmt_intro'));
  lines.push(t('listing_ai_fmt_1'));
  lines.push(t('listing_ai_fmt_2'));
  lines.push(t('listing_ai_fmt_3'));
  lines.push(t('listing_ai_fmt_outro'));

  const description = lines.join('\n');
  return {
    title: t('listing_ai_title', { name: cleanName }),
    description,
    platform: 'ai_prompt',
    characterCount: description.length,
  };
}

/**
 * Funzione pura aggregata che genera simultaneamente tutte le varianti di annuncio.
 */
export function generateMarketplaceListings(
  component: Component,
  computed: ComponentComputedState,
  events: ComponentEvent[],
  warranty: WarrantyInfo | undefined,
  receiptCount: number,
  options: ListingOptions,
  locale: SupportedLocale = 'it',
  currencySymbol = '€'
): AllMarketplaceListings {
  return {
    subito: generateSubitoListing(component, computed, events, warranty, receiptCount, options, locale, currencySymbol),
    ebay: generateEbayListing(component, computed, events, warranty, receiptCount, options, locale, currencySymbol),
    vinted: generateVintedListing(component, computed, events, warranty, receiptCount, options, locale, currencySymbol),
    aiPrompt: generateAIPrompt(component, computed, events, warranty, receiptCount, options, locale, currencySymbol),
  };
}
