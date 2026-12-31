import { expect, test } from '@playwright/test'

const SECTIONS = ['garaged', 'experience', 'garaged-facts', 'projects', 'about', 'contact']

/** How far the section's top is from where a link to it should put it. */
const off = (page, id) =>
  page.evaluate((id) => {
    const top = document.getElementById(id).getBoundingClientRect().top
    const left = document.documentElement.scrollHeight - innerHeight - scrollY // the page may end first
    return Math.round(Math.min(Math.abs(top), top > 0 ? left : Infinity))
  }, id)

/** Wait for the page to have loaded and stopped moving. */
async function still(page) {
  await page.waitForLoadState('load')
  let last = -1
  await expect
    .poll(async () => {
      const y = await page.evaluate(() => scrollY)
      const same = y === last
      last = y
      return same
    }, { intervals: [700], timeout: 20_000 })
    .toBe(true)
}

let errors
test.beforeEach(({ page }) => {
  errors = []
  page.on('pageerror', (e) => errors.push(e.message))
  page.on('console', (m) => m.type() === 'error' && errors.push(m.text()))
})
test.afterEach(() => expect(errors).toEqual([]))

for (const id of SECTIONS) {
  test(`a link to #${id} from another site opens there`, async ({ page }) => {
    await page.goto(`/#${id}`)
    await still(page)
    expect(await off(page, id)).toBeLessThanOrEqual(2)
  })
}

// ScrollTrigger measures the page on `load` by jumping to the top and back. When the
// font held `load` back until the browser's own scroll to the section had just
// begun, that used to end the scroll there, near the top.
for (const ms of [40, 80, 120, 200]) {
  test(`measuring the page ${ms} ms late doesn't stop the scroll to the section`, async ({ page }) => {
    await page.route('**/*.woff2', async (r) => { await new Promise((ok) => setTimeout(ok, ms)); await r.continue() })
    await page.goto('/#about')
    await still(page)
    expect(await off(page, 'about')).toBeLessThanOrEqual(2)
  })
}

test('a slow page still opens at the section', async ({ page }) => {
  // The font and the scripts arrive late, one after the other.
  await page.route('**/*.woff2', async (r) => { await new Promise((ok) => setTimeout(ok, 1500)); await r.continue() })
  await page.route('**/*.js', async (r) => { await new Promise((ok) => setTimeout(ok, 700)); await r.continue() })
  await page.goto('/#garaged')
  await still(page)
  expect(await off(page, 'garaged')).toBeLessThanOrEqual(2)
})

test('scrolling away while the page loads is respected', async ({ page, isMobile }) => {
  test.skip(isMobile, 'no mouse wheel')
  await page.route('**/og.png', (r) => r.abort())
  let release
  await page.route('**/*.woff2', async (r) => { await new Promise((ok) => { release = ok }); await r.continue() })
  await page.goto('/#garaged', { waitUntil: 'domcontentloaded' })
  await expect.poll(() => off(page, 'garaged')).toBeLessThanOrEqual(2)
  await page.mouse.move(700, 400)
  await page.mouse.wheel(0, 600)
  await page.waitForTimeout(600)
  release()
  await still(page)
  expect(await off(page, 'garaged')).toBeGreaterThan(300)
})

test('a reload keeps your place, not the link’s', async ({ page }) => {
  await page.goto('/#garaged')
  await still(page)
  await page.evaluate(() => document.getElementById('projects').scrollIntoView({ behavior: 'instant' }))
  await still(page)
  await page.reload()
  await still(page)
  expect(await off(page, 'projects')).toBeLessThanOrEqual(20)
})

test('an address with an unknown or odd section opens at the top', async ({ page }) => {
  for (const hash of ['#nowhere', '#%E0%A4%A', '#a b"]']) {
    await page.goto('about:blank')
    await page.goto(`/${hash}`)
    await still(page)
    expect(await page.evaluate(() => scrollY)).toBe(0)
  }
})

test('every menu link goes to its section', async ({ page, isMobile }) => {
  await page.goto('/')
  await still(page)
  const ids = await page.locator('#places a[href^="#"]').evaluateAll((as) => as.map((a) => a.hash.slice(1)))
  expect(ids.length).toBeGreaterThan(3)
  for (const id of ids) {
    if (isMobile) await page.getByRole('button', { name: 'Menu' }).click()
    await page.locator(`#places a[href="#${id}"]`).click()
    // A scroll that's cut short never arrives, however long this waits.
    await expect.poll(() => off(page, id), { message: id, timeout: 10_000 }).toBeLessThanOrEqual(2)
  }
  await page.locator('.nav-home').click()
  await expect.poll(() => page.evaluate(() => scrollY), { timeout: 10_000 }).toBe(0)
})

