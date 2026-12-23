import { fitContents, contentsLimit, originalChapters, arrange, chapterInfo, entryKey, openingHTML, localize, roman, workPrefix, projectPage } from './outline.js'
import { edition, composing, decorate, positionPiece, useEdition } from './edition.js'
import { asset } from './assets.js'
import { heraldry, loadEmblems } from './armorial.js'
import { selectStation } from './mappae.js'
import { defaultWear, dressPaper } from './wear.js'
import { names, arrow, getPages, explain, projectPlates, researchPlates, art } from './pages.js'
import { installNotes, recordLeaf, loadObservations } from './research.js'
import { startInstrument } from './transit.js'
import { endTurn, single, turn } from './turn.js'
import { flatten, startBook } from './book3d.js'
import { bindCover } from './binding.js'
import { readingGuide } from './guide.js'
import { apple, createMusic, onGesture } from './music.js'
import { faces, restoreRuns, runsFor } from './lettering.js'

const book = document.querySelector('#book')
const spread = document.querySelector('#spread')
const tools = document.querySelector('#tools')
const announce = document.querySelector('#announcement')
let lang = 'en'
book.dataset.reading = 'original'
try {
  if (localStorage.getItem('codexTranscription') === 'true') book.dataset.reading = 'plain'
  lang = localStorage.getItem('codexLang') === 'es' ? 'es' : 'en'
} catch {}
const t = (en, es) => (lang === 'es' ? es : en)
let current = -1
let stopInstrument
const music = createMusic(t)
installNotes(spread,t)
// The rustle plays through Web Audio: on an iPhone a second media element would stop the music.
// Its context starts at the first gesture, the only moment a browser lets it sound.
const rustleBytes = fetch(asset('art/page-turn.mp3')).then(r => r.arrayBuffer()).catch(() => null)
let pageSound, rustleSample, touched = false
function rustle() {
  if (!touched || !rustleSample) return
  pageSound.resume()
  const source = pageSound.createBufferSource(), level = pageSound.createGain()
  source.buffer = rustleSample
  level.gain.value = .35
  source.connect(level).connect(pageSound.destination)
  source.start()
}
function openSound() {
  if (pageSound || typeof AudioContext === 'undefined') return
  if (navigator.audioSession) navigator.audioSession.type = 'playback'
  pageSound = new AudioContext()
  rustleBytes.then(bytes => bytes && pageSound.decodeAudioData(bytes)).then(sample => { rustleSample = sample }).catch(() => {})
}
onGesture(() => {
  if (touched) return
  touched = true
  if (apple || sound) openSound()
  pageSound?.resume()
})
const indexLabel = () => t('Contents', 'Índice')
const soundLabel = () => t('Sound', 'Sonido')
// The pages rustle, and the music plays, unless the reader silences them.
let sound = !music?.hushed
const soundIcon = `<svg viewBox="0 0 24 24" aria-hidden="true" stroke="currentColor" stroke-width="1.7" fill="none" stroke-linecap="round" stroke-linejoin="round">
  <path d="M11 4 5.7 9H2.5v6h3.2l5.3 5Z"/>
  <path class="muted" d="m16 10 5 5m0-5-5 5"/>
  <path class="loud" d="M15 8q4 4 0 8m3-11q7 7 0 14"/>
</svg>`

