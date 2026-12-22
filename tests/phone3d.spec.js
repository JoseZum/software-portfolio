import { test, expect } from '@playwright/test'
import { lateRanges } from './late-ranges.js'

// Touches in the page's own pixels: the phone lays out the 1000-pixel desk, wider than its screen.
const touch = (page, strokes) => page.evaluate(async (strokes) => {
  const W = innerWidth, H = innerHeight
  const fire = (type, id, [x, y], target) => target.dispatchEvent(new PointerEvent(type, {
    pointerId: id, pointerType: 'touch', isPrimary: id === 1, clientX: x * W, clientY: y * H, bubbles: true, cancelable: true, button: 0 }))
  const targets = strokes.map(([[x, y]]) => document.elementFromPoint(x * W, y * H) || document.body)
  strokes.forEach((s, i) => fire('pointerdown', i + 1, s[0], targets[i]))
  for (let k = 1; k <= 8; k++) {
    strokes.forEach((s, i) => fire('pointermove', i + 1, [s[0][0] + (s[1][0] - s[0][0]) * k / 8, s[0][1] + (s[1][1] - s[0][1]) * k / 8], targets[i]))
    await new Promise((r) => setTimeout(r, 16))
  }
  strokes.forEach((s, i) => fire('pointerup', i + 1, s[1], targets[i]))
}, strokes)
const tap = [[[0.5, 0.45], [0.5, 0.45]]]
const camera = (page) => page.evaluate(() => {
  const { view, leafFit, leafView } = window.__codex
  return { mode: leafView.mode, side: leafView.side, zoom: +(view.tzoom / leafFit.zoom).toFixed(3), x: Math.sign(Math.round(view.tfocus[0])) }
})
// The camera has taken up the framing its mode asks for, and stopped there.
const still = (page, chapter = null) => page.waitForFunction((chapter) => {
  if (!window.__codex) return false // the sky has its first act before WebGL starts
  const { view, turn, leafFit, leafView, open } = window.__codex
  // Two consecutive right leaves share a camera pose while the destination is still painting.
  if (chapter !== null && open?.chapter !== chapter) return false
  const whole = leafView.mode === 'whole' || innerHeight < innerWidth
  const aimed = leafView.mode === 'free' || (view.tzoom === (whole ? 1 : leafFit.zoom) && view.tfocus[0] === (whole ? 0 : leafView.side * leafFit.x))
  return leafFit.zoom > 0 && aimed && !turn && Math.abs(view.zoom - view.tzoom) < 0.002 && Math.hypot(view.focus[0] - view.tfocus[0], view.focus[1] - view.tfocus[1]) < 0.5
}, chapter)
const opening = (page, slug) => expect(page.locator('#book')).toHaveAttribute('data-opening', slug)

test('An early swipe waits for the cutouts, the leather and both painted pages', async ({page}) => {
  const hold = async pattern => {
    let release
    const gate = new Promise(resolve => { release = resolve })
    await page.route(pattern, async route => { await gate; await route.continue() })
    return release
  }
  const module = await hold('**/reader.js')
  const moon = await hold('**/hours-luna.webp')
  const board = await hold('**/hours-board.webp')
  const paper = await hold('**/art/phone/vellum-recto.webp')
  try {
    await page.goto('/',{waitUntil:'commit'})
    const front = page.locator('#front-cover')
    const state = page.locator('html')
    await expect(page.locator('#open-book')).toBeVisible()
    await touch(page,[[[.81,.48],[.16,.48]]])
    await expect(front).toHaveAttribute('data-requested','')
    await expect(state).toHaveAttribute('data-bound','dusk')
    await expect(page.locator('.hours-signet')).toHaveCSS('opacity','1')
    await expect(page.locator('.hours-sky')).toHaveCSS('opacity','0')
    module()
    moon()
    await expect(state).toHaveAttribute('data-bound','dawn')
    await expect(page.locator('.hours-hide')).toHaveCSS('opacity','0')
    await page.waitForFunction(() => window.__codex?.open)
    await expect(state).not.toHaveAttribute('data-lit')
    paper()
    await expect(state).toHaveAttribute('data-lit','')
    await expect(front).not.toHaveAttribute('data-ready')
    await expect(page.locator('.hours-hide')).toHaveCSS('opacity','0')
    await expect(page.locator('#book')).toHaveJSProperty('inert',true)
    await expect.poll(() => page.evaluate(() => [...document.querySelectorAll('#front-cover canvas')]
      .every(c => c.width > 300 && c.height > c.width))).toBe(true)
    board()
    await page.waitForSelector('#reading-guide[data-show]')
    await still(page,0)
    expect(await page.evaluate(() => [__codex.sharp,__codex.gl.getError()])).toEqual([true,0])
  } finally {
    module(); moon(); board(); paper()
  }
})

