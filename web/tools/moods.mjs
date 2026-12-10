// 模块：工具 · 海况天气验收（Web）
// 职责：四种海况各截一张首页/篝火，检查风、雾、暗流、暴雨的表现与可读性

import { chromium } from 'playwright-core'
import { mkdirSync } from 'node:fs'

const EDGE = 'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe'
const BASE = process.env.SHOOT_BASE || 'http://127.0.0.1:5173'
const OUT = '.shots/moods'
mkdirSync(OUT, { recursive: true })

const MOODS = ['sunny_breeze', 'sea_fog', 'undercurrent', 'storm']
const PAGES = [
  { name: 'home', url: '/', wait: 4200 },
  { name: 'feed', url: '/fire', wait: 3200 },
]

const browser = await chromium.launch({ executablePath: EDGE, headless: true })
const errors = []

for (const viewport of [
  { tag: 'desktop', width: 1440, height: 900 },
  { tag: 'mobile', width: 390, height: 844 },
]) {
  for (const mood of MOODS) {
    for (const target of PAGES) {
      const context = await browser.newContext({
        viewport: { width: viewport.width, height: viewport.height },
        locale: 'zh-CN',
        reducedMotion: process.env.SHOOT_REDUCED === '1' ? 'reduce' : 'no-preference',
      })
      const page = await context.newPage()
      page.on('pageerror', (error) => errors.push(mood + ' PAGEERROR ' + error.message))
      page.on('console', (message) => {
        if (message.type() === 'error') errors.push(mood + ' CONSOLE ' + message.text().slice(0, 200))
      })
      await page.addInitScript(([code]) => {
        try {
          localStorage.setItem('island.themeMode', 'night')
          localStorage.setItem('island.mood', code)
          sessionStorage.setItem('island.entered', '1')
        } catch {
          /* ignore */
        }
      }, [mood])
      await page.goto(BASE + target.url, { waitUntil: 'networkidle', timeout: 20000 })
      await page.waitForTimeout(target.wait)
      await page.screenshot({ path: `${OUT}/${viewport.tag}-${mood}-${target.name}.png` })
      await context.close()
    }
  }
}

await browser.close()
console.log(errors.length ? 'problems:\n' + errors.slice(0, 10).join('\n') : 'mood shots ok, no console errors')
