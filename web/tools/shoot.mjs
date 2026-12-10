// 模块：工具 · 无头截图（Web）
// 职责：用本机 Edge 打开 dev server 逐页截图 + 收集控制台错误，供视觉验收
// 用法：node tools/shoot.mjs [路由过滤词]

import { chromium } from 'playwright-core'
import { mkdirSync } from 'node:fs'

const EDGE = 'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe'
const BASE = process.env.SHOOT_BASE || 'http://127.0.0.1:5173'
const OUT = '.shots'
mkdirSync(OUT, { recursive: true })

const filter = process.argv[2] || ''

// 可指定主题：SHOOT_THEME=night / day / auto
const THEME = process.env.SHOOT_THEME || 'night'

const TARGETS = [
  { name: 'welcome', url: '/welcome', wait: 3400, full: false, fresh: true },
  { name: 'home', url: '/', wait: 4200, full: true },
  { name: 'feed', url: '/fire', wait: 3400, full: false },
  { name: 'story', url: '/fire/9006', wait: 3400, full: false },
  { name: 'keeper', url: '/keeper', wait: 3000, full: false },
  { name: 'echo', url: '/echo', wait: 2200, full: false },
  { name: 'compose', url: '/compose', wait: 2400, full: false },
  { name: 'mine', url: '/mine', wait: 2600, full: false },
  { name: 'glimmer', url: '/glimmer', wait: 2600, full: false },
  { name: 'discover', url: '/discover', wait: 2600, full: false },
  { name: 'cove', url: '/cove', wait: 2600, full: false },
  { name: 'bay', url: '/bay', wait: 2600, full: false },
  { name: 'lighthouse', url: '/lighthouse', wait: 2600, full: false },
  { name: 'penpal', url: '/penpal', wait: 2600, full: false },
].filter((target) => !filter || target.name.includes(filter))

const VIEWPORTS = [
  { tag: 'desktop', width: 1440, height: 900 },
  { tag: 'mobile', width: 390, height: 844 },
]

const browser = await chromium.launch({ executablePath: EDGE, headless: true })
let failed = 0

for (const viewport of VIEWPORTS) {
  for (const target of TARGETS) {
    const context = await browser.newContext({
      viewport: { width: viewport.width, height: viewport.height },
      deviceScaleFactor: 1,
      locale: 'zh-CN',
      reducedMotion: process.env.SHOOT_REDUCED === '1' ? 'reduce' : 'no-preference',
    })
    const page = await context.newPage()
    await page.addInitScript(
      ([theme, entered]) => {
        try {
          localStorage.setItem('island.themeMode', theme)
          if (entered) sessionStorage.setItem('island.entered', '1')
        } catch {
          /* ignore */
        }
      },
      [THEME, !target.fresh],
    )
    const errors = []
    page.on('console', (message) => {
      if (message.type() === 'error') errors.push(message.text())
    })
    page.on('pageerror', (error) => errors.push('PAGEERROR ' + error.message))
    try {
      await page.goto(BASE + target.url, { waitUntil: 'networkidle', timeout: 20000 })
      await page.waitForTimeout(target.wait)
      if (target.full) {
        await page.screenshot({ path: `${OUT}/${viewport.tag}-${target.name}-${THEME}-full.png`, fullPage: true })
      }
      await page.screenshot({ path: `${OUT}/${viewport.tag}-${target.name}-${THEME}.png` })
      const label = `[${viewport.tag}] ${target.name}`
      if (errors.length) {
        failed += 1
        console.log(`${label} ✗ ${errors.length} error(s)`)
        errors.slice(0, 6).forEach((error) => console.log('   ', error.slice(0, 400)))
      } else {
        console.log(`${label} ✓`)
      }
    } catch (error) {
      failed += 1
      console.log(`[${viewport.tag}] ${target.name} ✗ ${error.message}`)
    }
    await context.close()
  }
}

await browser.close()
console.log(failed ? `done, ${failed} page(s) with problems` : 'done, all clean')






