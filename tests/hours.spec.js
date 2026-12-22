import { test, expect } from '@playwright/test'
import AxeBuilder from '@axe-core/playwright'

const cover = page => page.locator('#open-book')
const failures = new WeakMap()
test.beforeEach(async ({page}, info) => {
  // WebKit on Windows has a software GL driver. Exercise the flowing reader there.
  if (info.project.name==='phone') await page.addInitScript(() => {
    const get = HTMLCanvasElement.prototype.getContext
    HTMLCanvasElement.prototype.getContext = function(k,...rest){return k==='webgl2' ? null : get.call(this,k,...rest)}
  })
  const errors = []
  page.on('pageerror', e => errors.push(e.message))
  page.on('console', msg => { if (msg.text().includes('Opening without the binding')) errors.push(msg.text()) })
  failures.set(page,errors)
})
test.afterEach(async ({page}) => expect(failures.get(page)).toEqual([]))

// The sky is the page's one waiting sign, so it turns for every reader, and in the compositor alone.
test('The closed book is an accessible button and its sky turns under reduced motion too', async ({page})=>{
  await page.goto('/')
  await expect(cover(page)).toHaveAccessibleName(/José Zumbado.*Open the book/)
  await expect(page.locator('#book')).toHaveJSProperty('inert',true)
  await expect(page.locator('.hours-disc')).toHaveCSS('animation-name','hours-wheel')
  // Two animations of transform on one element would both leave the compositor.
  expect(await page.evaluate(() => {
    const moved = document.getAnimations().map(a => [a.effect.target, a.effect.pseudoElement, a.effect.getKeyframes()])
      .filter(([,, frames]) => frames.some(f => f.transform)).map(([el, pseudo]) => el.className + (pseudo || '') + [...el.parentNode.children].indexOf(el))
    return moved.filter((name, i) => moved.indexOf(name) !== i)
  })).toEqual([])
  await expect(page.locator('.hours-lining')).toHaveCSS('visibility','hidden')
  await expect(page.locator('#front-cover')).toHaveAttribute('data-ready','',{timeout:35000})
  // The clock docks at noon, with the sun upright over the brass one.
  expect(await page.locator('.hours-disc').evaluate(el => Math.abs(new DOMMatrix(getComputedStyle(el).transform).b))).toBeLessThan(.01)
  const result = await new AxeBuilder({page}).withTags(['wcag2a','wcag2aa','wcag21a','wcag21aa']).analyze()
  expect(result.violations.map(v=>[v.id,v.nodes.map(n=>n.target)])).toEqual([])
  await page.keyboard.press('Tab')
  await expect(cover(page)).toBeFocused()
  await page.keyboard.press('Enter')
  await expect(cover(page)).toBeHidden()
  await expect(page.locator('#book')).toHaveJSProperty('inert',false)
  await expect(page.locator('#book')).toHaveAttribute('data-opening','index')
  await expect(page.locator('#instructions')).toBeVisible()
  await page.keyboard.press('Escape')
  await expect(page.locator('#instructions')).toBeHidden()
  await expect(page).not.toHaveURL(/#contents/)
  await page.keyboard.press('?')
  await expect(page.locator('#instructions')).toBeVisible()
  await page.getByRole('button',{name:'Got it'}).click()
  await expect(page.locator('#instructions')).toBeHidden()
})

test('Sun and moon ride the wheel of the hours. An early press opens the correct edition', async ({page})=>{
  await page.emulateMedia({reducedMotion:'no-preference'})
  await page.addInitScript(()=>localStorage.codexLang='es')
  await page.goto('/', {waitUntil:'domcontentloaded'})
  await expect(cover(page)).toHaveAccessibleName(/José Zumbado.*Abrir el libro/)
  await expect(page.locator('.hours-disc')).toHaveCSS('animation-name','hours-wheel')
  await cover(page).click()
  await expect(page.locator('#front-cover')).toHaveAttribute('data-requested','')
  const animation = await page.locator('.hours-wheel').evaluate(el => {
    const wheel = el.getAnimations().find(a=>a.animationName==='hours-wheel')
    return [wheel?.playbackRate, wheel?.effect.getTiming().duration]
  })
  expect(animation[0]).toBe(1)
  expect(animation[1]).toBeGreaterThan(3000)
  await expect(cover(page)).toBeHidden({timeout:22000})
  await expect(page.locator('#book')).toHaveAttribute('data-opening','index')
  await expect(page.locator('#spread h1')).toHaveText('José Fabián Zumbado Ruiz')
  await expect(page.locator('html')).toHaveAttribute('lang','es')
})

test('A link entered while the cover is closed goes straight to the requested opening', async ({page})=>{
  await page.goto('/')
  await expect(cover(page)).toBeVisible()
  await page.evaluate(()=>location.hash='projects')
  await expect(cover(page)).toBeHidden()
  await expect(page.locator('#book')).toHaveAttribute('data-opening','projects')
  await expect(page.locator('#instructions')).toBeHidden()
  await page.goto('/?direct#projects-folio-3', {waitUntil:'load'})
  await page.reload()
  await expect(cover(page)).toBeHidden()
  await expect(page.locator('#book')).toHaveAttribute('data-opening','projects-folio-3')
  const fetched=await page.evaluate(()=>performance.getEntriesByType('resource').some(e=>/hours-.*webp/.test(e.name)))
  expect(fetched).toBe(false)
})
