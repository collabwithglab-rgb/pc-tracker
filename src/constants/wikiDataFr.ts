import { WikiArticle, WikiCategoryMeta } from '../types/wiki';

export const WIKI_CATEGORIES_FR: WikiCategoryMeta[] = [
  {
    id: 'all',
    label: 'Tous les sujets',
    description: 'Parcourez l\'ensemble de la base de connaissances de PC Tracker',
  },
  {
    id: 'releases',
    label: '🚀 Versions & Changelog',
    description: 'Notes de version, nouveautés matérielles et guides pratiques pour chaque mise à jour',
  },
  {
    id: 'getting-started',
    label: 'Prise en main & Configuration',
    description: 'Guide de démarrage rapide et ajout de votre premier PC',
  },
  {
    id: 'event-lifecycle',
    label: 'Cycle de vie & Événements',
    description: 'La logique chronologique qui alimente le suivi de votre matériel',
  },
  {
    id: 'finances',
    label: 'Finances & Indicateurs',
    description: 'Explication formelle des coûts, de la récupération et de l\'amortissement',
  },
  {
    id: 'time-travel',
    label: 'Voyage dans le Temps & Checkpoints',
    description: 'Navigation historique et instantanés figés de votre configuration',
  },
  {
    id: 'upgrades',
    label: 'Mises à niveau & Remplacements',
    description: 'Changements de composants et calcul du coût générationnel',
  },
  {
    id: 'marketplace',
    label: 'Ventes & Annonces',
    description: 'Inventaire en stockage, annonces de revente et récupération du capital',
  },
  {
    id: 'maintenance',
    label: 'Entretien Windows & Santé du PC',
    description: 'Optimisation du cache de shaders, réglage DNS et suivi thermique',
  },
  {
    id: 'backup-privacy',
    label: 'Sauvegarde & Confidentialité Locale',
    description: 'Architecture 100 % locale sur IndexedDB avec exports JSON',
  },
  {
    id: 'glossary',
    label: '📖 Glossaire Matériel',
    description: 'Termes techniques et acronymes hardware expliqués clairement',
  },
  {
    id: 'faq',
    label: 'Questions Fréquentes (FAQ)',
    description: 'Réponses rapides aux questions matérielles et logicielles courantes',
  },
];

