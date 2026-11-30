import { and, eq, gt, isNull } from 'drizzle-orm'
import { db } from '../db'
import { passwordResets, users } from '../db/schema'
import {
  createResetToken,
  hashPassword,
  hashResetToken,
  publicUser,
  signToken,
  userFromAuthHeader,
  verifyPassword,
} from '../lib/auth'
import { googleUserFromAccessToken } from '../lib/google'
import { json, readJson } from '../lib/http'
import { sendPasswordResetEmail } from '../lib/mail'

type Body = Record<string, unknown>

function asString(v: unknown) {
  return typeof v === 'string' ? v.trim() : ''
}

export async function handleAuth(req: Request, path: string) {
  if (path === '/auth/register' && req.method === 'POST') {
    const body = await readJson<Body>(req)
    const name = asString(body?.name)
    const email = asString(body?.email).toLowerCase()
    const password = asString(body?.password)

    if (!name || !email || password.length < 8) {
      return json({ error: 'dados-invalidos' }, { status: 400 }, req)
    }

    const existing = await db.select().from(users).where(eq(users.email, email)).limit(1)
    if (existing[0]) return json({ error: 'email-em-uso' }, { status: 409 }, req)

    const passwordHash = await hashPassword(password)
    const [created] = await db
      .insert(users)
      .values({ name, email, passwordHash })
      .returning()

    const token = await signToken(created!.id)
    return json({ token, user: publicUser(created!) }, { status: 201 }, req)
  }

  if (path === '/auth/login' && req.method === 'POST') {
    const body = await readJson<Body>(req)
    const email = asString(body?.email).toLowerCase()
    const password = asString(body?.password)
    if (!email || !password) {
      return json({ error: 'dados-invalidos' }, { status: 400 }, req)
    }

    const [user] = await db.select().from(users).where(eq(users.email, email)).limit(1)
    if (!user || !(await verifyPassword(password, user.passwordHash))) {
      return json({ error: 'credenciais-invalidas' }, { status: 401 }, req)
    }

    const token = await signToken(user.id)
    return json({ token, user: publicUser(user) }, undefined, req)
  }

  if (path === '/auth/me' && req.method === 'GET') {
    const user = await userFromAuthHeader(req.headers.get('Authorization'))
    if (!user) return json({ error: 'nao-autorizado' }, { status: 401 }, req)
    return json({ user }, undefined, req)
  }

  if (path === '/auth/google' && req.method === 'POST') {
    const body = await readJson<Body>(req)
    const accessToken = asString(body?.accessToken)
    if (!accessToken) {
      return json({ error: 'dados-invalidos' }, { status: 400 }, req)
    }

    const info = await googleUserFromAccessToken(accessToken)
    if (!info) {
      return json({ error: 'credenciais-invalidas' }, { status: 401 }, req)
    }

    const [existing] = await db
      .select()
      .from(users)
      .where(eq(users.email, info.email))
      .limit(1)

    let user = existing
    if (!user) {
      const passwordHash = await hashPassword(
        `google:${info.sub}:${crypto.randomUUID()}`,
      )
      const [created] = await db
        .insert(users)
        .values({ name: info.name, email: info.email, passwordHash })
        .returning()
      user = created!
    }

    const token = await signToken(user.id)
    return json({ token, user: publicUser(user) }, undefined, req)
  }

  if (path === '/auth/forgot-password' && req.method === 'POST') {
    const body = await readJson<Body>(req)
    const email = asString(body?.email).toLowerCase()
    if (!email) return json({ error: 'dados-invalidos' }, { status: 400 }, req)

    const [user] = await db.select().from(users).where(eq(users.email, email)).limit(1)
    // Always OK to avoid email enumeration
    if (!user) return json({ ok: true }, undefined, req)

    const { token, tokenHash } = createResetToken()
    const expiresAt = new Date(Date.now() + 1000 * 60 * 60)
    await db.insert(passwordResets).values({
      userId: user.id,
      tokenHash,
      expiresAt,
    })

    const frontOrigin = (
      process.env.CORS_ORIGIN ?? 'http://localhost:5173'
    )
      .split(',')[0]!
      .trim()
    const resetUrl = `${frontOrigin}/nova-senha?token=${token}&email=${encodeURIComponent(email)}`

    try {
      await sendPasswordResetEmail(email, resetUrl)
      console.log(`[ritmo] reset e-mail enviado para ${email}`)
    } catch (err) {
      console.error('[ritmo] falha ao enviar reset e-mail', err)
      // Em dev, mantém o link no console para não travar o fluxo
      if (process.env.NODE_ENV !== 'production') {
        console.log(`[ritmo] reset link (fallback): ${resetUrl}`)
      }
    }

    return json(
      {
        ok: true,
        ...(process.env.NODE_ENV !== 'production' ? { resetToken: token } : {}),
      },
      undefined,
      req,
    )
  }

  if (path === '/auth/reset-password' && req.method === 'POST') {
    const body = await readJson<Body>(req)
    const token = asString(body?.token)
    const password = asString(body?.password)
    if (!token || password.length < 8) {
      return json({ error: 'dados-invalidos' }, { status: 400 }, req)
    }

    const tokenHash = hashResetToken(token)
    const [reset] = await db
      .select()
      .from(passwordResets)
      .where(
        and(
          eq(passwordResets.tokenHash, tokenHash),
          isNull(passwordResets.usedAt),
          gt(passwordResets.expiresAt, new Date()),
        ),
      )
      .limit(1)

    if (!reset) return json({ error: 'link-expirado' }, { status: 400 }, req)

    const passwordHash = await hashPassword(password)
    await db
      .update(users)
      .set({ passwordHash })
      .where(eq(users.id, reset.userId))
    await db
      .update(passwordResets)
      .set({ usedAt: new Date() })
      .where(eq(passwordResets.id, reset.id))

    const [user] = await db.select().from(users).where(eq(users.id, reset.userId)).limit(1)
    const authToken = await signToken(user!.id)
    return json({ token: authToken, user: publicUser(user!) }, undefined, req)
  }

  return null
}
