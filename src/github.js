/* GitHub activity: paints the saved copy first, then the live data when the section is near. */
import saved from './github.json'

const box = document.querySelector('#github')
const grid = box.querySelector('.calendar')
const set = (id, n) => { box.querySelector(id).textContent = n.toLocaleString('en-US') }
const pad = n => String(n).padStart(2, '0')
const iso = d => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`

const [y, m, d] = saved.start.split('-').map(Number)
let days = saved.counts.map((count, i) => ({ date: iso(new Date(y, m - 1, d + i)), count }))

function paint() {
  let run = 0, longest = 0, total = 0
  for (const { count } of days) {
    run = count ? run + 1 : 0
    longest = Math.max(longest, run)
    total += count
  }
  // A streak is still alive if today has no commits yet
  let i = days.length - 1, current = 0
  if (!days[i].count) i--
  while (i >= 0 && days[i].count) { current++; i-- }
  set('#gh-total', total)
  set('#gh-current', current)
  set('#gh-longest', longest)
  box.querySelector('#gh-current').parentElement.hidden = current < 2 // no streak, no number

  const [ly, lm, ld] = days.at(-1).date.split('-').map(Number)
  const weekday = new Date(ly, lm - 1, ld).getDay()
  const weeks = innerWidth < 760 ? 26 : 53
  const shown = days.slice(-((weeks - 1) * 7 + weekday + 1))
  grid.setAttribute('viewBox', `0 0 ${weeks * 14 - 3} 95`)
  grid.innerHTML = shown.map(({ count }, n) => {
    const level = count === 0 ? 0 : count < 3 ? 1 : count < 7 ? 2 : count < 12 ? 3 : 4
    return `<rect class="l${level}" x="${Math.floor(n / 7) * 14}" y="${(n % 7) * 14}" width="11" height="11" rx="2.5"/>`
  }).join('')
}
paint()

let wide = innerWidth >= 760
addEventListener('resize', () => { if (wide !== (wide = innerWidth >= 760)) paint() })

const near = new IntersectionObserver(async ([e]) => {
  if (!e.isIntersecting) return
  near.disconnect()
  try {
    const res = await fetch('https://github-contributions-api.jogruber.de/v4/T0ny-dev')
    const { contributions } = await res.json()
    const today = iso(new Date())
    const live = contributions.filter(c => c.date >= saved.start && c.date <= today).sort((a, b) => (a.date < b.date ? -1 : 1))
    if (live.length >= days.length) { days = live; paint() }
  } catch { /* the saved copy stays */ }
}, { rootMargin: '600px' })
near.observe(box)
