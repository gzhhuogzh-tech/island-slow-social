// 模块：工具 · 后台 / 真人守岛人 / 关注 / 私信 / 月度来信 验收（Web）
// 职责：注册两个账号 → 资料页关注 → 私信 → 月度来信 → 用户在守岛人留言 → 管理员后台回复 → 用户轮询收到
// 用法：node tools/e2e3.mjs

import { chromium } from 'playwright-core'
import { mkdirSync } from 'node:fs'

const EDGE = 'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe'
const BASE = process.env.SHOOT_BASE || 'http://127.0.0.1:5173'
const API = 'http://127.0.0.1:8080/api'
const OUT = '.shots/social'
mkdirSync(OUT, { recursive: true })

const api = async (method, path, body, token) => {
  const response = await fetch(API + path, {
    method,
    headers: { 'Content-Type': 'application/json', ...(token ? { Authorization: 'Bearer ' + token } : {}) },
    body: body ? JSON.stringify(body) : undefined,
  })
  return { status: response.status, json: await response.json() }
}

const suffix = String(Date.now()).slice(-5)
const regA = await api('POST', '/auth/register', { loginName: 'uiA_' + suffix, password: 'island-web-2026', nickname: '屿上来客' })
const regB = await api('POST', '/auth/register', { loginName: 'uiB_' + suffix, password: 'island-web-2026', nickname: '晚风信箱' })
const A = { token: regA.json.data.token, ...regA.json.data.user, expiresAt: regA.json.data.expiresAt }
const B = { token: regB.json.data.token, ...regB.json.data.user }
const adminLogin = await api('POST', '/admin/auth/login', { username: 'island', password: 'island-admin-2026' })
const adminToken = adminLogin.json.data.token
console.log('A:', A.userNo, 'B:', B.userNo)

const browser = await chromium.launch({ executablePath: EDGE, headless: true })
const context = await browser.newContext({ viewport: { width: 1440, height: 900 }, locale: 'zh-CN' })
await context.addInitScript(
  ({ token, user, expiresAt }) => {
    try {
      localStorage.setItem('island.themeMode', 'night')
      localStorage.setItem('island.token', token)
      localStorage.setItem('island.user', JSON.stringify(user))
      localStorage.setItem('island.registered', '1')
      if (expiresAt) localStorage.setItem('island.token.expiresAt', expiresAt)
      sessionStorage.setItem('island.entered', '1')
    } catch {
      /* ignore */
    }
  },
  { token: A.token, user: regA.json.data.user, expiresAt: A.expiresAt },
)
const page = await context.newPage()
const errors = []
page.on('pageerror', (error) => errors.push('PAGEERROR ' + error.message))
page.on('console', (message) => {
  if (message.type() !== 'error') return
  const text = message.text()
  if (text.includes('status of 403') || text.includes('status of 404')) return
  errors.push('CONSOLE ' + text.slice(0, 200))
})
const wait = (ms) => page.waitForTimeout(ms)
const shot = (name) => page.screenshot({ path: `${OUT}/${name}.png` })

try {
  // 1. 岛屿地图：10 个去处
  await page.goto(BASE + '/', { waitUntil: 'networkidle' })
  await wait(1500)
  await page.evaluate(() => document.querySelector('.island-map')?.scrollIntoView({ behavior: 'instant', block: 'center' }))
  await wait(700)
  console.log('island tiles:', await page.locator('.island-tile').count())
  await shot('01-island-map')

  // 2. 月度来信
  await page.goto(BASE + '/monthly', { waitUntil: 'networkidle' })
  await wait(1400)
  console.log('monthly letter:', await page.locator('.monthly-letter').count(), (await page.locator('.monthly-letter__greeting').textContent().catch(() => '') || '').trim())
  await shot('02-monthly')

  // 3. 私信：按岛号开一段会话并发消息
  await page.goto(BASE + '/messages', { waitUntil: 'networkidle' })
  await wait(1200)
  await page.locator('.messages-find__input').fill(B.userNo)
  await page.getByRole('button', { name: '开始私聊' }).click()
  await wait(1600)
  console.log('conversations:', await page.locator('.messages-item').count())
  await page.locator('.messages-compose__input').fill('你好，在资料页看到你了。')
  await page.getByRole('button', { name: '发送私信' }).click()
  await wait(1200)
  console.log('bubbles:', await page.locator('.messages-bubble').count())
  await shot('03-messages')

  // 4. 资料页：关注 / 取消关注 / 私聊
  await page.goto(BASE + `/u/${B.userNo}`, { waitUntil: 'networkidle' })
  await wait(1200)
  console.log('profile name:', (await page.locator('.profile-head__name').textContent())?.trim())
  const followButton = page.getByRole('button', { name: '关注', exact: true })
  await followButton.click()
  await wait(1000)
  console.log('followed:', await page.getByRole('button', { name: '已关注' }).count(), 'followers:', (await page.locator('.profile-stats .mono').nth(1).textContent())?.trim())
  await shot('04-profile')
  await page.getByRole('button', { name: '私聊' }).click()
  await wait(1400)
  console.log('after message click url:', page.url())

  // 5. 守岛人：用户留言 → 管理员后台回复 → 用户轮询收到
  await page.goto(BASE + '/keeper', { waitUntil: 'networkidle' })
  await wait(1200)
  await page.locator('.keeper-mode').first().click()
  await wait(1200)
  await page.locator('.keeper-input').fill('今天在地铁上突然很想哭，说不上为什么。')
  await page.getByRole('button', { name: '寄出' }).click()
  await wait(1800)
  console.log('waiting hint:', await page.locator('.keeper-waiting').count())
  await shot('05-keeper-waiting')

  const sessions = await api('GET', '/admin/keeper/sessions?scope=all&limit=20', null, adminToken)
  const mine = sessions.json.data.items.find((item) => item.userNo === A.userNo)
  console.log('admin found session:', Boolean(mine))
  if (mine) {
    const reply = await api('POST', `/admin/keeper/sessions/${mine.id}/reply`, { content: '嗯，我听见了。地铁上那种突然的难过，常常是身体先替你说了话。' }, adminToken)
    console.log('admin reply status:', reply.status)
    await wait(6500)
    const keeperBubbles = await page.locator('.bubble--keeper').allTextContents()
    console.log('user sees keeper reply:', keeperBubbles.some((text) => text.includes('地铁上那种突然的难过')))
    await shot('06-keeper-replied')
  }
  const notifications = await api('GET', '/notifications?limit=5', null, A.token)
  console.log('A notifications:', notifications.json.data.items.map((item) => item.type).join(','))
} catch (error) {
  errors.push('E2E ' + error.message)
  await shot('99-failure')
} finally {
  console.log(errors.length ? 'problems:\n' + errors.slice(0, 10).join('\n') : 'social e2e ok')
  await browser.close()
}
