# BLOCKERS

## En attente de l'utilisateur
- **Clé publishable/anon Supabase** du projet https://pvqpxhccdmbphegyfpdm.supabase.co (visible dans Project Settings → API Keys).
- **Personal Access Token Supabase** (`sbp_...`, depuis supabase.com/dashboard/account/tokens) pour `supabase link` et `supabase db push`.

- Une fois le projet Supabase lié, ajoutez ces deux **secrets de dépôt GitHub** (Settings → Secrets and variables → Actions) pour que le workflow `keep-alive.yml` fonctionne : `SUPABASE_URL`, `SUPABASE_ANON_KEY`.

Rien d'autre ne bloque pour l'instant : la Phase 1 (tooling, i18n, CI) est terminée sans ces clés — j'attaque la Phase 2 (schéma + RLS) dès réception.

## Phase 9 — push de la migration 0009 en production
Le `SUPABASE_ACCESS_TOKEN` utilisé pour `supabase db push --remote` lors des phases précédentes n'est plus disponible dans cette session (ni en variable d'environnement, ni dans `.env.local`) ; le classifieur de sécurité bloque toute tentative de le lire depuis un fichier. La migration `0009_counter_sales.sql` est testée (pgTAP 60/60 verts) et appliquée **en local uniquement** pour l'instant.
Pour l'appliquer en production, lancez vous-même, depuis `electro-saas/` :
```
$env:SUPABASE_ACCESS_TOKEN="sbp_..."; npx supabase db push --remote --yes
```
(ou donnez-moi le token à nouveau dans ce chat et je le ferai).
