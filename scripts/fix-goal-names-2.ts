import postgres from 'postgres'

const sql = postgres(process.env.DATABASE_URL!)

await sql`
  update goals
  set name = ${'Acordar às 6h'}
  where id = ${'a3c6e095-b36e-4944-ae52-1d79ad64683e'}
`
await sql`
  update goals
  set name = ${'Beber 2 litros de água'}
  where id = ${'51798754-7dc9-438e-a637-fd5c151a6a7d'}
`

const rows = await sql`select id, name from goals order by created_at`
for (const row of rows) console.log(row.name)
await sql.end()
