import { WikiArticle, WikiBadge, WikiCategory, WikiCategoryMeta } from '../types/wiki';
import { ReleaseChangelog, getAppChangelog } from '../constants/changelog';
import { WIKI_CATEGORIES, WIKI_ARTICLES } from '../constants/wikiData';
import { WIKI_CATEGORIES_EN, WIKI_ARTICLES_EN } from '../constants/wikiDataEn';
import { WIKI_CATEGORIES_ES, WIKI_ARTICLES_ES } from '../constants/wikiDataEs';
import { WIKI_CATEGORIES_FR, WIKI_ARTICLES_FR } from '../constants/wikiDataFr';
import { WIKI_CATEGORIES_DE, WIKI_ARTICLES_DE } from '../constants/wikiDataDe';
import { WIKI_CATEGORIES_ZH, WIKI_ARTICLES_ZH } from '../constants/wikiDataZh';
import { SupportedLocale } from '../types';
import { resolveContentLocale } from '../locales/registry';
import { translate } from '../locales/translator';

/**
 * Contenuti Wiki nativi completi per tutte e 6 le lingue supportate (IT, EN, ES, FR, DE, ZH).
 */
const WIKI_CONTENT: Record<SupportedLocale, { categories: WikiCategoryMeta[]; articles: WikiArticle[] }> = {
  it: { categories: WIKI_CATEGORIES, articles: WIKI_ARTICLES },
  en: { categories: WIKI_CATEGORIES_EN, articles: WIKI_ARTICLES_EN },
  es: { categories: WIKI_CATEGORIES_ES, articles: WIKI_ARTICLES_ES },
  fr: { categories: WIKI_CATEGORIES_FR, articles: WIKI_ARTICLES_FR },
  de: { categories: WIKI_CATEGORIES_DE, articles: WIKI_ARTICLES_DE },
  zh: { categories: WIKI_CATEGORIES_ZH, articles: WIKI_ARTICLES_ZH },
};

const WIKI_CONTENT_LOCALES = Object.keys(WIKI_CONTENT) as SupportedLocale[];

function getWikiContent(locale: SupportedLocale) {
  const contentLocale = resolveContentLocale(locale, WIKI_CONTENT_LOCALES);
  return { contentLocale, ...WIKI_CONTENT[contentLocale]! };
}

/**
 * Normalizza una stringa per ricerca case-insensitive senza accenti/spazi superflui
 */
export function normalizeSearchTerm(term: string): string {
  return term
    .toLowerCase()
    .trim()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '');
}

/**
 * Restituisce le categorie della Wiki localizzate in base alla lingua attiva
 */
export function getWikiCategories(locale: SupportedLocale = 'it'): WikiCategoryMeta[] {
  return getWikiContent(locale).categories;
}

/**
 * Genera automaticamente articoli completi per la Mini-Wiki a partire dal registro
 * dei Changelog delle release in tutte e 6 le lingue supportate.
 */
