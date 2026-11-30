import { handleRequest } from './handler'

const port = Number(process.env.PORT ?? 3001)

Bun.serve({
  port,
  fetch: handleRequest,
})

if (!process.env.VERCEL) {
  console.log(`ritmo-back listening on http://localhost:${port}`)
}
