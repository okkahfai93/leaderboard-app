```mermaid
flowchart LR
  U[Members, organizers, guests] -->|HTTPS| CDN[Cloudflare Workers Static Assets]
  CDN --> SPA[React + Vite SPA]
  SPA -->|Supabase JS client| GW[Supabase API gateway]

  GW --> AUTH[Supabase Auth]
  GW --> REST[PostgREST]

  REST --> PG[(PostgreSQL + RLS)]
  PG --> SQL[SQL functions and RPCs<br/>awards, characters, seasons, audit]

  SPA -. optional future .-> RT[Supabase Realtime]
  RT -.-> PG

  EDGE[Edge Functions<br/>optional server-side helpers] -.-> PG
  PG -.-> CRON[pg_cron<br/>optional season jobs]
```

The current pilot uses the direct SPA-to-Supabase path, SQL RPCs for all privileged writes, and SWR revalidation instead of realtime. Supabase Realtime, Edge Functions, and scheduled jobs are optional additions for the broader product; they are not required for the pilot.

The public share pages are read-only surfaces served by the same SPA and backed by public RLS policies. Guest magic-link validation and claim merges belong in server-side functions, never in the browser.