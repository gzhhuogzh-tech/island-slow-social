// 模块：工具 · 个人中心 / 找人 / 私信入口 / 留言回复 验收（Web）
// 职责：两个账号：找岛民（昵称+岛号）→ 关注 → 个人中心关系列表 → A 留言 → B 回复 A 的留言 → 顶栏用户菜单/退出
// 用法：node tools/e2e4.mjs

import { chromium } from 'playwright-core'
import { mkdirSync } from 'node:fs'

const EDGE = 'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe'
const BASE = process.env.SHOOT_BASE || 'http://127.0.0.1:5173'
const API = 'http://127.0.0.1:8080/api'
const OUT = '.shots/people'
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
const regA = await api('POST', '/auth/register', { loginName: 'pA_' + suffix, password: 'island-web-2026', nickname: '看海的人' })
const regB = await api('POST', '/auth/register', { loginName: 'pB_' + suffix, password: 'island-web-2026', nickname: '写信的人' })
const A = { token: regA.json.data.token, ...regA.json.data.user }
const B = { token: regB.json.data.token, ...regB.json.data.user }
console.log('A:', A.userNo, A.nickname, '| B:', B.userNo, B.nickname)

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
  if (message.type() !== 'error') return
  const text = message.text()
  if (text.includes('status of 403') || text.includes('status of 404')) return
  errors.push('CONSOLE ' + text.slice(0, 200))
})
const wait = (ms) => page.waitForTimeout(ms)
const shot = (name) => page.screenshot({ path: `${OUT}/${name}.png` })
const loginAs = async (token, user) => {
  await page.evaluate(
    ({ token, user }) => {
      localStorage.setItem('island.token', token)
      localStorage.setItem('island.user', JSON.stringify(user))
      localStorage.setItem('island.registered', '1')
    },
    { token, user },
  )
  await page.reload({ waitUntil: 'networkidle' })
}

try {
  // 0. 以 A 账号进入（先写本地再刷新，避免 init script 覆盖）
  await page.goto(BASE + '/', { waitUntil: 'networkidle' })
  await loginAs(A.token, regA.json.data.user)
  await wait(1400)

  // 1. 顶栏用户菜单
  await page.locator('.topbar__user').click()
  await wait(400)
  console.log('user menu items:', await page.locator('.user-menu__item').count())
  await shot('01-user-menu')
  await page.locator('.topbar__user').click()

  // 2. 找岛民：按昵称搜 B，关注
  await page.goto(BASE + '/people', { waitUntil: 'networkidle' })
  await wait(1000)
  await page.locator('.people-search__input').fill('写信的人')
  await wait(1200)
  console.log('search results:', await page.locator('.people-row').count())
  await page.locator('.people-row__action').first().click()
  await wait(1000)
  console.log('followed text:', (await page.locator('.people-row__action').first().textContent())?.trim())
  await shot('02-people-search')

  // 按岛号精确搜
  await page.locator('.people-search__input').fill(B.userNo)
  await wait(1200)
  console.log('search by userNo rows:', await page.locator('.people-row').count())

  // 3. 个人中心：关系列表 / 快捷入口
  await page.goto(BASE + '/mine', { waitUntil: 'networkidle' })
  await wait(1400)
  await page.getByRole('tab', { name: /关注/ }).click()
  await wait(1000)
  console.log('relations people:', await page.locator('.mine-person').count())
  await shot('03-mine-center')

  // 编辑资料
  await page.getByRole('button', { name: '编辑资料' }).click()
  await wait(500)
  await page.locator('.form-input').first().fill('看海的人·新名字')
  await page.getByRole('button', { name: '保存' }).click()
  await wait(1200)
  console.log('nickname after edit:', (await page.locator('.mine-id').textContent())?.trim())

  // 4. A 在故事下留言
  await page.goto(BASE + '/fire/9006', { waitUntil: 'networkidle' })
  await wait(1400)
  const commentCountBefore = await page.locator('.comment').count()
  await page.locator('.comment-compose__input').fill('这条留言是 A 写给岛上的。')
  await page.getByRole('button', { name: '说', exact: true }).click()
  await wait(1200)
  console.log('comments A:', commentCountBefore, '→', await page.locator('.comment').count())

  // 5. 切 B 账号，回复 A 的留言
  await loginAs(B.token, regB.json.data.user)
  await page.goto(BASE + '/fire/9006', { waitUntil: 'networkidle' })
  await wait(1400)
  const replyButtons = page.locator('.comment__action', { hasText: '回复' })
  console.log('reply buttons:', await replyButtons.count())
  await replyButtons.last().click()
  await wait(300)
  console.log('reply bar:', await page.locator('.comment-compose__reply').count())
  await page.locator('.comment-compose__input').fill('B 回你一句：这条我也看到了。')
  await page.getByRole('button', { name: '说', exact: true }).click()
  await wait(1200)
  console.log('reply-to labels:', await page.locator('.comment__reply-to').count())
  await shot('04-comment-reply')

  // 6. 私信入口（顶栏信封）与私信页
  await page.locator('.topbar__tool[aria-label="私信"]').click()
  await wait(1400)
  console.log('messages url:', page.url())

  // 7. 退出登录
  await page.locator('.topbar__user').click()
  await wait(300)
  await page.getByRole('menuitem', { name: '退出登录' }).click()
  await wait(1800)
  console.log('after logout url:', page.url(), 'login btn:', await page.locator('.topbar__login').count())
} catch (error) {
  errors.push('E2E ' + error.message)
  await shot('99-failure')
} finally {
  console.log(errors.length ? 'problems:\n' + errors.slice(0, 10).join('\n') : 'people/comment e2e ok')
  await browser.close()
}
