// Regenerates docs/CREATING_SCENARIOS.md and docs/scenario-template.json from the app's own data.
// Run: node scripts/make-guide-md.mjs
import { writeFileSync, mkdirSync } from 'node:fs'
import { guide, guideTitle } from '../src/data/scenarioGuide.js'
import { scenarioTemplate } from '../src/data/scenarioTemplate.js'

const esc = (s) => s.replace(/\|/g, '\\|')
const out = [`# ${guideTitle}`, '']
for (const b of guide) {
  if (b.type === 'h2') out.push(`## ${b.text}`, '')
  else if (b.type === 'p') out.push(b.text, '')
  else if (b.type === 'ul') out.push(...b.items.map((x) => `- ${x}`), '')
  else if (b.type === 'ol') out.push(...b.items.map((x, i) => `${i + 1}. ${x}`), '')
  else if (b.type === 'code') out.push('```json', b.text, '```', '')
  else if (b.type === 'table') {
    out.push(`| ${b.head.join(' | ')} |`, `| ${b.head.map(() => '---').join(' | ')} |`)
    b.rows.forEach((r) => out.push(`| ${r.map(esc).join(' | ')} |`))
    out.push('')
  }
}
mkdirSync('docs', { recursive: true })
writeFileSync('docs/CREATING_SCENARIOS.md', out.join('\n'))
writeFileSync('docs/scenario-template.json', JSON.stringify(scenarioTemplate, null, 2) + '\n')
console.log('written')
