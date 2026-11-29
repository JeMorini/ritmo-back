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

## E-mail (esqueci a senha)

Configure no `.env` **uma** das opções:

**Resend**
```env
RESEND_API_KEY=re_xxx
MAIL_FROM=Ritmo <onboarding@resend.dev>
```

**SMTP**
```env
SMTP_HOST=smtp.gmail.com
SMTP_PORT=587
SMTP_USER=seu@email.com
SMTP_PASS=senha-de-app
MAIL_FROM=Ritmo <seu@email.com>
```

Sem isso, o link só aparece no console da API (dev).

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
