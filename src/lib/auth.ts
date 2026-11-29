import { createHash, randomBytes } from 'node:crypto'
import { eq } from 'drizzle-orm'
import { SignJWT, jwtVerify } from 'jose'
import { db } from '../db'
import { users } from '../db/schema'
import { initialsFromName } from './week'

const encoder = new TextEncoder()

function jwtSecret() {
  const secret = process.env.JWT_SECRET
  if (!secret) throw new Error('JWT_SECRET is required')
  return encoder.encode(secret)
}

export type AuthUser = {
  id: string
  name: string
  email: string
  initials: string
}

export async function hashPassword(password: string) {
  return Bun.password.hash(password, { algorithm: 'bcrypt', cost: 10 })
}

export async function verifyPassword(password: string, hash: string) {
  return Bun.password.verify(password, hash)
}

export async function signToken(userId: string) {
  return new SignJWT({ sub: userId })
    .setProtectedHeader({ alg: 'HS256' })
    .setIssuedAt()
    .setExpirationTime('30d')
    .sign(jwtSecret())
}

export async function verifyToken(token: string) {
  const { payload } = await jwtVerify(token, jwtSecret())
  if (typeof payload.sub !== 'string') return null
  return payload.sub
}

export function publicUser(row: typeof users.$inferSelect): AuthUser {
  return {
    id: row.id,
    name: row.name,
    email: row.email,
    initials: initialsFromName(row.name),
  }
}

export async function userFromAuthHeader(header: string | null) {
  if (!header?.startsWith('Bearer ')) return null
  const token = header.slice(7).trim()
  if (!token) return null

  // JWT inválido/expirado → null (401). Falha de DB propaga → 500 (não desloga no front).
  let userId: string
  try {
    const id = await verifyToken(token)
    if (!id) return null
    userId = id
  } catch {
    return null
  }

  const [user] = await db.select().from(users).where(eq(users.id, userId)).limit(1)
  return user ? publicUser(user) : null
}

export function createResetToken() {
  const token = randomBytes(32).toString('hex')
  const tokenHash = createHash('sha256').update(token).digest('hex')
  return { token, tokenHash }
}

export function hashResetToken(token: string) {
  return createHash('sha256').update(token).digest('hex')
}
