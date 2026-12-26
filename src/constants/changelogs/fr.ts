import type { ReleaseChangelog } from '../changelog';

export const APP_CHANGELOG_FR: ReleaseChangelog[] = [
  {
    version: '1.1.2',
    date: '2026-12-26',
    title: 'PC Tracker 1.1.2 — Nouveau Logo, Correctif Kernel-Power 41 & Puissance GPU AMD',
    summary:
      'Correctif de maintenance introduisant le nouveau logo officiel PC Tracker dans l’application et l’installeur Windows, corrigeant le plantage de la page Maintenance avec des événements Kernel-Power 41 et la conversion de puissance des GPU AMD Radeon (ADL Overdrive6).',
    wikiArticleId: 'release-v1.1.2',
    wikiUrl: 'https://github.com/collabwithglab-rgb/pc-tracker/wiki',
    added: [],
    improved: [
      {
        title: 'Nouveau Logo Officiel PC Tracker',
        description:
          'Mise à jour du logo en haut à gauche de la barre latérale, du favicon, des icônes Tauri et des visuels de l’installeur Windows NSIS avec la nouvelle identité visuelle à 3 tuiles.',
        tag: 'UI & Marque',
      },
    ],
    fixed: [
      {
        title: 'Correction du Plantage Maintenance (Kernel-Power 41)',
        description:
          'Sérialisation camelCase des champs de EventPayload côté Rust (rename_all_fields) et ajout de gardes défensives sur bugcheckCode dans healthEngine et diagnosticCorrelationEngine.',
        tag: 'Diagnostic',
      },
      {
        title: 'Correction d’Échelle de Puissance AMD (ADL Overdrive6 Q24.8)',
        description:
          'Conversion exacte de la valeur brute ADL_Overdrive6_CurrentPower_Get depuis le format virgule fixe Q24.8 (1/256 W) en watts arrondis à une décimale.',
        tag: 'Télémétrie',
      },
    ],
  },
  {
    version: '1.1.1',
    date: '2026-12-21',
    title: 'PC Tracker 1.1.1 — Site Web dans les Crédits & Icône Instagram Fuchsia',
    summary:
      'Petite mise à jour ajoutant le site officiel giuseppz.vercel.app aux canaux du créateur et passant l’icône Instagram en fuchsia pour la distinguer du rouge de YouTube.',
    wikiArticleId: 'release-v1.1.1',
    wikiUrl: 'https://github.com/collabwithglab-rgb/pc-tracker/wiki',
    added: [
      {
        title: 'Site Web dans les Crédits',
        description:
          'Le panneau des crédits @giuseppz inclut désormais un lien rapide vers le site officiel giuseppz.vercel.app, localisé dans les 6 langues.',
        tag: 'Crédits & UI',
      },
    ],
    improved: [
      {
        title: 'Icône Instagram Fuchsia',
        description:
          'La couleur de l’icône Instagram passe du rouge au fuchsia (#e879f9) pour mieux la différencier de la chaîne YouTube.',
        tag: 'UI',
      },
    ],
    fixed: [],
  },
  {
    version: '1.1.0',
    date: '2026-12-21',
    title: 'PC Tracker 1.1.0 — Durcissement Sécurité, Polices Locales & Intégrité des Données',
    summary:
      'Version qualité consolidée intégrant toute la revue de code : durcissement Win32/MCP, polices auto-hébergées avec CSP stricte, invariants de domaine et intégrité référentielle complète des sauvegardes et d’IndexedDB.',
    wikiArticleId: 'release-v1.1.0',
    wikiUrl: 'https://github.com/collabwithglab-rgb/pc-tracker/wiki',
    added: [
      {
        title: 'Polices Locales Auto-Hébergées & CSP Stricte',
        description:
          'Inter, Outfit et JetBrains Mono sont désormais embarquées localement via @fontsource sans aucun appel externe à Google Fonts, protégées par une Content Security Policy restrictive.',
        tag: 'Confidentialité',
      },
      {
        title: 'Tests d’Intégration IndexedDB Réels & CI Dual-OS',
        description:
          'Nouvelle suite d’intégration sur IndexedDB réel (fake-indexeddb), tests Rust natifs Windows en CI et actions GitHub épinglées sur des SHA vérifiés.',
        tag: 'Qualité',
      },
    ],
    improved: [
      {
        title: 'Accès Fichiers Cloisonné pour AI Workspace',
        description:
          'Suppression du scope global fs:scope ; les opérations AI Workspace passent désormais par des commandes Rust dédiées avec vérification canonique de la racine et protection anti-traversal.',
        tag: 'Sécurité',
      },
      {
        title: 'Concurrence & Durabilité du Store Local',
        description:
          'File sérialisée pour les mises à jour de réglages/rappels dans PCContext, rechargements sans scintillement et écriture atomique du composant, de ses événements et du reçu initial.',
        tag: 'Fiabilité',
      },
    ],
    fixed: [
      {
        title: 'Durcissement Win32 FFI, PowerShell UAC, NVML/ADL & Pipe MCP',
        description:
          'Chargement DLL limité à System32, élévation via -EncodedCommand UTF-16LE et fichiers temporaires CSPRNG, SDDL par SID sur le Named Pipe MCP et suppression stricte des prix masqués.',
        tag: 'Sécurité',
      },
      {
        title: 'Invariants Cycle de Vie, Checkpoints & Validateurs',
        description:
          'Correction de l’ordre des événements le même jour, détection des écarts de coût dans les Checkpoints, validation des URL http/https et suppression des imports inversés dans src/domain/.',
        tag: 'Domaine',
      },
      {
        title: 'Intégrité Référentielle JSON & Protection CSV',
        description:
          'Validation approfondie de chaque section de sauvegarde, nettoyage en cascade des références faibles lors des suppressions et de replace_rig_data, défense prototype pollution vérifiée et CSV sécurisé.',
        tag: 'Sauvegarde',
      },
      {
        title: 'Durcissement Reçus, Modales & Parseur de Patchs IA',
        description:
          'Aperçu PDF sandboxé sans scripts, gestion du z-index et du scroll-lock pour les modales imbriquées, parsing numérique EU/US strict et extraction multi-blocs JSON.',
        tag: 'UI & IA',
      },
    ],
  },
  {
    version: '1.0.2',
    date: '2026-12-20',
    title: 'PC Tracker 1.0.2 — Liens X et GitHub dans les Crédits',
    summary:
      'Petite mise à jour ajoutant les liens officiels X (@giuseppz_) et GitHub (collabwithglab-rgb) dans le panneau des crédits aux côtés de YouTube et Instagram.',
    wikiArticleId: 'release-v1.0.2',
    wikiUrl: 'https://github.com/collabwithglab-rgb/pc-tracker/wiki',
    added: [
      {
        title: 'Liens X et GitHub dans les Crédits',
        description:
          'Le badge crédits @giuseppz dans la barre latérale et les Paramètres inclut désormais les liens directs vers les profils officiels X (@giuseppz_) et GitHub (collabwithglab-rgb), traduits dans les 6 langues.',
        tag: 'Crédits & UI',
      },
    ],
    improved: [],
    fixed: [],
  },
  {
    version: '1.0.1',
    date: '2026-12-15',
    title: 'PC Tracker 1.0.1 — Zoom de l’interface avec Ctrl + / Ctrl −',
    summary:
      'Mise à jour de maintenance ajoutant le zoom de l’interface au clavier dans l’application de bureau : Ctrl + agrandit, Ctrl − réduit et Ctrl 0 rétablit 100 %. Le niveau choisi est mémorisé entre les lancements.',
    wikiArticleId: 'release-v1.0.1',
    wikiUrl: 'https://github.com/collabwithglab-rgb/pc-tracker/wiki',
    added: [
      {
        title: 'Zoom de l’interface au clavier',
        description:
          'Ctrl + et Ctrl − (pavé numérique inclus) agrandissent et réduisent toute l’interface par paliers de 50 % à 200 % ; Ctrl 0 revient à 100 %. Le facteur de zoom est enregistré et restauré automatiquement au démarrage.',
        tag: 'Fenêtre et accessibilité',
      },
    ],
    improved: [],
    fixed: [],
  },
  {
    version: '1.0.0',
    date: '2026-12-15',
    title: 'PC Tracker 1.0 — Paramètres Calm Unifiés, Nouveau Changelog Master-Detail & Version Stable',
    summary:
      'Première version officielle 1.0.0 de PC Tracker (avec consolidation propre de l’historique pré-1.0 jusqu’à la v0.9.0). Unifie les Paramètres en modes Vue d’ensemble et Détaillé sous la même architecture à rail gauche et recherche transversale, repense la fenêtre « Nouveautés » en vue Master-Detail à deux colonnes et réunit l’écosystème IA (Hub + Workspace + Live Local MCP Bridge), les graphiques SVG, la localisation 100 % en 6 langues et le plein écran F11.',
    wikiArticleId: 'release-v1.0.0',
    wikiUrl: 'https://github.com/collabwithglab-rgb/pc-tracker/wiki',
    added: [
      {
        title: 'Expérience Paramètres Unifiée (Vue d’ensemble & Détaillé Calm)',
        description:
          'Vue d’ensemble et Détaillé partagent désormais exactement la même barre latérale gauche, recherche instantanée et rangées translucides. Le mode Détaillé ajoute les sections dédiées Vues et Rappels ainsi que des options avancées dans Apparence, Sauvegarde et Données.',
        tag: 'Paramètres & UX',
      },
      {
        title: 'Fenêtre « Nouveautés » Repensée (Master-Detail)',
        description:
          'Nouvelle disposition à deux colonnes avec liste déroulante des versions à gauche, sélecteur compact sur petits écrans, en-tête éditorial épuré et cartes groupées par catégorie sans bordures redondantes.',
        tag: 'Changelog',
      },
    ],
    improved: [
      {
        title: 'Sortie Officielle v1.0.0 & Réalignement Historique Pré-1.0 (v0.6.0–v0.9.0)',
        description:
          'Les précédentes versions v1.0.0–v1.0.3 ont été réindexées proprement en v0.6.0–v0.9.0, consacrant cette édition comme PC Tracker v1.0.0 stable avec AI Assistant Hub, Live Local MCP Bridge, graphiques SVG, 6 langues, F11 et installateur NSIS sombre.',
        tag: 'Version',
      },
      {
        title: 'Recherche Transversale dans les Paramètres & Cohérence Verre Dépoli',
        description:
          'La recherche des Paramètres filtre désormais en temps réel sur toutes les sections actives avec compteur de résultats, tout en préservant lisibilité et hiérarchie dans les deux modes.',
        tag: 'UI & UX',
      },
    ],
    fixed: [
      {
        title: 'Suppression de la Discontinuité Visuelle entre Vue d’ensemble et Détaillé',
        description:
          'Retrait des cartes fragmentées en grille de l’ancien mode Paramètres Détaillé afin que le passage entre mode essentiel et mode avancé reste totalement homogène.',
        tag: 'Cohérence UI',
      },
    ],
  },
  {
    version: '0.9.0',
    date: '2026-12-15',
    title: 'Prise en Charge Native du Plein Écran (F11) & Action Command Palette',
    summary:
      'Ajoute le mode plein écran natif via la touche F11 sur Windows Desktop (Tauri 2) avec repli automatique sur l’API Web Fullscreen dans le navigateur, ainsi qu’une action rapide dédiée dans la Command Palette (Ctrl+K) dans les 6 langues.',
    wikiArticleId: 'release-v0.9.0',
    wikiUrl: 'https://github.com/collabwithglab-rgb/pc-tracker/wiki',
    added: [
      {
        title: 'Plein Écran Natif avec la Touche F11',
        description:
          'Appuyer sur F11 bascule instantanément le plein écran sans bordures sur Tauri 2 Windows (avec repli DOM Fullscreen sur navigateur) et protection contre la répétition de touche.',
        tag: 'Bureau & UX',
      },
      {
        title: 'Action Rapide Plein Écran dans la Command Palette (Ctrl+K)',
        description:
          'Ajout de l’action « Basculer en Plein Écran » avec indicateur F11 et recherche localisée dans les 6 langues prises en charge.',
        tag: 'Command Palette',
      },
    ],
    improved: [
      {
        title: 'Permissions Fenêtre Tauri 2 & Écouteur en Phase de Capture',
        description:
          'Activation des permissions dédiées (core:window:allow-is-fullscreen et core:window:allow-set-fullscreen) et interception F11 en phase de capture pour fonctionner même avec des modales ou champs actifs.',
        tag: 'Tauri 2',
      },
    ],
    fixed: [],
  },
  {
    version: '0.8.0',
    date: '2026-12-14',
    title: 'Phase 3 : Live Local MCP Bridge, Graphiques SVG Dashboard & Refonte UI/UX Complète',
    summary:
      'Achève la Phase 3 de l’écosystème IA de PC Tracker avec le Live Local MCP Bridge natif (serveur JSON-RPC 2.0 stdio intégré dans pc-tracker.exe --mcp-server + Named Pipe Windows par utilisateur sans port TCP ni Node.js requis) pour Antigravity, Claude Code et Codex sous contrôle Human-in-the-Loop à 3 niveaux. Inclut également les graphiques SVG purs du Tableau de bord et l’harmonisation visuelle complète de Mon PC, Time Travel, Maintenance PC, Archive, Statistiques, Marketplace, Wiki et Paramètres.',
    wikiArticleId: 'release-v0.8.0',
    wikiUrl: 'https://github.com/collabwithglab-rgb/pc-tracker/wiki',
    added: [
      {
        title: 'Live Local MCP Bridge (pc-tracker.exe --mcp-server + Named Pipe Windows)',
        description:
          'Nouvel onglet Live MCP dans le Hub IA avec état en direct, interrupteur d’activation dans le Hub et Paramètres, extraits 1-clic pour Antigravity, Claude Code et Codex et file d’attente en temps réel. Isolation par SID utilisateur sans port TCP ouvert.',
        tag: 'IA & MCP',
      },
      {
        title: '7 Outils MCP sur 3 Niveaux de Sécurité Human-in-the-Loop',
        description:
          'Niveau 1 lecture seule (get_rig_summary, list_components, run_hardware_detection, get_diagnostics_snapshot, get_monitoring_snapshot), Niveau 2 propose_changeset (ouvre l’aperçu Diff et la validation atomique IndexedDB) et Niveau 3 propose_windows_action (file de confirmation explicite, aucune exécution UAC silencieuse).',
        tag: 'Sécurité',
      },
      {
        title: 'Graphiques SVG Purs sur le Tableau de Bord (Historique & Répartition)',
        description:
          'Nouveaux graphiques SVG interactifs sans dépendance lourde : courbe Cumulée/Annuelle (Acheté, Coût Net, Valeur PC, Récupéré) avec jalons d’upgrade et anneau Donut de répartition du coût.',
        tag: 'Tableau de bord',
      },
    ],
    improved: [
      {
        title: 'Refonte Verre Dépoli & Mise en Page Équilibrée Multi-Pages',
        description:
          'Agencement Mon PC sur 2 rangées (spotlight + fiche technique + établi 2x2 et Power Budget compact), barre Time Travel unifiée, matrice de sévérité intégrée dans Maintenance PC avec rappels dédupliqués et cohérence visuelle sur Détail, Archive, Statistiques, Wiki et Paramètres.',
        tag: 'UI & UX',
      },
      {
        title: 'Guide Wiki Natif IA/MCP & Couverture de Tests Étendue en 6 Langues',
        description:
          'Nouvel article Mini-Wiki dédié à l’écosystème IA et Live MCP Bridge dans les 6 langues (4 189 clés 1:1) accompagné de tests Rust Named Pipe/JSON-RPC et de tests Vitest supplémentaires.',
        tag: 'Qualité',
      },
    ],
    fixed: [
      {
        title: 'Alignement KPI, Retour à la Ligne & Finitions QA Transverses',
        description:
          'Correction du découpage des cartes KPI, amélioration du wrapping d’en-tête Marketplace, alignement des badges garantie/catégorie dans l’Archive et uniformisation des bordures translucides sans bandes verticales latérales.',
        tag: 'UI & QA',
      },
    ],
  },
  {
    version: '0.7.0',
    date: '2026-12-14',
    title: 'Localisation 100 % Réelle en 6 Langues, Mini-Wiki Native & Finitions QA',
    summary:
      'Mise à jour qualité portant la localisation de PC Tracker à 100 % sur les 6 langues prises en charge (IT, EN, ES, FR, DE, ZH) : suppression totale des 535 lignes italiennes historiques en dur (baseline ramenée à {}), traduction intégrale des moteurs purs, sauvegardes JSON/CSV, notes « Nouveautés » et de toute la Mini-Wiki (12 catégories et 31 articles de base + guides de version) sans repli vers l’anglais.',
    wikiArticleId: 'release-v0.7.0',
    wikiUrl: 'https://github.com/collabwithglab-rgb/pc-tracker/wiki',
    added: [
      {
        title: 'Mini-Wiki Native Complète dans les 6 Langues (Zéro Repli)',
        description:
          'Toute la base de connaissances intégrée (12 catégories, 31 guides/FAQ/glossaire et l’ensemble des guides de version générés) dispose désormais de traductions idiomatiques natives en Espagnol, Français, Allemand et Chinois Simplifié.',
        tag: 'Mini-Wiki',
      },
      {
        title: 'Notes « Nouveautés » & Alerte de Mise à Jour en 6 Langues',
        description:
          'Toutes les notes de version historiques (de v0.1.0 à v0.7.0), la fenêtre Nouveautés et la fenêtre de mise à jour suivent instantanément la langue active.',
        tag: 'Changelog',
      },
    ],
    improved: [
      {
        title: 'Couverture i18n à 100 % sur Moteurs, Stockage, CSV & Modales (4 090 Clés 1:1)',
        description:
          'Localisation complète de la Palette de Commandes (Ctrl+K), Power Budget & PSU, Générateur d’Annonces, Export de Config, PC Care Center (Diagnostic, Outils Windows, Tuning, Maintenance), validations JSON, en-têtes CSV, Points de contrôle, Upgrades et modales cœur.',
        tag: 'i18n',
      },
      {
        title: 'Garde Anti-Hardcoding à Zéro ({}) & Tests de Parité Étendus',
        description:
          'La baseline hardcodedStringsBaseline.json atteint 0 fichier / 0 ligne, protégée par des tests automatisés de parité en 6 langues sur les 4 090 clés, le changelog et la Mini-Wiki.',
        tag: 'Qualité',
      },
    ],
    fixed: [
      {
        title: 'Correctifs issus de la QA Navigateur sur les 6 Langues',
        description:
          'Localisation des derniers attributs ARIA et infobulles du Tableau de bord et de la Barre latérale, des badges de restauration/domaine dans PC Care Center, correction de formulations ES/FR, retour à la ligne de la barre d’actions Mon PC et marge de recherche Wiki.',
        tag: 'UI & QA',
      },
    ],
  },
  {
    version: '0.6.0',
    date: '2026-12-14',
    title: 'PC Tracker 0.6 — Hub IA, Pont Agents de Code, Interface Dual-Layer & 6 Langues',
    summary:
      'Jalon pré-1.0 de PC Tracker (avec renumérotation historique propre 0.1 → 0.5.1 → 0.6.0). Introduit l’écosystème IA 100 % local-first sans clé API (« Demandez à votre IA » + AiChangeSet v1 + Local AI Workspace Bridge pour Antigravity, Claude Code et Codex), la nouvelle interface dual-layer (Vue d’ensemble / Détaillé), la prise en charge complète de 6 langues, les routines d’entretien récurrentes et un renforcement architectural profond. En préparation pour les prochaines versions : Phase 3 — Pont MCP local en direct (stdio + Named Pipe Windows) pour interagir en direct depuis les agents de code.',
    wikiArticleId: 'release-v0.6.0',
    wikiUrl: 'https://github.com/collabwithglab-rgb/pc-tracker/wiki',
    added: [
      {
        title: 'Hub Assistant IA Sans Friction (« Demandez à votre IA » sans clé API)',
        description:
          'Générez des prompts contextualisés pour 4 scénarios (configuration PC, mises à niveau, diagnostic/entretien, préférences et routines) incluant l’état compact de la machine et le scan matériel en direct. Collez la réponse de ChatGPT, Gemini ou Claude pour vérifier un aperçu Diff déterministe (AiChangeSet v1) avec sélection granulaire, réparation automatique du schéma et validation atomique ACID dans IndexedDB.',
        tag: 'AI Hub',
      },
      {
        title: 'Local AI Workspace Bridge pour Antigravity, Claude Code & Codex',
        description:
          'Synchronisation en 1 clic d’un dossier de travail local incluant AGENTS.md, CLAUDE.md, JSON Schema généré dynamiquement, context/rig-state.json, system-facts.json, skills et un dossier inbox/ pour les fichiers *.pctracker-patch.json avec validation Human-in-the-Loop, glisser-déposer global et archivage automatique.',
        tag: 'Agents Code',
      },
      {
        title: 'Interface Dual-Layer (Vue d’ensemble vs Détaillé)',
        description:
          'Nouveau mode Vue d’ensemble épuré (4 sections essentielles, en-tête minimal, tableau de bord clair) complété par le mode Détaillé complet offrant les 10 sections, barre latérale repliable, surfaces translucides et zéro surcharge cognitive.',
        tag: 'Interface',
      },
      {
        title: 'Prise en Charge Complète de 6 Langues (IT, EN, ES, FR, DE, ZH)',
        description:
          'Localisation intégrale à parité 1:1 (plus de 3 000 clés par langue), formatage multi-devises en temps réel et garde-fou automatisé contre les chaînes en dur.',
        tag: 'i18n',
      },
      {
        title: 'Routines de Maintenance Récurrentes & Planificateur Étendu',
        description:
          'Créez et gérez des routines personnalisées (nettoyage des filtres, vérifications S.M.A.R.T., sauvegardes) configurables manuellement ou par patch IA et intégrées aux rappels.',
        tag: 'Maintenance',
      },
    ],
    improved: [
      {
        title: 'Réalignement Chronologique Pré-1.0 (0.1 → 0.5.1 → 0.6.0)',
        description:
          'Les versions pré-1.0 ont été renumérotées de façon cohérente de v0.1.0 à v0.6.0 (anciennement v3.1.0–v3.2.1), préparant la sortie officielle de PC Tracker v1.0.0 tout en préservant l’intégralité des données locales IndexedDB.',
        tag: 'Version',
      },
      {
        title: 'Cartes de Dépôt pour IA & Playbooks Techniques',
        description:
          'Ajout d’AGENTS.md, CLAUDE.md, 3 playbooks opérationnels dans .agent/skills/ et de la documentation architecturale docs/ai-integration.md pour simplifier les contributions assistées par IA.',
        tag: 'Docs & IA',
      },
      {
        title: 'Feuille de Route v1.1+ (En Cours) : Phase 3 — Pont MCP Live',
        description:
          'La Phase 3 de l’intégration IA est déjà en conception : un serveur MCP local (stdio + Named Pipe Windows vers Tauri) permettant aux agents autorisés d’interroger la télémétrie en direct, le diagnostic Win32 et de préparer des patchs vérifiés en temps réel.',
        tag: 'Feuille de route',
      },
    ],
    fixed: [
      {
        title: 'Élimination des Cycles d’Import entre Domain, Locales et Storage',
        description:
          'Suppression des dépendances circulaires latentes sur les fichiers barrel entre moteurs de domaine, localisation et backupService, avec 100 % des tests Vitest et Rust au vert.',
        tag: 'Architecture',
      },
      {
        title: 'Renforcement de l’Auto-Updater, En-tête Responsive & QA Visuelle',
        description:
          'Consolidation des délais d’expiration, gestion des erreurs IPC du module updater de Tauri 2, ordre des hooks React, z-index des menus et espacements du Quick Setup sur petits écrans.',
        tag: 'Stabilité',
      },
    ],
  },
  {
    version: '0.5.1',
    date: '2026-10-04',
    title: 'Correctif Desktop — Protocole de Démarrage & Empaquetage NSIS',
    summary:
      'Mise à jour corrective pour l’exécutable desktop Windows : résolution du problème de démarrage pouvant afficher une erreur de connexion localhost, suppression des binaires de test résiduels dans l’installeur et consolidation de custom-protocol pour un fonctionnement 100 % hors ligne.',
    wikiArticleId: 'release-v0.5.1',
    wikiUrl: 'https://github.com/collabwithglab-rgb/pc-tracker/wiki',
    added: [],
    improved: [
      {
        title: 'Démarrage Desktop & Custom Protocol Embarqué',
        description:
          'Correction du repli involontaire vers localhost:3000 en production grâce à l’activation permanente de la fonctionnalité custom-protocol de Tauri et l’intégration des ressources dans le binaire natif.',
        tag: 'Desktop',
      },
      {
        title: 'Nettoyage de l’Installeur & Raccourcis Windows',
        description:
          'Suppression du binaire de test verify_facts du dossier de build afin que les raccourcis Bureau et Menu Démarrer pointent toujours exclusivement vers pc-tracker.exe.',
        tag: 'Empaquetage',
      },
    ],
    fixed: [
      {
        title: 'Correction de l’Erreur de Connexion Localhost (ERR_CONNECTION_REFUSED)',
        description:
          'Suppression de l’écran d’erreur WebView2 causé par l’absence du drapeau custom-protocol dans le binaire compilé.',
        tag: 'Correctif',
      },
      {
        title: 'Suppression du Flash PowerShell au Lancement',
        description:
          'Retrait du binaire console de test lancé par erreur à la place de l’interface graphique de PC Tracker.',
        tag: 'Correctif',
      },
    ],
  },
  {
    version: '0.5.0',
    date: '2026-10-04',
    title: 'PC Care Center Complet — Diagnostic Avancé, Intelligence Matérielle & Entretien',
    summary:
      'Sortie officielle stable achevant les 12 phases de développement. Le PC Care Center s’enrichit de la télémétrie GPU AMD Radeon (ADL FFI), détection des pannes CfgMgr32, garde mémoire commit, corrélation native WHEA et Kernel-Power 41, inspection des services SCM, diagnostic écrans, audio WASAPI, vitesse Ethernet et signal Wi-Fi natif.',
    wikiArticleId: 'release-v0.5.0',
    wikiUrl: 'https://github.com/collabwithglab-rgb/pc-tracker/wiki',
    added: [
      {
        title: 'Télémétrie AMD Radeon & Suivi Hotspot',
        description:
          'Intégration native FFI avec AMD Display Library (ADL) pour suivre fréquences VRAM/Core, charge GPU, températures Edge et Hotspot (Tjunction) ainsi que la vitesse des ventilateurs AMD Radeon.',
        tag: 'AMD Radeon',
      },
      {
        title: 'Pannes Matérielles & Détection d’Erreurs CfgMgr32',
        description:
          'Analyse Win32 en temps réel repérant les pilotes défectueux et codes d’erreur matériels (Code 43, Code 10, etc.) avant qu’ils ne déstabilisent le système.',
        tag: 'Diagnostic',
      },
      {
        title: 'Garde Mémoire Commit & Intelligence Alimentation',
        description:
          'Suivi avancé du commit charge via PSAPI pour prévenir les saturations mémoire et détection de l’architecture (Fixe vs Portable) avec seuils énergétiques intelligents.',
        tag: 'Mémoire & Énergie',
      },
      {
        title: 'Corrélation Avancée du Journal d’Événements (WHEA, BSOD, Disque)',
        description:
          'Inspection des journaux Windows pour repérer les erreurs matérielles critiques WHEA (Machine Check/PCIe), Kernel-Power 41 et corruptions NTFS/Disque sans double pénalité.',
        tag: 'Event Log',
      },
      {
        title: 'Catalogue Natif des Services Windows (SCM)',
        description:
          'Vérification de l’état et du mode de démarrage des services essentiels de Windows (SysMain, WSearch, WinDefend, BITS, wuauserv) pour préserver la fluidité.',
        tag: 'Services Windows',
      },
      {
        title: 'Applications au Démarrage & Qualité Réseau ICMP',
        description:
          'Analyse des applications lancées au démarrage (StartupApproved\\Run) selon leur impact et tests à la demande de latence, gigue et perte de paquets vers Cloudflare, Google et OpenDNS.',
        tag: 'Démarrage & Réseau',
      },
      {
        title: 'Diagnostic Écrans & Latence Audio WASAPI',
        description:
          'Détection des configurations multi-écrans et fréquences bridées (ex. 144 Hz bloqué à 60 Hz) combinée à l’analyse de fréquence d’échantillonnage et de latence audio WASAPI.',
        tag: 'Écran & Audio',
      },
      {
        title: 'Débit Ethernet & Intelligence Signal Wi-Fi',
        description:
          'Détection d’une liaison Ethernet dégradée (Gigabit abaissé à 100 Mbps) et analyse radio Wi-Fi native (norme 802.11ax/ac, bande 2.4/5/6 GHz, RSSI dBm et qualité du signal).',
        tag: 'Connectivité',
      },
      {
        title: 'Export Complet du Rapport de Santé PC Care Center',
        description:
          'Export en un clic de tout l’état diagnostique du PC en rapports structurés Markdown (.md) et JSON fidèles à la philosophie Local-First.',
        tag: 'Export Rapport',
      },
    ],
    improved: [
      {
        title: 'Sortie Officielle de la Phase Bêta (v0.5.0 Stable)',
        description:
          'Tous les moteurs de calcul, cycle de vie, Time Travel, points de contrôle, recommandations d’entretien et diagnostics matériels sont complets et validés à 100 %.',
      },
      {
        title: 'Système de Design & Micro-Interactions Affinés',
        description:
          'Retours visuels harmonisés, bannières de diagnostic réactives avec actions directes et respect rigoureux des principes « Anti AI-Slop » et « Less, but better ».',
      },
    ],
    fixed: [
      {
        title: 'Prévention des Écrasements et Doubles Pénalités de Diagnostic',
        description:
          'Séparation complète entre capteurs matériels natifs et valeurs de repli, supprimant les faux positifs dans le calcul du Health Score.',
      },
    ],
  },
  {
    version: '0.4.0',
    date: '2026-09-24',
    title: 'PC Care Center (Bêta) — Télémétrie Live Win32/NVML, Santé & Optimisation',
    summary:
      'Tournant majeur pour PC Tracker : naissance du PC Care Center avec surveillance matérielle native en temps réel (CPU, RAM, GPU NVIDIA via NVML et Disques), moteur déterministe de santé (Health Score 0-100) et centre d’optimisation proactive.',
    wikiArticleId: 'release-v0.4.0',
    wikiUrl: 'https://github.com/collabwithglab-rgb/pc-tracker/wiki',
    added: [
      {
        title: 'Surveillance Matérielle Native & Télémétrie Live',
        description:
          'Instantanés haute performance par échantillonnage Win32 (charge CPU via GetSystemTimes, mémoire physique/commit via GlobalMemoryStatusEx, disques) et télémétrie GPU NVIDIA NVML (VRAM, températures, ventilateurs, fréquences).',
        tag: 'Télémétrie',
      },
      {
        title: 'Moteur de Santé Déterministe & Health Score (0-100)',
        description:
          'Évaluation déterministe continue du système : télémétrie S.M.A.R.T., saturation RAM, températures maximales face à la Personal Baseline, usure pâte thermique et filtres, intégrité SFC et Secure Boot.',
        tag: 'Santé PC',
      },
      {
        title: 'Moteur d’Optimisation & Référence Personnelle',
        description:
          'Recommandations d’optimisation motivées avec badges de risque (TRIM SSD, Cleanmgr, points de restauration, réparation SFC, cache shaders DirectX et profil performances élevées) associées à votre profil quotidien.',
        tag: 'Optimisation',
      },
      {
        title: 'Smart Pause & Protection des Ressources',
        description:
          'Architecture légère suspendant automatiquement la collecte lorsque l’application est réduite ou en arrière-plan pour un impact nul en jeu.',
        tag: 'Performances',
      },
      {
        title: 'Navigation Unifiée PC Care Center à 5 Onglets',
        description:
          'Interface modulaire répartie en Vue d’ensemble, Surveillance Live, Journal d’Entretien, Outils Windows et Journal de Tuning avec liens profonds.',
        tag: 'Interface',
      },
    ],
    improved: [
      {
        title: 'Indicateur de Santé sur le Tableau de Bord',
        description:
          'Pastille dynamique affichant immédiatement la santé globale du PC avec accès en 1 clic aux actions correctives.',
        tag: 'Tableau de bord',
      },
      {
        title: 'Navigation Profonde dans la Palette de Commandes (Ctrl+K)',
        description:
          'Commandes directes ajoutées pour accéder immédiatement à « Vue d’ensemble Entretien » et « Surveillance Live ».',
        tag: 'Productivité',
      },
    ],
    fixed: [
      {
        title: 'Architecture Zéro Simulation & Replis Propres',
        description:
          'Élimination stricte de toute mesure fictive : les environnements non-desktop ou sans GPU NVIDIA affichent clairement « Indisponible ».',
        tag: 'Fiabilité',
      },
      {
        title: 'Intégrité Mémoire & Zéro Pollution de la Base',
        description:
          'La télémétrie en direct reste exclusivement dans un tampon volatil de 30 échantillons, préservant IndexedDB comme source unique de vérité.',
        tag: 'Stabilité',
      },
    ],
  },
  {
    version: '0.3.0',
    date: '2026-09-19',
    title: 'Palette de Commandes Globale (Ctrl+K), Comparaison de Configs & Navigation Profonde',
    summary:
      'Version clé pour la productivité et l’analyse matérielle : nouvelle Palette de Commandes universelle, moteur Rig Comparison avec écarts de coût et puissance, et base de navigation synchronisée à 3 niveaux.',
    wikiArticleId: 'release-v0.3.0',
    wikiUrl: 'https://github.com/collabwithglab-rgb/pc-tracker/wiki',
    added: [
      {
        title: 'Palette de Commandes Globale (Ctrl+K / Cmd+K)',
        description:
          'Interface de type Spotlight accessible depuis n’importe quel écran pour lancer des actions rapides, ouvrir un sous-onglet ou rechercher un composant instantanément.',
        tag: 'Productivité',
      },
      {
        title: 'Rig Comparison (Comparaison de Configurations Matérielles)',
        description:
          'Comparatif précis entre le PC Actuel, un Point de contrôle figé ou une date historique avec delta de coût (€ et %), variation de pièces et écart Power Budget en watts (W).',
        tag: 'Analyse',
      },
      {
        title: 'Navigation Foundation & Sous-Onglets Profonds',
        description:
          'Architecture réactive prenant en charge des cibles fortement typées, la synchronisation instantanée des sous-onglets et le retour contextuel.',
        tag: 'Navigation',
      },
    ],
    improved: [
      {
        title: 'Bouton Inverser ⇄ en 1 Clic',
        description:
          'Permute instantanément la référence de comparaison avec recalcul immédiat en miroir de tous les écarts de coût et de consommation.',
        tag: 'UX',
      },
      {
        title: 'Points d’Entrée Directs vers la Comparaison',
        description:
          'Bouton « Comparer les Configs » dans l’en-tête du PC actuel et « Comparer avec le PC Actuel » directement dans les bannières de points de contrôle.',
        tag: 'Interface',
      },
    ],
    fixed: [
      {
        title: 'Résilience des Calculs sur Configurations à Coût Nul',
        description:
          'Protection totale contre les divisions par zéro et les valeurs NaN sur les configurations sans dépenses enregistrées.',
        tag: 'Fiabilité',
      },
    ],
  },
  {
    version: '0.2.2',
    date: '2026-09-18',
    title: 'Intelligence Matérielle, Power Budget & Hub Ventes',
    summary:
      'Mise à jour majeure de PC Tracker : arrivée du suivi complet de la consommation TDP, du générateur professionnel d’annonces de revente et du coffre local à reçus.',
    wikiArticleId: 'release-v0.2.2',
    wikiUrl: 'https://github.com/collabwithglab-rgb/pc-tracker/wiki',
    added: [
      {
        title: 'Power Budget & Estimation des Consommations TDP',
        description:
          'Calcul automatique de la puissance en pic, charge typique et repos, avec contrôle du dimensionnement de l’alimentation (PSU), marge de sécurité et conseils.',
        tag: 'Matériel',
      },
      {
        title: 'Générateur Automatique d’Annonces de Vente',
        description:
          'Création en un clic d’annonces optimisées pour Subito.it, eBay et Vinted avec titres conformes aux limites de caractères, durée d’utilisation réelle et super-prompt IA.',
        tag: 'Marketplace',
      },
      {
        title: 'Suivi des Garanties & Coffre à Reçus (Receipt Vault)',
        description:
          'Suivi des dates de fin de garantie avec compte à rebours lisible et stockage local IndexedDB de vos tickets, factures et documents RMA en PDF ou image.',
        tag: 'Sécurité',
      },
      {
        title: 'Notifications de Mise à Jour & Notes de Version',
        description:
          'Indicateur visuel dès qu’un correctif est publié sur GitHub et fenêtre automatique résumant toutes les nouveautés après la mise à jour.',
        tag: 'Système',
      },
    ],
    improved: [
      {
        title: 'Auto-Updater avec Signature Cryptographique Minisign Ed25519',
        description:
          'Vérification et installation sécurisées des nouvelles versions Windows directement depuis GitHub Releases avec redémarrage automatique.',
      },
      {
        title: 'Navigation Réorganisée en 4 Grands Pôles',
        description:
          'Barre latérale repensée avec badges dynamiques pour les pièces en stock prêtes à la vente et hiérarchie visuelle contrastée.',
      },
      {
        title: 'Performances de Rendu & Stabilité IndexedDB',
        description:
          'Optimisation du chargement des composants avec index dédiés et transactions isolées pour éviter les ralentissements mémoire.',
      },
    ],
    fixed: [
      {
        title: 'Correction du Calcul de Garantie sur les Années Bissextiles',
        description:
          'Résolution d’un décalage calendaire dans le calcul exact des mois de garantie restants.',
      },
      {
        title: 'Aperçu PDF dans le Coffre à Reçus',
        description:
          'Compatibilité inter-navigateurs améliorée pour l’affichage intégré des factures PDF.',
      },
    ],
  },
  {
    version: '0.2.0',
    date: '2026-09-17',
    title: 'Time Travel, Moteur de Checkpoints & Machine à Remonter le Temps',
    summary:
      'Introduction de la Time Machine matérielle pour remonter dans le passé et reconstruire la composition exacte de votre PC à n’importe quelle date.',
    wikiArticleId: 'release-v0.2.0',
    wikiUrl: 'https://github.com/collabwithglab-rgb/pc-tracker/wiki',
    added: [
      {
        title: 'Reconstruction Historique à Date Fixe (Time Travel)',
        description:
          'Sélectionnez n’importe quelle date passée pour visualiser l’état exact de votre ordinateur ce jour-là.',
        tag: 'Chronologie',
      },
      {
        title: 'Checkpoints Immuables à Captures Figées',
        description:
          'Enregistrement de photographies historiques volontaires de votre configuration avec détection transparente des écarts.',
        tag: 'Sauvegarde',
      },
    ],
    improved: [
      {
        title: 'Moteur Financier Rigoureux à 4 Métriques',
        description:
          'Distinction nette entre Total Acheté Historique, Récupéré des Ventes, Coût Net Historique et Coût de la Configuration Actuelle.',
      },
    ],
    fixed: [
      {
        title: 'Ordre Chronologique des Micro-Événements d’une Même Journée',
        description:
          'Correction du suivi ordonné de montages et démontages multiples enregistrés le même jour.',
      },
    ],
  },
  {
    version: '0.1.0',
    date: '2026-09-15',
    title: 'Première Version de PC Tracker : Fondations Local-First',
    summary:
      'Première version officielle de l’application dédiée au suivi complet de votre ordinateur, de ses composants, dépenses et mises à niveau.',
    wikiArticleId: 'release-v0.1.0',
    wikiUrl: 'https://github.com/collabwithglab-rgb/pc-tracker/wiki',
    added: [
      {
        title: 'Architecture Event-Driven sur IndexedDB',
        description:
          'Identités stables de composants guidées par une chronologie d’événements (Achat, Montage, Démontage, Vente, Dépense Extra).',
        tag: 'Cœur',
      },
      {
        title: 'Assistant de Mises à Niveau Générationnelles',
        description:
          'Passage guidé de l’ancien au nouveau composant avec calcul automatique du coût net de remplacement.',
        tag: 'Matériel',
      },
    ],
    improved: [
      {
        title: 'Design Dark Hardware Enthusiast',
        description:
          'Palette fonctionnelle cyan, émeraude et rubis en 100 % Vanilla CSS avec micro-interactions soignées et sans framework externe.',
      },
    ],
    fixed: [
      {
        title: 'Validation des Sauvegardes JSON',
        description:
          'Restauration avec aperçu détaillé et versionnage de schéma pour empêcher tout écrasement accidentel.',
      },
    ],
  },
];
