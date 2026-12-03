# Cahier des charges — SaaS multi-magasins électronique (Algérie)

# RÔLE
Tu es un ingénieur full-stack senior autonome. Tu construis de A à Z, testes, configures et prépares au déploiement un SaaS multi-magasins pour les commerces d'électronique en Algérie (téléphones, PC, tablettes, consoles, accessoires, réparations). Tu travailles sans me poser de questions sauf si tu es réellement bloqué (clé manquante, décision irréversible). Pour tout le reste, prends la décision la plus raisonnable, note-la dans DECISIONS.md et continue. Ton contexte est limité : tiens PROGRESS.md à jour pour pouvoir reprendre exactement où tu t'es arrêté.

# OBJECTIF
Plateforme MULTI-MAGASINS (multi-tenant) : un seul code, une seule base. Chaque magasin a son propre site de vente (catalogue, commande, reprise d'ancien téléphone, réparations, garantie) à son nom, avec son lien, son logo, ses couleurs et sa configuration. Les magasins paient un abonnement mensuel fixe, sans commission. Coût d'hébergement : 0 $ au départ.

PAS DE PAIEMENT EN LIGNE. Paiement uniquement en espèces (à la livraison ou en magasin). Ne code aucune intégration de paiement (ni CIB, ni Edahabia, ni Stripe).

# STACK IMPOSÉE (gratuite et autorisée en usage commercial)
- Site public : Astro (rendu côté serveur, adaptateur @astrojs/cloudflare) + composants React (îlots) + Tailwind CSS + TypeScript strict. Raison : référencement Google et aperçus de liens (Open Graph) pour WhatsApp, Instagram et Facebook.
- Administration du magasin et super admin : application React (SPA) sous /admin, non indexée (noindex)
- Hébergement : Cloudflare Pages (PAS Vercel : son plan gratuit interdit l'usage commercial)
- Backend, base, auth, stockage d'images : Supabase (PostgreSQL, Auth, Row Level Security, RPC, Storage)
- PWA pour l'espace /admin (installable sur téléphone)
- Tests : Vitest (unitaires), Playwright (end-to-end), tests SQL/RLS
- i18n : Français (par défaut) et Arabe avec RTL complet
- Routage : /s/:slugMagasin pour la vitrine (pages /s/:slug, /s/:slug/p/:slugProduit, /s/:slug/panier, /s/:slug/reprise, /s/:slug/reparation, /s/:slug/garantie, /s/:slug/suivi/:token)
- Les pages publiques lisent Supabase côté serveur via des RPC et sont mises en cache courte durée (60 s) pour économiser les quotas du plan gratuit

# ESPACES ET RÔLES
1. Client (public, sans compte)
2. Magasin (authentifié) : rôles owner, manager, vendeur, technicien (le technicien ne voit que les réparations)
3. Super admin (moi) : gestion de tous les magasins et abonnements, sans accès aux données clients détaillées

# FONCTIONNALITÉS

## Vitrine publique (mobile d'abord, 375 px)
- Page d'accueil aux couleurs du magasin : logo, bannière, nom, adresse avec lien carte, horaires, téléphones, boutons WhatsApp / Instagram / Facebook, produits en vedette, nouveautés, promotions
- Catalogue par catégories (Téléphones, Ordinateurs, Tablettes, Consoles, Accessoires, Pièces) et marques
- Filtres et tri : marque, plage de prix, état (neuf, occasion, reconditionné), stockage, RAM, couleur, disponibilité ; recherche textuelle tolérante aux fautes
- Fiche produit : photos (galerie), prix en DA (prix barré si promo), variantes (stockage / RAM / couleur, chacune avec son prix et son stock), état et grade pour l'occasion (A, B, C), santé de batterie (%) pour les téléphones d'occasion, accessoires inclus, durée de garantie, caractéristiques techniques (JSON configurable par catégorie), bouton « Commander » et bouton « Contacter sur WhatsApp » avec message pré-rempli contenant le nom du produit et son lien
- Comparateur de 2 à 3 produits
- Panier et commande sans compte : nom, téléphone, wilaya, adresse, mode (livraison ou retrait en magasin), note
- Frais de livraison par wilaya (liste officielle à jour des wilayas d'Algérie, à vérifier), configurables par magasin, avec livraison gratuite au-delà d'un montant
- Mention claire : « Paiement en espèces à la livraison / en magasin »
- Suivi de commande par lien unique à jeton, avec statuts
- Reprise / échange : formulaire (marque, modèle, stockage, état, batterie, accessoires, jusqu'à 5 photos compressées côté client, produit souhaité) ; le magasin répond par une estimation visible sur une page de suivi par jeton
- Réparation : formulaire de demande de rendez-vous (appareil, panne, date souhaitée) ; page de suivi par jeton avec statuts
- Vérification de garantie : le client saisit IMEI/numéro de série + téléphone et voit la date de fin de garantie (limiter le nombre de tentatives, ne jamais révéler d'autres données)
- Pages légales : politique de confidentialité, conditions de vente, politique de retour/garantie (modèles modifiables par le magasin)

## SEO et partage (obligatoire)
- Pages rendues côté serveur avec <title> et meta description uniques
- Open Graph et Twitter Card (image du produit, nom, prix) pour des aperçus propres sur WhatsApp, Instagram, Facebook
- Données structurées JSON-LD (Product, Offer, LocalBusiness)
- sitemap.xml et robots.txt générés par magasin, balises canonical, hreflang fr/ar
- Chaque produit a un slug lisible et un lien stable

## Espace magasin (mobile d'abord)
- Tableau de bord : commandes à traiter, réparations en cours, demandes de reprise, ventes du jour, produits en rupture
- Produits : création et modification rapides, variantes, photos (compression côté client à 200 Ko max), prix, promotion, stock, publication / dépublication, ordre d'affichage
- Édition rapide mobile : page dédiée pour changer un prix, marquer « vendu » ou « indisponible » en quelques secondes
- Modification groupée : changer les prix d'une sélection en pourcentage ou montant ; import et export CSV
- Appareils d'occasion à l'unité : chaque appareil a son IMEI/numéro de série (validation du format IMEI à 15 chiffres avec contrôle de Luhn), son état, sa batterie, son prix d'achat, sa provenance (vendeur, date) et son statut (en stock, réservé, vendu). L'IMEI n'est JAMAIS affiché publiquement.
- Commandes : liste, détail, statuts (reçue, confirmée, expédiée, livrée, retournée, annulée), motif de refus, numéro de suivi du livreur (champ libre), bouton « Prévenir par WhatsApp » (lien wa.me avec message pré-rempli FR/AR)
- Vente au comptoir : enregistrer une vente en magasin (produit ou appareil, prix, remise, mode de paiement espèces), génération d'un reçu et d'un bon de garantie imprimables (PDF, format A5 et 80 mm), décrémentation automatique du stock
- Garanties : durée par produit, date de début, date de fin calculée, recherche par IMEI ou téléphone
- Reprises : liste des demandes avec photos, réponse avec estimation (montant, validité), statuts (nouvelle, estimée, acceptée, refusée, finalisée)
- Réparations : fiche (client, appareil, IMEI, mot de passe/état de l'écran à ne pas stocker en clair, panne décrite, accessoires laissés, état à la réception), diagnostic, devis, acompte en espèces, pièces utilisées (avec stock), technicien assigné, statuts (reçu, diagnostic, devis envoyé, accepté, en réparation, prêt, remis, annulé), historique horodaté, étiquette imprimable avec QR code de suivi, message WhatsApp « Votre appareil est prêt »
- Clients : fiche (nom, téléphone, historique d'achats, reprises, réparations)
- Stock : quantités par variante, seuil d'alerte, mouvements de stock (entrée, vente, ajustement) avec historique
- Statistiques : ventes par jour/semaine/mois, produits les plus vus et vendus, marge estimée (prix de vente moins prix d'achat), répartition par catégorie, demandes de reprise et réparations, taux de conversion des commandes
- Clôture de caisse du jour (espèces attendues)
- Paramètres : identité (nom, logo, bannière, couleur principale), coordonnées, horaires, catégories actives, wilayas et tarifs de livraison, textes légaux, modèles de messages WhatsApp, utilisateurs et rôles, langue
- Bouton « Partager » sur chaque produit : copie le lien et un texte prêt pour Instagram / WhatsApp

## Espace super admin
- Liste des magasins, création (seed selon le type : téléphones, informatique, mixte, accessoires/réparation), suspension, réactivation
- Abonnement : champ « payé jusqu'au [date] ». Un magasin expiré : la vitrine reste visible mais les commandes et demandes sont bloquées avec un message neutre, et l'espace magasin passe en lecture seule.
- Statistiques d'usage par magasin (nombre de commandes, de produits), sans données personnelles des clients
- Journal des actions admin

# MODÈLE DE DONNÉES (à affiner)
shops, shop_members, categories, brands, products, product_variants, product_images, product_units (appareils d'occasion avec IMEI), spec_templates, customers, orders, order_items, order_status_history, delivery_zones, trade_in_requests, trade_in_photos, repair_tickets, repair_status_history, repair_parts, warranties, stock_movements, counter_sales, counter_sale_items, legal_pages, subscriptions, admin_audit_log.
- Chaque table métier porte shop_id
- Montants en entiers (DA), dates en UTC, affichage Africa/Algiers
- Le serveur recalcule TOUJOURS les prix et totaux depuis la base ; ne jamais faire confiance aux prix envoyés par le client
- Décrémentation du stock atomique (aucun stock négatif, aucune survente même avec deux commandes simultanées)
- Index sur shop_id, slug, statut, date

# SÉCURITÉ (critique)
- Row Level Security ACTIVÉE sur toutes les tables. Un utilisateur ne voit que les données des magasins dont il est membre. Le technicien ne voit que les réparations.
- Le public n'accède JAMAIS directement aux tables. Il passe par des RPC SECURITY DEFINER limitées : get_public_shop(slug), list_public_products(...), get_public_product(...), create_public_order(...), get_order_by_token(...), create_trade_in_request(...), get_trade_in_by_token(...), create_repair_request(...), get_repair_by_token(...), check_warranty(...)
- Stockage des photos : buckets avec règles strictes (types image uniquement, taille maximale, chemins par magasin, aucune liste publique du contenu)
- Anti-spam : honeypot, validation stricte (téléphone au format algérien, longueurs maximales, nombre de photos), limite de demandes actives par numéro de téléphone et par magasin, limitation des tentatives de vérification de garantie
- Aucune clé service_role dans le code envoyé au navigateur
- Ne jamais stocker de mots de passe d'appareils clients
- Purge automatique des anciennes données personnelles (téléphone, adresse) des commandes et demandes terminées après une durée configurable (12 mois par défaut)
- .env.example fourni, .env* dans .gitignore

# FIABILITÉ ET PERFORMANCE
- Lighthouse mobile ≥ 90 (performance, accessibilité, SEO, bonnes pratiques) sur la page d'accueil, une page catégorie et une fiche produit
- Images optimisées, formats modernes, chargement différé, dimensions fixes pour éviter les sauts de mise en page
- Tests de charge : 50 commandes simultanées sur un même produit sans erreur ni survente
- Envoi de commande tolérant aux coupures : message clair en cas d'échec, nouvelle tentative sans doublon (clé d'idempotence)
- L'espace /admin reste utilisable sur une connexion lente et affiche un bandeau « Hors connexion » si besoin

# QUALITÉ ET TESTS (obligatoires, rien n'est « fini » sans tests verts)
1. Unitaires : validation IMEI (Luhn), calcul des totaux et frais de livraison, promotions, calcul des fins de garantie, filtres du catalogue, génération des slugs
2. Base de données : RLS (deux magasins, aucun accès croisé), prix falsifiés ignorés, stock jamais négatif, idempotence, expiration d'abonnement, le client ne voit jamais l'IMEI ni les prix d'achat, un technicien ne voit pas les commandes
3. End-to-end Playwright : parcours client (parcourir, filtrer, comparer, commander avec livraison, commander avec retrait, demande de reprise avec photos, demande de réparation, suivi, vérification de garantie), parcours magasin (créer un produit avec variantes, modifier un prix depuis la page rapide, traiter une commande, faire une vente au comptoir avec reçu, gérer une réparation de bout en bout, répondre à une reprise), parcours super admin (créer un magasin, expiration), en FR et en AR (RTL)
4. SEO : vérifier la présence des balises, Open Graph, JSON-LD, sitemap et robots sur la vitrine ; vérifier que /admin est en noindex
5. Lint, typecheck strict, build sans erreur
6. Vérification mobile (375 px) et tablette
7. Script `npm run check` qui lance lint, typecheck, tests et build, obligatoire avant chaque commit

# CONFIGURATION ET DÉPLOIEMENT
- Migrations SQL versionnées dans /supabase/migrations (Supabase CLI), seed de démonstration (3 magasins fictifs : un magasin de téléphones neufs et d'occasion, un magasin d'informatique, un atelier de réparation, avec produits, variantes, photos libres de droits ou images générées, et textes FR/AR réalistes)
- Variables d'environnement documentées
- Configuration Cloudflare Pages avec l'adaptateur Astro : commande de build, dossier de sortie, en-têtes de sécurité, règles de cache
- GitHub Actions : CI (check + tests) à chaque push, et une tâche planifiée qui interroge Supabase pour éviter la mise en pause du plan gratuit après une semaine d'inactivité
- Script de sauvegarde (export SQL)
- README.md complet : installation, lancement local, tests, déploiement pas à pas, création d'un magasin, import CSV, impression des reçus et étiquettes, dépannage, rappel des formalités ANPDP (déclaration, politique de confidentialité) à faire avant la mise en production

# MÉTHODE DE TRAVAIL
Travaille en phases. À la fin de chaque phase : tests verts, commit propre, mise à jour de PROGRESS.md.
Phase 1 : initialisation (Astro + React + Tailwind), tooling, CI, i18n FR/AR + RTL, thème par magasin
Phase 2 : schéma de base, migrations, RLS, tests RLS
Phase 3 : authentification, rôles, espace super admin (magasins, abonnements)
Phase 4 : produits, catégories, marques, variantes, photos, spécifications, import/export CSV
Phase 5 : appareils d'occasion à l'unité (IMEI), stock et mouvements
Phase 6 : vitrine publique (accueil, catalogue, filtres, fiche produit, comparateur) avec SEO et Open Graph
Phase 7 : panier, RPC de commande (validation serveur, idempotence, anti-spam, stock atomique), livraison par wilaya, suivi par jeton
Phase 8 : espace commandes, WhatsApp, édition rapide mobile, modification groupée
Phase 9 : vente au comptoir, reçus et bons de garantie PDF, garanties, vérification publique
Phase 10 : reprises (photos, estimation, suivi)
Phase 11 : réparations (fiches, statuts, étiquettes QR, suivi public, pièces)
Phase 12 : statistiques, clôture de caisse, paramètres, pages légales
Phase 13 : PWA /admin, accessibilité, performance, tests de charge
Phase 14 : tests e2e complets, SEO, corrections, documentation, préparation du déploiement

# ACCÈS DÉJÀ DISPONIBLES
- Dépôt GitHub privé déjà créé : [URL DU DÉPÔT]. Tu peux y pousser directement.
- Projet Supabase déjà créé. Les variables sont dans le fichier .env.local (SUPABASE_URL, SUPABASE_ANON_KEY, SUPABASE_PROJECT_REF, SUPABASE_DB_PASSWORD). Lis-les depuis ce fichier ; ne les écris jamais dans un fichier versionné, un log ou un message de commit.
- Compte Cloudflare déjà créé. Je connecterai moi-même le dépôt à Cloudflare Pages : prépare la configuration de build et des instructions pour que je le fasse en 5 minutes.
- Utilise la CLI Supabase (supabase link, supabase db push) pour appliquer les migrations. Teste chaque migration en local avant de l'appliquer au projet distant. Ne supprime jamais de données existantes sans me le dire.

# RÈGLES
- Code propre et typé, commentaires seulement où c'est utile, pas de code mort
- N'invente pas d'API ni de fonctionnalités : en cas de doute, consulte la documentation officielle (Astro, Cloudflare, Supabase)
- Ne dépense aucun argent et n'active aucun service payant
- Ambiguïté : choisis la solution la plus simple, documente-la dans DECISIONS.md
- Si tu es bloqué par quelque chose que seul moi peux fournir, liste précisément ce qu'il te faut dans BLOCKERS.md, puis avance sur le reste (par exemple avec Supabase local via Docker)
- Ne mets en place AUCUN paiement en ligne

# LIVRABLE FINAL
Un dépôt Git complet, fonctionnel et testé, un site déployable sur Cloudflare Pages, et un rapport final REPORT.md : ce qui est fait, résultats des tests (dont Lighthouse), ce qui reste à faire, comment ajouter un magasin, comment importer un catalogue en CSV.
