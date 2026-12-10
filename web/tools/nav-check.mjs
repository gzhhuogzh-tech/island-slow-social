// 模块：工具 · 站内导航与转场检查（Web）
// 职责：不刷新页面地走一遍 首页→篝火→详情→返回→回声→守岛人→回海岸，检查转场与控制台

import { chromium } from 'playwright-core'
import { mkdirSync } from 'node:fs'

const EDGE = 'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe'
const BASE = process.argv[2] || 'http://127.0.0.1:5173'
const OUT = '.shots/nav'
mkdirSync(OUT, { recursive: true })

const browser = await chromium.launch({ executablePath: EDGE, headless: true })
const context = await browser.newContext({ viewport: { width: 1440, height: 900 }, locale: 'zh-CN' })
await context.addInitScript(() => {
  try {
    localStorage.setItem('island.themeMode', 'night')
    sessionStorage.setItem('island.entered', '1')
  } catch {
    /* ignore */
  }
})
const page = await context.newPage()
const errors = []
page.on('pageerror', (error) => errors.push('PAGEERROR ' + error.message))
page.on('console', (message) => {
  if (message.type() === 'error') errors.push('CONSOLE ' + message.text().slice(0, 200))
})

const step = async (name, action) => {
  await action()
  await page.waitForTimeout(160)
  await page.screenshot({ path: `${OUT}/${name}-mid.png` })
  await page.waitForTimeout(900)
  await page.screenshot({ path: `${OUT}/${name}-end.png` })
  console.log(name, '→', page.url())
}

try {
  await page.goto(BASE + '/', { waitUntil: 'networkidle' })
  await page.waitForTimeout(1600)

  await step('01-rail-to-feed', async () => {
    await page.evaluate(() => document.getElementById('entries')?.scrollIntoView({ behavior: 'instant', block: 'start' }))
    await page.waitForTimeout(600)
    await page.locator('.place-link').first().click()
  })

  await step('02-feed-deck', async () => {
    await page.evaluate(() => {
      const section = document.querySelector('.deck')
      const scrollable = section.offsetHeight - window.innerHeight
      const top = section.getBoundingClientRect().top + window.scrollY
      window.scrollTo(0, top + scrollable * 0.3)
    })
    await page.waitForTimeout(700)
    await page.locator('.deck-card[data-focus="true"]').first().click({ position: { x: 140, y: 120 } })
  })

  await step('03-story-back', async () => {
    await page.locator('.topbar__back').click()
  })

  await step('04-feed-to-glimmer', async () => {
    await page.locator('.navbar__link', { hasText: '拾贝' }).click()
  })

  await step('05-glimmer-to-mine', async () => {
    await page.locator('.navbar__link', { hasText: '我的岛' }).click()
  })

  await step('06-mine-to-echo', async () => {
    await page.locator('.topbar__tool[aria-label="回声"]').click()
  })

  await step('07-echo-to-keeper', async () => {
    await page.locator('.topbar__brand').click()
    await page.waitForTimeout(700)
    await page.evaluate(() => document.getElementById('entries')?.scrollIntoView({ behavior: 'instant', block: 'start' }))
    await page.waitForTimeout(500)
    await page.locator('.place-link').nth(3).click()
  })

  await step('08-keeper-back-home', async () => {
    await page.locator('.topbar__back').click()
  })

  // 首页岛屿地图
  await page.evaluate(() => document.querySelector('.island-map')?.scrollIntoView({ behavior: 'instant', block: 'center' }))
  await page.waitForTimeout(900)
  await page.screenshot({ path: `${OUT}/09-home-map.png` })
} finally {
  console.log(errors.length ? 'problems:\n' + errors.slice(0, 10).join('\n') : 'nav ok, no console errors')
  await browser.close()
}


