// Builds a read-only SQL check listing every database function and table the app uses
// that is missing in the connected Supabase project. Run: node scripts/check-schema.mjs
// then paste the printed SQL into the Supabase SQL editor. Any rows returned are gaps.
import { readdirSync, readFileSync, statSync } from 'node:fs'
import { join } from 'node:path'

function files(dir) {
  return readdirSync(dir).flatMap((name) => {
    const path = join(dir, name)
    return statSync(path).isDirectory() ? files(path) : /\.(ts|tsx)$/.test(name) && !/\.test\./.test(name) ? [path] : []
  })
}

const source = files('src').map((file) => readFileSync(file, 'utf8')).join('\n')
const rpcs = [...new Set([...source.matchAll(/\.rpc\(\s*['"]([a-z_]+)['"]/g)].map((match) => match[1]))].sort()
const buckets = new Set([...source.matchAll(/storage\s*\.from\(\s*['"]([a-z_-]+)['"]/g)].map((match) => match[1]))
const tables = [...new Set([...source.matchAll(/\.from\(\s*['"]([a-z_]+)['"]\s*\)/g)].map((match) => match[1]))].filter((name) => !buckets.has(name)).sort()
const list = (names) => names.map((name) => `('${name}')`).join(', ')

console.log(`-- SHY schema check: rows returned = missing in this database
select 'function' as kind, name from (values ${list(rpcs)}) as expected(name)
where not exists (select 1 from pg_proc p where p.pronamespace = 'public'::regnamespace and p.proname = expected.name)
union all
select 'table or view', name from (values ${list(tables)}) as expected(name)
where to_regclass('public.' || expected.name) is null
union all
select 'storage bucket', name from (values ${list([...buckets].sort())}) as expected(name)
where not exists (select 1 from storage.buckets b where b.id = expected.name)
order by 1, 2;`)
