import { handleRequest } from './handler'

const port = Number(process.env.PORT ?? 3001)

/**
 * Entry Vercel (Bun framework preset) + local.
 * Vercel detecta `src/server.ts` + Bun.serve() quando `bunVersion` está no vercel.json.
 * `port` só vale no local.
 */
Bun.serve({
  port,
  fetch: handleRequest,
})

if (!process.env.VERCEL) {
  console.log(`ritmo-back listening on http://localhost:${port}`)
}
