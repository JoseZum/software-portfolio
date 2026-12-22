import { test, expect } from '@playwright/test'

// iOS suspends a tab the reader leaves. Meanwhile it can cancel the tab's image decodes and take its
// WebGL context, and neither may lay the book flat for the rest of the visit. Playwright's pages never
// leave the screen, so the page's visibility is played by hand.
const away = (hidden) => {
  window.__hidden = hidden
  Object.defineProperty(document, 'hidden', { get: () => window.__hidden, configurable: true })
  Object.defineProperty(document, 'visibilityState', { get: () => (window.__hidden ? 'hidden' : 'visible'), configurable: true })
  window.__show = (hidden) => {
    window.__hidden = hidden
    document.dispatchEvent(new Event('visibilitychange', { bubbles: true }))
  }
}
const lit = (page) => page.waitForFunction(() => document.documentElement.hasAttribute('data-lit'), null, { timeout: 30000 })
const loseContext = (page) => page.evaluate(() =>
  document.querySelector('canvas.desk-gl').getContext('webgl2').getExtension('WEBGL_lose_context').loseContext())

test('Materials whose decodes iOS cancels while the reader is away are decoded again on their return', async ({ page }) => {
  await page.addInitScript(away, true)
  await page.addInitScript(() => {
    window.__cancelled = 0
    const decode = HTMLImageElement.prototype.decode
    HTMLImageElement.prototype.decode = function () {
      if (!window.__hidden || !/\/art\/((lite|phone)\/)?(table|binding|vellum|grain)/.test(this.src)) return decode.call(this)
      window.__cancelled++
      return Promise.reject(new DOMException('The decode was cancelled.', 'EncodingError'))
    }
  })
  await page.goto('/?direct#author')
  await page.waitForFunction(() => window.__cancelled >= 8)
  await page.waitForTimeout(500)
  await page.evaluate(() => window.__show(false))
  await lit(page)
  await expect(page.locator('html')).toHaveAttribute('data-phone', '')
  await expect(page.locator('#book')).toHaveAttribute('data-opening', 'author')
})

test('A context iOS takes while the reader is away reopens the book where they were, once', async ({ page }) => {
  await page.addInitScript(away, false)
  await page.goto('/?direct#author')
  await lit(page)
  await page.evaluate(() => window.__show(true))
  await loseContext(page)
  await page.waitForTimeout(500)
  await expect(page.locator('html')).toHaveAttribute('data-phone', '')
  await Promise.all([page.waitForEvent('load'), page.evaluate(() => setTimeout(() => window.__show(false)))])
  await lit(page)
  await expect(page.locator('html')).toHaveAttribute('data-phone', '')
  await expect(page.locator('#book')).toHaveAttribute('data-opening', 'author')
  // Lost again so soon: this phone cannot keep the book lit, so the codex lies flat instead of reloading.
  await loseContext(page)
  await expect(page.locator('html')).not.toHaveAttribute('data-phone', '')
})
