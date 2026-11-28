import { and, asc, desc, eq, sql } from 'drizzle-orm'
import { db } from '../db'
import { completions, goals } from '../db/schema'
import { weekBounds } from '../lib/week'

export async function getWeekSnapshot(userId: string) {
  const { start, end } = weekBounds()
  const startIso = start.toISOString()
  const endIso = end.toISOString()

  const goalRows = await db
    .select({
      id: goals.id,
      name: goals.name,
      target: goals.target,
      createdAt: goals.createdAt,
    })
    .from(goals)
    .where(eq(goals.userId, userId))
    .orderBy(asc(goals.createdAt))

  const doneRows = await db
    .select({
      goalId: completions.goalId,
      done: sql<number>`count(*)::int`,
    })
    .from(completions)
    .where(
      and(
        eq(completions.userId, userId),
        sql`${completions.completedAt} >= ${startIso}::timestamptz`,
        sql`${completions.completedAt} < ${endIso}::timestamptz`,
      ),
    )
    .groupBy(completions.goalId)

  const doneMap = new Map(doneRows.map((r) => [r.goalId, Number(r.done)]))

  const completionRows = await db
    .select({
      id: completions.id,
      goalId: completions.goalId,
      goalName: goals.name,
      at: completions.completedAt,
    })
    .from(completions)
    .innerJoin(goals, eq(goals.id, completions.goalId))
    .where(
      and(
        eq(completions.userId, userId),
        sql`${completions.completedAt} >= ${startIso}::timestamptz`,
        sql`${completions.completedAt} < ${endIso}::timestamptz`,
      ),
    )
    .orderBy(desc(completions.completedAt))

  return {
    weekStart: startIso,
    weekEnd: endIso,
    goals: goalRows.map((g) => ({
      id: g.id,
      name: g.name,
      target: g.target,
      done: doneMap.get(g.id) ?? 0,
      createdAt: g.createdAt.toISOString(),
    })),
    completions: completionRows.map((c) => ({
      id: c.id,
      goalId: c.goalId,
      goalName: c.goalName,
      at: c.at.toISOString(),
    })),
  }
}
