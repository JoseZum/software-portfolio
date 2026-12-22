import { test, expect } from '@playwright/test'
import { createCipheriv, randomBytes } from 'node:crypto'
import { lateRanges } from './late-ranges.js'

// A songbook sealed as tools/seal.cjs seals it, and main's /api/music as it answers a reader
// from abroad: the key only for the owner's word, which only this test knows.
const seal = (k, bytes) => {
  const iv = randomBytes(12)
  const cipher = createCipheriv('aes-256-gcm', k, iv)
  return Buffer.concat([iv, cipher.update(bytes), cipher.final(), cipher.getAuthTag()])
}

test('The o of the author’s name asks for the word, and only the word opens the sealed songbook', async ({ page }) => {
  const k = randomBytes(32), rule = { on: true, order: [], off: [] }
  const songs = [{ title: 'Canción de prueba', game: 'I', sealed: '1.bin' }, { title: 'Otra canción', game: 'II', sealed: '2.bin' }]
  await page.route('**/sealed/score.bin', (route) => route.fulfill({ body: seal(k, Buffer.from(JSON.stringify(songs))) }))
  await page.route(/sealed\/\d\.bin$/, (route) => route.fulfill({ body: seal(k, Buffer.alloc(64)) }))
  const saved = []
  await page.route('**/api/music', (route) => {
    const body = route.request().postDataJSON()
    if (body && body.word !== 'prueba') return route.fulfill({ status: 403, json: {} })
    if (body?.rule) saved.push(body.rule)
    route.fulfill({ json: { ...rule, key: body ? k.toString('hex') : undefined } })
  })
  await page.addInitScript(lateRanges)
  await page.goto('/?direct#index')
  await page.waitForFunction(() => document.documentElement.hasAttribute('data-lit'), null, { timeout: 30000 })
  const letter = (word, i) => page.evaluate(([word, i]) => {
    const node = [...document.querySelectorAll('#spread h1 span')].find((s) => s.textContent.startsWith(word)).firstChild
    const r = document.createRange()
    r.setStart(node, i)
    r.setEnd(node, i + 1)
    const b = r.getBoundingClientRect()
    return [b.x + b.width / 2, b.y + b.height / 2]
  }, [word, i])
  const [J, o, s, Zo] = [await letter('José', 0), await letter('José', 1), await letter('José', 2), await letter('Zumbado', 6)]
  // From here on the page reads ranges late, as an iPhone does, and must still find the o.
  await page.evaluate(() => { window.lateRanges = '#spread h1 span' })

  // Another letter of the name is only a letter.
  for (const other of [s, J]) {
    await page.touchscreen.tap(...other)
    await page.waitForTimeout(400)
    await expect(page.locator('#songbook')).not.toHaveAttribute('open')
  }
  await expect(page.locator('#music')).toHaveCount(0)

  await page.touchscreen.tap(...o)
  const word = page.locator('#songWord')
  await expect(word).toBeFocused()
  await word.fill('mala')
  await word.press('Enter')
  await expect(page.locator('#songbook [role=status]')).toHaveText(/not the word|no es la palabra/i)
  await expect(page.locator('#songList')).toHaveCount(0)

  await word.fill('prueba')
  await word.press('Enter')
  await expect(page.locator('#songList')).toContainText('Canción de prueba')
  await expect(page.locator('#songList')).toBeVisible()

  // The owner's word also sets which songs readers hear, and in what order.
  await page.locator('.song-admin').nth(1).locator('button').first().tap()
  await expect(page.locator('#songList [data-song]').first()).toContainText('Otra canción')
  await page.locator('.song-admin input').first().uncheck()
  await expect.poll(() => saved.at(-1)).toEqual({ on: true, order: [1, 0], off: [1] })

  // Closed and opened again from the other o, it needs no second asking.
  await page.locator('#closeSongs').tap()
  await expect(page.locator('#songbook')).not.toHaveAttribute('open')
  await page.waitForTimeout(400)
  await page.touchscreen.tap(...Zo)
  await expect(page.locator('#songList')).toBeVisible()
})