// The emblems and the TESS readings load after the reader starts. An opening that draws them waits
// for them; otherwise they come once the first opening has loaded, ready for the reader's first turns.
// Studio, edited copies and the atlas may draw them anywhere, so they wait for both at once.
const loaded = new Set()
const fetchData = (load) => load().then(() => loaded.add(load), () => loaded.add(load))
const needs = (o) => {
  const load = o?.pages.some(p => p.record) ? loadObservations : o?.pages.some(p => p.map || p.source === 'armorial') ? loadEmblems : null
  return load && !loaded.has(load) ? fetchData(load) : null
}
const later = () => (window.requestIdleCallback || setTimeout)(() => [loadEmblems, loadObservations].forEach(fetchData))
if (!document.documentElement.hasAttribute('data-bound')) {
  if (document.readyState === 'complete') later()
  else addEventListener('load', later, { once: true })
}
if (edition || composing || document.documentElement.hasAttribute('data-atlas')) {
  await Promise.all([fetchData(loadEmblems), fetchData(loadObservations)])
}
let chapters = edition?.chapters || originalChapters()
let openings = arrange(chapters)
const slugAt = i => openings[i]?.slug
const info = ch => chapterInfo(ch,edition,lang,t)
function decorateOpening(root) {
  localize(root)
  decorate(root)
  for (const leaf of root.querySelectorAll(':scope > .leaf')) dressPaper(leaf,edition)
  if (root.querySelector('.contents')) {
    fitContents(root)
    document.fonts.ready.then(()=>fitContents(root))
  }
}
function instruments(root) {
  const stops = [...root.querySelectorAll('.transit')].map(el => startInstrument(t,el))
  return () => stops.forEach(stop => stop())
}
function toolsMarkup(chapter) {
  return `<div class="language" role="group" aria-label="${t('Language', 'Idioma')}">
       <button lang="en" aria-label="EN · English" aria-pressed="${lang === 'en'}">EN</button>
       <button lang="es" aria-label="ES · Español" aria-pressed="${lang === 'es'}">ES</button>
    </div>
    <button id="transcribe" aria-pressed="${book.dataset.reading === 'plain'}">${book.dataset.reading === 'plain' ? t('Manuscript', 'Manuscrito') : t('Transcription', 'Transcripción')}</button>
    <div class="controls">
      ${chapter ? `<a class="previous" href="#${slugAt(chapter - 1)}">${arrow} ${t('Prev', 'Anterior')}</a>` : ''}
      <button id="sound" aria-label="${soundLabel()}" aria-pressed="${sound}">${soundIcon}<span>${soundLabel()}</span></button>
      ${music?.button() || ''}
      ${chapter ? `<a class="back" href="#contents">${indexLabel()}</a>` : ''}
      <a class="next" href="#${slugAt(chapter + 1) || 'index'}">${chapter === openings.length-1 ? t('Return', 'Inicio') : t('Next', 'Siguiente')} ${arrow}</a>
    </div>`
}

// Use the very same leaves for decoding, measuring and reading. Re-parsing
// the markup would request the miniatures again with an empty HTTP cache,
// and a fresh copy would forget the reader's chosen route through a map.
const leaves = new Map()
const slugKey = (chapter, key) => chapter + '/' + (key || '')
function putOpening(el, chapter, key) {
  const original = leaves.get(slugKey(chapter, key))
  if (original?.lang === lang && !(el !== spread && original.nodes[0].parentNode === spread)) {
    // The flowing desktop reader temporarily moves its old pages onto a
    // curl. Only the lit reader can reuse both nodes without cloning.
    if (el === spread && !document.documentElement.hasAttribute('data-lit')) {
      el.replaceChildren(...original.nodes.map(node => node.cloneNode(true)))
    } else {
      el.replaceChildren(...original.nodes)
      if (original.decorated) return
      original.decorated = true
    }
  } else {
    el.innerHTML = openingHTML(openings,chapter,key,t,chapters)
    if (original && original.lang !== lang)
      leaves.set(slugKey(chapter,key), {lang, nodes:[...el.children], decorated:true})
  }
  decorateOpening(el)
}
async function prepareEdition(signal, progress) {
  await document.documentElement.sky
  if (signal.aborted) return []
  // Reflect completed work even before the last illustration URLs are known.
  // The stars and sky have already arrived. The plates are counted separately.
  progress(.06)
  function track(tasks, from, to) {
    let done = 0
    return Promise.all(tasks.map(task => task.then(() => progress(from + (to - from) * ++done / tasks.length))))
  }
  const types = [...document.fonts].map(face => face.load().catch(() => null))
  const support = track([Promise.resolve(document.documentElement.binding), ...types,
    fetchData(loadEmblems), fetchData(loadObservations)], .06, .24)
  const assets = new Map()
  function picture(src, element) {
    if (assets.has(src) || !src || src.startsWith('data:')) return
    const image = element || new Image()
    if (!element) image.src = src
    assets.set(src, image.decode().then(() => image, () => null))
  }
  // The help hand and pop-up notes are outside the spread.
  picture(asset('art/exo-hand.webp'))
  picture(document.documentElement.hasAttribute('data-phone') ? 'art/phone/vellum-recto.webp' : 'art/vellum-recto.webp')
  const routes = openings.map((_, chapter) => ({chapter, key:''}))
  for (const {chapter, key} of routes) {
    if (signal.aborted) return []
    const wait = needs(openings[chapter])
    if (wait) await wait
    const el = slugKey(chapter, key) === slugKey(current, location.hash.split('/')[1]) ? spread : document.createElement('div')
    if (el !== spread) el.innerHTML = openingHTML(openings,chapter,key,t,chapters)
    leaves.set(slugKey(chapter, key), {lang, nodes:[...el.children], decorated:el === spread})
    for (const img of el.querySelectorAll('img')) picture(img.getAttribute('src'), img)
    if (!key) for (const link of el.querySelectorAll('.works a[href]')) {
      const work = link.getAttribute('href').split('/')[1]
      if (work) routes.push({chapter,key:work})
    }
    await new Promise(requestAnimationFrame)
  }
  await Promise.all([support, track([...assets.values()], .24, .64)])
  return routes
}

