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
SMTP_HOST=smtp.gmail.com
SMTP_PORT=587
SMTP_SECURE=false
SMTP_USER=
SMTP_PASS=
MAIL_FROM=Ritmo <seu@email.com>
```

Versão final hospedada [https://ritmo-front.vercel.app/](https://ritmo-front.vercel.app/)
