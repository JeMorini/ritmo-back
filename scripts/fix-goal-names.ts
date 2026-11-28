import postgres from 'postgres'

const sql = postgres(
  process.env.DATABASE_URL ||
    'postgres://postgres:postgres@localhost:5432/ritmo',
)

const rows = await sql<{ id: string; name: string }[]>`
  select id, name from goals order by created_at
`

console.log('before:')
for (const row of rows) console.log(`- ${row.id}: ${JSON.stringify(row.name)}`)

const replacements: Array<[RegExp, string]> = [
  [/Praticar exerc.?cio/i, 'Praticar exercício'],
  [/Ler 20 p.?ginas do livro do clube/i, 'Ler 20 páginas do livro do clube'],
  [/Acordar.?s 6h/i, 'Acordar às 6h'],
  [/Beber 2 litros de.?gua/i, 'Beber 2 litros de água'],
  [/Estudar ingl.?s/i, 'Estudar inglês'],
  [/Ligar para a v.?/i, 'Ligar para a vó'],
]

for (const row of rows) {
  let next = row.name
  for (const [re, good] of replacements) {
    if (re.test(next)) next = good
  }
  if (next !== row.name) {
    await sql`update goals set name = ${next} where id = ${row.id}`
    console.log(`fixed: ${JSON.stringify(row.name)} → ${JSON.stringify(next)}`)
  }
}

const after = await sql<{ id: string; name: string }[]>`
  select id, name from goals order by created_at
`
console.log('after:')
for (const row of after) console.log(`- ${JSON.stringify(row.name)}`)

await sql.end()