function render() {
  endTurn()
  stopInstrument?.()
  const opening = openings[current]
  const name = current ? info(opening.chapter).title : indexLabel()
  document.documentElement.lang = lang
  document.title = `${name} · José Fabián Zumbado Ruiz`
  book.dataset.chapter = opening.chapter?.id || 'index'
  book.dataset.opening = opening.slug
  putOpening(spread,current,location.hash.split('/')[1])
  tools.innerHTML = toolsMarkup(current)
  announce.textContent = name
  stopInstrument = instruments(spread)
}
const rendered = (previous, focusRight = false) =>
  document.dispatchEvent(new CustomEvent('codex:render', { detail: { previous, current, focusRight } }))

const editing = () => document.documentElement.hasAttribute('data-design')
let asked = 0, detailLink
async function openHash() {
  const ask = ++asked
  const focusRight = detailLink === location.hash
  detailLink = null
  const initial = document.documentElement.hasAttribute('data-atlas') ? 'armorial' : 'index'
  const [slug, subpage] = (location.hash.slice(1) || initial).split('/')
  const wait = needs(openings.find(o => o.slug === slug))
  if (wait) {
    await wait
    if (ask !== asked) return
  }
  const previous = current
  const pages = Array.from(spread.children)
  current = Math.max(0, openings.findIndex(o => o.slug === slug))
  render()

  const plate = spread.querySelector('.project-plate')
  const isWork = !plate && subpage && spread.querySelector('[data-work] .text')
  const isIndex = slug === 'contents'
  const target = focusRight ? spread.querySelector('.recto h2') || spread.lastElementChild : isIndex
    ? spread.querySelector('.contents')
    : isWork
      ? isWork
      : spread.querySelector('h1,h2') || spread.firstElementChild
  target.tabIndex = -1
  if (previous >= 0) {
    const focus = isWork && !single.matches ? spread.querySelector('[aria-current]') || target : target
    focus.focus({ preventScroll: true })
    if (current !== previous) {
      if (sound) rustle()
      if (!editing()) turn(spread, pages, Math.sign(current - previous))
    }
  }
  if (single.matches && (isWork || isIndex || focusRight)) target.scrollIntoView({ block: 'start' })
  else window.scrollTo(0, 0)
  rendered(previous, focusRight)
}
if ('scrollRestoration' in history) history.scrollRestoration = 'manual'

// Language, layout and edition changes keep the current diagram and instrument values.
function refresh() {
  const state = new Map([...spread.children].map(leaf => [leaf.dataset.page, {
    step: leaf.querySelector('[data-stage][aria-pressed=true]')?.dataset.stage,
    controls: [...leaf.querySelectorAll('input')].map(input => input.value),
  }]))
  render()
  for (const leaf of spread.children) {
    const before = state.get(leaf.dataset.page)
    if (!before) continue
    if (before.step) leaf.querySelector(`[data-stage="${before.step}"]`)?.click()
    leaf.querySelectorAll('input').forEach((input,i) => {
      input.value = before.controls[i]
      input.dispatchEvent(new Event('input'))
    })
  }
  rendered(current)
}
if (!composing && document.getElementById('codex-edition')) single.addEventListener('change', refresh)

tools.addEventListener('click', (e) => {
  const button = e.target.closest('button')
  if (!button) return
  if (button.id === 'music') music.open()
  else if (button.id === 'transcribe') {
    const plain = book.dataset.reading !== 'plain'
    book.dataset.reading = plain ? 'plain' : 'original'
    try {
      localStorage.setItem('codexTranscription', String(plain))
    } catch {}
    fitContents(spread)
    button.setAttribute('aria-pressed', String(plain))
    button.textContent = plain ? t('Manuscript', 'Manuscrito') : t('Transcription', 'Transcripción')
    rendered(current)
  } else if (button.lang) {
    lang = button.lang
    try {
      localStorage.setItem('codexLang', lang)
    } catch {}
    refresh()
    tools.querySelector(`[lang="${lang}"]`).focus({ preventScroll: true })
  } else if (button.id === 'sound') {
    sound = !sound
    if (sound) {
      openSound()
      rustle()
    }
    music?.quiet(!sound)
    button.setAttribute('aria-pressed', String(sound))
  }
})
window.addEventListener('hashchange', e => {
  // Two quick touches can replace the URL before the first hashchange is delivered.
  if (e.newURL === location.href) openHash()
})
await (document.documentElement.opening = openHash())
book.querySelector('.fallback').remove()
// On a phone the window line covers the book with its window (ventana/bolsillo.js) instead of the clock.
const cover = document.documentElement.hasAttribute('data-bolsillo')
  ? (await import('./ventana/bolsillo.js')).bolsillo(book, prepareEdition)
  : bindCover(book, prepareEdition)
