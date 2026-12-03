# BLOCKERS

## En attente de l'utilisateur
- **Clé publishable/anon Supabase** du projet https://pvqpxhccdmbphegyfpdm.supabase.co (visible dans Project Settings → API Keys).
- **Personal Access Token Supabase** (`sbp_...`, depuis supabase.com/dashboard/account/tokens) pour `supabase link` et `supabase db push`.

- Une fois le projet Supabase lié, ajoutez ces deux **secrets de dépôt GitHub** (Settings → Secrets and variables → Actions) pour que le workflow `keep-alive.yml` fonctionne : `SUPABASE_URL`, `SUPABASE_ANON_KEY`.

Rien d'autre ne bloque pour l'instant : la Phase 1 (tooling, i18n, CI) est terminée sans ces clés — j'attaque la Phase 2 (schéma + RLS) dès réception.

## Phase 9 — push de la migration 0009 en production
Résolu : l'utilisateur a généré un nouveau Personal Access Token Supabase et me l'a donné dans le chat ; `0009_counter_sales.sql` est appliquée en production.
