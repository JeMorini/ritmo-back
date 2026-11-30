function allowedOrigins(): string[] {
  const raw = process.env.CORS_ORIGIN ?? 'http://localhost:5173'
  return raw
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean)
}

export function corsHeaders(req?: Request) {
  const origins = allowedOrigins()
  const requestOrigin = req?.headers.get('Origin') ?? ''
  const allow =
    origins.includes(requestOrigin) ||
    requestOrigin.startsWith('http://localhost:') ||
    requestOrigin.startsWith('http://127.0.0.1:')
      ? requestOrigin || origins[0]!
      : origins[0]!

  return {
    'Access-Control-Allow-Origin': allow,
    'Access-Control-Allow-Credentials': 'true',
    'Access-Control-Allow-Headers': 'Content-Type, Authorization',
    'Access-Control-Allow-Methods': 'GET,POST,PATCH,DELETE,OPTIONS',
  }
}

export function json(data: unknown, init: ResponseInit = {}, req?: Request) {
  const headers = new Headers()
  headers.set('Content-Type', 'application/json; charset=utf-8')
  for (const [k, v] of Object.entries(corsHeaders(req))) headers.set(k, v)
  const { headers: _ignored, ...rest } = init
  return new Response(JSON.stringify(data), { ...rest, headers })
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