const guide = readingGuide(t, arrow)
// The room has no cover to wait behind: there the renderer asks for the edition once the window is open.
let edition3d = cover?.edition
const wholeEdition = () => edition3d ??= prepareEdition(new AbortController().signal, () => {})
// Fetch and decode during sunset. On a phone driver startup and shader compilation can hold the
// moving cutouts for hundreds of milliseconds, so their first act comes before WebGL. A desktop
// compiles beside the page, and printing its larger leaves is what the reader waits for: it begins
// as soon as the sky is moving.
if (cover) {
  if (document.documentElement.hasAttribute('data-phone')) await cover.nightfall
  else await cover.dawn.then(() => new Promise(resolve => setTimeout(resolve, 50)))
}
// The lit, three-dimensional book on wide screens; the flat codex remains everywhere else.
try {
  const renderer = startBook({
    cover,
    edition: cover || document.documentElement.hasAttribute('data-umbral') ? wholeEdition : null,
    guide,
    book,
    spread,
    tools,
    putOpening,
    get count() { return openings.length },
    chapter: () => current,
    ready: (chapter) => needs(openings[chapter]),
    key: () => location.hash.split('/')[1] || '',
    go: (chapter) => (location.hash = slugAt(chapter)),
    markup: (chapter) => ({
      toolsHTML: toolsMarkup(chapter),
      name: openings[chapter].chapter?.id || 'index',
    }),
    instrument: instruments,
  })
  if (!renderer) cover?.loaded()
} catch (error) {
  console.error(error)
  document.documentElement.classList.remove('gl')
  document.querySelector('.desk-gl')?.remove()
  flatten()
  cover?.loaded()
}
// Now, while the shaders compile: the click that opens the book must not wait for the sound device.
if (!apple && sound && !composing) openSound()

document.addEventListener('click', async (e) => {
  if (e.defaultPrevented) return
  const same = e.target.closest('a[href^="#"]')
  if (same?.matches('.map-link, .election-return[href*="/"]') && !e.ctrlKey && !e.metaKey && !e.shiftKey)
    detailLink = same.hash
  // The published book names its build folder in <base>, so a fragment would resolve there. A link
  // opened in a new tab goes there and is sent back to /medieval by vercel.json on main.
  const away = same && !e.ctrlKey && !e.metaKey && !e.shiftKey && same.href.split('#')[0] !== location.href.split('#')[0]
  if (same && (composing || away || same.hash === location.hash)) {
    // A fragment link in an embedded document otherwise resolves against the studio's URL.
    e.preventDefault()
    if (same.hash === location.hash) openHash()
    else location.hash = same.hash
  }
  const station = e.target.closest('[data-station]')
  if (station) selectStation(station, t)
  const stage = e.target.closest('[data-stage]')
  if (stage) {
    const leaf = stage.closest('.leaf')
    leaf.querySelectorAll('[data-stage]')
      .forEach((el) => el.setAttribute('aria-pressed', String(el === stage)))
    leaf.querySelector('.explanation').innerHTML = explain(Number(stage.dataset.stage), t)
    decorate(spread, leaf)
    if (composing) document.dispatchEvent(new Event('codex:stage'))
  }
  const copy = e.target.closest('[data-email]')
  if (copy) {
    try {
      await navigator.clipboard.writeText(copy.dataset.email)
      copy.textContent = t('Address copied', 'Dirección copiada')
    } catch {
      window.getSelection().selectAllChildren(copy.previousElementSibling)
      copy.textContent = t('Select and copy the address', 'Seleccioná y copiá la dirección')
    }
    announce.textContent = copy.textContent
  }
})