export function generateWikiArticlesFromChangelog(
  changelogs: ReleaseChangelog[],
  locale: SupportedLocale = 'it'
): WikiArticle[] {
  return changelogs.map((rel) => {
    const articleId = rel.wikiArticleId || `release-v${rel.version}`;
    const totalChanges = rel.added.length + rel.improved.length + rel.fixed.length;
    const readTime = `${Math.max(2, Math.ceil(totalChanges / 2))} min`;

    // Contenuto strutturato Q&A
    const content: string[] = [
      translate(locale, 'wiki_rel_intro', {
        version: rel.version,
        date: rel.date,
        added: rel.added.length,
        improved: rel.improved.length,
        fixed: rel.fixed.length,
      }),
      translate(locale, 'wiki_rel_summary_prefix', { summary: rel.summary }),
    ];

    if (rel.added.length > 0) {
      content.push(translate(locale, 'wiki_rel_q_added', { version: rel.version }));
      rel.added.forEach((item) => {
        const tagBadge = item.tag ? ` [${item.tag}]` : '';
        content.push(`• **${item.title}**${tagBadge}: ${item.description}`);
      });
    }

    if (rel.improved.length > 0) {
      content.push(translate(locale, 'wiki_rel_q_improved'));
      rel.improved.forEach((item) => {
        const tagBadge = item.tag ? ` [${item.tag}]` : '';
        content.push(`• **${item.title}**${tagBadge}: ${item.description}`);
      });
    }

    if (rel.fixed.length > 0) {
      content.push(translate(locale, 'wiki_rel_q_fixed'));
      rel.fixed.forEach((item) => {
        const tagBadge = item.tag ? ` [${item.tag}]` : '';
        content.push(`• **${item.title}**${tagBadge}: ${item.description}`);
      });
    }

    // Passaggi operativi personalizzati per release note
    const isCareRelease =
      rel.version === '0.4.0' ||
      rel.version === '0.5.0' ||
      rel.version === '0.5.1' ||
      rel.version.startsWith('3.');
    const steps: string[] = [];
    if (isCareRelease) {
      steps.push(translate(locale, 'wiki_rel_step_care_1'));
      steps.push(translate(locale, 'wiki_rel_step_care_2'));
      steps.push(translate(locale, 'wiki_rel_step_care_3'));
    } else if (rel.version === '0.3.0') {
      steps.push(translate(locale, 'wiki_rel_step_030_1'));
      steps.push(translate(locale, 'wiki_rel_step_030_2'));
      steps.push(translate(locale, 'wiki_rel_step_030_3'));
    } else if (rel.version === '0.2.2') {
      steps.push(translate(locale, 'wiki_rel_step_022_1'));
      steps.push(translate(locale, 'wiki_rel_step_022_2'));
      steps.push(translate(locale, 'wiki_rel_step_022_3'));
    } else if (rel.version === '0.2.0') {
      steps.push(translate(locale, 'wiki_rel_step_020_1'));
      steps.push(translate(locale, 'wiki_rel_step_020_2'));
    } else {
      steps.push(translate(locale, 'wiki_rel_step_default_1'));
      steps.push(translate(locale, 'wiki_rel_step_default_2'));
      steps.push(translate(locale, 'wiki_rel_step_default_3'));
    }

    const tips: string[] = [
      translate(locale, 'wiki_rel_tip_1'),
      translate(locale, 'wiki_rel_tip_2'),
    ];

    // Parole chiave per ricerca
    const keywords: string[] = [
      'release',
      'aggiornamento',
      'update',
      'novita',
      'changelog',
      'versione',
      `v${rel.version}`,
      ...rel.title.toLowerCase().split(/\s+/).filter((w) => w.length > 2),
      ...rel.added.map((a) => a.title.toLowerCase()),
      ...rel.improved.map((i) => i.title.toLowerCase()),
    ];

    // Action links
    const careLink = { label: translate(locale, 'wiki_rel_link_care'), targetSection: 'maintenance', iconName: 'Wrench' as const };
    const rigLink = { label: translate(locale, 'wiki_rel_link_rig'), targetSection: 'current-rig', iconName: 'Cpu' as const };
    const dashboardLink = { label: translate(locale, 'wiki_rel_link_dashboard'), targetSection: 'dashboard', iconName: 'Cpu' as const };
    const settingsLink = { label: translate(locale, 'wiki_rel_link_settings'), targetSection: 'settings', iconName: 'Settings' as const };

    const actionLinks =
      rel.version.startsWith('1.')
        ? [dashboardLink, rigLink, careLink, settingsLink]
        : isCareRelease
        ? [careLink, rigLink, dashboardLink]
        : rel.version === '0.3.0'
        ? [
            rigLink,
            { label: translate(locale, 'wiki_rel_link_timetravel'), targetSection: 'time-travel', iconName: 'History' as const },
            { label: translate(locale, 'wiki_rel_link_upgrades'), targetSection: 'upgrades', iconName: 'ArrowUpRight' as const },
          ]
        : rel.version === '0.2.2'
        ? [
            rigLink,
            { label: translate(locale, 'wiki_rel_link_marketplace'), targetSection: 'marketplace', iconName: 'Tag' as const },
          ]
        : [dashboardLink, settingsLink];

    return {
      id: articleId,
      title: translate(locale, 'wiki_rel_title', { version: rel.version, title: rel.title }),
      category: 'releases',
      badge: 'RELEASE',
      readTime,
      summary: rel.summary,
      content,
      steps,
      tips,
      keywords,
      actionLinks,
    };
  });
}

/**
 * Restituisce l'elenco completo unificato di tutti gli articoli della Mini-Wiki,
 * fondendo la knowledge base manuale con gli articoli auto-generati dal changelog delle release.
 */
export function getAllWikiArticles(locale: SupportedLocale = 'it'): WikiArticle[] {
  const generated = generateWikiArticlesFromChangelog(getAppChangelog(locale), locale);
  const baseArticles = getWikiContent(locale).articles;
  const existingIds = new Set(baseArticles.map((a) => a.id));
  const uniqueGenerated = generated.filter((a) => !existingIds.has(a.id));
  return [...uniqueGenerated, ...baseArticles];
}

