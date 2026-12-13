// Vérifie que en.json et fr.json ont exactement les mêmes clés,
// que chaque texte est non vide et que les variables {{...}} sont les mêmes dans les deux langues.
// Usage : npm run check-i18n (code de sortie 1 en cas d'écart, pour bloquer l'intégration).
import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'

type Json = string | number | boolean | null | Json[] | { [key: string]: Json }

const dir = fileURLToPath(new URL('../src/i18n/locales/', import.meta.url))
const load = (lang: string): Json => JSON.parse(readFileSync(`${dir}${lang}.json`, 'utf8')) as Json

// Aplatit l'arbre : "docs.pages.0.blocks.1.text" -> valeur.
// Les tableaux comptent : une page de doc doit avoir le même nombre de blocs dans les deux langues.
function flatten(node: Json, prefix = '', out = new Map<string, Json>()): Map<string, Json> {
  if (node !== null && typeof node === 'object') {
    for (const [key, value] of Object.entries(node)) {
      flatten(value, prefix ? `${prefix}.${key}` : key, out)
    }
  } else {
    out.set(prefix, node)
  }
  return out
}

const variables = (value: Json): string =>
  typeof value === 'string'
    ? [...value.matchAll(/\{\{\s*(\w+)\s*\}\}/g)]
        .map((m) => m[1])
        .sort()
        .join(',')
    : ''

const en = flatten(load('en'))
const fr = flatten(load('fr'))
const problems: string[] = []

for (const key of en.keys()) if (!fr.has(key)) problems.push(`absente de fr.json : ${key}`)
for (const key of fr.keys()) if (!en.has(key)) problems.push(`absente de en.json : ${key}`)

for (const [key, value] of en) {
  const other = fr.get(key)
  if (other === undefined) continue
  if (value === '' || other === '') problems.push(`texte vide : ${key}`)
  if (variables(value) !== variables(other)) problems.push(`variables différentes : ${key}`)
}

if (problems.length > 0) {
  console.error(`check-i18n : ${problems.length} problème(s)\n` + problems.map((p) => `  - ${p}`).join('\n'))
  process.exit(1)
}
console.log(`check-i18n : OK (${en.size} textes dans chaque langue)`)
