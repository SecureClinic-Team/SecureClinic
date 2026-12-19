// Vérifie les traductions : node scripts/check-i18n.mjs
// 1. l'anglais et l'arabe ont les mêmes textes, avec les mêmes {mots} ;
// 2. chaque t('…') écrit dans le code existe dans les deux langues.
import { readdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'

const source = readFileSync('src/i18n/translations.ts', 'utf8')
const read = (lang) => {
  const block = source.split(new RegExp(`^  ${lang}: \\{$`, 'm'))[1].split(/^  \},?$/m)[0]
  const entries = [...block.matchAll(/^\s*(['"])(.+?)\1: (['"])(.+)\3,$/gm)]
  return new Map(entries.map((m) => [m[2].replace(/\\'/g, "'"), m[4]]))
}
const en = read('en')
const ar = read('ar')
const words = (text) => (text.match(/\{\w+\}/g) ?? []).sort().join()
let problems = 0
const report = (message) => {
  problems += 1
  console.log(message)
}

for (const key of en.keys()) if (!ar.has(key)) report(`Manque en arabe : ${key}`)
for (const key of ar.keys()) if (!en.has(key)) report(`Manque en anglais : ${key}`)
for (const [lang, map] of [['en', en], ['ar', ar]])
  for (const [key, value] of map) if (words(key) !== words(value)) report(`{mots} différents (${lang}) : ${key}`)

function files(dir) {
  return readdirSync(dir, { withFileTypes: true }).flatMap((entry) =>
    entry.isDirectory() ? files(join(dir, entry.name)) : /\.tsx?$/.test(entry.name) && !entry.name.includes('test') ? [join(dir, entry.name)] : [],
  )
}
for (const file of files('src')) {
  const code = readFileSync(file, 'utf8')
  for (const m of code.matchAll(/\bt\(\s*(['"])((?:\\.|(?!\1).)*)\1/g)) {
    const key = m[2].replace(/\\'/g, "'")
    if (!en.has(key)) report(`Texte sans traduction : « ${key} » (${file})`)
  }
}

console.log(problems === 0 ? `Traductions complètes : ${en.size} textes.` : `${problems} problème(s).`)
process.exit(problems === 0 ? 0 : 1)
