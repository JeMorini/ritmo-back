import { userFromAuthHeader } from './lib/auth'
import { corsHeaders, json, noContent } from './lib/http'
import { handleAuth } from './routes/auth'
import { handleCompletions } from './routes/completions'
import { handleGoals } from './routes/goals'
import { getWeekSnapshot } from './services/week'

const port = Number(process.env.PORT ?? 3001)

Bun.serve({
  port,
  async fetch(req) {
    const url = new URL(req.url)
    const path = url.pathname

    if (req.method === 'OPTIONS') return noContent(req)

    if (path === '/health' && req.method === 'GET') {
      return json({ ok: true }, undefined, req)
    }

    try {
      const authRes = await handleAuth(req, path)
      if (authRes) return authRes

      const user = await userFromAuthHeader(req.headers.get('Authorization'))
      if (!user) {
        if (
          path.startsWith('/goals') ||
          path.startsWith('/completions') ||
          path === '/week'
        ) {
          return json({ error: 'nao-autorizado' }, { status: 401 }, req)
        }
        return json({ error: 'nao-encontrado' }, { status: 404 }, req)
      }

      if (path === '/week' && req.method === 'GET') {
        const week = await getWeekSnapshot(user.id)
        return json(week, undefined, req)
      }

      const goalsRes = await handleGoals(req, path, user)
      if (goalsRes) return goalsRes

      const completionsRes = await handleCompletions(req, path, user)
      if (completionsRes) return completionsRes

      return json({ error: 'nao-encontrado' }, { status: 404 }, req)
    } catch (err) {
      console.error('[ritmo] error', err)
      return json({ error: 'erro-interno' }, { status: 500 }, req)
    }
  },
})

console.log(`ritmo-back listening on http://localhost:${port}`)
