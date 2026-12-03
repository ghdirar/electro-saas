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

## Prochaine étape
Phase 3 : authentification, rôles, espace super admin (liste des magasins, création, suspension, abonnements).
