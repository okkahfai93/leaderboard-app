```mermaid
flowchart LR
  U[Members & Organizers] -->|HTTPS| CDN[CDN / Static Host]
  CDN --> SPA[React + Vite SPA]
  SPA -->|Supabase JS client| GW[Supabase API Gateway]

  GW --> AUTH[Supabase Auth]
  GW --> REST[PostgREST]
  GW --> RT[Supabase Realtime]
  GW --> STORAGE[Supabase Storage]

  REST --> PG[(PostgreSQL + RLS)]
  RT --> PG
  STORAGE --> PG

  PG --> SQL[SQL Functions & Triggers<br/>Scoring, Seasons, Audit]
  EDGE[Edge Functions<br/>Integrations & Admin Actions] --> PG
  PG --> CRON[pg_cron<br/>Season transitions & reconciliation]

  EDGE -.-> DISCORD[Discord / Slack]
  EDGE -.-> EMAIL[Email / Push Provider]
```
