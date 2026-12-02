# Deutsch

## Development

Copy `.env.example` to `.env.local`, start the local Supabase/PostgreSQL stack with `pnpm ss`, and set `DATABASE_URL` to the PostgreSQL connection string.

```bash
pnpm dev
```

The application uses TanStack Start for SSR and routing and Drizzle ORM for PostgreSQL access.

## Database

```bash
pnpm db:generate
pnpm db:push
```