test('The very last miniature holds the sky and every printed opening turns offline', async ({page,context}) => {
  let release
  const held = new Promise(resolve => { release = resolve })
  await page.route('**/art/phone/exo-sphere.webp', async route => { await held; await route.continue() })
  const last = page.waitForRequest('**/art/phone/exo-sphere.webp')
  const errors = []
  page.on('pageerror', e => errors.push(e.message))
  await page.addInitScript(() => {
    const gl = WebGL2RenderingContext.prototype
    const allocate = gl.texStorage2D
    window.printed = 0
    gl.texStorage2D = function(target, levels, format, w, h) {
      if (format === this.SRGB8_ALPHA8 && levels > 1 && w > 512) window.printed++
      return allocate.call(this, target, levels, format, w, h)
    }
  })
  try {
    await page.goto('/', {waitUntil:'domcontentloaded'})
    await last
    await page.waitForSelector('html[data-lit]')
    await expect(page.locator('html')).toHaveAttribute('data-bound','dawn')
    await expect(page.locator('#front-cover')).not.toHaveAttribute('data-ready')
  } finally { release() }
  await page.waitForSelector('#front-cover[data-ready]')
  const count = await page.evaluate(() => window.printed)
  // Ten ordinary openings plus five project variants, two leaves each.
  expect(count).toBe(30)
  await context.setOffline(true)
  await page.locator('#open-book').tap()
  await page.waitForSelector('#reading-guide[data-show]')
  const next = page.locator('[data-leaf="1"]')
  for (let chapter=1; chapter<10; chapter++) {
    await next.tap()
    await next.tap()
    await still(page,chapter)
    expect((await camera(page)).side).toBe(-1)
    expect(await page.evaluate(() => [...document.querySelectorAll('#spread img')]
      .every(img => img.complete && img.naturalWidth > 0))).toBe(true)
  }
  await next.tap()
  await expect(next).toBeDisabled()
  for (const key of ['tee','ufc','album','bank','morpho']) {
    await page.evaluate(key => {location.hash = 'projects/' + key}, key)
    await page.waitForFunction(key => window.__codex.open.key === key && !window.__codex.turn, key)
  }
  await page.evaluate(() => {location.hash = 'contents'})
  await still(page,0)
  expect(await page.evaluate(() => [window.printed, __codex.gl.getError(), scrollY])).toEqual([count,0,0])
  expect(errors).toEqual([])
})

test('A chapter link keeps a single moving engraving until the desk is ready', async ({page}) => {
  await page.emulateMedia({ reducedMotion: 'no-preference' })
  let release
  const held = new Promise(resolve => { release = resolve })
  await page.route('**/art/phone/table.webp', async route => {
    await held
    await route.continue()
  })
  const dial = page.locator('#chapter-rose')
  try {
    await page.goto('/#projects', { waitUntil: 'domcontentloaded' })
    await expect(dial).toBeVisible()
    await expect(page.locator('#front-cover')).toBeHidden()
    await expect(page.locator('[data-leaf="1"]')).toBeHidden()
    expect(await dial.evaluate(el => el.getAnimations({subtree:true})
      .map(a => a.effect.target.className))).toEqual(['hours-dial'])
    await page.waitForFunction(() => window.__codex?.open)
    await expect(dial).toBeVisible()
  } finally { release() }
  await page.waitForSelector('html[data-lit]')
  await expect(dial).toHaveCount(0)
  await expect(page.locator('[data-leaf="1"]')).toBeVisible()
  await opening(page, 'projects')
})

