# PROGRESS

## Phase 1 — Initialisation (terminée)
- [x] Dossier projet créé
- [x] Astro (minimal, TypeScript strict) scaffoldé
- [x] Intégrations ajoutées : @astrojs/react, Tailwind v4 (@tailwindcss/vite), @astrojs/cloudflare
- [x] Dépôt Git initialisé, remote `origin` = https://github.com/ghdirar/electro-saas.git, premier commit poussé
- [x] Vitest configuré (4 tests unitaires sur le helper i18n)
- [x] Playwright configuré (e2e), test de fumée FR/AR sur la page d'accueil, tout vert
- [x] i18n FR/AR + RTL (structure de base : `src/lib/i18n`, dictionnaires, `dirFor()`)
- [x] GitHub Actions CI (`.github/workflows/ci.yml` : check + e2e à chaque push/PR)
- [x] GitHub Actions keep-alive Supabase (`.github/workflows/keep-alive.yml`, cron tous les 3 jours) — nécessite les secrets repo `SUPABASE_URL`/`SUPABASE_ANON_KEY` une fois le projet lié
- [ ] `.env.local` renseigné avec le projet Supabase (en attente des clés)
- [ ] Supabase CLI lié (`supabase link`) — en attente du Personal Access Token

`npm run check` (typecheck + test + build) et `npm run e2e` sont tous verts.

## Accès reçus de l'utilisateur
- Supabase URL : https://pvqpxhccdmbphegyfpdm.supabase.co
- GitHub repo : https://github.com/ghdirar/electro-saas.git
- Clé publishable/anon et Personal Access Token reçus — projet lié (`supabase link`)

## Phase 2 — Schéma de base, RLS (terminée)
- [x] Stack Supabase locale démarrée (ports décalés +10 pour cohabiter avec salon-saas : API 54331, DB 54332, Studio 54333, Mailpit 54334)
- [x] `0001_extensions.sql` : pgcrypto, pg_trgm (recherche tolérante aux fautes)
- [x] `0002_schema.sql` : schéma complet (shops, shop_members, catégories/marques globales, products/variants/units, customers, delivery_zones, orders + items + historique, trade-ins + photos, repair_tickets + historique + pièces, warranties, stock_movements, counter_sales + items, legal_pages, subscriptions, admin_audit_log)
- [x] `0003_rls.sql` : RLS activée partout + helpers (`is_super_admin`, `shop_role`, `is_shop_member`, `is_shop_staff` qui exclut les techniciens) + grants de table
- [x] Tests pgTAP : isolation entre 2 magasins, restriction technicien (réparations uniquement), super admin sans accès clients — 14/14 verts
- [x] Appliqué en production (`supabase db push --remote`)

