# BLOCKERS

## Phase 1 — clés Supabase et PAT
Résolu : clé publishable/anon et Personal Access Token reçus très tôt dans le projet ; `supabase link` effectué, toutes les migrations depuis la Phase 2 ont été appliquées en production sans blocage.

## Phase 9 — push de la migration 0009 en production
Résolu : l'utilisateur a généré un nouveau Personal Access Token Supabase et me l'a donné dans le chat ; `0009_counter_sales.sql` est appliquée en production.

## Phase 14 — point en attente de vérification par l'utilisateur
- **Formalités ANPDP** (déclaration, politique de confidentialité réelle par magasin) : rappelées dans le README, à compléter par l'utilisateur avant d'ouvrir l'accès à de vrais clients — ce n'est pas quelque chose qu'un agent peut faire à sa place.

## Déploiement — Cloudflare Worker (résolu, un point reste à faire par l'utilisateur)
Le projet est en réalité configuré en **Cloudflare Worker** (`wrangler.jsonc`, adaptateur `@astrojs/cloudflare` en mode Worker), pas en Cloudflare Pages classique — il n'y a donc pas de tableau de bord "connecter un dépôt Git" à utiliser pour ce projet (ce flux OAuth interactif n'existe que pour Pages/Workers Builds et ne peut de toute façon pas être automatisé par un agent).
- **Déployé manuellement une première fois** (`npx wrangler deploy`, avec le jeton OAuth `wrangler login` déjà configuré sur cette machine) : https://electro-saas.amirdirar.workers.dev — vérifié fonctionnel (`/`, `/admin/login`, `/robots.txt`) contre le projet Supabase de production.
- **Déploiement continu mis en place via GitHub Actions** (job `deploy` dans `ci.yml`, se déclenche sur chaque push sur `main` après que `check`+`e2e` passent) à la place de l'intégration Git de Cloudflare — reste à faire par l'utilisateur, ne peut pas être fait par un agent (nécessite de créer un jeton dans le tableau de bord Cloudflare) :
  - Créer un jeton API Cloudflare scopé au minimum (modèle *Edit Cloudflare Workers*) sur https://dash.cloudflare.com/profile/api-tokens
  - Ajouter les secrets de dépôt GitHub : `CLOUDFLARE_API_TOKEN` (le jeton ci-dessus), `CLOUDFLARE_ACCOUNT_ID` (= `bd7b2ed2c301f5e135c0c436674a2748`, visible aussi via `npx wrangler whoami`), et confirmer que `SUPABASE_URL`/`SUPABASE_ANON_KEY` sont bien présents (déjà utilisés par `keep-alive.yml`)
  - Détails complets dans le README, section Déploiement.
- **Nettoyage optionnel** : un Worker nommé `dimensional-debris` (nom placeholder auto-généré lors du tout premier déploiement, avant renommage) et sa KV namespace associée existent toujours sur le compte Cloudflare — inoffensifs (gratuits, inutilisés) mais peuvent être supprimés depuis le tableau de bord si souhaité ; je n'ai pas supprimé de ressource cloud moi-même sans confirmation explicite.
