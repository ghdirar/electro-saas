# Electro SaaS

Plateforme multi-magasins (SaaS) pour commerces d'électronique en Algérie : vitrine publique par magasin, vente de neuf/occasion/accessoires, commandes avec livraison ou retrait, reprise d'anciens appareils, réparations, vente au comptoir avec reçus et garanties imprimables, statistiques et espace super admin.

Stack : Astro (SSR) + React (îlots `client:load`) + Tailwind v4, Supabase (Postgres + RLS + Auth + Storage), déployé sur un **Cloudflare Worker** (adaptateur `@astrojs/cloudflare`, plateforme unifiée Workers avec assets statiques — pas l'ancien Cloudflare Pages avec intégration Git depuis le tableau de bord).

## Installation

Prérequis : Node.js ≥ 22, Docker (pour la stack Supabase locale), [Supabase CLI](https://supabase.com/docs/guides/cli) (installée automatiquement via `npx` grâce à la dépendance de développement — pas besoin de l'installer globalement).

```bash
npm install
cp .env.example .env.local
```

Remplissez `.env.local` avec les variables du projet Supabase (voir [Variables d'environnement](#variables-denvironnement)). Ce fichier n'est jamais versionné.

## Lancer en local

```bash
npx supabase start   # démarre la stack Supabase locale (Docker) : API, DB, Studio, Mailpit
npm run db:reset      # applique les migrations + le jeu de données de démonstration (3 magasins fictifs)
npm run dev           # http://localhost:4321
```

`supabase start` affiche les URLs locales (API, Studio, etc.) et les clés `anon`/`service_role` de démonstration — ce sont les mêmes clés publiques bien connues générées par le CLI pour tout environnement local, jamais un secret.

Le jeu de données de démonstration (`supabase/seed.sql`) crée 3 magasins : un magasin de téléphones neufs/occasion (`phone-store-dz`), un magasin d'informatique (`infotech-alger`) et un atelier de réparation (`atelier-repair-phone`), avec catégories, horaires, zones de livraison, pages légales, produits/variantes/photos. Il ne crée volontairement **aucun compte** (`auth.users`/`shop_members`) : le hachage de mot de passe de GoTrue ne peut pas être reproduit par du SQL brut. Pour tester l'espace magasin ou super admin en local, inscrivez-vous normalement via `/admin/login`, puis attribuez le rôle voulu en base (`shop_members`/`is_super_admin`).

## Tests

```bash
npm run test        # tests unitaires (Vitest)
npm run db:test      # tests pgTAP (RLS, RPC, isolation entre magasins) — nécessite la stack locale démarrée
npm run e2e          # tests end-to-end (Playwright)
npm run check        # typecheck + tests unitaires + build — à lancer avant chaque commit
```

`npm run e2e` est un script dédié (`scripts/run-e2e.mjs`), pas un simple alias de `playwright test` :
1. il **réinitialise la base locale** (`supabase db reset`) pour repartir à chaque fois du jeu de données de démonstration intact (les tests passent de vraies commandes qui consomment du stock réel) ;
2. il **force temporairement `.env.local`** sur les valeurs de la stack locale pendant l'exécution des tests, puis restaure le fichier original ensuite (y compris en cas d'interruption). C'est nécessaire car `.env.local` pointe normalement vers le projet de **production** pour le développement manuel, et le runtime de développement de l'adaptateur Cloudflare (wrangler/Miniflare) lit ce fichier directement depuis le disque — une variable d'environnement de processus seule ne suffit pas à le faire pointer ailleurs. Les tests e2e ne touchent donc jamais la production.

La couverture e2e actuelle porte sur les parcours client anonymes (parcourir/filtrer le catalogue, fiche produit, commande avec retrait, commande avec livraison, demande de reprise, demande de réparation, vérification de garantie), en français et en arabe (RTL). Les parcours authentifiés (espace magasin, super admin) ne sont pas automatisés : le jeu de données de démonstration ne peut pas créer de comptes (voir ci-dessus), et provisionner un compte de test via l'API admin Supabase nécessiterait la clé `service_role` dans l'environnement de CI — à mettre en place si le besoin s'en fait sentir. Ces parcours sont validés par les tests pgTAP (logique RLS/RPC) et doivent être vérifiés manuellement avant mise en production.

## Déploiement

### 1. Projet Supabase (production)

Le projet est déjà créé et lié (`supabase link`). Pour appliquer les migrations en attente :

```bash
npx supabase db push --remote
```

**Toujours tester une migration en local (`npm run db:reset` + `npm run db:test`) avant de l'appliquer en production.**

### 2. Cloudflare Worker

Ce projet utilise l'adaptateur `@astrojs/cloudflare` en mode **Worker** (`wrangler.jsonc` à la racine), pas l'ancien Cloudflare Pages. Il n'y a donc pas de tableau de bord "Connecter un dépôt Git" à utiliser : le déploiement se fait par `wrangler deploy` (CLI, authentifié en local avec `npx wrangler login`) ou — recommandé — automatiquement depuis GitHub Actions (voir ci-dessous).

```bash
npm run build     # lit .env.local (production) et inline PUBLIC_* dans le bundle
npx wrangler deploy
```

Les variables `PUBLIC_SUPABASE_URL`/`PUBLIC_SUPABASE_ANON_KEY` sont **inlinées au build** par Vite (Astro) : il n'y a rien à configurer côté Worker lui-même, juste s'assurer qu'elles sont correctes au moment du `npm run build` qui précède le déploiement. Les en-têtes de sécurité (`public/_headers`) et le cache immuable `/_astro/*` (généré automatiquement par l'adaptateur) sont servis tels quels par la plateforme Workers.

Premier déploiement : le nom du Worker (`name` dans `wrangler.jsonc`, actuellement `electro-saas`) détermine son URL (`https://electro-saas.<ton-sous-domaine>.workers.dev`) ; un domaine personnalisé se configure ensuite dans le tableau de bord Cloudflare (Workers & Pages → le Worker → Domaines et routes).

### 3. GitHub Actions

- **`ci.yml`** : à chaque push/PR sur `main`, lance `npm run check` puis la suite e2e complète (démarre sa propre stack Supabase locale dans le runner) ; sur un push sur `main` (pas une PR), un job `deploy` supplémentaire construit le site et le déploie automatiquement avec `wrangler deploy` (`cloudflare/wrangler-action`). C'est l'équivalent, pour un Worker, de l'intégration Git qu'offre Cloudflare Pages dans son tableau de bord — mais entièrement piloté par CI, sans flux OAuth interactif à autoriser.

  Secrets de dépôt nécessaires pour ce job (Settings → Secrets and variables → Actions) :
  - `CLOUDFLARE_API_TOKEN` : un jeton créé sur [dash.cloudflare.com/profile/api-tokens](https://dash.cloudflare.com/profile/api-tokens) → *Create Token* → modèle **Edit Cloudflare Workers** (ou permissions personnalisées minimales : Account → Workers Scripts → Edit, Account → Workers KV Storage → Edit). Ne jamais utiliser un jeton avec des permissions plus larges que nécessaire.
  - `CLOUDFLARE_ACCOUNT_ID` : visible dans le tableau de bord Cloudflare (barre latérale, ou `npx wrangler whoami`).
  - `SUPABASE_URL`/`SUPABASE_ANON_KEY` : déjà utilisés par `keep-alive.yml` — réutilisés ici pour fournir les mêmes valeurs à `npm run build` (ce sont les variables `PUBLIC_*` que l'app utilise en production, pas des secrets au sens strict puisque la clé est la clé publique `anon`).

- **`keep-alive.yml`** : ping la stack de production tous les 3 jours pour éviter la mise en pause automatique du plan gratuit Supabase après une semaine d'inactivité (nécessite les secrets de dépôt `SUPABASE_URL`/`SUPABASE_ANON_KEY`).

## Créer un magasin

Un **super admin** (compte avec `is_super_admin()` = vrai en base) se connecte sur `/admin/login`, puis dans l'espace super admin :
1. **Créer un magasin** : slug, nom, type (téléphones / informatique / mixte / accessoires-réparation), e-mail du propriétaire.
2. Le propriétaire reçoit une invitation liée à son e-mail : à son inscription sur `/admin/login` avec ce même e-mail, il est automatiquement rattaché au magasin avec le rôle `proprietaire`.
3. Depuis son espace magasin, le propriétaire peut ensuite inviter le reste du personnel (manager / vendeur / technicien) par e-mail de la même façon.

Le super admin peut aussi suspendre/réactiver un magasin et éditer la date d'abonnement payé jusqu'à.

## Import CSV de produits

Dans l'espace magasin → Produits → Import CSV. Format attendu (une ligne d'en-tête) :

```
slug,name,category_slug,brand_slug,condition,base_price_da,warranty_months,is_published
```

- `condition` : `neuf` ou `occasion`.
- L'import fait un **upsert** sur `(shop_id, slug)` : une ligne avec un slug déjà existant met à jour le produit, un slug nouveau en crée un.
- Les erreurs sont remontées ligne par ligne (catégorie/marque introuvable, valeur invalide) sans bloquer l'import des lignes valides.
- L'export CSV (même écran) permet de récupérer le catalogue actuel dans ce même format, utile comme point de départ pour une mise à jour groupée.

## Impression des reçus et étiquettes

- **Vente au comptoir** : chaque vente génère un reçu et un bon de garantie imprimables en PDF, aux formats A5 et 80 mm (imprimante thermique de caisse) — bouton d'impression directement sur l'écran de vente.
- **Réparations** : chaque fiche de réparation génère une étiquette avec QR code (lien vers le suivi public de la réparation) à coller sur l'appareil.
- Ces PDF sont générés côté client au moment du clic ; aucune impression ne se fait automatiquement, l'utilisateur choisit toujours l'imprimante dans la boîte de dialogue de son navigateur.

## Sauvegarde

```bash
npm run backup
```

Exporte un dump SQL complet (schéma + données) de la base de **production** via `supabase db dump --remote`, horodaté dans `backups/` (dossier ignoré par Git — ne jamais committer un dump, il contient des données clients réelles). Nécessite que le projet soit lié (`supabase link`) et le mot de passe de la base disponible (`SUPABASE_DB_PASSWORD`, ou saisi à la demande par le CLI).

Recommandation : planifier ce script (cron local, tâche planifiée, ou job CI dédié) à intervalle régulier et stocker les dumps hors de la machine qui héberge l'application.

## Dépannage

| Symptôme | Piste |
| --- | --- |
| `npm run dev` affiche des données de production au lieu du local | `.env.local` pointe sur le projet Supabase de production par défaut (usage normal). Pour pointer sur le local, changez temporairement ses valeurs pour celles affichées par `npx supabase start`, ou utilisez `npm run e2e` qui le fait automatiquement et de façon sûre pour les tests. |
| Une politique RLS semble bloquer une requête qui devrait passer | Vérifiez qu'un `GRANT` de table existe en plus de la policy RLS (une policy permissive seule ne suffit pas sans le GRANT correspondant — cause d'un incident de production déjà rencontré, voir `DECISIONS.md`). |
| Une commande ou une vente au comptoir échoue silencieusement en production alors que les tests pgTAP passent | Les tests pgTAP se connectent directement en tant que `postgres` et ne passent pas par PostgREST/le rôle `authenticator` — certaines contraintes (ex. l'extension `safeupdate`, qui bloque tout UPDATE/DELETE sans clause WHERE) ne s'appliquent qu'au trafic API réel. Testez le chemin complet avec `npm run load-test` si le doute persiste. |
| `npm run db:test` échoue avec des lignes manquantes/NULL inattendues alors que la logique semble correcte | Un rôle de test sans `GRANT SELECT` sur une table renvoie silencieusement 0 ligne au lieu d'une erreur. Ajoutez `reset role;` avant les `SELECT` de vérification qui suivent un `set local role`/`test_as()`. |
| Les migrations distantes échouent | Vérifiez d'abord qu'elles passent en local (`npm run db:reset`), puis que le projet est bien lié (`npx supabase projects list`). |

## Formalités avant mise en production (Algérie)

Avant d'ouvrir l'accès à de vrais clients, pensez aux obligations légales algériennes de protection des données personnelles :
- **Déclaration auprès de l'ANPDP** (Autorité Nationale de Protection des Données à caractère Personnel) pour tout traitement de données personnelles (noms, téléphones, adresses de livraison, IMEI liés à un client, etc.).
- **Politique de confidentialité** publiée et accessible depuis le site (une page légale par magasin existe déjà dans l'espace Paramètres — à compléter avec le contenu réel avant mise en ligne, pas seulement le texte de démonstration).
- Conservez une trace des consentements/mentions d'information si nécessaire selon la nature exacte des traitements effectués par chaque magasin.

Ce point est un rappel, pas un conseil juridique — faites valider la conformité exacte par un professionnel du droit avant la mise en production réelle.

## Variables d'environnement

| Variable | Description |
| --- | --- |
| `PUBLIC_SUPABASE_URL` | URL du projet Supabase (local ou production) |
| `PUBLIC_SUPABASE_ANON_KEY` | Clé publique `anon` du projet |

Voir `.env.example`. Ces deux variables sont publiques par conception (clé `anon`, protégée par RLS côté serveur) ; aucun secret ne doit être ajouté à `.env.local` au-delà de ce qui y figure déjà (jamais la clé `service_role`, jamais commitée).

## Documents de suivi du projet

- [`PROGRESS.md`](./PROGRESS.md) : avancement détaillé phase par phase.
- [`DECISIONS.md`](./DECISIONS.md) : choix faits sans validation explicite face à une ambiguïté du cahier des charges, avec justification.
- [`BLOCKERS.md`](./BLOCKERS.md) : points nécessitant une information ou une action de l'utilisateur.
- [`SPEC.md`](./SPEC.md) : cahier des charges d'origine.
