-- Extensions required by the schema.
create extension if not exists "pgcrypto" with schema extensions;
-- Fuzzy/typo-tolerant text search for the public catalog search box.
create extension if not exists "pg_trgm" with schema extensions;
