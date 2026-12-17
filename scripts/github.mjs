// Saves a copy of the GitHub activity, so the page has numbers even if the live request fails.
// Runs before every build (see "prebuild" in package.json).
import { readFile, writeFile } from 'node:fs/promises'

const file = new URL('../src/github.json', import.meta.url)
try {
  const res = await fetch('https://github-contributions-api.jogruber.de/v4/T0ny-dev', { signal: AbortSignal.timeout(15000) })
  if (!res.ok) throw new Error(`HTTP ${res.status}`)
  const { contributions } = await res.json()
  const today = new Date().toISOString().slice(0, 10)
  const days = contributions.filter(d => d.date <= today).sort((a, b) => (a.date < b.date ? -1 : 1))
  const first = days.findIndex(d => d.count)
  await writeFile(file, JSON.stringify({ start: days[first].date, counts: days.slice(first).map(d => d.count) }))
  console.log(`GitHub activity saved up to ${today}`)
} catch (err) {
  await readFile(file) // stops the build only if there is no saved copy at all
  console.warn(`GitHub activity not updated (${err.message}); using the saved copy`)
}
