/** Shared drawing helpers. Text is drawn as shapes, so it looks the same everywhere. */
import { readFileSync } from 'node:fs'

const glyphs = JSON.parse(readFileSync(new URL('./glyphs.json', import.meta.url), 'utf8'))

export const color = {
  deep: '#08100B',
  ink: '#0E1712',
  panel: '#18221D',
  rule: '#2C3B31',
  paper: '#EEF0E4',
  muted: '#9FB0A5',
  lime: '#C8F25A',
  signal: '#22D46B',
}

/** Width of a line of text. Fonts: display, sans, mono. */
export function width(font, text, size, spacing = 0) {
  return [...text].reduce((sum, c) => sum + (glyphs[font][c][0] * size) / 100 + spacing, -spacing)
}

/** A line of text with its baseline at x, y. */
export function text(font, line, x, y, size, fill, { spacing = 0, anchor = 'start' } = {}) {
  const shift = { start: 0, middle: 0.5, end: 1 }[anchor] * width(font, line, size, spacing)
  let at = 0
  const shapes = [...line].map((c) => {
    const [advance, d] = glyphs[font][c]
    const shape = d && `<path transform="translate(${at.toFixed(1)})" d="${d}"/>`
    at += advance + (spacing * 100) / size
    return shape
  })
  return `<g fill="${fill}" transform="translate(${(x - shift).toFixed(1)} ${y}) scale(${size / 100})">${shapes.join('')}</g>`
}

/** A finished card: rounded, dark, with a title for screen readers. */
export function card(w, h, title, body, style = '') {
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" role="img" aria-label="${title}">
<title>${title}</title>
<style>@media (prefers-reduced-motion:no-preference){.live{animation:pulse 2s ease-in-out infinite}${style}}@keyframes pulse{50%{opacity:.35}}@keyframes draw{from{stroke-dashoffset:100}}@keyframes grow{from{transform:scaleY(0)}}@keyframes lit{from{opacity:0}}</style>
<rect x="1.5" y="1.5" width="${w - 3}" height="${h - 3}" rx="32" fill="${color.ink}" stroke="${color.rule}" stroke-width="3"/>
${body}
</svg>
`
}
