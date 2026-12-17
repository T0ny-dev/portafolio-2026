const $ = s => document.querySelector(s)
const $$ = s => [...document.querySelectorAll(s)]
const root = document.documentElement
const still = matchMedia('(prefers-reduced-motion: reduce)')

/* Language. English lives in the HTML, Spanish in data-es / data-es-alt / data-es-label. */
const texts = $$('[data-es]').map(el => ({ el, en: el.textContent, es: el.dataset.es }))
const attrs = [
  ...$$('[data-es-alt]').map(el => ({ el, name: 'alt', en: el.alt, es: el.dataset.esAlt })),
  ...$$('[data-es-label]').map(el => ({ el, name: 'aria-label', en: el.getAttribute('aria-label'), es: el.dataset.esLabel })),
]
const langBtn = $('#lang'), lamp = $('#lamp'), desk = $('.desk')
const LAMP = { en: ['Turn on the light', 'Turn off the light'], es: ['Prender la luz', 'Apagar la luz'] }
let lang = 'en'
const paintLamp = () => { lamp.textContent = LAMP[lang][+desk.classList.contains('on')] }

function setLang(next) {
  lang = next
  root.lang = lang
  document.title = lang === 'es' ? 'Tony Rodríguez, constructor compulsivo' : 'Tony Rodríguez, compulsive builder'
  texts.forEach(t => { t.el.textContent = t[lang] })
  attrs.forEach(a => a.el.setAttribute(a.name, a[lang]))
  $('#cv').href = `/Antonio-Rodriguez-CV-${lang.toUpperCase()}.pdf`
  langBtn.textContent = lang === 'en' ? 'ES' : 'EN'
  langBtn.setAttribute('aria-label', lang === 'en' ? 'Cambiar a español' : 'Switch to English')
  paintLamp()
}
langBtn.addEventListener('click', () => {
  setLang(lang === 'en' ? 'es' : 'en')
  try { localStorage.setItem('lang', lang) } catch {}
})
try { if (localStorage.getItem('lang') === 'es') setLang('es') } catch {}

lamp.addEventListener('click', () => { desk.classList.toggle('on'); paintLamp() })

/* Drawing style: changes the cat and the colors of the forest */
const looks = $$('[data-set-look]')
const saved = (() => { try { return localStorage.getItem('look') } catch {} })()
if (looks.some(b => b.dataset.setLook === saved)) {
  root.dataset.look = saved
  looks.forEach(b => b.setAttribute('aria-pressed', b.dataset.setLook === saved))
}
looks.forEach(b => b.addEventListener('click', () => {
  root.dataset.look = b.dataset.setLook
  looks.forEach(x => x.setAttribute('aria-pressed', x === b))
  try { localStorage.setItem('look', b.dataset.setLook) } catch {}
  dispatchEvent(new CustomEvent('lookchange', { detail: b.dataset.setLook }))
}))

/* Videos open here; without JavaScript the links go to YouTube */
const player = $('#player'), frame = $('#frame')
$$('[data-video], [data-embed]').forEach(a => a.addEventListener('click', e => {
  if (e.ctrlKey || e.metaKey || e.shiftKey) return
  e.preventDefault()
  player.classList.toggle('wide', 'wide' in a.dataset)
  frame.title = a.dataset.title
  player.showModal()
  const { video, embed } = a.dataset
  frame.src = video
    ? `https://www.youtube-nocookie.com/embed/${video}?autoplay=1&rel=0&playsinline=1`
    : `${embed}&width=${frame.clientWidth}`
}))
player.addEventListener('close', () => { frame.src = 'about:blank' })
player.addEventListener('click', e => { if (e.target === player) player.close() })
$('#close').addEventListener('click', () => player.close())

/* Photos of the LinkedIn post open here; without JavaScript they go to the post */
const photos = $('#photos'), pics = $$('.pics a')
let pic = 0
function showPic(i) {
  pic = (i + pics.length) % pics.length
  const { src, alt } = pics[pic].firstElementChild
  Object.assign(photos.querySelector('img'), { src, alt })
  photos.querySelector('p').textContent = alt
  photos.querySelector('span').textContent = `${pic + 1} / ${pics.length}`
}
pics.forEach((a, i) => a.addEventListener('click', e => {
  if (e.ctrlKey || e.metaKey || e.shiftKey) return
  e.preventDefault()
  showPic(i)
  photos.showModal()
}))
photos.addEventListener('click', e => {
  if (e.target === photos || e.target.matches('.shut')) photos.close()
  if (e.target.matches('.prev')) showPic(pic - 1)
  if (e.target.matches('.next')) showPic(pic + 1)
})
photos.addEventListener('keydown', e => {
  if (e.key === 'ArrowLeft') showPic(pic - 1)
  if (e.key === 'ArrowRight') showPic(pic + 1)
})

/* Menu: the browser opens it, and closes it with Esc or a click outside */
const menu = $('#menu'), burger = $('#burger')
menu.addEventListener('toggle', e => burger.classList.toggle('on', e.newState === 'open'))
menu.addEventListener('click', e => { if (e.target.matches('a')) menu.hidePopover() })

/* Light on the title */
const title = $('#title'), pointer = { x: 0, y: 0 }
addEventListener('pointermove', e => {
  if (scrollY > innerHeight) return
  pointer.x = e.clientX / innerWidth - 0.5
  pointer.y = e.clientY / innerHeight - 0.5
  const r = title.getBoundingClientRect()
  title.style.setProperty('--x', `${e.clientX - r.left}px`)
  title.style.setProperty('--y', `${e.clientY - r.top}px`)
}, { passive: true })

/* Parallax: each layer has a depth. The pointer and the scroll move the near ones more. */
const layers = $$('.sky [data-depth]').map(el => ({ el, d: +el.dataset.depth }))
const woods = $$('.woods i').map(el => ({ el, rate: +el.dataset.rate, tile: +el.dataset.tile }))
const walker = $('.walker'), eased = { x: 0, y: 0 }
let drawn = ''
function parallax() {
  const lag = innerWidth > 760 ? 0.45 : 0.12
  eased.x += (pointer.x - eased.x) * 0.07
  eased.y += (pointer.y - eased.y) * 0.07
  const key = `${eased.x.toFixed(4)} ${eased.y.toFixed(4)} ${scrollY}`
  if (key !== drawn) {
    drawn = key
    // Far layers stay behind on scroll, so they seem further away
    if (scrollY < innerHeight * 1.2) for (const { el, d } of layers) {
      el.style.transform = `translate3d(${-eased.x * d * 90}px, ${-eased.y * d * 30 + scrollY * (1 - d) * lag}px, 0)`
    }
    const r = walker.parentElement.getBoundingClientRect()
    if (r.top < innerHeight && r.bottom > 0) for (const { el, rate, tile } of woods) {
      el.style.transform = `translate3d(${(((r.top * rate) % tile) + tile) % tile - tile}px, 0, 0)`
    }
  }
  requestAnimationFrame(parallax)
}
if (!still.matches) parallax()

/* Year next to the walking cat */
const steps = $$('.steps li'), year = $('.year')
function paintYear() {
  const line = innerHeight * 0.6
  let now = steps[0]
  for (const s of steps) if (s.getBoundingClientRect().top < line) now = s
  if (year.textContent !== now.dataset.year) year.textContent = now.dataset.year
}
addEventListener('scroll', paintYear, { passive: true })
paintYear()

import('./github.js')

/* The 3D cat loads after the text. If it fails, the still picture stays. */
import('./cat.js').then(m => m.start()).catch(err => console.warn('3D cat not available:', err))
