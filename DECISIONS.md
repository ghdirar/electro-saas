# DECISIONS

Historique des choix faits sans validation explicite, quand le cahier des charges laissait une ambiguïté.

## Phase 1
- **Dépôt GitHub séparé** de salon-saas (pas de mélange de code/bases entre les deux SaaS), mais **même compte Supabase** (organisation), avec un **nouveau projet Supabase dédié** — confirmé par l'utilisateur.
- Template Astro de départ : `minimal` (le plus simple à adapter, pas de code superflu à retirer).
- Tailwind intégré via `@tailwindcss/vite` (Tailwind v4, méthode officielle recommandée par `astro add tailwind` à cette date).
