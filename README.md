# ritmo-back

```bash
cp .env.example .env
bun run db:up
bun run db:push
bun run dev
```

API em `http://localhost:3001`.

## .env

```env
DATABASE_URL=postgres://ritmo:ritmo@localhost:5432/ritmo
JWT_SECRET=ritmo-dev-secret-change-me
PORT=3001
CORS_ORIGIN=http://localhost:5173

# E-mail (escolha UMA opção)
# Opção A — Resend
RESEND_API_KEY=
MAIL_FROM=Ritmo <onboarding@resend.dev>

# Opção B — SMTP
# SMTP_HOST=smtp.gmail.com
# SMTP_PORT=587
# SMTP_SECURE=false
# SMTP_USER=
# SMTP_PASS=
# MAIL_FROM=Ritmo <seu@email.com>

# GOOGLE_CLIENT_ID=
```
