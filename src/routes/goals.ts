import { and, eq, sql } from 'drizzle-orm'
import { db } from '../db'
import { completions, goals } from '../db/schema'
import type { AuthUser } from '../lib/auth'
import { json, readJson } from '../lib/http'
import { getWeekSnapshot } from '../services/week'
import { weekBounds } from '../lib/week'

type Body = Record<string, unknown>

function asString(v: unknown) {
  return typeof v === 'string' ? v.trim() : ''
}

function asTarget(v: unknown) {
  const n = typeof v === 'number' ? v : Number(v)
  return Number.isInteger(n) ? n : NaN
}

export async function handleGoals(req: Request, path: string, user: AuthUser) {
  if (path === '/goals' && req.method === 'GET') {
    const week = await getWeekSnapshot(user.id)
    return json({ goals: week.goals }, undefined, req)
  }

  if (path === '/goals' && req.method === 'POST') {
    const body = await readJson<Body>(req)
    const name = asString(body?.name)
    const target = asTarget(body?.target)

    if (!name) return json({ error: 'nome-vazio' }, { status: 400 }, req)
    if (target < 1 || target > 7) {
      return json({ error: 'numero-fora' }, { status: 400 }, req)
    }

    const dup = await db
      .select()
      .from(goals)
      .where(
        and(
          eq(goals.userId, user.id),
          sql`lower(${goals.name}) = ${name.toLowerCase()}`,
        ),
      )
      .limit(1)
    if (dup[0]) return json({ error: 'nome-repetido' }, { status: 409 }, req)

    const [created] = await db
      .insert(goals)
      .values({ userId: user.id, name, target })
      .returning()

    return json(
      {
        goal: {
          id: created!.id,
          name: created!.name,
          target: created!.target,
          done: 0,
          createdAt: created!.createdAt.toISOString(),
        },
      },
      { status: 201 },
      req,
    )
  }

  const match = path.match(/^\/goals\/([^/]+)$/)
  if (match) {
    const goalId = match[1]!

    if (req.method === 'PATCH') {
      const body = await readJson<Body>(req)
      const name = asString(body?.name)
      const target = asTarget(body?.target)

      const [current] = await db
        .select()
        .from(goals)
        .where(and(eq(goals.id, goalId), eq(goals.userId, user.id)))
        .limit(1)
      if (!current) return json({ error: 'nao-encontrado' }, { status: 404 }, req)

      if (!name) return json({ error: 'nome-vazio' }, { status: 400 }, req)
      if (target < 1 || target > 7) {
        return json({ error: 'numero-fora' }, { status: 400 }, req)
      }

      const { start, end } = weekBounds()
      const startIso = start.toISOString()
      const endIso = end.toISOString()
      const [doneRow] = await db
        .select({ count: sql<number>`count(*)::int` })
        .from(completions)
        .where(
          and(
            eq(completions.goalId, goalId),
            sql`${completions.completedAt} >= ${startIso}::timestamptz`,
            sql`${completions.completedAt} < ${endIso}::timestamptz`,
          ),
        )
      const done = Number(doneRow?.count ?? 0)
      if (target < done) {
        return json({ error: 'quantidade-menor' }, { status: 400 }, req)
      }

      const dup = await db
        .select()
        .from(goals)
        .where(
          and(
            eq(goals.userId, user.id),
            sql`lower(${goals.name}) = ${name.toLowerCase()}`,
            sql`${goals.id} <> ${goalId}`,
          ),
        )
        .limit(1)
      if (dup[0]) return json({ error: 'nome-repetido' }, { status: 409 }, req)

      const [updated] = await db
        .update(goals)
        .set({ name, target })
        .where(eq(goals.id, goalId))
        .returning()

      return json(
        {
          goal: {
            id: updated!.id,
            name: updated!.name,
            target: updated!.target,
            done,
            createdAt: updated!.createdAt.toISOString(),
          },
        },
        undefined,
        req,
      )
    }

    if (req.method === 'DELETE') {
      const [current] = await db
        .select()
        .from(goals)
        .where(and(eq(goals.id, goalId), eq(goals.userId, user.id)))
        .limit(1)
      if (!current) return json({ error: 'nao-encontrado' }, { status: 404 }, req)

      await db.delete(goals).where(eq(goals.id, goalId))
      return json({ ok: true }, undefined, req)
    }
  }

  return null
}