export const WIKI_ARTICLES_FR: WikiArticle[] = [
  // --- PRISE EN MAIN & CONFIGURATION ---
  {
    id: 'first-rig-setup',
    title: 'Premiers pas : comment configurer votre PC sur PC Tracker',
    category: 'getting-started',
    badge: 'TUTORIAL',
    readTime: '2 min',
    summary: 'Guide rapide pour ajouter les composants de votre ordinateur et commencer le suivi de votre configuration.',
    content: [
      'PC Tracker est conçu pour offrir une flexibilité maximale : vous pouvez configurer votre ordinateur actuel en moins de deux minutes grâce à l\'assistant guidé de Configuration rapide, ou ajouter vos pièces individuellement via le bouton « + Nouveau mouvement ».',
      'Lors de la configuration initiale, pour chaque composant saisi (CPU, GPU, RAM, stockage, etc.), un événement d\'achat (PURCHASE) et un événement d\'installation (INSTALL) dans l\'emplacement correspondant sont automatiquement créés.',
    ],
    steps: [
      'Utilisez l\'assistant « Configuration rapide » pour enregistrer en masse les principaux composants de votre ordinateur.',
      'Sinon, cliquez sur « + Nouveau mouvement » en haut à droite pour ajouter un composant unique avec sa date et son prix d\'achat.',
      'Vérifiez l\'écran « Mon PC » pour confirmer que tous vos composants affichent bien le statut UTILISÉ (IN_USE).',
      'Téléchargez une première sauvegarde de sécurité en cliquant sur le bouton « Sauvegarde JSON » dans l\'en-tête.',
    ],
    tips: [
      'Ne vous inquiétez pas si vous ne vous souvenez pas du prix au centime près ou du jour exact : vous pourrez toujours modifier ou affiner les détails plus tard depuis la fiche du composant.',
      'Vous pouvez personnaliser le nom et la description de votre ordinateur dans la section Paramètres.',
    ],
    keywords: ['démarrage', 'premiers pas', 'configuration', 'configuration rapide', 'nouveau pc', 'setup', 'onboarding', 'build', 'créer pc'],
    actionLinks: [
      { label: 'Lancer la Configuration rapide', actionType: 'quick-setup', iconName: 'Sparkles' },
      { label: 'Ouvrir Mon PC', targetSection: 'current-rig', iconName: 'Cpu' },
      { label: 'Nouveau mouvement', actionType: 'new-movement', iconName: 'Plus' },
    ],
  },
  {
    id: 'event-driven-philosophy',
    title: 'La philosophie événementielle : pourquoi les listes statiques sont obsolètes',
    category: 'getting-started',
    badge: 'CONCETTO CHIAVE',
    readTime: '3 min',
    summary: 'Découvrez pourquoi PC Tracker s\'appuie sur des événements chronologiques plutôt que sur des cases à cocher statiques.',
    content: [
      'Dans un tableur d\'inventaire classique, lorsque vous vendez une pièce, vous supprimez une ligne ou changez manuellement un menu déroulant d\'« Actuel » à « Vendu ». Cela efface définitivement l\'historique de votre machine et empêche de savoir ce qui était monté 6 mois plus tôt.',
      'Dans PC Tracker, chaque composant matériel possède une identité permanente et une séquence chronologique ordonnée d\'événements : PURCHASE, INSTALL, UNINSTALL, SALE, EXTRA_EXPENSE, GIFT et DISPOSAL.',
      'Le statut actuel, le nombre de jours de service et l\'ensemble des indicateurs financiers sont calculés instantanément et de façon déterministe en rejouant l\'historique des événements.',
    ],
    tips: [
      'Inutile de « déplacer » un composant vers une autre liste : enregistrez simplement le mouvement correspondant (par ex. « Désinstallation » ou « Vente ») et l\'application met tout à jour automatiquement.',
    ],
    keywords: ['philosophie', 'event-driven', 'événementiel', 'événements', 'chronologie', 'timeline', 'historique', 'identité', 'architecture'],
    actionLinks: [
      { label: 'Explorer les Archives', targetSection: 'archive', iconName: 'Archive' },
      { label: 'Ouvrir Voyage dans le Temps', targetSection: 'time-travel', iconName: 'History' },
    ],
  },

  // --- CYCLE DE VIE & ÉVÉNEMENTS ---
  {
    id: 'component-states-explained',
    title: 'Les 5 statuts dynamiques d\'un composant matériel',
    category: 'event-lifecycle',
    badge: 'CONCETTO CHIAVE',
    readTime: '2 min',
    summary: 'Comment le moteur de calcul détermine automatiquement si une pièce est Utilisée, En stockage, Vendue, Offerte ou Mise au rebut.',
    content: [
      'Selon le dernier événement chronologique enregistré, chaque composant adopte automatiquement l\'un des 5 statuts suivants :',
      '• UTILISÉ (IN_USE) : le dernier événement est INSTALL. Le composant est actuellement monté dans votre PC et compte dans le Coût de la configuration actuelle.',
      '• EN STOCKAGE (IN_STORAGE) : le dernier événement est UNINSTALL (ou uniquement PURCHASE). La pièce est physiquement en votre possession (dans un tiroir ou sur une étagère), prête à être remontée ou mise en vente.',
      '• VENDU (SOLD) : le dernier événement est SALE. La pièce ne vous appartient plus et le produit net de la vente a été encaissé.',
      '• OFFERT (GIFTED) : le dernier événement est GIFT. Le composant a été donné à un ami, un proche ou une association.',
      '• MIS AU REBUT (DISPOSED) : le dernier événement est DISPOSAL. La pièce était défectueuse ou obsolète et a été recyclée ou jetée.',
    ],
    tips: [
      'Si vous démontez un composant puis le réinstallez trois mois plus tard, PC Tracker comptabilise avec précision uniquement les jours réellement passés dans le boîtier, en excluant la période de stockage !',
    ],
    keywords: ['statuts', 'états', 'utilisé', 'en stockage', 'stockage', 'vendu', 'offert', 'mis au rebut', 'cycle de vie', 'IN_USE', 'IN_STORAGE', 'SOLD', 'GIFTED', 'DISPOSED'],
    actionLinks: [
      { label: 'Ouvrir les Archives', targetSection: 'archive', iconName: 'Archive' },
      { label: 'Nouveau mouvement', actionType: 'new-movement', iconName: 'Plus' },
    ],
  },
  {
    id: 'receipts-and-warranties',
    title: 'Coffre-fort de justificatifs & suivi des dates de garantie',
    category: 'event-lifecycle',
    badge: 'TIP PRO',
    readTime: '2 min',
    summary: 'Comment archiver vos reçus et factures, et surveiller les garanties légales et constructeurs de votre matériel.',
    content: [
      'Pour chaque composant, vous pouvez renseigner la date d\'expiration de la garantie et joindre des documents numériques (photos de tickets de caisse, captures de commande ou factures PDF/PNG/JPG).',
      'Les justificatifs sont enregistrés en toute sécurité directement dans votre base de données locale IndexedDB, vous garantissant un accès hors ligne instantané même si les liens marchands d\'origine disparaissent.',
      'Sur la fiche détaillée de chaque composant, une barre de progression indique les jours de garantie restants ainsi que des alertes visuelles ambre/orange à l\'approche de l\'échéance.',
    ],
    steps: [
      'Ouvrez les Archives et sélectionnez le composant souhaité.',
      'Dans la section « Garantie & Documents », vérifiez ou définissez la date de fin de garantie.',
      'Glissez-déposez ou sélectionnez le fichier de facture/reçu : il sera stocké dans votre coffre-fort local.',
      'Si vous devez revendre la pièce ou ouvrir un dossier RMA, visualisez et téléchargez le justificatif original en un clic.',
    ],
    tips: [
      'Les sauvegardes JSON incluent les métadonnées des justificatifs ; pour les fichiers très volumineux, conservez également les originaux dans votre dossier personnel.',
    ],
    keywords: ['reçu', 'facture', 'garantie', 'rma', 'coffre-fort', 'documents', 'expiration', 'justificatif', 'sav'],
    actionLinks: [
      { label: 'Ouvrir les Archives', targetSection: 'archive', iconName: 'Archive' },
    ],
  },

  // --- FINANCES & INDICATEURS ---
  {
    id: 'the-four-financial-metrics',
    title: 'Les 4 indicateurs financiers formels expliqués',
    category: 'finances',
    badge: 'FINANZE',
    readTime: '3 min',
    summary: 'Zéro confusion entre achats bruts, montant récupéré, coût net historique et valeur d\'achat de la configuration actuelle.',
    content: [
      'Pour gérer vos finances hardware sans ambiguïté, PC Tracker calcule 4 indicateurs isolés et purs, chacun doté d\'une signification économique distincte :',
      '1. Total historique acheté : la somme de tous les prix d\'achat et dépenses annexes (câbles gainés, pads thermiques, raccords) depuis le début.',
      '2. Total récupéré des ventes : les revenus nets encaissés lors de la revente de matériel démonté (après déduction des frais de port et commissions de plateforme).',
      '3. Coût net historique : la différence entre tout l\'argent dépensé et tout l\'argent récupéré. Il représente le coût réel à fonds perdus de votre passion PC au fil des années.',
      '4. Coût de la configuration actuelle : le coût d\'achat historique des seuls composants actuellement montés dans votre ordinateur.',
    ],
    formula: {
      title: 'Équations du moteur financier',
      equation: 'Total acheté = Σ(Prix d\'achat) + Σ(Dépenses annexes)\nTotal récupéré = Σ(Prix de vente - Port - Commissions)\nCoût net historique = Total acheté - Total récupéré\nCoût config actuelle = Σ(Prix d\'achat des composants IN_USE)',
      explanation: 'Tous les calculs sont isolés dans src/domain/financialEngine.ts et garantissent une cohérence mathématique exacte.',
    },
    tips: [
      'Les dépenses annexes (ex. frais de retour, pâte thermique, câbles modulaires) augmentent le Total acheté et le Coût net, afin de vous offrir un bilan 100 % réaliste.',
    ],
    keywords: ['finances', 'indicateurs', 'métriques', 'total acheté', 'total récupéré', 'coût net', 'coût actuel', 'formules', 'budget'],
    actionLinks: [
      { label: 'Ouvrir Statistiques & Finances', targetSection: 'stats', iconName: 'BarChart3' },
      { label: 'Ouvrir le Tableau de bord', targetSection: 'dashboard', iconName: 'Cpu' },
    ],
  },
  {
    id: 'daily-cost-and-retention',
    title: 'Coût journalier (€/jour) et véritable amortissement matériel',
    category: 'finances',
    badge: 'FINANZE',
    readTime: '2 min',
    summary: 'Découvrez combien l\'utilisation de chaque composant vous a réellement coûté jour après jour.',
    content: [
      'Les passionnés se demandent souvent si un composant haut de gamme valait vraiment son prix. Le coût par jour mesure le retour réel sur votre investissement matériel.',
      'Si vous avez acheté une carte graphique 800 €, l\'avez utilisée pendant 730 jours (2 ans) puis revendue 400 € nets, son coût net réel s\'élève à 400 € au total — soit seulement 0,55 € par jour !',
    ],
    formula: {
      title: 'Formule du coût journalier',
      equation: 'Coût par jour = (Coût d\'achat - Revenu net de vente) / Jours actifs de service',
      explanation: 'Les jours de service comptabilisent strictement la durée pendant laquelle le composant était réellement installé dans le PC.',
    },
    tips: [
      'Vous pouvez trier les Archives par coût journalier pour découvrir quel composant vous a offert le meilleur rapport longévité/prix dans toute votre histoire hardware.',
    ],
    keywords: ['coût journalier', 'coût par jour', 'jours d\'utilisation', 'amortissement', 'dépréciation', 'rentabilité', 'rétention'],
    actionLinks: [
      { label: 'Voir les Statistiques d\'usage', targetSection: 'stats', iconName: 'BarChart3' },
      { label: 'Ouvrir les Archives', targetSection: 'archive', iconName: 'Archive' },
    ],
  },

  // --- VOYAGE DANS LE TEMPS & CHECKPOINTS ---
  {
    id: 'time-travel-slider',
    title: 'Voyage dans le Temps : reconstruisez votre PC à n\'importe quelle date passée',
    category: 'time-travel',
    badge: 'TUTORIAL',
    readTime: '2 min',
    summary: 'Utilisez le curseur temporel pour voir quels composants constituaient votre ordinateur à un jour précis.',
    content: [
      'Le Voyage dans le Temps (Time Travel) est l\'une des fonctionnalités phares de PC Tracker : propulsé par historyEngine, il reconstruit fidèlement votre ordinateur à n\'importe quelle date passée T.',
      'Le moteur rassemble tous les événements enregistrés jusqu\'à la date T incluse : si le dernier événement d\'un composant à cette date était INSTALL, il se trouvait dans le boîtier ; s\'il s\'agissait de UNINSTALL, il était en stockage ; avant son achat ou après sa vente, il ne faisait pas partie de votre configuration.',
    ],
    steps: [
      'Accédez à la section « Voyage dans le Temps » depuis la barre latérale.',
      'Faites glisser le curseur temporel jusqu\'à la date souhaitée (ou cliquez sur un jalon de la frise chronologique).',
      'Inspectez la configuration du PC reconstruite de manière déterministe pour ce jour précis.',
      'Vérifiez le coût total de la build et les caractéristiques des composants à cet instant historique.',
    ],
    tips: [
      'Si vous corrigez rétroactivement une ancienne date d\'installation, le Voyage dans le Temps s\'actualise automatiquement pour refléter la modification.',
    ],
    keywords: ['voyage dans le temps', 'time travel', 'passé', 'reconstruction', 'date historique', 'chronologie', 'ancienne config'],
    actionLinks: [
      { label: 'Ouvrir Voyage dans le Temps', targetSection: 'time-travel', iconName: 'History' },
    ],
  },
  {
    id: 'checkpoints-immutability',
    title: 'Checkpoints historiques vs Voyage dans le Temps dynamique',
    category: 'time-travel',
    badge: 'CONCETTO CHIAVE',
    readTime: '3 min',
    summary: 'Pourquoi les Checkpoints sont des instantanés immuables et comment fonctionnent les écarts informatifs.',
    content: [
      'Bien distinguer le Voyage dans le Temps des Checkpoints est fondamental :',
      '• Voyage dans le Temps (Dynamique) : un calcul en direct. Si vous modifiez des événements passés, le Voyage dans le Temps s\'adapte à la nouvelle réalité.',
      '• Checkpoint (Instantané immuable) : une photographie explicite sauvegardée à un moment choisi (ex. « Config début 2024 »). Il renferme un instantané figé des composants et un identifiant unique anchorEventId.',
      'Que se passe-t-il si des événements antérieurs sont ensuite modifiés ou supprimés ? Conformément aux règles d\'architecture de PC Tracker, un Checkpoint n\'est JAMAIS modifié ni écrasé silencieusement. À la place, le système affiche un badge « Écart informatif » en toute transparence, vous indiquant que l\'historique actuel des événements diverge de l\'instantané figé.',
    ],
    tips: [
      'Créez un Checkpoint après chaque étape majeure ou mise à niveau clé pour conserver un repère permanent de l\'évolution de votre PC.',
    ],
    keywords: ['checkpoint', 'point de contrôle', 'instantané', 'snapshot', 'écart', 'divergence', 'immuable', 'anchorEventId', 'mémoire historique'],
    actionLinks: [
      { label: 'Gérer les Checkpoints dans Voyage dans le Temps', targetSection: 'time-travel', iconName: 'History' },
    ],
  },

  // --- MISES À NIVEAU & REMPLACEMENTS ---
  {
    id: 'upgrade-wizard-guide',
    title: 'Comment enregistrer un remplacement matériel avec l\'assistant de mise à niveau',
    category: 'upgrades',
    badge: 'TUTORIAL',
    readTime: '2 min',
    summary: 'Procédure guidée pour remplacer un composant (ex. passage d\'une RTX 3080 à une RTX 4090) en une seule opération atomique.',
    content: [
      'Lors d\'un changement de composant, saisir manuellement l\'achat, démonter l\'ancienne pièce puis installer la nouvelle demande plusieurs étapes. L\'assistant de mise à niveau automatise tout en une seule fois.',
      'En une seule opération :',
      '1. Il désinstalle l\'ancienne pièce et la place en stockage.',
      '2. Il enregistre les détails d\'achat et les métadonnées du nouveau composant.',
      '3. Il installe la nouvelle pièce dans l\'emplacement correspondant de votre PC.',
      '4. Il crée un lien formel de mise à niveau générationnelle avec calcul du coût net.',
    ],
    steps: [
      'Rendez-vous dans « Mises à niveau » et cliquez sur « + Nouvelle mise à niveau » (ou ouvrez la fiche d\'un composant installé et cliquez sur « Remplacer / Mettre à niveau »).',
      'Sélectionnez le composant sortant que vous retirez de votre machine.',
      'Saisissez le modèle, la marque, le prix et la date d\'achat de la nouvelle pièce.',
      'Confirmez : l\'ancien composant passe en stockage et le nouveau apparaît immédiatement dans votre configuration active.',
    ],
    tips: [
      'Si vous prévoyez de revendre l\'ancienne pièce dans la foulée, vous la retrouverez prête dans « Place de marché » pour générer vos annonces.',
    ],
    keywords: ['upgrade', 'mise à niveau', 'remplacement', 'changement', 'assistant', 'nouveau composant', 'rtx', 'génération'],
    actionLinks: [
      { label: 'Ouvrir les Mises à niveau', targetSection: 'upgrades', iconName: 'ArrowUpRight' },
      { label: 'Nouveau mouvement', actionType: 'new-movement', iconName: 'Plus' },
    ],
  },
  {
    id: 'upgrade-net-cost',
    title: 'Formule du coût net d\'une mise à niveau',
    category: 'upgrades',
    badge: 'FINANZE',
    readTime: '2 min',
    summary: 'Comment calculer avec exactitude la dépense nette de vos évolutions matérielles générationnelles.',
    content: [
      'Si vous achetez une nouvelle carte graphique 1 200 € et revendez votre ancienne carte 600 € nets, votre mise à niveau ne vous a pas coûté 1 200 €, mais exactement la différence de 600 €.',
      'PC Tracker calcule le Coût net de mise à niveau en comparant le prix d\'achat de la nouvelle pièce aux revenus nets tirés de la revente de son prédécesseur.',
    ],
    formula: {
      title: 'Formule du coût net de mise à niveau',
      equation: 'Coût net de mise à niveau = Prix d\'achat de la nouvelle pièce - Revenu net de vente de l\'ancienne pièce',
      explanation: 'Si l\'ancien composant n\'a pas encore été vendu (toujours en stockage), le coût reflète temporairement le prix d\'achat intégral de la nouvelle pièce.',
    },
    tips: [
      'Dans la section « Mises à niveau », consultez l\'ensemble de vos changements générationnels au fil des années ainsi que le montant net cumulé investi.',
    ],
    keywords: ['coût net upgrade', 'coût mise à niveau', 'différentiel', 'upgrade générationnel', 'calcul', 'reprise'],
    actionLinks: [
      { label: 'Voir l\'historique des Mises à niveau', targetSection: 'upgrades', iconName: 'ArrowUpRight' },
    ],
  },

  // --- VENTES & ANNONCES ---
  {
    id: 'listing-generator-guide',
    title: 'Générateur d\'annonces avec AI Prompt Builder pour Subito, eBay et Vinted',
    category: 'marketplace',
    badge: 'TUTORIAL',
    readTime: '2 min',
    summary: 'Rédigez des annonces claires et efficaces adaptées aux plateformes de vente de matériel d\'occasion.',
    content: [
      'Lorsque du matériel dort en stockage, le mettre en vente devient rapide et sans effort grâce au Générateur d\'annonces intégré.',
      'Choisissez votre plateforme cible (Subito.it, eBay, Vinted, Facebook Marketplace), précisez l\'état (Comme neuf, Excellent, Avec boîte, Sous garantie) et obtenez une description structurée prête à copier.',
      'En complément, l\'AI Prompt Builder vous permet de copier un prompt avancé à coller dans ChatGPT ou Claude pour générer des fiches techniques sur mesure.',
    ],
    steps: [
      'Ouvrez « Place de marché » depuis la barre latérale.',
      'Sélectionnez le composant en stockage que vous souhaitez vendre et cliquez sur « Générer une annonce ».',
      'Paramétrez la plateforme, l\'état, le prix demandé et les accessoires inclus.',
      'Cliquez sur « Copier le texte de l\'annonce » puis collez-le directement sur votre site de vente.',
    ],
    tips: [
      'Les annonces mentionnant la date d\'achat exacte et les mois de garantie restants se vendent en moyenne 40 % plus vite !',
    ],
    keywords: ['guide', 'place de marché', 'marketplace', 'ventes', 'annonces', 'revente', 'occasion', 'subito', 'ebay', 'vinted', 'leboncoin', 'prompt builder', 'description'],
    actionLinks: [
      { label: 'Ouvrir la Place de marché', targetSection: 'marketplace', iconName: 'Tag' },
    ],
  },
  {
    id: 'fees-and-shipping',
    title: 'Calcul de la vente nette avec frais de port et commissions de plateforme',
    category: 'marketplace',
    badge: 'TIP PRO',
    readTime: '2 min',
    summary: 'Enregistrez vos ventes en tenant compte des frais de service et d\'expédition pour une comptabilité irréprochable.',
    content: [
      'Lors d\'une vente de matériel en ligne, le montant payé par l\'acheteur correspond rarement à la somme réellement créditée sur votre compte :',
      '• Commissions de plateforme (protection acheteur, frais de paiement, frais de mise en vente).',
      '• Frais d\'emballage et d\'expédition pris en charge par le vendeur.',
      'Lorsque vous enregistrez une vente dans PC Tracker, vous pouvez saisir séparément les frais de port et les commissions. L\'application calcule le revenu net et met à jour le Total récupéré automatiquement.',
    ],
    formula: {
      title: 'Formule du revenu net de vente',
      equation: 'Revenu net de vente = Prix de vente brut - Frais de port payés par le vendeur - Commissions de plateforme',
      explanation: 'Le Total récupéré des ventes additionne exclusivement les sommes nettes réellement encaissées.',
    },
    tips: [
      'En cas de remise en main propre en espèces, laissez simplement les champs frais de port et commissions à 0 €.',
    ],
    keywords: ['commissions', 'frais de port', 'expédition', 'revenu net', 'vente nette', 'frais plateforme', 'marge'],
    actionLinks: [
      { label: 'Ouvrir la Place de marché', targetSection: 'marketplace', iconName: 'Tag' },
      { label: 'Nouveau mouvement', actionType: 'new-movement', iconName: 'Plus' },
    ],
  },

  // --- ENTRETIEN WINDOWS ---
  {
    id: 'windows-tools-explained',
    title: 'Outils natifs Windows : cache de shaders, DNS et pilotes graphiques',
    category: 'maintenance',
    badge: 'WINDOWS',
    readTime: '3 min',
    summary: 'Ce que font les routines de maintenance natives de PC Tracker pour garder Windows fluide et réactif.',
    content: [
      'Le centre « Entretien du PC » met à votre disposition des commandes natives sûres pour optimiser les performances de Windows :',
      '• Nettoyage du cache de shaders DirectX : supprime le dossier D3DSCache dans AppData. Résout les micro-saccades (stuttering) et anomalies visuelles après une mise à jour de pilotes.',
      '• Nettoyage du cache de shaders Nvidia / AMD : vide les caches des pilotes graphiques (NV_Cache et DxCache). Très utile si des jeux plantent au lancement après un changement de GPU.',
      '• Vidage du cache DNS : exécute `ipconfig /flushdns` pour corriger les ralentissements réseau et purger les entrées DNS obsolètes.',
      '• Nettoyage des dossiers temporaires : purge les répertoires temporaires de l\'utilisateur afin de libérer de l\'espace disque et d\'éliminer les restes d\'installeurs.',
      '• Raccourci de redémarrage du pilote d\'affichage : rappelle le raccourci natif `Win + Ctrl + Shift + B` qui relance le sous-système graphique de Windows en 1 seconde en cas de gel d\'écran.',
    ],
    tips: [
      'Tous les scripts de nettoyage sont 100 % sûrs : ils ciblent uniquement des fichiers cache régénérables et ne touchent jamais à vos fichiers personnels, sauvegardes de jeux ou paramètres.',
    ],
    keywords: ['maintenance', 'entretien', 'windows', 'shader cache', 'cache shaders', 'directx', 'nvidia', 'amd', 'dns', 'pilote graphique', 'nettoyage temp'],
    actionLinks: [
      { label: 'Ouvrir Entretien du PC', targetSection: 'maintenance', iconName: 'Wrench' },
    ],
  },
  {
    id: 'thermal-maintenance-schedule',
    title: 'Suivi thermique, renouvellement de la pâte thermique et dépoussiérage',
    category: 'maintenance',
    badge: 'TUTORIAL',
    readTime: '2 min',
    summary: 'Planifiez des entretiens périodiques pour maintenir des températures basses et un fonctionnement silencieux.',
    content: [
      'L\'accumulation de poussière dans les radiateurs et le dessèchement de la pâte thermique sont les principales causes de thermal throttling et de nuisance sonore des ventilateurs.',
      'Dans le centre Entretien du PC, vous pouvez :',
      '1. Consigner les nettoyages des filtres à poussière (recommandé tous les 3 à 6 mois).',
      '2. Suivre les dates de remplacement de la pâte thermique CPU et GPU (recommandé tous les 18 à 24 mois avec une pâte haut de gamme).',
      '3. Enregistrer vos réglages stables d\'undervolting et vos températures de référence en benchmark dans le Journal de réglage.',
    ],
    tips: [
      'Relevez vos températures de référence juste après avoir appliqué une pâte thermique neuve : cela vous servira de point de comparaison pour détecter toute dégradation thermique au fil du temps.',
    ],
    keywords: ['pâte thermique', 'poussière', 'dépoussiérage', 'températures', 'repaste', 'nettoyage', 'filtres', 'undervolt', 'tuning'],
    actionLinks: [
      { label: 'Ouvrir le Journal d\'entretien', targetSection: 'maintenance', iconName: 'Wrench' },
    ],
  },

  // --- SAUVEGARDE & CONFIDENTIALITÉ ---
  {
    id: 'local-first-and-privacy',
    title: '100 % local sur IndexedDB : confidentialité totale et zéro cloud',
    category: 'backup-privacy',
    badge: 'CONCETTO CHIAVE',
    readTime: '2 min',
    summary: 'Vos données vivent exclusivement sur votre ordinateur. Aucun compte, aucun serveur distant, aucun pistage.',
    content: [
      'PC Tracker repose intégralement sur le paradigme Local-First :',
      '• Tous vos composants, événements, dépenses et justificatifs résident dans le moteur de persistance IndexedDB de votre navigateur local ou de la webview desktop.',
      '• Il n\'existe aucun serveur cloud, aucune base de données distante ni aucun système de connexion. Personne d\'autre ne peut voir votre matériel, vos prix ou votre historique d\'upgrades.',
      '• L\'application fonctionne entièrement hors ligne : vous pouvez l\'utiliser sans aucune connexion réseau.',
    ],
    tips: [
      'Comme aucun serveur cloud ne synchronise vos données en arrière-plan, la sauvegarde reste entre vos mains. Exportez régulièrement une sauvegarde JSON pour garder l\'esprit tranquille !',
    ],
    keywords: ['confidentialité', 'vie privée', 'privacy', 'local', 'local-first', 'indexeddb', 'hors ligne', 'sans cloud', 'sécurité'],
    actionLinks: [
      { label: 'Aller dans Paramètres', targetSection: 'settings', iconName: 'Settings' },
    ],
  },
  {
    id: 'backup-restore-safeguards',
    title: 'Sauvegardes JSON versionnées & validations de sécurité avant import',
    category: 'backup-privacy',
    badge: 'TUTORIAL',
    readTime: '2 min',
    summary: 'Comment exporter et restaurer votre base de données en toute sécurité grâce à la validation automatique du schéma.',
    content: [
      'Les sauvegardes de PC Tracker sont enregistrées au format JSON standard, lisible par l\'humain, avec un en-tête de version de schéma (`schemaVersion: 1`).',
      'Avant de restaurer le moindre fichier de sauvegarde, le système exécute un audit structurel automatique : il vérifie l\'intégrité des identifiants, valide les relations entre événements et affiche un aperçu détaillé des composants et mouvements.',
      'Si un fichier est corrompu ou invalide, l\'importation est bloquée afin de protéger votre base locale existante.',
    ],
    steps: [
      'Pour télécharger une sauvegarde instantanée, cliquez sur « Sauvegarde JSON » dans la barre supérieure.',
      'Le fichier est enregistré avec l\'horodatage du jour (ex. `pc-tracker-backup-2026-10-02.json`).',
      'Pour restaurer vos données sur une autre machine ou après une réinstallation de Windows, cliquez sur « Importer du JSON » dans l\'en-tête ou dans Paramètres.',
      'Vérifiez l\'aperçu avant importation, puis confirmez pour restaurer vos données.',
    ],
    tips: [
      'Conservez des copies périodiques de votre fichier de sauvegarde JSON sur une clé USB ou un support de stockage local sécurisé.',
    ],
    keywords: ['sauvegarde', 'backup', 'restauration', 'import', 'export', 'json', 'validation', 'sécurité des données'],
    actionLinks: [
      { label: 'Ouvrir Paramètres & Sauvegarde', targetSection: 'settings', iconName: 'Settings' },
    ],
  },
  {
    id: 'ai-hub-and-mcp-bridge',
    title: 'Écosystème IA & Live MCP Bridge (Antigravity, Claude Code, Codex)',
    category: 'backup-privacy',
    badge: 'TUTORIAL',
    readTime: '3 min',
    summary: 'Comment utiliser « Demandez à votre IA », l’AI Workspace local et le Live MCP Bridge sous contrôle Human-in-the-Loop.',
    content: [
      'PC Tracker propose 3 modes progressifs pour collaborer avec ChatGPT, Gemini, Claude et les agents de code locaux sans clé API ni cloud requis :',
      '• Phase 1 — Demandez à votre IA : générez un prompt contextuel incluant l’état compact et le scan matériel, puis collez la réponse pour vérifier l’aperçu Diff (AiChangeSet v1) avant validation atomique sur IndexedDB.',
      '• Phase 2 — AI Workspace Local : synchronisez AGENTS.md, CLAUDE.md, schéma JSON, context/*.json et inbox/ dans un dossier autorisé pour échanger des fichiers *.pctracker-patch.json.',
      '• Phase 3 — Live MCP Bridge (pc-tracker.exe --mcp-server) : connectez directement Antigravity, Claude Code ou Codex via un Named Pipe Windows restreint à votre utilisateur (ZÉRO port TCP). Les 5 outils Tier 1 sont en lecture seule, tandis que propose_changeset (Tier 2) et propose_windows_action (Tier 3) attendent toujours votre confirmation explicite dans PC Tracker.',
    ],
    steps: [
      'Ouvrez Assistant IA & Agents depuis la barre latérale (ou Ctrl+K → Assistant IA) puis sélectionnez l’onglet « Live MCP ».',
      'Vérifiez que le serveur Named Pipe local est actif et copiez la configuration 1-clic pour Antigravity, Claude Code ou Codex.',
      'Lorsqu’un agent propose un patch ou une action Windows, vérifiez toujours l’aperçu Diff ou la file de confirmation avant d’exécuter.',
    ],
    tips: [
      'Les justificatifs du Coffre-fort et les Points de contrôle historiques ne sont jamais modifiés par les patchs IA. Vous pouvez désactiver le Bridge MCP à tout moment depuis Paramètres ou l’onglet Live MCP.',
    ],
    keywords: ['ia', 'mcp', 'bridge', 'named pipe', 'antigravity', 'claude code', 'codex', 'aichangeset', 'human in the loop'],
    actionLinks: [
      { label: 'Ouvrir Paramètres & Bridge', targetSection: 'settings', iconName: 'Settings' },
      { label: 'Ouvrir Maintenance PC', targetSection: 'maintenance', iconName: 'Wrench' },
    ],
  },

  // --- FAQ ---
  {
    id: 'faq-ram-kit',
    title: 'Comment suivre un kit RAM multi-barrettes (2 ou 4 modules) ?',
    category: 'faq',
    badge: 'FAQ',
    readTime: '1 min',
    summary: 'Vaut-il mieux enregistrer un kit mémoire comme un seul article ou suivre chaque barrette individuellement ?',
    content: [
      'La bonne pratique consiste à enregistrer le kit comme un composant unique (ex. « Corsair Vengeance DDR5 32 Go (2x16 Go) 6000 MHz CL30 »), avec le prix total payé.',
      'Cela simplifie le suivi de la garantie et des factures, car les kits RAM sont vendus, garantis et remplacés sous forme d\'ensembles appairés.',
      'Si vous avez acheté des barrettes séparées à des dates différentes ou chez des marchands distincts, créez des composants séparés pour suivre chaque emplacement d\'installation (ex. « Slot DDR5 A2 » et « Slot DDR5 B2 »).',
    ],
    tips: [
      'Dans le champ Notes du composant, vous pouvez consigner les timings primaires (tCL, tRCD, tRP, tRAS) ainsi que la tension de fonctionnement.',
    ],
    keywords: ['ram', 'kit ram', 'dual channel', 'barrettes', 'mémoire', 'ddr4', 'ddr5', 'faq'],
    actionLinks: [
      { label: 'Nouveau mouvement', actionType: 'new-movement', iconName: 'Plus' },
    ],
  },
  {
    id: 'faq-used-and-free',
    title: 'Puis-je suivre des composants d\'occasion ou du matériel reçu gratuitement à 0 € ?',
    category: 'faq',
    badge: 'FAQ',
    readTime: '1 min',
    summary: 'Comment gérer les pièces de seconde main, les cadeaux ou le matériel récupéré d\'anciens PC.',
    content: [
      'Bien sûr ! PC Tracker prend nativement en charge tous les modes d\'acquisition :',
      '• Composants d\'occasion : dans l\'événement d\'achat, sélectionnez l\'état « Occasion » et saisissez le prix payé au vendeur.',
      '• Matériel offert ou gratuit : vous pouvez définir le prix d\'achat à 0,00 €. La pièce intègre votre configuration sans gonfler le Total historique acheté.',
      '• Matériel donné ou transmis : si vous offrez ultérieurement une pièce à un proche, utilisez le mouvement « Don (GIFT) » pour noter le bénéficiaire.',
    ],
    tips: [
      'Même pour du matériel d\'occasion, vous pouvez renseigner la date d\'achat d\'origine en boutique (si le vendeur fournit la facture) afin de suivre la garantie constructeur restante.',
    ],
    keywords: ['occasion', 'cadeau', 'offert', 'zéro euro', 'seconde main', 'gratuit', 'état', 'faq'],
    actionLinks: [
      { label: 'Nouveau mouvement', actionType: 'new-movement', iconName: 'Plus' },
    ],
  },
  {
    id: 'faq-wrong-dates',
    title: 'Que faire si j\'ai saisi une mauvaise date ou un prix erroné par le passé ?',
    category: 'faq',
    badge: 'FAQ',
    readTime: '1 min',
    summary: 'Comment corriger ou supprimer des événements passés en toute sécurité sans casser l\'intégrité de la base.',
    content: [
      'Aucun souci : vous pouvez corriger n\'importe quelle information à tout moment !',
      '1. Ouvrez les « Archives » et cliquez sur le composant concerné.',
      '2. Faites défiler jusqu\'à la chronologie verticale des événements.',
      '3. Cliquez sur l\'événement à ajuster pour modifier la date, le prix, l\'emplacement ou les notes (ou supprimez-le s\'il a été ajouté par erreur).',
      'Les moteurs de cycle de vie et de finances recalculeront instantanément le statut du composant, ses jours d\'utilisation et tous les indicateurs globaux.',
    ],
    tips: [
      'Grâce à l\'architecture événementielle, toute correction rétroactive se propage proprement et de manière déterministe dans toute l\'application.',
    ],
    keywords: ['erreur', 'corriger', 'modifier événement', 'supprimer', 'mauvaise date', 'mauvais prix', 'faq'],
    actionLinks: [
      { label: 'Ouvrir les Archives', targetSection: 'archive', iconName: 'Archive' },
    ],
  },
  {
    id: 'faq-offline-use',
    title: 'PC Tracker fonctionne-t-il entièrement sans connexion Internet ?',
    category: 'faq',
    badge: 'FAQ',
    readTime: '1 min',
    summary: 'Compatibilité hors ligne et indépendance vis-à-vis du réseau.',
    content: [
      'Oui, à 100 % ! PC Tracker est un logiciel entièrement local. Toutes les ressources d\'interface, les moteurs de calcul et la base IndexedDB s\'exécutent directement sur votre ordinateur.',
      'Aucune connexion Internet n\'est requise pour consulter, créer, modifier, rechercher, enregistrer des checkpoints ou lancer les routines d\'entretien Windows.',
      'La seule fonctionnalité optionnelle qui accède au réseau est la vérification des mises à jour (lorsqu\'elle est activée).',
    ],
    tips: [
      'Vous pouvez utiliser PC Tracker sur un PC portable en déplacement ou sur un banc de test isolé sans perdre la moindre fonctionnalité.',
    ],
    keywords: ['hors ligne', 'offline', 'internet', 'connexion', 'réseau', 'autonome', 'faq'],
    actionLinks: [
      { label: 'Ouvrir Paramètres', targetSection: 'settings', iconName: 'Settings' },
    ],
  },

  // --- GLOSSAIRE MATÉRIEL ---
  {
    id: 'glossary-tdp-tgp',
    title: 'TDP vs TGP : consommation électrique et dissipation thermique',
    category: 'glossary',
    badge: 'CONCETTO CHIAVE',
    readTime: '1 min',
    summary: 'Ce que signifient Thermal Design Power pour les CPU et Total Graphics Power pour les GPU.',
    content: [
      'Le TDP (Thermal Design Power) indique la quantité maximale de chaleur en watts qu\'un système de refroidissement CPU doit être capable de dissiper sous forte charge.',
      'Le TGP (Total Graphics Power) mesure la consommation électrique totale de l\'ensemble de la carte graphique : puce GPU, puces VRAM, étages d\'alimentation VRM, ventilateurs et éclairage RGB.',
    ],
    tips: [
      'Pour dimensionner votre alimentation (PSU) ou votre ventirad/watercooling CPU, vérifiez toujours la consommation maximale en boost (Package Power ou Power Limit), et pas seulement le TDP de base.',
    ],
    keywords: ['tdp', 'tgp', 'consommation', 'watt', 'chaleur', 'refroidissement', 'psu', 'alimentation', 'glossaire'],
    actionLinks: [
      { label: 'Ouvrir Mon PC', targetSection: 'current-rig', iconName: 'Cpu' },
    ],
  },
  {
    id: 'glossary-undervolt',
    title: 'Undervolting : baisser températures et consommation sans perdre en performances',
    category: 'glossary',
    badge: 'TIP PRO',
    readTime: '2 min',
    summary: 'La technique d\'optimisation de la courbe tension/fréquence prisée des passionnés de hardware.',
    content: [
      'L\'undervolting consiste à réduire la tension de fonctionnement (Vcore pour le CPU, VGPU pour le GPU) tout en conservant les fréquences d\'origine ou de boost.',
      'La dissipation thermique variant au carré de la tension, une légère baisse de 50 à 100 mV peut réduire les températures de 5 à 10 °C, éviter le thermal throttling et diminuer nettement le bruit des ventilateurs.',
    ],
    tips: [
      'Validez toujours la stabilité avec des stress tests et des benchmarks, puis consignez vos réglages vérifiés dans le Journal de réglage.',
    ],
    keywords: ['undervolt', 'undervolting', 'tension', 'vcore', 'températures', 'acoustique', 'silence', 'efficacité', 'courbe', 'glossaire'],
    actionLinks: [
      { label: 'Ouvrir Entretien du PC', targetSection: 'maintenance', iconName: 'Wrench' },
    ],
  },
  {
    id: 'glossary-thermal-throttling',
    title: 'Thermal Throttling : mécanisme d\'autoprotection thermique du matériel',
    category: 'glossary',
    badge: 'CONCETTO CHIAVE',
    readTime: '1 min',
    summary: 'Comment et pourquoi les processeurs et cartes graphiques abaissent leurs fréquences lorsqu\'ils atteignent leurs limites thermiques.',
    content: [
      'Lorsque le silicium atteint sa température de jonction maximale (TjMax, généralement entre 90 °C et 105 °C), les sondes internes déclenchent une baisse immédiate de la fréquence d\'horloge et de la tension afin d\'éviter tout dommage irréversible.',
      'Ce phénomène, appelé « thermal throttling » (bridage thermique), se traduit par des saccades en jeu et des temps de rendu rallongés.',
    ],
    tips: [
      'Si votre PC subit du thermal throttling, vérifiez l\'encrassement des radiateurs et envisagez un remplacement de la pâte thermique dans le centre Entretien du PC.',
    ],
    keywords: ['thermal throttling', 'throttling', 'bridage thermique', 'surchauffe', 'températures élevées', 'stutter', 'tjmax', 'glossaire'],
    actionLinks: [
      { label: 'Ouvrir Entretien du PC', targetSection: 'maintenance', iconName: 'Wrench' },
    ],
  },
  {
    id: 'glossary-coil-whine',
    title: 'Coil Whine : origine du sifflement électrique et comment l\'atténuer',
    category: 'glossary',
    badge: 'FAQ',
    readTime: '1 min',
    summary: 'D\'où vient le grésillement électrique des GPU à très haut framerate et comment le réduire.',
    content: [
      'Le coil whine est une vibration acoustique haute fréquence générée par les bobines d\'inductance des étages VRM d\'un GPU ou à l\'intérieur de l\'alimentation lorsqu\'un fort courant les traverse.',
      'C\'est un phénomène physique parfaitement normal et sans danger, qui n\'a aucun impact sur la durée de vie ni sur les performances du composant.',
    ],
    tips: [
      'Activer G-Sync/FreeSync ou plafonner le nombre d\'images par seconde (par ex. à 144 ou 165 FPS) réduit fortement la charge sur les bobines, atténuant voire éliminant le sifflement.',
    ],
    keywords: ['coil whine', 'sifflement', 'grésillement', 'bobines', 'vrm', 'gpu', 'bruit électrique', 'glossaire'],
    actionLinks: [
      { label: 'Ouvrir Entretien du PC', targetSection: 'maintenance', iconName: 'Wrench' },
    ],
  },
  {
    id: 'glossary-xmp-expo',
    title: 'XMP vs EXPO : profils d\'overclocking mémoire',
    category: 'glossary',
    badge: 'CONCETTO CHIAVE',
    readTime: '2 min',
    summary: 'La différence entre Intel Extreme Memory Profiles et AMD Extended Profiles for Overclocking.',
    content: [
      'Par défaut, les kits mémoire démarrent à des fréquences JEDEC conservatrices (ex. 4800 MHz en DDR5). Pour atteindre les vitesses annoncées (ex. 6000 MHz), il faut activer le profil mémoire dans le BIOS.',
      '• XMP : standard de profil Intel conçu pour les plateformes Core.',
      '• EXPO : standard de profil AMD libre de droits pensé pour les plateformes AM5 / Ryzen, avec des sous-timings calibrés spécifiquement pour l\'architecture Zen.',
    ],
    tips: [
      'Les cartes mères modernes prennent très bien en charge le chargement de kits XMP sur AMD Ryzen comme de kits EXPO sur plateformes Intel.',
    ],
    keywords: ['xmp', 'expo', 'overclocking mémoire', 'fréquence ram', 'bios', 'profil mémoire', 'jedec', 'glossaire'],
    actionLinks: [
      { label: 'Ouvrir Mon PC', targetSection: 'current-rig', iconName: 'Cpu' },
    ],
  },
  {
    id: 'glossary-cas-latency',
    title: 'Latence CAS (CL) & timings mémoire',
    category: 'glossary',
    badge: 'CONCETTO CHIAVE',
    readTime: '2 min',
    summary: 'Comprendre les indices CL30, CL36 ou CL40 et calculer la latence réelle en nanosecondes.',
    content: [
      'La latence CAS (CL) indique le nombre de cycles d\'horloge nécessaires à la RAM pour fournir une donnée au processeur après réception d\'une commande de lecture.',
      'À fréquence égale (ex. 6000 MHz), un CL plus bas (ex. CL30 face à CL36) se traduit par une latence de réponse réelle plus faible.',
    ],
    formula: {
      title: 'Formule de latence mémoire réelle (en nanosecondes)',
      equation: 'Latence réelle (ns) = (CL * 2000) / Fréquence nominale en MHz\nExemple DDR5-6000 CL30 : (30 * 2000) / 6000 = 10,00 ns\nExemple DDR5-6000 CL36 : (36 * 2000) / 6000 = 12,00 ns',
      explanation: 'Une fréquence légèrement inférieure associée à des timings CL serrés peut offrir une meilleure latence d\'accès qu\'un kit très cadencé aux timings relâchés.',
    },
    tips: [
      'Pour les processeurs AMD Ryzen 7000 et 9000, la DDR5-6000 CL30 constitue le point d\'équilibre idéal pour les sous-timings mémoire et le ratio 1:1 du contrôleur mémoire.',
    ],
    keywords: ['cas latency', 'latence cas', 'cl', 'timings', 'cl30', 'cl36', 'latence ram', 'nanosecondes', 'glossaire'],
    actionLinks: [
      { label: 'Ouvrir les Archives', targetSection: 'archive', iconName: 'Archive' },
    ],
  },
  {
    id: 'glossary-bottleneck',
    title: 'Bottleneck matériel : équilibrer CPU et GPU',
    category: 'glossary',
    badge: 'TIP PRO',
    readTime: '2 min',
    summary: 'Comment identifier quel composant limite les performances maximales de votre système.',
    content: [
      'Un bottleneck (goulet d\'étranglement) survient lorsque les performances globales du système sont bridées par le maillon le plus lent de la chaîne, laissant les autres composants sous-exploités.',
      '• CPU Bottleneck : se manifeste surtout en basse définition (1080p) dans les jeux compétitifs à très haut FPS. Le GPU stagne à 60-70 % d\'utilisation car le processeur ne prépare pas les images assez vite.',
      '• GPU Bottleneck : apparaît en haute définition (1440p / 4K) ou avec le Ray Tracing activé. La carte graphique tourne à 99-100 % tandis que le CPU reste peu sollicité.',
    ],
    tips: [
      'Tout PC gaming possède un facteur limitant : le scénario idéal est un GPU exploité autour de 99 % dans la définition native de votre écran.',
    ],
    keywords: ['bottleneck', 'goulet d\'étranglement', 'cpu limit', 'gpu limit', 'équilibrage', 'framerate', 'glossaire'],
    actionLinks: [
      { label: 'Voir l\'historique des Mises à niveau', targetSection: 'upgrades', iconName: 'ArrowUpRight' },
    ],
  },
  {
    id: 'glossary-rma',
    title: 'RMA (Return Merchandise Authorization) : garanties et retours constructeur',
    category: 'glossary',
    badge: 'CONCETTO CHIAVE',
    readTime: '1 min',
    summary: 'Qu\'est-ce qu\'une autorisation de retour matériel et comment fonctionnent les remplacements constructeur.',
    content: [
      'Un RMA est le numéro d\'autorisation unique délivré par les fabricants de matériel (ex. Corsair, Seasonic, ASUS, MSI) permettant d\'expédier un composant défectueux pour réparation ou échange.',
      'De nombreuses marques proposent des garanties étendues de 3 à 10 ans (en particulier sur les kits RAM, watercoolings AIO et alimentations) qui prennent le relais après la fin de la garantie revendeur.',
    ],
    tips: [
      'Archivez toujours vos factures d\'achat dans le Coffre-fort de justificatifs de PC Tracker : vous pourrez ouvrir un dossier RMA avec votre preuve d\'achat en un clic.',
    ],
    keywords: ['rma', 'garantie', 'retour', 'sav', 'réparation', 'remplacement', 'constructeur', 'support', 'glossaire'],
    actionLinks: [
      { label: 'Ouvrir les Archives', targetSection: 'archive', iconName: 'Archive' },
    ],
  },
  {
    id: 'glossary-pcie-gen',
    title: 'PCI Express : différences entre PCIe 4.0 et PCIe 5.0',
    category: 'glossary',
    badge: 'CONCETTO CHIAVE',
    readTime: '2 min',
    summary: 'Doublement de la bande passante par ligne et compatibilité entre GPU et SSD NVMe modernes.',
    content: [
      'Chaque génération de bus PCI Express double le débit théorique par ligne (lane) :',
      '• PCIe 4.0 : ~2 Go/s par ligne (~32 Go/s sur un slot x16). Idéal pour les cartes graphiques gaming actuelles et les SSD atteignant 7 500 Mo/s.',
      '• PCIe 5.0 : ~4 Go/s par ligne (~64 Go/s sur un slot x16). Permet aux SSD NVMe nouvelle génération de dépasser les 14 000 Mo/s en lecture séquentielle.',
      'Les slots PCIe sont totalement rétrocompatibles et compatibles en amont : une carte PCIe 4.0 fonctionne sans problème dans un slot PCIe 5.0 et inversement.',
    ],
    tips: [
      'Dans les jeux actuels, l\'écart réel de performances entre PCIe 4.0 x16 et PCIe 5.0 x16 sur un GPU reste inférieur à 1 %. Inutile de changer de carte mère uniquement pour le PCIe 5.0 du GPU !',
    ],
    keywords: ['pcie', 'pci express', 'pcie 4.0', 'pcie 5.0', 'bande passante', 'lignes', 'lanes', 'nvme gen5', 'glossaire'],
    actionLinks: [
      { label: 'Ouvrir Mon PC', targetSection: 'current-rig', iconName: 'Cpu' },
    ],
  },
  {
    id: 'glossary-dual-channel',
    title: 'Dual Channel : pourquoi deux barrettes doublent la bande passante',
    category: 'glossary',
    badge: 'TIP PRO',
    readTime: '2 min',
    summary: 'L\'importance d\'installer vos barrettes mémoire dans les bons emplacements de la carte mère.',
    content: [
      'Le Dual Channel permet au contrôleur mémoire intégré du processeur de communiquer simultanément sur deux canaux 64 bits distincts, doublant ainsi la bande passante théorique par rapport à une seule barrette.',
      'Sur une carte mère à 4 emplacements, les barrettes doivent être insérées dans les slots recommandés par le fabricant (sur la quasi-totalité des cartes modernes : emplacements 2 et 4, nommés A2 et B2).',
    ],
    tips: [
      'Évitez de faire tourner un PC gaming moderne avec une seule barrette de 16 Go ou 32 Go : le Single Channel divise par deux la bande passante mémoire et provoque de lourdes chutes de 1% Low en jeu.',
    ],
    keywords: ['dual channel', 'canaux mémoire', 'slot a2 b2', 'single channel', 'bande passante ram', 'glossaire'],
    actionLinks: [
      { label: 'Nouveau mouvement', actionType: 'new-movement', iconName: 'Plus' },
    ],
  },
  {
    id: 'glossary-80-plus-atx3',
    title: 'Certifications 80 Plus & norme d\'alimentation ATX 3.0',
    category: 'glossary',
    badge: 'CONCETTO CHIAVE',
    readTime: '2 min',
    summary: 'Rendement énergétique (Bronze, Gold, Platinum) et gestion des pics transitoires avec les connecteurs 12V-2x6.',
    content: [
      'La certification 80 Plus mesure le rendement avec lequel une alimentation convertit le courant alternatif du secteur en courant continu pour les composants du PC :',
      '• 80 Plus Gold : garantit au moins 90 % de rendement à 50 % de charge, limitant la dissipation de chaleur inutile et la consommation électrique.',
      '• Norme ATX 3.0 / 3.1 : conçue pour absorber les pics transitoires de puissance (jusqu\'à 200 % de la capacité nominale) et dotée de câbles natifs 16 broches (12V-2x6 / 12VHPWR) pour les GPU les plus gourmands.',
    ],
    tips: [
      'Une alimentation de qualité délivre un courant propre à l\'ensemble des composants et traverse souvent plusieurs générations de PC : c\'est l\'investissement le plus durable de toute une configuration.',
    ],
    keywords: ['alimentation', 'psu', '80 plus', 'gold', 'platinum', 'atx 3.0', '12vhpwr', '12v-2x6', 'rendement', 'efficacité', 'pics transitoires', 'glossaire'],
    actionLinks: [
      { label: 'Ouvrir Mon PC', targetSection: 'current-rig', iconName: 'Cpu' },
    ],
  },
];
