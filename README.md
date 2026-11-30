# ritmo-back

API do Ritmo — Bun + Postgres + Drizzle. Pronto para Vercel (Bun runtime).

## Setup local

```bash
# sobe o Postgres
bun run db:up

# aplica schema
bun run db:push

# sobe a API
bun run dev
```

API em `http://localhost:3001`.

## Deploy na Vercel

O projeto usa o **Bun framework preset**:

- `vercel.json` → `"bunVersion": "1.4.x"`
- entry → `src/server.ts` (`Bun.serve`)
- `bun.lock` (texto)

```bash
bunx vercel login
bunx vercel
# ou produção:
bun run deploy
```

No dashboard da Vercel (Project → Settings → Environment Variables), configure:

| Variável | Exemplo |
|---|---|
| `DATABASE_URL` | URL do Postgres (Neon/Supabase **pooler** recomendado) |
| `JWT_SECRET` | string longa e secreta |
| `CORS_ORIGIN` | `https://seu-front.vercel.app` (vírgula para vários) |
| `MAIL_FROM` + Resend/SMTP | igual ao local |
| `GOOGLE_CLIENT_ID` | se usar login Google |

No front, aponte `VITE_API_URL` para a URL do deploy (ex. `https://ritmo-back.vercel.app`).

Health check: `GET /health` → `{ "ok": true }`.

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
