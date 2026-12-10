// 模块：工具 · 卡组滚动验收（Web）
// 职责：把篝火卡组滚到不同进度截图，检查 3D 叠卡、倒扣的旧卡、HUD 与实际点击

import { chromium } from 'playwright-core'
import { mkdirSync } from 'node:fs'

const EDGE = 'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe'
const BASE = process.env.SHOOT_BASE || 'http://127.0.0.1:5173'
const OUT = '.shots/deck'
mkdirSync(OUT, { recursive: true })

const browser = await chromium.launch({ executablePath: EDGE, headless: true })
const errors = []

for (const viewport of [
  { tag: 'desktop', width: 1440, height: 900 },
  { tag: 'mobile', width: 390, height: 844 },
]) {
  const context = await browser.newContext({ viewport: { width: viewport.width, height: viewport.height }, locale: 'zh-CN' })
  const page = await context.newPage()
  page.on('pageerror', (error) => errors.push(viewport.tag + ' PAGEERROR ' + error.message))
  page.on('console', (message) => {
    if (message.type() === 'error') errors.push(viewport.tag + ' CONSOLE ' + message.text().slice(0, 200))
  })
  await page.addInitScript(() => {
    try {
      localStorage.setItem('island.themeMode', 'night')
      localStorage.setItem('island.mood', 'undercurrent')
      sessionStorage.setItem('island.entered', '1')
    } catch {
      /* ignore */
    }
  })
  await page.goto(BASE + '/fire', { waitUntil: 'networkidle', timeout: 20000 })
  await page.waitForTimeout(2200)
  await page.screenshot({ path: `${OUT}/${viewport.tag}-00-entry.png` })

  const marks = [0, 0.25, 0.5, 1, 1.5, 2.4]
  for (const mark of marks) {
    await page.evaluate((progress) => {
      const section = document.querySelector('.deck')
      if (!section) return
      const total = Number(section.querySelectorAll('.deck-card').length) - 1
      const scrollable = section.offsetHeight - window.innerHeight
      const top = section.getBoundingClientRect().top + window.scrollY
      const target = top + (total > 0 ? (progress / total) * scrollable : 0)
      window.scrollTo(0, target)
    }, mark)
    await page.waitForTimeout(700)
    await page.screenshot({ path: `${OUT}/${viewport.tag}-${String(mark).replace('.', '_')}.png` })
  }

  // 点一下当前卡右上角（应进入详情）
  await page.evaluate(() => {
    const section = document.querySelector('.deck')
    if (!section) return
    const scrollable = section.offsetHeight - window.innerHeight
    const top = section.getBoundingClientRect().top + window.scrollY
    window.scrollTo(0, top + scrollable * 0.3)
  })
  await page.waitForTimeout(600)
  const card = page.locator('.deck-card[data-focus="true"]').first()
  const count = await card.count()
  if (count > 0) {
    await card.click({ position: { x: 120, y: 80 } })
    await page.waitForTimeout(1400)
    console.log(viewport.tag, 'click focused card →', page.url())
  }
  await page.screenshot({ path: `${OUT}/${viewport.tag}-after-click.png` })
  await context.close()
}

await browser.close()
console.log(errors.length ? 'problems:\n' + errors.slice(0, 10).join('\n') : 'deck shots ok, no console errors')