## Phase 3 — Auth, rôles, espace super admin (terminée)
- [x] `0004_auth_super_admin.sql` : table `shop_invitations` + trigger `handle_new_user()` (lie une invitation en attente au compte dès l'inscription, par email) ; colonne `categories.default_shop_types` + seed de 6 catégories de base ; RPC `create_shop` (crée le magasin, active les catégories par défaut selon le type, invite le propriétaire, journalise), `set_shop_status` (suspendre/réactiver), `record_subscription_payment` (paiement + `subscription_paid_until`) — toutes `SECURITY DEFINER`, vérifient `is_super_admin()` elles-mêmes, aucune clé `service_role` nécessaire
- [x] pgTAP : RPC refusées pour un non-super-admin, seeding des catégories par type, audit log — 23/23 verts (`00_setup` + `01_rls_isolation` + `02_super_admin_rpcs`)
- [x] Appliqué en production (`supabase db push --remote`)
- [x] Client Supabase navigateur (`src/lib/supabase/client.ts`), hook `useSession` (session + super admin + memberships)
- [x] `/admin/login` (connexion + inscription email/mot de passe) et `/admin` (bascule selon le rôle : espace super admin, placeholder magasin, ou aucun accès)
- [x] Espace super admin : liste des magasins, création (slug/nom/type/email propriétaire), suspendre/réactiver, éditer la date d'abonnement payé jusqu'au
- [x] `npm run check` (typecheck + test + build) vert ; page de connexion et redirection `/admin` → `/admin/login` vérifiées dans le navigateur
- [ ] Test de bout en bout de l'inscription réelle (email + mot de passe) non vérifié dans le navigateur contre le projet Supabase de production : le classifieur de sécurité a bloqué un essai avec l'email réel de l'utilisateur (évite l'envoi d'un email de confirmation sans accord explicite), et Supabase rejette les domaines de test factices (`example.test`) comme invalides. La logique est néanmoins validée côté base par les tests pgTAP (mêmes RPC). À vérifier manuellement par l'utilisateur si besoin.

## Phase 4 — Catalogue (terminée)
- [x] `0005_seed_brands.sql` : ~13 marques globales de base ; appliqué en production
- [x] `src/lib/csv.ts` (parse/stringify CSV maison, sans dépendance) + tests unitaires (5/5 verts)
- [x] Espace magasin (`/admin` pour un membre de magasin) : onglets Produits / Catégories, sélecteur de magasin si plusieurs
- [x] Catégories : activer/désactiver les catégories globales vendues par le magasin (`shop_categories`)
- [x] Produits : liste, créer/modifier (formulaire complet), supprimer (confirmation), variantes stockage/RAM/couleur/prix/stock pour le neuf/reconditionné
- [x] Export CSV (téléchargement via clic d'ancre synthétique) et import CSV (upsert par slug, erreurs de ligne remontées)
- [x] `npm run check` vert (9/9 tests unitaires, build) ; pgTAP toujours 23/23 ; redirection `/admin` → `/admin/login` revérifiée dans le navigateur après l'ajout des nouveaux composants
- [ ] Occasion/IMEI (`product_units`) : hors scope, prévu Phase 5

## Phase 5 — Stock occasion / IMEI (terminée)
- [x] `0006_imei_stock.sql` : `is_valid_imei()` (format + Luhn) en contrainte `check` sur `product_units.imei` ; trigger `log_product_unit_stock_movement()` qui journalise automatiquement dans `stock_movements` (`entree` à la création, `vente`/`ajustement` au changement de statut vers/depuis `vendu`) — appliqué en production
- [x] `src/lib/imei.ts` (même calcul Luhn côté client, pour un retour immédiat) + 4 tests unitaires
- [x] pgTAP : IMEI valide/invalide, contrainte respectée, mouvements de stock journalisés — 32/32 verts (`00_setup` + `01_rls_isolation` + `02_super_admin_rpcs` + `03_imei_stock`)
- [x] `UnitsEditor` : ajouter une unité (IMEI, grade, batterie, prix), changer son statut (en stock / réservé / vendu), supprimer (confirmation) — affiché à la place des variantes quand le produit est en condition "occasion"
- [x] `npm run check` vert (13/13 tests unitaires, build)

## Phase 6 — Vitrine publique (terminée)
- [x] `astro.config.mjs` passé en `output: 'server'` (SSR partout, requis pour des pages dynamiques par magasin)
- [x] `0007_public_storefront.sql` : 7 RPC publiques `SECURITY DEFINER` (magasin, catégories actives, liste produits, détail produit, variantes, images, unités disponibles), `grant execute` à `anon` uniquement (aucun grant de table) — appliqué en production
- [x] pgTAP : visiteur anonyme voit un magasin actif/produit publié, ne voit plus un magasin suspendu/produit dépublié, la RPC de liste ne référence jamais l'IMEI — 38/38 verts
- [x] `/s/:slug` (page magasin : en-tête thémé par `primary_color`/logo, navigation par catégorie, grille produits, 404 si magasin inconnu/suspendu)
- [x] `/s/:slug/:productSlug` (fiche produit : description, variantes, garantie, stock occasion, JSON-LD `Product` pour le SEO, bouton "Commander via WhatsApp")
- [x] `npm run check` vert (build en mode `server` confirmé) ; 404 vérifié dans le navigateur contre la base de production (aucun magasin réel créé pour l'instant, donc 404 attendu et correct)
- [ ] Recherche plein texte et panier/commande : hors scope (Phase 7)

## Phase 7 — Panier, commandes (terminée)
- [x] `0008_orders.sql` : `public_create_order()` (atomique, anti-survente par `UPDATE` gardé, idempotence par `(shop_id, idempotency_key)`), `public_list_delivery_zones`, `public_list_available_product_units`, `public_get_order`/`public_list_order_items`/`public_list_order_status_history` (suivi par token), trigger `orders_log_status_history` — appliqué en production
- [x] **Bug trouvé et corrigé en testant** : `RETURN QUERY` ne stoppe pas une fonction PL/pgSQL (contrairement à `RETURN` seul) — le court-circuit d'idempotence ne s'arrêtait pas et redécrémentait le stock ; `return;` ajouté juste après
- [x] pgTAP : commande dans la limite du stock, commande au-delà du stock restant rejetée (stock inchangé), réémission idempotente sans double décrément, frais de livraison par wilaya, journalisation automatique du changement de statut — 49/49 verts
- [x] Panier client (`src/lib/cart.ts`, `localStorage` par magasin) + bouton "Ajouter au panier" sur la fiche produit (sélection de variante ou d'unité occasion précise par id)
- [x] `/s/:slug/panier` : récapitulatif, formulaire (nom/téléphone/retrait ou livraison+wilaya+adresse/note), calcul du total en direct, soumission à `public_create_order`
- [x] `/s/:slug/commande/:token` : suivi de commande (statut, articles, totaux, historique) via les RPC publiques par token
- [x] `npm run check` vert (13/13 tests unitaires, build) ; 404 revérifié dans le navigateur après l'ajout des nouvelles pages

## Phase 8 — Interface magasin pour les commandes (terminée)
- [x] `OrdersPanel` : liste des commandes du magasin (client, mode/wilaya, total, statut, date), filtre par statut, changement de statut rapide par ligne (met à jour `orders.status` directement — l'historique se journalise tout seul via le trigger de la Phase 7), sélection multiple + changement de statut en masse, lien WhatsApp direct par commande
- [x] `OrderDetail` : articles de la commande, totaux, historique des statuts, motif d'annulation éditable (visible quand le statut est "Annulée"), lien WhatsApp vers le client
- [x] Nouvel onglet "Commandes" dans `ShopDashboard` (aux côtés de Produits/Catégories)
- [x] Aucune nouvelle migration ni policy RLS nécessaire : `orders`/`order_items`/`order_status_history` étaient déjà couvertes par `is_shop_staff()` depuis la Phase 2 (vérifié)
- [x] `npm run check` vert (13/13 tests unitaires, build) ; redirection `/admin` → `/admin/login` revérifiée dans le navigateur

## Phase 9 — Ventes au comptoir, reçus, garanties (terminée)
- [x] `0009_counter_sales.sql` : RPC `shop_create_counter_sale()` (atomique, même garde anti-survente par `UPDATE` que `public_create_order`, vérifie `is_shop_staff()` elle-même car `SECURITY DEFINER`) — crée la vente + ses lignes, décrémente le stock (variantes) ou marque une unité occasion `vendu` (le trigger existant de la Phase 5 journalise `stock_movements` automatiquement), et crée une garantie automatiquement par article si le produit a `warranty_months > 0` **et** qu'un client est renseigné
- [x] pgTAP : vente dans la limite du stock, remise appliquée au total, garantie créée automatiquement, vente au-delà du stock rejetée (stock inchangé), vente sans client ne crée aucune garantie, technicien refusé (42501) — 60/60 verts (ajout de `06_counter_sales.sql`)
- [x] `CounterSalePanel` : recherche de produit, ajout de lignes (variante avec quantité, ou unité occasion précise), client optionnel, remise, liste des ventes passées
- [x] `CounterSaleReceipt` : reçu imprimable (CSS `@media print`, pas de dépendance PDF — le "Imprimer en PDF" du navigateur suffit), affiche la garantie par article le cas échéant (calcul de la date de fin en miroir côté client, comme l'IMEI en Phase 5)
- [x] Nouvel onglet "Comptoir" dans `ShopDashboard`
- [x] `npm run check` vert (13/13 tests unitaires, build) ; redirection `/admin` → `/admin/login` revérifiée dans le navigateur
- [x] Migration `0009_counter_sales.sql` appliquée en production (`supabase db push --remote`)
- [x] **Oubli corrigé** : le cahier des charges rattache la "vérification publique" de garantie à la Phase 9 — ajouté via `0010_warranty_check.sql` : RPC publique `public_check_warranty()` (IMEI/série + téléphone → date de fin uniquement, jamais d'autre donnée), anti-spam par limite de tentatives (5 / 10 min / téléphone+magasin, table `warranty_check_attempts` sans aucune policy RLS — seule la RPC y touche), `shop_create_counter_sale()` étendu pour accepter un numéro de série saisi manuellement sur un article neuf (pas seulement les unités occasion, qui ont déjà leur IMEI)
- [x] `/s/:slug/garantie` : formulaire public (IMEI/série + téléphone, honeypot anti-bot) → affiche uniquement "garantie valide, X mois, jusqu'au DATE" ou "aucune garantie trouvée"
- [x] pgTAP : correspondance exacte, téléphone/IMEI erronés rejetés, 6ᵉ tentative bloquée, numéro de série saisi manuellement sur un article neuf vérifiable — 68/68 verts
- [x] `npm run check` vert ; 404 revérifié dans le navigateur sur `/s/:slug/garantie`
- [x] `0010_warranty_check.sql` appliquée en production

## Phase 10 — Reprises / trade-ins (terminée)
- [x] `0011_trade_ins.sql` : bucket de stockage privé `trade-in-photos` (images uniquement, 2 Mo max, aucune liste publique) ; policies `storage.objects` (upload par n'importe qui si le magasin est actif, lecture réservée au personnel du magasin via `is_shop_staff()`) ; RPC publique `public_create_trade_in_request()` (téléphone algérien validé, max 5 photos, limite de 3 demandes actives par téléphone+magasin) et `public_get_trade_in_by_token()` — appliquée en production
- [x] pgTAP : soumission valide, téléphone non-algérien rejeté, plus de 5 photos rejeté, limite de demandes actives, suivi par jeton — 76/76 verts
- [x] `/s/:slug/reprise` : formulaire public (marque/modèle/stockage/état/batterie/accessoires, produit souhaité via recherche, jusqu'à 5 photos compressées côté client à ~200 Ko via canvas, honeypot anti-bot) ; `/s/:slug/reprise/:token` : suivi (statut, estimation, validité)
- [x] `TradeInsPanel`/`TradeInDetail` (espace magasin) : liste filtrable par statut, détail avec photos (URLs signées, le bucket n'étant pas public), réponse avec estimation (montant + validité) et changement de statut, lien WhatsApp
- [x] `npm run check` vert (16/16 tests unitaires, build) ; 404 revérifié sur les deux nouvelles routes

## Phase 11 — Réparations (terminée)
- [x] `0012_repairs.sql` : colonne `repair_tickets.requested_date` ajoutée ; RPC publiques `public_create_repair_request()` (téléphone algérien validé, max 3 demandes actives par téléphone+magasin) et `public_get_repair_by_token()`/`public_list_repair_status_history()` ; trigger `repair_tickets_log_status_history` (même mécanisme que les commandes) ; RPC `shop_add_repair_part()` (décrément de stock gardé si pièce sourcée du stock du magasin, même garde anti-survente que les ventes au comptoir) ; RPC `shop_list_technicians()` (palliatif minimal : `shop_members` n'a pas de nom, `auth.users` n'est pas exposé via PostgREST, donc une fonction `SECURITY DEFINER` dédiée pour peupler le menu déroulant d'assignation) — appliquée en production
- [x] pgTAP : soumission valide, téléphone rejeté, limite de demandes actives, suivi par jeton, historique de statut journalisé automatiquement pour un technicien (`is_shop_member`, pas `is_shop_staff`), ajout de pièce avec décrément de stock, pièce rejetée si stock insuffisant — 86/86 verts
- [x] `/s/:slug/reparation` : formulaire public léger (appareil, panne, date souhaitée) ; `/s/:slug/reparation/:token` : suivi (statut, devis, historique)
- [x] `RepairsPanel`/`RepairDetail` (espace magasin) : liste filtrable, fiche complète (IMEI, état de verrouillage — jamais le code lui-même —, accessoires laissés, état à la réception, diagnostic, devis, acompte espèces, technicien assigné via menu déroulant), pièces utilisées (recherche dans le stock du magasin ou saisie libre), lien WhatsApp « Votre appareil est prêt », étiquette imprimable avec QR code de suivi (`RepairLabel`, nouvelle dépendance `qrcode` — seule exception à la règle "sans dépendance" du projet, un encodeur QR correct n'étant pas raisonnable à réécrire à la main)
- [x] `npm run check` vert (16/16 tests unitaires, build) ; 404 revérifié sur `/s/:slug/reparation`

## Phase 12 — Statistiques, clôture de caisse, paramètres, pages légales (terminée)
- [x] `0013_settings_stats.sql` : colonne `shops.whatsapp_templates` (jsonb) ; RPC lecture seule `shop_stats_sales/top_products/margin/categories/requests/conversion` et `shop_cash_register_today` (toutes `is_shop_staff`-gated, `SECURITY INVOKER` — pas besoin de `SECURITY DEFINER` puisqu'elles ne doivent voir que les données du magasin de l'appelant) ; RPC publique `public_get_legal_page()` (même forme que les autres RPC publiques) — appliquée en production
- [x] La majorité du périmètre "Paramètres" (identité, horaires, zones de livraison, pages légales, invitations d'équipe) ne nécessitait **aucune** nouvelle RPC : `shops`, `shop_opening_hours`, `delivery_zones`, `legal_pages` et `shop_invitations` ont déjà des policies RLS owner/manager et un grant de table à `authenticated` — le client lit/écrit directement via supabase-js
- [x] pgTAP : agrégation des ventes du jour (commandes + comptoir), top produits (vues + ventes combinées), marge estimée, répartition par catégorie, compteurs reprises/réparations, taux de conversion, clôture de caisse, lecture anonyme d'une page légale, isolation entre magasins (anon et magasin B rejetés) — 96/96 verts
- [x] `SettingsPanel` (espace magasin, 6 sous-sections) : identité & contact, horaires d'ouverture, zones de livraison, pages légales (FR/AR), équipe (membres + invitations, actions réservées au propriétaire), modèles de messages WhatsApp
- [x] `StatsPanel` : sélecteur de période, clôture de caisse du jour, ventes par jour, top produits, marge estimée, répartition par catégorie, compteurs reprises/réparations, taux de conversion
- [x] Bouton « Partager » (`ShareButton`) sur la fiche produit storefront : copie du lien + partage WhatsApp préformaté
- [x] `/s/:slug/legal/:pageType` : page publique affichant une page légale (politique de confidentialité, CGU, retours & garantie), 404 si type inconnu ou magasin introuvable
- [x] Modèles WhatsApp branchés dans `OrdersPanel` (message générique), `RepairDetail` (appareil prêt) et `TradeInDetail` (estimation) — reprennent le texte par défaut si le magasin n'a rien personnalisé
- [x] `npm run check` vert (typecheck 0 erreur, 16/16 tests unitaires, build) ; 404 revérifié sur `/s/:slug/legal/:pageType`

### Limitations documentées (voir DECISIONS.md)
- Marge estimée : uniquement sur les unités d'occasion (`product_units.purchase_price_da` connu) — les variantes neuves n'ont pas de prix d'achat dans le schéma
- Clôture de caisse : limitée aux ventes au comptoir (seul canal "espèces" explicite du schéma) — commandes en ligne et acomptes de réparation hors périmètre
- Langue des paramètres (préférence de langue de l'interface admin) : non traitée — aucune UI actuelle n'est multilingue côté admin (seul le storefront l'est), reportée à une itération future si demandée

## Prochaine étape
Phase 13 : PWA /admin, accessibilité, performance, tests de charge. Phase 14 : tests e2e, SEO, documentation, préparation au déploiement. L'utilisateur a donné son accord pour enchaîner directement les Phases 13 et 14 sans attendre de confirmation entre chacune.