// A reader in Costa Rica is answered with the key. The touch that opens the book usually comes
// before the songbook, and still starts the music the moment it arrives; the next song is opened
// while one plays. Readers see nothing of the songbook itself, and Sound silences it.
test('A reader who may hear the songbook hears it from the first touch, and Sound silences it', async ({ page }) => {
  const k = randomBytes(32)
  const songs = [{ title: 'Canción de prueba', game: 'I', sealed: '1.bin' }, { title: 'Otra', game: 'II', sealed: '2.bin' }]
  const wav = Buffer.from('UklGRiQAAABXQVZFZm10IBAAAAABAAEAQB8AAIA+AAACABAAZGF0YQAAAAA=', 'base64')
  const asked = []
  await page.route('**/sealed/score.bin', (route) => route.fulfill({ body: seal(k, Buffer.from(JSON.stringify(songs))) }))
  await page.route(/sealed\/\d\.bin$/, (route) => { asked.push(route.request().url().split('/').pop()); route.fulfill({ body: seal(k, wav) }) })
  let answer
  const answered = new Promise((resolve) => { answer = resolve })
  await page.route('**/api/music', async (route) => { await answered; route.fulfill({ json: { on: true, order: [], off: [], key: k.toString('hex') } }) })
  const spy = () => { window.played = []; const p = HTMLMediaElement.prototype.play
    HTMLMediaElement.prototype.play = function () { window.played.push(this.src.slice(0, 5)); return p.call(this) } }
  await page.addInitScript(spy)
  await page.goto('/?direct#author')
  await page.waitForFunction(() => document.documentElement.hasAttribute('data-lit'), null, { timeout: 30000 })
  await expect(page.locator('#sound')).toHaveAttribute('aria-pressed', 'true')
  // The touch lands before the songbook has arrived.
  await page.touchscreen.tap(500, 300)
  expect(await page.evaluate(() => window.played)).toContain('data:')
  answer()
  await expect.poll(() => page.evaluate(() => window.played)).toContain('blob:')
  await expect.poll(() => asked).toContain('2.bin')
  await expect(page.locator('#music')).toHaveCount(0)
  await expect(page.locator('#songbook')).not.toHaveAttribute('open')
  await page.locator('#sound').click()
  await expect(page.locator('#sound')).toHaveAttribute('aria-pressed', 'false')
  await page.reload()
  await page.waitForFunction(() => document.documentElement.hasAttribute('data-lit'), null, { timeout: 30000 })
  await expect(page.locator('#sound')).toHaveAttribute('aria-pressed', 'false')
  await page.touchscreen.tap(500, 300)
  await page.waitForTimeout(800)
  expect(await page.evaluate(() => window.played)).not.toContain('blob:')
})

// The cover waits for the first song as for every leaf, so the music can sound the moment the book opens.
test('The cover is ready only once the first song is open', async ({ page }) => {
  const k = randomBytes(32)
  const wav = Buffer.from('UklGRiQAAABXQVZFZm10IBAAAAABAAEAQB8AAIA+AAACABAAZGF0YQAAAAA=', 'base64')
  let release
  const held = new Promise((resolve) => { release = resolve })
  await page.route('**/sealed/score.bin', (route) => route.fulfill({ body: seal(k, Buffer.from(JSON.stringify([{ title: 'T', game: 'I', sealed: '1.bin' }]))) }))
  await page.route(/sealed\/\d\.bin$/, async (route) => { await held; route.fulfill({ body: seal(k, wav) }) })
  await page.route('**/api/music', (route) => route.fulfill({ json: { on: true, order: [], off: [], key: k.toString('hex') } }))
  await page.goto('/')
  await page.waitForSelector('html[data-lit]', { timeout: 40000 })
  await page.waitForTimeout(3000)
  await expect(page.locator('#front-cover')).not.toHaveAttribute('data-ready')
  release()
  await expect(page.locator('#front-cover')).toHaveAttribute('data-ready', '', { timeout: 20000 })
})
