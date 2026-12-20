/**
 * Draws the contributions card from GitHub's own numbers. A GitHub Action runs
 * it every day. By hand: GITHUB_TOKEN=$(gh auth token) node scripts/streak.mjs <folder>
 */
import { mkdirSync, writeFileSync } from 'node:fs'
import { card, color, text, width } from './draw.mjs'

const login = process.env.PROFILE_LOGIN ?? 'xarmzon'
const folder = process.argv[2] ?? '.'

async function ask(query) {
  const res = await fetch('https://api.github.com/graphql', {
    method: 'POST',
    headers: { authorization: `bearer ${process.env.GITHUB_TOKEN}`, 'content-type': 'application/json' },
    body: JSON.stringify({ query }),
  })
  const reply = await res.json()
  if (!res.ok || reply.errors) throw new Error(JSON.stringify(reply.errors ?? reply))
  return reply.data.user
}

/** Every day since the account was made: [date, contributions]. */
async function everyDay() {
  const first = new Date((await ask(`{user(login:"${login}"){createdAt}}`)).createdAt).getUTCFullYear()
  const now = new Date()
  const years = Array.from({ length: now.getUTCFullYear() - first + 1 }, (_, i) => first + i)
  const parts = years.map(
    (y) =>
      `y${y}:contributionsCollection(from:"${y}-01-01T00:00:00Z",to:"${y}-12-31T23:59:59Z"){contributionCalendar{weeks{contributionDays{date contributionCount}}}}`,
  )
  const user = await ask(`{user(login:"${login}"){${parts.join(' ')}}}`)
  const today = now.toISOString().slice(0, 10)
  return years
    .flatMap((y) => user[`y${y}`].contributionCalendar.weeks.flatMap((w) => w.contributionDays))
    .map((d) => [d.date, d.contributionCount])
    .filter(([date, count]) => date <= today || count > 0)
    .sort(([a], [b]) => (a < b ? -1 : 1))
}

/** The longest run of days in a row, and the run that is still going. */
export function streaks(days) {
  let run = 0
  let start = ''
  let longest = { days: 0, from: '', to: '' }
  days.forEach(([date, count], i) => {
    if (count > 0) {
      if (run === 0) start = date
      run++
      if (run > longest.days) longest = { days: run, from: start, to: date }
    } else if (i < days.length - 1) run = 0 // today may still get one
  })
  return { longest, current: run }
}

const short = (date, year) =>
  new Date(date).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: year ? 'numeric' : undefined, timeZone: 'UTC' })

function draw(days, phone) {
  const total = days.reduce((sum, [, count]) => sum + count, 0)
  const { longest, current } = streaks(days)
  const since = days.find(([, count]) => count > 0)[0].slice(0, 4)
  const dates = `${short(longest.from, longest.from.slice(0, 4) !== longest.to.slice(0, 4))} – ${short(longest.to, true)}`
  const facts = [
    [total.toLocaleString('en-US'), 'calls put through', `contributions since ${since}`, color.lime],
    [String(longest.days), longest.days === 1 ? 'day, longest streak' : 'days, longest streak', dates, color.signal],
    [String(current), current === 1 ? 'day, current streak' : 'days, current streak', current ? 'the line is open' : 'next call pending', color.paper],
  ]
  // One bar for each of the last 52 weeks (26 on phones).
  const count = phone ? 26 : 52
  const recent = days.slice(-count * 7)
  const weeks = Array.from({ length: count }, (_, i) =>
    recent.slice(i * 7, i * 7 + 7).reduce((sum, [, n]) => sum + n, 0),
  )
  const most = Math.max(...weeks, 1)
  const [w, side] = phone ? [640, 34] : [1200, 62]
  const top = phone ? 480 : 300
  const step = (w - side * 2) / count
  const bars = weeks.map((n, i) => {
    const h = n ? 8 + (n / most) * 92 : 4
    return `<rect class="bar" style="animation-delay:${(i * 0.02).toFixed(2)}s;transform-origin:0 ${top + 100}px" x="${(side + i * step).toFixed(1)}" y="${(top + 100 - h).toFixed(1)}" width="${(step - 5).toFixed(1)}" height="${h.toFixed(1)}" rx="4" fill="${n === most ? color.lime : n ? color.signal : color.rule}"/>`
  })
  const head = `<circle class="live" cx="${side + 9}" cy="62" r="9" fill="${color.signal}"/>${text('mono', 'CALLS ON THIS LINE', side + 32, 70, 21, color.lime, { spacing: 2 })}`
  const body = facts.map(([big, what, when, c], i) => {
    const x = phone ? side : side + i * 385
    const y = phone ? 168 + i * 124 : 178
    const gap = phone ? x + 290 : x
    return phone
      ? `${text('display', big, x, y, 84, c, { spacing: -1 })}${text('sans', what, gap, y - 34, 30, color.paper)}${text('mono', when, gap, y, 16, color.muted)}`
      : `${text('display', big, x, y, 88, c, { spacing: -1 })}${text('sans', what, x, y + 44, 27, color.paper)}${text('mono', when, x, y + 76, 16, color.muted)}`
  })
  const foot = text('mono', phone ? 'LAST 6 MONTHS, WEEK BY WEEK' : 'LAST 12 MONTHS, WEEK BY WEEK', side, top + 140, 15, color.muted, { spacing: 1 })
  const label = `${facts[0][0]} contributions since ${since}. Longest streak: ${longest.days} days, ${dates}. Current streak: ${current} ${current === 1 ? 'day' : 'days'}.`
  return card(w, top + 172, label, head + body.join('') + bars.join('') + foot, '.bar{animation:grow .6s ease-out both}')
}

if (import.meta.main ?? process.argv[1].endsWith('streak.mjs')) {
  const days = await everyDay()
  mkdirSync(folder, { recursive: true })
  writeFileSync(`${folder}/streak.svg`, draw(days, false))
  writeFileSync(`${folder}/streak-phone.svg`, draw(days, true))
  console.log(streaks(days), days.reduce((sum, [, n]) => sum + n, 0))
}
