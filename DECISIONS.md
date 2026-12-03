# DECISIONS

Historique des choix faits sans validation explicite, quand le cahier des charges laissait une ambiguïté.

## Phase 1
- **Dépôt GitHub séparé** de salon-saas (pas de mélange de code/bases entre les deux SaaS), mais **même compte Supabase** (organisation), avec un **nouveau projet Supabase dédié** — confirmé par l'utilisateur.
- Template Astro de départ : `minimal` (le plus simple à adapter, pas de code superflu à retirer).
- Tailwind intégré via `@tailwindcss/vite` (Tailwind v4, méthode officielle recommandée par `astro add tailwind` à cette date).

## Phase 2 — Schéma & RLS
- **`categories` et `brands` sont des tables GLOBALES** (pas de `shop_id`) : ce sont les mêmes catégories/marques d'électronique pour tous les magasins. Chaque magasin active un sous-ensemble via `shop_categories`. Modifiable seulement par le super admin.
- **Stock neuf vs occasion séparés** : `product_variants` (quantité par combinaison stockage/RAM/couleur, pour le neuf/reconditionné) vs `product_units` (un appareil = une ligne avec IMEI, pour l'occasion à l'unité).
- **Restriction technicien** : toutes les tables "métier" utilisent `is_shop_staff()` (exclut le rôle `technicien`), SAUF les tables de réparation (`repair_tickets`, `repair_status_history`, `repair_parts`) qui utilisent `is_shop_member()` (tous les rôles). Résultat : le technicien n'a accès qu'aux réparations, comme demandé.
- **Super admin sans accès aux données clients** : le bypass `is_super_admin()` n'est accordé que sur les tables de gestion de plateforme (`shops`, `shop_members`, `subscriptions`, `admin_audit_log`, taxonomie globale). Aucune table "métier" (produits, commandes, clients, réparations, garanties, ventes, stock) ne lui donne accès — conforme au cahier des charges.
- **Garantie `ends_at`** : calculée par trigger (`starts_at + duration_months`) plutôt qu'une colonne générée, car `make_interval()`/la concaténation de texte en interval ne sont pas IMMUTABLE (rejeté par Postgres pour une colonne générée).
- **Grants de table appliqués dès la Phase 2** (pas seulement RLS) — leçon tirée d'un incident de production sur salon-saas où l'absence de `GRANT` bloquait les requêtes malgré des policies RLS permissives.

## Phase 3 — Auth, rôles, espace super admin
- **Création de magasin/invitation plutôt que l'API admin Supabase** : pour éviter d'avoir à manipuler la clé `service_role` (jamais envoyée au navigateur, et non reçue pour ce projet), le super admin crée un magasin + une ligne `shop_invitations` (email, rôle). Un trigger `handle_new_user()` sur `auth.users` lie automatiquement l'invitation en attente au compte dès que la personne invitée s'inscrit (par email). Le même mécanisme sert à inviter du personnel (manager/vendeur/technicien) par le propriétaire du magasin.
- **Seed des catégories par type de magasin** : `categories.default_shop_types` (tableau d'enum, `null` = toutes) permet à `create_shop()` d'activer automatiquement le bon sous-ensemble de `shop_categories` selon le type choisi (téléphones, informatique, mixte, accessoires/réparation).
- **Toutes les mutations super admin passent par des RPC `SECURITY DEFINER`** (`create_shop`, `set_shop_status`, `record_subscription_payment`) qui vérifient elles-mêmes `is_super_admin()` et écrivent dans `admin_audit_log` — le client ne orchestre jamais plusieurs écritures lui-même, et aucune clé privilégiée n'est nécessaire côté navigateur.
- **Authentification par email + mot de passe** (pas de lien magique ni OAuth) : le cahier des charges ne précise pas de méthode ; email+mot de passe est la plus simple à auto-héberger sans dépendance tierce.
- **Pas de routeur React ajouté en Phase 3** : une seule vue `/admin` qui bascule selon le rôle (super admin / membre de magasin / aucun accès), pour rester minimal tant qu'il n'y a qu'une poignée d'écrans. Un routeur sera introduit quand l'espace magasin (Phase 4+) en aura réellement besoin.
