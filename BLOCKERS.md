# BLOCKERS

## Phase 1 — clés Supabase et PAT
Résolu : clé publishable/anon et Personal Access Token reçus très tôt dans le projet ; `supabase link` effectué, toutes les migrations depuis la Phase 2 ont été appliquées en production sans blocage.

## Phase 9 — push de la migration 0009 en production
Résolu : l'utilisateur a généré un nouveau Personal Access Token Supabase et me l'a donné dans le chat ; `0009_counter_sales.sql` est appliquée en production.

## Phase 14 — point en attente de vérification par l'utilisateur
Rien ne bloque la suite du travail autonome, mais deux points nécessitent une action/vérification humaine avant mise en production réelle (ne peuvent pas être faits de façon autonome) :
- **Secrets de dépôt GitHub** `SUPABASE_URL`/`SUPABASE_ANON_KEY` pour `keep-alive.yml` : à confirmer qu'ils sont bien renseignés (Settings → Secrets and variables → Actions) — nécessaires pour que le ping anti-pause fonctionne.
- **Formalités ANPDP** (déclaration, politique de confidentialité réelle par magasin) : rappelées dans le README, à compléter par l'utilisateur avant d'ouvrir l'accès à de vrais clients — ce n'est pas quelque chose qu'un agent peut faire à sa place.
- **Connexion Cloudflare Pages au dépôt** : la configuration de build est documentée dans le README, mais la connexion elle-même (choix du compte Cloudflare, domaine) reste une action à faire dans le tableau de bord Cloudflare par l'utilisateur.
