# Database

SQL migrations live in `supabase/migrations/` — this is required by the Supabase CLI (per TRD.md).

```
supabase/migrations/
├── 20261230000001_vector_extension.sql   # pgvector extension
├── 20261230000002_create_tables.sql      # 9 tables + Row Level Security + indexes
└── 20261230000003_seed_sources.sql       # initial sources (PIB, Karnataka, RSS, Gazette)
```

Apply them with:

```bash
supabase db push --remote
```

This folder holds database notes and seed data.