test('The first swipe teaches itself and the desk arrows step between facing leaves', async ({page}) => {
  test.setTimeout(90000) // two whole visits, each with its sky
  await page.addInitScript(()=>localStorage.codexLang='es')
  await page.goto('/')
  await page.locator('#open-book').tap()
  await page.waitForSelector('#reading-guide[data-show][data-room]')
  await still(page,0)
  const help = page.locator('#instructions')
  const prev = page.locator('[data-leaf="-1"]')
  const next = page.locator('[data-leaf="1"]')
  await expect(help).toContainText('Deslizá')
  await expect(help).toContainText('Doble toque')
  await expect(prev).toBeDisabled()
  await touch(page,[[[.7,.5],[.2,.5]]])
  await still(page,0)
  await expect(help).toBeHidden()
  expect((await camera(page)).side).toBe(1)
  await prev.tap()
  await still(page,0)
  expect((await camera(page)).side).toBe(-1)
  await next.tap()
  await still(page,0)
  expect((await camera(page)).side).toBe(1)
  await next.tap()
  await still(page,1)
  await opening(page,'author')
  expect((await camera(page)).side).toBe(-1)
  await page.locator('#guide-toggle').tap()
  await expect(help).toBeVisible()
  await page.locator('#guide-toggle').tap()
  await expect(help).toBeHidden()
  await opening(page,'author')
  await page.goto('/')
  await page.locator('#open-book').tap()
  await expect(page.locator('#front-cover')).toHaveCount(0, { timeout: 30000 })
  await still(page,0)
  await expect(help).toBeHidden()
  await expect(page.locator('#guide-toggle')).toBeVisible()
  expect(await page.evaluate(()=>[scrollY,window.__codex.gl.getError()])).toEqual([0,0])
})

