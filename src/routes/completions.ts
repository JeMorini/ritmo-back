import { and, eq, sql } from 'drizzle-orm'
import { db } from '../db'
import { completions, goals } from '../db/schema'
import type { AuthUser } from '../lib/auth'
import { json, readJson } from '../lib/http'
import { weekBounds } from '../lib/week'

type Body = Record<string, unknown>

export async function handleCompletions(
  req: Request,
  path: string,
  user: AuthUser,
) {
  if (path === '/completions' && req.method === 'POST') {
    const body = await readJson<Body>(req)
    const goalId = typeof body?.goalId === 'string' ? body.goalId : ''
    if (!goalId) return json({ error: 'dados-invalidos' }, { status: 400 }, req)

    const [goal] = await db
      .select()
      .from(goals)
      .where(and(eq(goals.id, goalId), eq(goals.userId, user.id)))
      .limit(1)
    if (!goal) return json({ error: 'nao-encontrado' }, { status: 404 }, req)

    const { start, end } = weekBounds()
    const startIso = start.toISOString()
    const endIso = end.toISOString()
    const [{ count }] = await db
      .select({ count: sql<number>`count(*)::int` })
      .from(completions)
      .where(
        and(
          eq(completions.goalId, goalId),
          sql`${completions.completedAt} >= ${startIso}::timestamptz`,
          sql`${completions.completedAt} < ${endIso}::timestamptz`,
        ),
      )
    const done = Number(count)
    if (done >= goal.target) {
      return json({ error: 'meta-fechada' }, { status: 400 }, req)
    }

    const [created] = await db
      .insert(completions)
      .values({ userId: user.id, goalId })
      .returning()

    return json(
      {
        completion: {
          id: created!.id,
          goalId: created!.goalId,
          goalName: goal.name,
          at: created!.completedAt.toISOString(),
        },
        done: done + 1,
        target: goal.target,
      },
      { status: 201 },
      req,
    )
  }

  const match = path.match(/^\/completions\/([^/]+)$/)
  if (match && req.method === 'DELETE') {
    const completionId = match[1]!
    const [row] = await db
      .select()
      .from(completions)
      .where(and(eq(completions.id, completionId), eq(completions.userId, user.id)))
      .limit(1)
    if (!row) return json({ error: 'nao-encontrado' }, { status: 404 }, req)

    await db.delete(completions).where(eq(completions.id, completionId))
    return json({ ok: true }, undefined, req)
  }

  return null
}
