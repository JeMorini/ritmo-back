# ritmo-back

API do Ritmo — Bun + Postgres + Drizzle.

## Setup

```bash
# sobe o Postgres
bun run db:up

# aplica schema
bun run db:push

# sobe a API
bun run dev
```

API em `http://localhost:3001`.

## Endpoints

- `POST /auth/register` `{ name, email, password }`
- `POST /auth/login` `{ email, password }`
- `GET /auth/me`
- `POST /auth/forgot-password` `{ email }`
- `POST /auth/reset-password` `{ token, password }`
- `GET /week`
- `GET /goals`
- `POST /goals` `{ name, target }`
- `PATCH /goals/:id` `{ name, target }`
- `DELETE /goals/:id`
- `POST /completions` `{ goalId }`
- `DELETE /completions/:id`