test('The second tap counts on the new spread even when its map is still arriving', async ({page}) => {
  let release
  const held = new Promise(resolve => { release = resolve })
  await page.route('**/emblems.js', async route => {
    await held
    await route.continue()
  })
  await page.goto('/#projects', {waitUntil:'domcontentloaded'})
  await page.waitForSelector('html[data-lit]')
  const next = page.locator('[data-leaf="1"]')
  const prev = page.locator('[data-leaf="-1"]')
  try {
    await next.tap()
    await next.tap()
    await expect(page).toHaveURL(/#projects-folio-3$/)
    await opening(page, 'projects')
    await next.tap()
    await expect(page.locator('#reading-guide')).toHaveAttribute('data-waiting', '1')
  } finally { release() }
  await opening(page,'projects-folio-3')
  await still(page,3)
  expect((await camera(page)).side).toBe(1)
  await expect(page.locator('#reading-guide')).not.toHaveAttribute('data-waiting')
  for (const btn of [prev,prev,prev,next,prev]) await btn.tap()
  await still(page,2)
  expect((await camera(page)).side).toBe(-1)
  expect(await page.evaluate(() => [scrollY,__codex.gl.getError()])).toEqual([0,0])
})

test('A phone reads the lit book one leaf at a time, by swipe, tap, pinch and link', async ({ page }) => {
  const errors = []
  page.on('pageerror', (e) => errors.push(e.message))
  await page.goto('/#projects-folio-3')
  await page.waitForFunction(() => document.documentElement.classList.contains('gl'))
  expect(await page.evaluate(() => document.documentElement.hasAttribute('data-phone') && innerWidth > 930)).toBe(true)
  await still(page)
  expect(await camera(page)).toEqual({ mode: 'leaf', side: -1, zoom: 1, x: -1 })
  const width = await page.evaluate(() => innerWidth)
  expect((await page.locator('#spread > .leaf').first().boundingBox()).width).toBeGreaterThan(width * 0.85)

  // A swipe moves to the facing leaf, the next one turns the page and frames its first leaf.
  await touch(page, [[[0.7, 0.5], [0.25, 0.5]]])
  await still(page)
  expect(await camera(page)).toMatchObject({ mode: 'leaf', side: 1, x: 1 })
  await opening(page, 'projects-folio-3')
  await touch(page, [[[0.6, 0.5], [0.15, 0.5]]])
  await opening(page, 'projects-folio-5')
  await still(page)
  expect(await camera(page)).toMatchObject({ side: -1, x: -1 })
  // Back from a first leaf: the previous opening, from its last leaf.
  await touch(page, [[[0.3, 0.5], [0.8, 0.5]]])
  await opening(page, 'projects-folio-3')
  await still(page)
  expect(await camera(page)).toMatchObject({ side: 1, x: 1 })

  // A double tap shows the whole opening; two fingers lean in toward the spot between them.
  await touch(page, tap)
  await touch(page, tap)
  await still(page)
  expect(await camera(page)).toMatchObject({ mode: 'whole', x: 0 })
  await touch(page, [[[0.45, 0.5], [0.2, 0.4]], [[0.55, 0.5], [0.8, 0.6]]])
  const close = await camera(page)
  expect(close.mode).toBe('free')
  expect(close.zoom).toBeLessThan(0.5)
  expect(await page.evaluate(() => window.__codex.view.focus.every((v) => Math.abs(v) < 2))).toBe(true)
  await touch(page, tap)
  await touch(page, tap)
  await still(page)
  expect((await camera(page)).mode).toBe('leaf')

  // The painted page's links are live: its HTML lies projected over it.
  if ((await camera(page)).side < 0) {
    await touch(page, [[[0.7, 0.5], [0.25, 0.5]]])
    await still(page)
  }
  await page.locator('#tools .next').tap()
  await opening(page, 'projects-folio-5')

  // Held sideways, the phone shows the whole opening.
  await page.setViewportSize({ width: 915, height: 412 })
  await page.waitForFunction(() => window.__codex.view.tzoom === 1 && window.__codex.view.tfocus.every((v) => v === 0))
  expect(errors).toEqual([])
})

test('Edge swipes, interrupted touches and links stay on the requested leaf', async ({ page }) => {
  await page.goto('/#projects')
  await page.waitForFunction(() => document.documentElement.hasAttribute('data-lit'))
  const cdp = await page.context().newCDPSession(page)
  const [w, h] = await page.evaluate(() => [innerWidth, innerHeight])
  const point = (x,y,id=1) => ({ x: x*w, y: y*h, id })
  const send = (type, ...touchPoints) => cdp.send('Input.dispatchTouchEvent', {type, touchPoints})
  const swipe = async (from,to) => {
    await send('touchStart', point(from,.5))
    for (let i=1; i<=6; i++) await send('touchMove', point(from+(to-from)*i/6,.5))
    await send('touchEnd')
  }
  await swipe(.7,.2)
  await still(page)
  expect((await camera(page)).side).toBe(1)
  await swipe(.93,.35)
  await opening(page,'projects-folio-3')
  await still(page)
  await swipe(.08,.65)
  await opening(page,'projects')
  await still(page)
  expect((await camera(page)).side).toBe(1)
  await send('touchStart', point(.9,.5))
  await send('touchMove', point(.65,.5))
  await send('touchCancel')
  await swipe(.28,.8)
  await still(page)
  expect((await camera(page)).side).toBe(-1)
  // The page facing the list is empty for now, so choosing a work keeps the list in view.
  await page.locator('.works a[href="#projects/album"]').tap()
  await expect(page.locator('.works a[aria-current=true]')).toHaveAttribute('href', '#projects/album')
  await still(page)
  expect((await camera(page)).side).toBe(-1)
  await page.evaluate(() => { location.hash = 'contents' })
  await opening(page,'index')
  await still(page)
  expect((await camera(page)).side).toBe(1)
  await send('touchStart',point(.28,.47),point(.91,.52,2))
  await send('touchMove',point(.06,.44),point(.98,.56,2))
  await send('touchEnd')
  await still(page)
  expect((await camera(page)).mode).toBe('free')
  await swipe(.9,.22)
  await page.setViewportSize({ width:412, height:831 })
  await still(page)
  await opening(page,'index')
  expect((await camera(page)).mode).toBe('free')
  expect(await page.evaluate(() => [scrollX,scrollY,window.__codex.gl.getError()])).toEqual([0,0,0])
})

test('Shields on a chart do not turn the page', async ({ page }) => {
  await page.goto('/#projects-folio-5')
  await page.waitForFunction(() => document.documentElement.hasAttribute('data-lit'))
  await touch(page, [[[.85,.5],[.22,.5]]])
  await still(page, 4)
  expect((await camera(page)).side).toBe(1)
  await page.locator('.mappa-station .mappa-crest').last().tap()
  await expect(page.locator('.mappa-legend')).toContainText('standings')
  await page.locator('.mappa-station .mappa-town').last().tap()
  await expect(page.locator('.mappa-legend')).toContainText('Select a shield')
  expect((await camera(page)).side).toBe(1)
  await opening(page, 'projects-folio-5')
})

// Only a real iPhone enlarges the text. Chrome for iOS asks for it on body, as here; the leaves keep their set size.
test('The painted leaves keep their type size whatever text size the phone asks for', async ({ page }) => {
  await page.goto('/#research')
  await page.evaluate(() => { document.body.style.webkitTextSizeAdjust = '130%' })
  await page.waitForFunction(() => document.documentElement.hasAttribute('data-lit'))
  // Chrome reports none as 100%.
  expect(await page.evaluate(() => getComputedStyle(document.querySelector('#spread p')).webkitTextSizeAdjust)).toMatch(/^(none|100%)$/)
})

// iOS 26 WebKit reads a range in text with a ::first-letter that letter's length late. Imitated
// here, every word the painter measures must still land where it lands without it.
test('Words and first letters keep their places when ranges read late, as on an iPhone', async ({ page }) => {
  await page.addInitScript(lateRanges)
  await page.goto('/#author')
  await page.waitForFunction(() => document.documentElement.hasAttribute('data-lit'))
  const measure = (late) => page.evaluate(async (late) => {
    const { collect } = await import('/paint.js')
    const book = document.querySelector('#book'), transform = book.style.transform
    const veil = [...document.querySelectorAll('style')].find((s) => s.textContent.includes('.gl .binding'))
    veil.disabled = true
    book.style.transform = 'none'
    window.lateRanges = late
    try {
      return collect(document.querySelector('#spread > .leaf'), [], 1536).ops.filter((o) => o.k === 'text').map((o) => [o.text, o.x, o.top])
    } finally {
      window.lateRanges = false
      book.style.transform = transform
      veil.disabled = false
    }
  }, late)
  const truth = new Map((await measure(false)).map(([t, x, y]) => [t, [x, y]]))
  const late = await measure(true)
  // The drop capital, the heading's red letter and the words after them, in canvas units (1536 a leaf).
  for (const word of ['J', 'osé', 'Fabián', 'Zumbado', 'Ruiz.', 'T', 'he', 'Author', 'Rica,', '2006.']) {
    const [x, y] = late.find(([t]) => t === word).slice(1)
    expect([Math.abs(x - truth.get(word)[0]) < 6, Math.abs(y - truth.get(word)[1]) < 6], word).toEqual([true, true])
  }
})

test('?flat keeps the flowing codex on a phone', async ({ page }) => {
  await page.goto('/?flat#projects')
  await expect(page.locator('#book')).toHaveAttribute('data-chapter', 'projects')
  expect(await page.evaluate(() => [document.documentElement.hasAttribute('data-phone'), innerWidth])).toEqual([false, 412])
  await page.waitForTimeout(500)
  await expect(page.locator('html')).not.toHaveClass(/gl/)
})

// A page zoom only stretches the painted frame and blurs it. The book's own pinch repaints the
// leaves sharper, so the page refuses every two-finger move (Safari ignores user-scalable=no).
test('A pinch zooms the book, never the page', async ({ page }) => {
  await page.goto('/#author')
  await page.waitForFunction(() => document.documentElement.hasAttribute('data-lit'))
  expect(await page.locator('meta[name=viewport]').getAttribute('content')).toContain('user-scalable=no')
  await page.evaluate(() => {
    window.refused = []
    addEventListener('touchmove', e => refused.push(e.touches.length + ':' + e.defaultPrevented))
  })
  const cdp = await page.context().newCDPSession(page)
  const { w, h } = await page.evaluate(() => ({ w: innerWidth * visualViewport.scale, h: innerHeight * visualViewport.scale }))
  const at = (x, y, id) => ({ x: x * w, y: y * h, id })
  const send = (type, ...touchPoints) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints })
  const before = (await camera(page)).zoom, scale = await page.evaluate(() => visualViewport.scale)
  await send('touchStart', at(.45, .5, 1), at(.55, .5, 2))
  for (let i = 1; i <= 6; i++) await send('touchMove', at(.45 - i * .05, .5, 1), at(.55 + i * .05, .5, 2))
  await send('touchEnd')
  expect(await page.evaluate(() => refused.every(r => r === '2:true') && refused.length > 0)).toBe(true)
  expect((await camera(page)).zoom).toBeLessThan(before)
  expect(await page.evaluate(() => visualViewport.scale)).toBe(scale)
})
