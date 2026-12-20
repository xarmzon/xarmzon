/**
 * Draws the "What should I plug in?" switchboard. Change the list below, then
 * run: node scripts/tools.mjs
 */
import { writeFileSync } from 'node:fs'
import { card, color, text, width } from './draw.mjs'

const heading = 'What should I plug in?'
const hint = 'You say what you need. I patch in the right tools.'
const needs = [
  ['An API that keeps up', ['Go', 'C#', 'ASP.NET Core', 'TypeScript', 'Node.js']],
  ['Screens people enjoy', ['Angular', 'React', 'Next.js', 'TanStack', 'Tailwind CSS']],
  ['Work that runs itself', ['AWS Lambda', 'SQS', 'SNS', 'API Gateway']],
  ['Data you can trust', ['PostgreSQL', 'SQL Server', 'MongoDB', 'Redis']],
  ['A Zoho that fits you', ['Deluge', 'CRM widgets', 'Sigma', 'Desk']],
  ['A site you can edit', ['WordPress', 'PHP']],
]
const colors = [color.lime, color.signal, color.paper]
const style = '.cable{stroke-dasharray:100;animation:draw .8s ease-out both}.tool{animation:lit .4s ease-out both}'

function jack(x, y, c, r = 17) {
  return `<circle cx="${x}" cy="${y}" r="${r}" fill="${color.panel}" stroke="${color.rule}" stroke-width="4"/><circle cx="${x}" cy="${y}" r="${r / 2}" fill="${c}"/>`
}

/** Tool names in pills, moving to a new row when they pass maxX. */
function pills(tools, x, y, size, maxX, delay) {
  const pad = size * 0.8
  const high = size * 2.1
  let at = x
  let row = 0
  const drawn = tools.map((tool) => {
    const w = width('mono', tool, size) + pad * 2
    if (at + w > maxX) {
      at = x
      row++
    }
    const top = y + row * (high + 10)
    const pill = `<rect x="${at}" y="${top - high / 2}" width="${w.toFixed(1)}" height="${high}" rx="${high / 2}" fill="${color.panel}" stroke="${color.rule}" stroke-width="2.5"/>${text('mono', tool, at + pad, top + size * 0.37, size, color.paper)}`
    at += w + 10
    return pill
  })
  return { svg: `<g class="tool" style="animation-delay:${delay}s">${drawn.join('')}</g>`, rows: row + 1 }
}

function wide() {
  const body = needs.map(([need, tools], i) => {
    const y = 190 + i * 74
    const c = colors[i % 3]
    const from = 92 + width('display', need, 31) + 18
    return `${jack(62, y, c)}${text('display', need, 92, y + 11, 31, color.paper)}
<path class="cable" style="animation-delay:${0.2 + i * 0.15}s" pathLength="100" d="M${from.toFixed(0)} ${y}H486" fill="none" stroke="${c}" stroke-width="6" stroke-linecap="round"/>
${jack(486, y, c, 13)}${pills(tools, 516, y, 17, 1176, 0.7 + i * 0.15).svg}`
  })
  return card(1200, 190 + needs.length * 74, label(), head(62, 78, 46, 25, 118) + body.join('\n'), style)
}

function tall() {
  let y = 200
  const body = needs.map(([need, tools], i) => {
    const c = colors[i % 3]
    const drawn = pills(tools, 92, y + 60, 23, 620, 0.5 + i * 0.15)
    const end = y + 60 + (drawn.rows - 1) * 58
    const svg = `<path class="cable" style="animation-delay:${0.2 + i * 0.15}s" pathLength="100" d="M50 ${y}V${end - 20}Q50 ${end} 70 ${end}H88" fill="none" stroke="${c}" stroke-width="6" stroke-linecap="round"/>${jack(50, y, c)}${text('display', need, 84, y + 13, 37, color.paper)}${drawn.svg}`
    y = end + 84
    return svg
  })
  return card(640, y - 24, label(), head(34, 78, 46, 23, 120) + body.join('\n'), style)
}

const head = (x, y, size, small, y2) =>
  text('display', heading, x, y, size, color.lime) + text('sans', hint, x, y2, small, color.muted)
const label = () => `${heading} ${needs.map(([n, t]) => `${n}: ${t.join(', ')}.`).join(' ')}`

writeFileSync('tools.svg', wide())
writeFileSync('tools-phone.svg', tall())
