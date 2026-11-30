import { and, eq, sql } from 'drizzle-orm'
import { db } from '../db'
import { completions, goals } from '../db/schema'
import type { AuthUser } from '../lib/auth'
import { json, readJson } from '../lib/http'
import { weekBounds } from '../lib/week'

type Body = Record<string, unknown>

function dayBounds(date = new Date()) {
  const start = new Date(date)
  start.setHours(0, 0, 0, 0)
  const end = new Date(start)
  end.setDate(start.getDate() + 1)
  return { start, end }
}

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

    const { start: weekStart, end: weekEnd } = weekBounds()
    const weekStartIso = weekStart.toISOString()
    const weekEndIso = weekEnd.toISOString()
    const { start: dayStart, end: dayEnd } = dayBounds()
    const dayStartIso = dayStart.toISOString()
    const dayEndIso = dayEnd.toISOString()

    const [weekRow] = await db
      .select({ count: sql<number>`count(*)::int` })
      .from(completions)
      .where(
        and(
          eq(completions.goalId, goalId),
          sql`${completions.completedAt} >= ${weekStartIso}::timestamptz`,
          sql`${completions.completedAt} < ${weekEndIso}::timestamptz`,
        ),
      )
    const done = Number(weekRow?.count ?? 0)

    // Figma · já fechada em outro aparelho/aba — prioridade sobre “já marcou hoje”
    if (done >= goal.target) {
      return json({ error: 'meta-fechada' }, { status: 409 }, req)
    }

    // 1 marca por dia (evita 2 abas marcando no mesmo dia)
    const [todayRow] = await db
      .select({ todayCount: sql<number>`count(*)::int` })
      .from(completions)
      .where(
        and(
          eq(completions.goalId, goalId),
          sql`${completions.completedAt} >= ${dayStartIso}::timestamptz`,
          sql`${completions.completedAt} < ${dayEndIso}::timestamptz`,
        ),
      )
    if (Number(todayRow?.todayCount ?? 0) > 0) {
      return json({ error: 'ja-marcada-hoje' }, { status: 409 }, req)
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