function move(delta) {
  const page = slugAt(current + delta)
  if (page) location.hash = page
}
window.addEventListener('keydown', (e) => {
  if (editing() || music?.active || e.ctrlKey || e.altKey || e.metaKey || e.shiftKey || e.target.closest('input,textarea,select')) return
  if (e.key === 'ArrowRight') move(1)
  else if (e.key === 'ArrowLeft') move(-1)
  else if (e.key === 'Home') location.hash = 'index'
  else if (e.key === 'End') location.hash = openings.at(-1).slug
  else if (e.key === 'Escape') location.hash = 'contents'
  else return
  e.preventDefault()
})
let touch
spread.addEventListener(
  'touchstart',
  (e) => {
    touch = !editing() && !document.documentElement.matches('.gl, [data-phone]') &&
      !e.target.closest('a,button,input,label,textarea,select') && e.touches.length === 1 ? e.touches[0] : null
  },
  { passive: true },
)
spread.addEventListener('touchcancel', () => { touch = null }, { passive: true })
spread.addEventListener(
  'touchend',
  (e) => {
    const start = touch
    touch = null
    if (!start || !window.getSelection().isCollapsed || window.visualViewport?.scale > 1.01) return
    const dx = start.clientX - e.changedTouches[0].clientX
    const dy = start.clientY - e.changedTouches[0].clientY
    if (Math.abs(dx) > 65 && Math.abs(dx) > Math.abs(dy) * 1.7) move(Math.sign(dx))
  },
  { passive: true },
)

// Only the private editing document exposes the editing bridge. Normal exports are readers.
if (composing) {
  // Naming the piece that changed lets the 3D page repaint only around it.
  const changed = (piece) => document.dispatchEvent(new CustomEvent('codex:ink', { detail: piece }))
  window.codexStudio = {
    defaultWear, heraldry, faces, restoreRuns, runsFor,
    paper(leaf,data) {
      if (chapters !== data.chapters) return this.change(data,true)
      useEdition(data)
      dressPaper(leaf,edition)
      changed(leaf)
    },
    get chapters() { return chapters },
    get openings() { return openings },
    get current() { return openings[current] },
    info, entryKey, roman, projectPage, workPrefix, contentsLimit,
    plateKeys: [...projectPlates.keys()],
    get works() {
      const tpl = document.createElement('template')
      tpl.innerHTML = getPages(2,t,'','I')[0]
      return [...tpl.content.querySelectorAll('.works a')].map(a=>[a.getAttribute('href').split('/')[1],a.querySelector('.work-name').textContent])
    },
    pageTitle(p) {
      const scope = projectPage(p) ? workPrefix(p)+'tee' : p.id
      const saved = edition.changes[scope+':h2:0']?.[lang]
      if (saved) return saved
      if (p.title) return p.title
      if (p.source === 'blank') return t('Blank page','Página en blanco')
      const tpl = document.createElement('template')
      tpl.innerHTML = p.record ? recordLeaf(p.record,t,art) : p.plates ? researchPlates(p.side,t) :
        getPages(names.indexOf(p.source),t,'','I')[p.side === 'right'?1:0]
      return tpl.content.querySelector('h2')?.textContent || t('Page','Página')
    },
    change(data, rebuild, target) {
      const structure = chapters !== data.chapters && data.chapters
      useEdition(data)
      if (structure) {
        const previous = slugAt(current)
        chapters = data.chapters
        openings = arrange(chapters)
        const next = (target && openings.find(o=>o.pages.some(p=>p.id===target))) ||
          openings.find(o=>o.slug===previous) || openings[Math.min(current,openings.length-1)]
        current = openings.indexOf(next)
        changed()
        if (location.hash.slice(1).split('/')[0] !== next.slug) location.hash = next.slug
        refresh()
      } else {
        if (rebuild) refresh()
        else if (current===0) fitContents(spread)
        changed()
      }
    },
    design(flag) {
      document.documentElement.toggleAttribute('data-design', flag)
      document.dispatchEvent(new Event('codex:design'))
    },
    place(el, edit) { positionPiece(el, edit, single.matches) },
    // A piece about to move or resize is shown by the page as it goes, then painted once it lands.
    lift(el) {
      const lift = detail => document.dispatchEvent(new CustomEvent('codex:lift', { detail }))
      lift(el)
      if (el.nextElementSibling?.matches('.transit svg')) lift(el.nextElementSibling)
    },
    // Kept at once, so any page rendered meanwhile has it; painted when the piece lands.
    keep(data) {
      if (chapters !== data.chapters) this.change(data, false)
      else useEdition(data)
    },
    land(el, data, reflow = false) {
      // Text that changes size can push its neighbours: that repaints the whole spread.
      if (reflow || chapters !== data.chapters) return this.change(data, false)
      useEdition(data)
      changed(el)
    },
    stage(i, leaf) { (leaf || spread).querySelector(`[data-stage="${i}"]`)?.click() },
    page(slug) {
      if (location.hash === '#' + slug) openHash()
      else location.hash = slug
    },
  }
  document.dispatchEvent(new Event('codex:ready'))
}
