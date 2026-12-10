// 模块：工具 · 交互验收（Web）
// 职责：真的点一遍——互动、留言（含游客→登录→自动重发）、举报弹层、守岛人对话、选海况、沉浸阅读，并截图留证
// 用法：node tools/e2e.mjs [基础地址]

import { chromium } from 'playwright-core'
import { mkdirSync } from 'node:fs'

const EDGE = 'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe'
const BASE = process.argv[2] || 'http://127.0.0.1:5173'
const OUT = '.shots/e2e'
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
const expected403 = []
page.on('pageerror', (error) => errors.push('PAGEERROR ' + error.message))
page.on('console', (message) => {
  if (message.type() === 'error') {
    const text = message.text()
    if (text.includes('status of 403')) expected403.push(text)
    else errors.push('CONSOLE ' + text.slice(0, 300))
  }
})

const log = (...args) => console.log(...args)
const shot = (name) => page.screenshot({ path: `${OUT}/${name}.png` })

try {
  // 1. 首页 → 选海况
  await page.goto(BASE + '/', { waitUntil: 'networkidle' })
  await page.waitForTimeout(1800)
  await page.getByRole('radio', { name: /暴风骤雨/ }).click()
  await page.waitForTimeout(2600)
  log('home mood picked:', await page.locator('.mood-today__name').textContent())
  log('home greeting:', await page.locator('.home-hero__sub').textContent())
  await shot('01-home-storm')

  // 2. 篝火：切标签 → 卡组里翻开一张
  await page.goto(BASE + '/fire', { waitUntil: 'networkidle' })
  await page.waitForTimeout(1500)
  await page.locator('.tagbar__pill').nth(2).click()
  await page.waitForTimeout(1200)
  log('active tag:', await page.locator('.tagbar__pill[data-active="true"]').textContent())
  await shot('02-feed-tag')
  await page.locator('.tagbar__pill').first().click()
  await page.waitForTimeout(1400)
  await page.evaluate(() => {
    const section = document.querySelector('.deck')
    const scrollable = section.offsetHeight - window.innerHeight
    const top = section.getBoundingClientRect().top + window.scrollY
    window.scrollTo(0, top + scrollable * 0.28)
  })
  await page.waitForTimeout(700)
  const focused = page.locator('.deck-card[data-focus="true"]').first()
  log('deck cards:', await page.locator('.deck-card').count())
  await focused.click({ position: { x: 140, y: 120 } })
  await page.waitForTimeout(1600)
  log('detail url:', page.url())
  await shot('03-story')

  // 3. 互动
  const wave = page.locator('.story-action').nth(0)
  log('wave before:', (await wave.textContent()).replace(/\s+/g, ' '))
  await wave.click()
  await page.waitForTimeout(900)
  log('wave after:', (await wave.textContent()).replace(/\s+/g, ' '))
  const fire = page.locator('.story-action').nth(1)
  await fire.click()
  await page.waitForTimeout(900)
  log('fire after:', (await fire.textContent()).replace(/\s+/g, ' '))
  await shot('04-story-interacted')

  // 4. 留言：游客会被要求登录 → 注册 → 自动把那句话送出去
  const input = page.locator('.comment-compose__input')
  await input.scrollIntoViewIfNeeded()
  await input.fill('我也在数冰箱里的鸡蛋。')
  await page.locator('.comment-compose__send').click()
  await page.waitForTimeout(1200)
  const loginTitle = await page.locator('.sheet-title').textContent().catch(() => null)
  log('login sheet:', loginTitle)
  if (loginTitle) {
    await page.getByRole('tab', { name: '注册' }).click()
    const suffix = String(Date.now()).slice(-6)
    await page.locator('.form-input').nth(0).fill('web_' + suffix)
    await page.locator('.form-input').nth(1).fill('island-web-2026')
    await page.waitForTimeout(200)
    await shot('05-login-sheet')
    await page.getByRole('button', { name: '建岛' }).click()
    await page.waitForTimeout(2200)
    log('registered user:', await page.evaluate(() => localStorage.getItem('island.user')))
  }
  log('comment count after send:', await page.locator('.comment').count())
  await shot('06-story-comment')

  const mine = page.locator('.comment').last()
  if (await mine.getByRole('button', { name: '删除', exact: true }).count()) {
    await mine.getByRole('button', { name: '删除', exact: true }).click()
    await page.waitForTimeout(200)
    await page.getByRole('button', { name: '确认删除' }).click()
    await page.waitForTimeout(900)
    log('comment count after delete:', await page.locator('.comment').count())
  }

  // 5. 举报弹层（只打开，不提交）
  await page.getByRole('button', { name: /举报/ }).click()
  await page.waitForTimeout(600)
  log('report sheet:', await page.locator('.sheet-title').textContent())
  await page.locator('.report-reason').nth(2).click()
  await shot('07-report')
  await page.getByRole('button', { name: '先不说了' }).click()
  await page.waitForTimeout(500)

  // 6. 沉浸阅读
  await page.getByRole('button', { name: '沉浸' }).click()
  await page.waitForTimeout(800)
  await shot('08-immersive')
  await page.getByRole('button', { name: '退出沉浸' }).click()
  await page.waitForTimeout(500)

  // 7. 守岛人
  await page.goto(BASE + '/keeper', { waitUntil: 'networkidle' })
  await page.waitForTimeout(1200)
  await page.locator('.keeper-mode').first().click()
  await page.waitForTimeout(1500)
  await page.locator('.keeper-input').fill('今天有点累，但不知道从哪说起。')
  await page.locator('.keeper-send').click()
  await page.waitForTimeout(2000)
  log('keeper bubbles:', await page.locator('.bubble').count())
  log('last reply:', (await page.locator('.bubble--keeper').last().textContent()).slice(0, 60))
  await shot('09-keeper-chat')

  // 8. 回声
  await page.goto(BASE + '/echo', { waitUntil: 'networkidle' })
  await page.waitForTimeout(1200)
  await shot('10-echo')

  // 9. 昼夜切换
  await page.goto(BASE + '/', { waitUntil: 'networkidle' })
  await page.waitForTimeout(900)
  await page.locator('.topbar__theme').click()
  await page.waitForTimeout(1600)
  log('theme after toggle:', await page.evaluate(() => document.documentElement.dataset.theme))
  await shot('11-home-toggled')
  await page.goto(BASE + '/fire', { waitUntil: 'networkidle' })
  await page.waitForTimeout(1500)
  await shot('12-feed-toggled')
} catch (error) {
  errors.push('E2E ' + error.message)
  await shot('99-failure')
} finally {
  log('expected 403 (guest→login path):', expected403.length)
  console.log(errors.length ? 'problems:\n' + errors.slice(0, 12).join('\n') : 'e2e ok, no unexpected console errors')
  await browser.close()
}

