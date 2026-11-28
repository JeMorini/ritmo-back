const corsOrigin = process.env.CORS_ORIGIN ?? 'http://localhost:5173'

export function corsHeaders(req?: Request) {
  const origin = req?.headers.get('Origin') ?? corsOrigin
  const allow =
    origin === corsOrigin || origin.startsWith('http://localhost:')
      ? origin
      : corsOrigin

  return {
    'Access-Control-Allow-Origin': allow,
    'Access-Control-Allow-Credentials': 'true',
    'Access-Control-Allow-Headers': 'Content-Type, Authorization',
    'Access-Control-Allow-Methods': 'GET,POST,PATCH,DELETE,OPTIONS',
  }
}

export function json(data: unknown, init: ResponseInit = {}, req?: Request) {
  const headers = new Headers(init.headers)
  headers.set('Content-Type', 'application/json; charset=utf-8')
  for (const [k, v] of Object.entries(corsHeaders(req))) headers.set(k, v)
  return new Response(JSON.stringify(data), { ...init, headers })
}

export function noContent(req?: Request) {
  return new Response(null, { status: 204, headers: corsHeaders(req) })
}

export async function readJson<T>(req: Request): Promise<T | null> {
  try {
    return (await req.json()) as T
  } catch {
    return null
  }
}
