// 模块：工具 · 新功能链路验收（Web）
// 职责：发表故事 → 我的岛 → 拾贝 → 搜索 → 避风湾 → 同频海湾 → 注册 → 灯塔来信 → 笔友信箱
// 用法：node tools/e2e2.mjs

import { chromium } from 'playwright-core'
import { mkdirSync } from 'node:fs'

const EDGE = 'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe'
const BASE = process.env.SHOOT_BASE || 'http://127.0.0.1:5173'
const OUT = '.shots/features'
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
let expected403 = 0
page.on('pageerror', (e) => errors.push('PAGEERROR ' + e.message))
page.on('console', (m) => {
  if (m.type() !== 'error') return
  const text = m.text()
  if (text.includes('status of 403')) expected403 += 1
  else errors.push('CONSOLE ' + text.slice(0, 240))
})

const log = (...args) => console.log(...args)
const shot = (name) => page.screenshot({ path: `${OUT}/${name}.png` })
const wait = (ms) => page.waitForTimeout(ms)

try {
  // ---------------- 1. 发表故事 ----------------
  await page.goto(BASE + '/compose', { waitUntil: 'networkidle' })
  await wait(1200)
  await page.locator('.compose-title-input').fill('那天我把闹钟关了，睡到中午')
  const areas = page.locator('.compose-textarea')
  await areas.nth(0).fill('连续三个月，每天早上六点的闹钟。到后来，闹钟响之前我醒了。')
  await areas.nth(1).fill('有天我把它按掉，睡到中午。醒来第一反应是愧疚，第二反应是饿。')
  await areas.nth(2).fill('现在那件事过去了。偶尔还是会早醒，但醒了就躺着，不急着起来。')
  await page.locator('.compose-quote-input').fill('错过一次日出，太阳也不会怪我')
  const chips = page.locator('.compose-letter .chip-toggle')
  await chips.nth(0).click()
  await chips.nth(1).click()
  await wait(400)
  await shot('01-compose-filled')
  await page.getByRole('button', { name: '放到篝火边' }).click()
  await wait(2200)
  log('compose → url:', page.url())
  const storyRows = await page.locator('.mine-row').count()
  log('mine story rows:', storyRows)
  await shot('02-mine-stories')

  // ---------------- 2. 我的岛：下架刚发的 ----------------
  const firstRow = page.locator('.mine-row').first()
  const firstTitle = await firstRow.locator('.mine-row__title').textContent()
  log('first story title:', firstTitle)
  await firstRow.getByRole('button', { name: '下架' }).click()
  await wait(200)
  await firstRow.getByRole('button', { name: '确认下架' }).click()
  await wait(1200)
  log('mine rows after delete:', await page.locator('.mine-row').count())

  // ---------------- 3. 拾贝 ----------------
  await page.goto(BASE + '/glimmer', { waitUntil: 'networkidle' })
  await wait(900)
  await page.getByRole('button', { name: '捡一枚' }).click()
  await wait(400)
  await page.locator('.glimmer-capsule').first().click()
  await page.locator('.glimmer-composer__text').fill('下午在阳台站了一会儿，风是凉的。')
  await page.getByRole('button', { name: '收进贝壳' }).click()
  await wait(1400)
  log('glimmer notes:', await page.locator('.glimmer-note').count())
  await shot('03-glimmer')

  // ---------------- 4. 搜索 ----------------
  await page.goto(BASE + '/discover', { waitUntil: 'networkidle' })
  await wait(800)
  await page.locator('.discover-search__input').fill('夜')
  await wait(1600)
  log('search results:', await page.locator('.discover-row').count())
  await shot('04-discover')

  // ---------------- 5. 避风湾 ----------------
  await page.goto(BASE + '/cove', { waitUntil: 'networkidle' })
  await wait(1200)
  await page.getByRole('button', { name: '开始' }).click()
  await wait(2600)
  log('cove phase during run:', await page.locator('.cove-phase__label').textContent())
  await shot('05-cove-breathing')
  await page.getByRole('button', { name: '可以先停' }).click()
  await wait(500)
  await page.getByRole('tab', { name: '五感着陆' }).click()
  await wait(500)
  await page.locator('.cove-sense-card').first().click()
  await wait(1500)
  log('cove grounding floating:', await page.locator('.cove-floating').count())
  await shot('06-cove-sense')
  await page.locator('.cove-sense-card').first().click()
  await wait(400)
  await page.getByRole('tab', { name: '自然声景' }).click()
  await wait(400)
  await page.locator('.cove-sound-card').first().click()
  await wait(1200)
  log('cove sound active:', await page.locator('.cove-sound-card[data-active="true"]').count())
  await shot('07-cove-sound')

  // ---------------- 6. 同频海湾 ----------------
  await page.goto(BASE + '/bay', { waitUntil: 'networkidle' })
  await wait(2000)
  log('bay count text:', (await page.locator('.bay-title').textContent()).replace(/\s+/g, ' '))
  await shot('08-bay')
  await page.getByRole('button', { name: '离开海湾' }).click()
  await wait(1200)
  log('bay leave → url:', page.url())

  // ---------------- 7. 注册（从灯塔的登录闸） ----------------
  await page.goto(BASE + '/lighthouse', { waitUntil: 'networkidle' })
  await wait(1200)
  await page.getByRole('button', { name: '登录 / 注册' }).click()
  await wait(600)
  await page.getByRole('tab', { name: '注册' }).click()
  const suffix = String(Date.now()).slice(-6)
  await page.locator('.form-input').nth(0).fill('web2_' + suffix)
  await page.locator('.form-input').nth(1).fill('island-web-2026')
  await page.getByRole('button', { name: '建岛' }).click()
  await wait(2200)
  log('lighthouse after register:', (await page.locator('.page-head__title').textContent().catch(() => 'no-head')))
  await page.getByRole('button', { name: '写一封给未来' }).click()
  await wait(600)
  await page.locator('.lh-day').nth(0).click()
  await page.locator('.lh-write').fill('七天后的我：如果还在犹豫，就先睡一觉。')
  await page.getByRole('button', { name: '交给灯塔' }).click()
  await wait(1800)
  log('lighthouse cards:', await page.locator('.lh-card').count())
  await shot('09-lighthouse')

  // ---------------- 8. 笔友信箱：两个账号递灯 → 接灯 → 成一封信 ----------------
  const userA = await page.evaluate(() => JSON.parse(localStorage.getItem('island.user') || '{}'))
  log('account A:', userA.userNo, userA.nickname)

  // B 账号：在第二个浏览器上下文里注册
  const contextB = await browser.newContext({ viewport: { width: 1440, height: 900 }, locale: 'zh-CN' })
  await contextB.addInitScript(() => {
    try {
      localStorage.setItem('island.themeMode', 'night')
      sessionStorage.setItem('island.entered', '1')
    } catch {
      /* ignore */
    }
  })
  const pageB = await contextB.newPage()
  pageB.on('pageerror', (e) => errors.push('B PAGEERROR ' + e.message))
  await pageB.goto(BASE + '/penpal', { waitUntil: 'networkidle' })
  await wait(1000)
  await pageB.getByRole('button', { name: '登录 / 注册' }).click()
  await wait(600)
  await pageB.getByRole('tab', { name: '注册' }).click()
  await pageB.locator('.form-input').nth(0).fill('webB_' + suffix)
  await pageB.locator('.form-input').nth(1).fill('island-web-2026')
  await pageB.getByRole('button', { name: '建岛' }).click()
  await wait(2000)
  const userB = await pageB.evaluate(() => JSON.parse(localStorage.getItem('island.user') || '{}'))
  log('account B:', userB.userNo, userB.nickname)

  // A 给 B 递灯
  await page.goto(BASE + '/penpal', { waitUntil: 'networkidle' })
  await wait(1200)
  await page.getByRole('button', { name: '按岛号递灯' }).click()
  await wait(400)
  await page.locator('.form-input').fill(userB.userNo)
  const lightToast = page.waitForEvent('console', { timeout: 3000 }).catch(() => null)
  await page.getByRole('button', { name: '递出去' }).click()
  await wait(1500)
  await lightToast
  log('A sent light → pending/matched')

  // B 收灯 → 接灯 → 看到笔友
  await pageB.goto(BASE + '/penpal', { waitUntil: 'networkidle' })
  await wait(1400)
  log('B incoming lights:', await pageB.locator('.penpal-light').count())
  await pageB.locator('.penpal-light').first().getByRole('button', { name: '接下' }).click()
  await wait(1600)
  log('B pens:', await pageB.locator('.penpal-item').count())
  await pageB.locator('.penpal-item').first().click()
  await wait(1000)
  await pageB.locator('.penpal-compose__text').fill('你好，我是刚刚接你灯的人。今天海面很安静。')
  await pageB.getByRole('button', { name: '寄出' }).click()
  await wait(1600)
  log('B on-the-way:', await pageB.locator('.penpal-letters__way').count())
  await pageB.screenshot({ path: `${OUT}/10-penpal.png` })
  await contextB.close()

  // A 这边应该也出现了这位笔友
  await page.goto(BASE + '/penpal', { waitUntil: 'networkidle' })
  await wait(1200)
  log('A pens:', await page.locator('.penpal-item').count())
} catch (error) {
  errors.push('E2E ' + error.message)
  await shot('99-failure')
} finally {
  log('expected 403:', expected403)
  console.log(errors.length ? 'problems:\n' + errors.slice(0, 12).join('\n') : 'features e2e ok, no unexpected console errors')
  await browser.close()
}