test('nothing sticks out of the side of the page', async ({ page }) => {
  await page.goto('/')
  await still(page)
  for (const width of [320, 390, 768, 1024, 1440, 1920]) {
    await page.setViewportSize({ width, height: 800 })
    await page.waitForTimeout(300)
    // Anything past the edge is cut off, not scrolled to, so look at the words themselves.
    const out = await page.evaluate(() =>
      [...document.querySelectorAll('main h1, main h2, main h3, main h4, main p, main li, main dt, main dd, main a, main button')]
        .filter((el) => el.checkVisibility({ opacityProperty: true, visibilityProperty: true }) && !el.closest('.sr-only, .phone, [aria-hidden]') && !el.matches('.sr-only'))
        .map((el) => [el.getBoundingClientRect(), el.textContent.slice(0, 40)])
        .filter(([r]) => r.width && (r.left < -1 || r.right > innerWidth + 1))
        .map(([r, t]) => `${t}: ${Math.round(r.left)} to ${Math.round(r.right)}`))
    expect(out, `at ${width}px`).toEqual([])
  }
})

test('every link inside the page has somewhere to go', async ({ page }) => {
  await page.goto('/')
  const lost = await page.locator('a[href^="#"]').evaluateAll((as) => as.map((a) => a.hash).filter((h) => !document.querySelector(h)))
  expect(lost).toEqual([])
  expect((await page.request.get('/resume.pdf')).headers()['content-type']).toContain('pdf')
})

// Software-drawn 3D is slow, and the pretend door slows down with it.
test('left alone, the phone closes the door once, and a press opens it', async ({ page }, info) => {
  test.slow()
  await page.goto('/#garaged')
  await still(page)
  const state = page.locator('.app-state')
  await expect(state).toHaveText('Open')
  await page.locator('.garage-stage .pin').evaluate((el) => el.scrollIntoView({ behavior: 'instant' }))
  // It doesn't press by itself for someone who asked for less motion.
  if (info.project.name === 'reduced-motion') await page.locator('.app-big').click()
  await expect(state).toHaveText('Closed', { timeout: 60_000 })
  await page.locator('.app-big').click()
  await expect(state).toHaveText('Open', { timeout: 60_000 })
})

test('stopped part-way, the phone asks before pressing', async ({ page }, info) => {
  test.skip(info.project.name === 'reduced-motion', 'the door goes straight to the end')
  test.slow()
  await page.goto('/')
  await still(page)
  // Pressed from inside the page, the moment each state shows, so the door can't get ahead.
  const seen = await page.evaluate(async () => {
    const seen = []
    const state = document.querySelector('.app-state')
    const big = document.querySelector('.app-big')
    const sheet = document.querySelector('.app-ask')
    const next = (want) => new Promise((ok) => {
      const look = () => {
        if (state.textContent !== want) return
        watch.disconnect()
        seen.push(want)
        ok()
      }
      const watch = new MutationObserver(look)
      watch.observe(state, { childList: true, characterData: true, subtree: true })
      look()
    })
    const settle = () => new Promise((ok) => setTimeout(ok, 100))
    big.click()
    await next('Closing')
    // Far enough down that it isn't back up before Stop arrives.
    while (parseInt(document.querySelector('.app-meta').textContent.match(/\d+/)) > 6) await settle()
    big.click() // a closing door goes back up
    await next('Opening')
    big.click() // an opening one stops
    await next('Part-way open')
    await settle()
    big.click()
    await settle()
    seen.push(`asks: ${!sheet.inert && sheet.contains(document.activeElement)}`)
    document.activeElement.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }))
    await settle()
    seen.push(`Escape: ${sheet.inert && document.activeElement === big && state.textContent}`)
    big.click()
    await settle()
    document.activeElement.click()
    await next('Closed')
    return seen
  })
  expect(seen).toEqual(['Closing', 'Opening', 'Part-way open', 'asks: true', 'Escape: Part-way open', 'Closed'])
})