/**
 * Filtra gli articoli della Wiki in base alla query di ricerca, alla categoria e al badge.
 * La ricerca è multi-campo su:
 * - Titolo
 * - Riassunto
 * - Paragrafi di contenuto
 * - Passaggi numerati (steps)
 * - Equazioni o spiegazioni formule
 * - Consigli pro (tips)
 * - Parole chiave (keywords)
 */
export function searchWikiArticles(
  articles: WikiArticle[],
  query: string,
  category: WikiCategory = 'all',
  badge: WikiBadge | 'ALL' = 'ALL'
): WikiArticle[] {
  const normalizedQuery = normalizeSearchTerm(query);
  const queryTokens = normalizedQuery.split(/\s+/).filter(Boolean);

  return articles.filter((article) => {
    // 1. Filtro Categoria
    if (category !== 'all' && article.category !== category) {
      return false;
    }

    // 2. Filtro Badge
    if (badge !== 'ALL' && article.badge !== badge) {
      return false;
    }

    // 3. Se la query è vuota, passa il filtro
    if (queryTokens.length === 0) {
      return true;
    }

    // 4. Ricerca testuale multi-campo normalizzata
    const searchableFields = [
      article.title,
      article.summary,
      ...article.content,
      ...(article.steps || []),
      ...(article.tips || []),
      ...(article.keywords || []),
      article.formula?.title || '',
      article.formula?.equation || '',
      article.formula?.explanation || '',
    ];

    const searchableText = normalizeSearchTerm(searchableFields.join(' '));

    // Tutti i token devono essere presenti nel testo cercabile (ricerca AND)
    return queryTokens.every((token) => searchableText.includes(token));
  });
}

/**
 * Calcola statistiche aggregate sugli articoli della Wiki
 */
export function getWikiStats(articles: WikiArticle[]) {
  const categoryCounts: Record<WikiCategory, number> = {
    all: articles.length,
    releases: 0,
    'getting-started': 0,
    'event-lifecycle': 0,
    finances: 0,
    'time-travel': 0,
    upgrades: 0,
    marketplace: 0,
    maintenance: 0,
    'backup-privacy': 0,
    glossary: 0,
    faq: 0,
  };

  const badgeCounts: Record<WikiBadge | 'ALL', number> = {
    ALL: articles.length,
    TUTORIAL: 0,
    'CONCETTO CHIAVE': 0,
    'TIP PRO': 0,
    FAQ: 0,
    FINANZE: 0,
    WINDOWS: 0,
    RELEASE: 0,
  };

  for (const article of articles) {
    if (categoryCounts[article.category] !== undefined) {
      categoryCounts[article.category]++;
    }
    if (badgeCounts[article.badge] !== undefined) {
      badgeCounts[article.badge]++;
    }
  }

  return {
    totalArticles: articles.length,
    categoryCounts,
    badgeCounts,
  };
}

/**
 * Formatta un articolo della Wiki in Markdown pulito per la copia negli appunti
 */
export function formatArticleForClipboard(article: WikiArticle, locale: SupportedLocale = 'it'): string {
  const labels = {
    category: translate(locale, 'wiki_clip_category'),
    readTime: translate(locale, 'wiki_clip_read_time'),
    steps: translate(locale, 'wiki_clip_steps'),
    formula: translate(locale, 'wiki_clip_formula'),
    tips: translate(locale, 'wiki_clip_tips'),
    footer: translate(locale, 'wiki_clip_footer'),
  };
  const sections: string[] = [
    `# ${article.title}`,
    `*${article.badge} · ${labels.category}: ${article.category} · ${labels.readTime}: ${article.readTime}*`,
    '',
    `> ${article.summary}`,
    '',
    ...article.content,
  ];

  if (article.steps && article.steps.length > 0) {
    sections.push('', `### ${labels.steps}:`);
    article.steps.forEach((step, idx) => {
      sections.push(`${idx + 1}. ${step}`);
    });
  }

  if (article.formula) {
    sections.push('', `### ${labels.formula}: ${article.formula.title}`);
    sections.push('```', article.formula.equation, '```');
    sections.push(article.formula.explanation);
  }

  if (article.tips && article.tips.length > 0) {
    sections.push('', `### ${labels.tips}:`);
    article.tips.forEach((tip) => {
      sections.push(`💡 ${tip}`);
    });
  }

  sections.push('', '---', labels.footer);
  return sections.join('\n');
}

