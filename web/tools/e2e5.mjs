// 模块：工具 · 关注动态 + 内容审核 + 举报台账 验收（Web）
// 职责：B 发待审内容 → 管理员在后台通过 → A 的关注动态里能看到；B 举报 A 的内容 → 管理员处理举报
// 用法：node tools/e2e5.mjs

import { chromium } from 'playwright-core'
import { mkdirSync } from 'node:fs'

const EDGE = 'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe'
const BASE = process.env.SHOOT_BASE || 'http://127.0.0.1:5173'
const API = 'http://127.0.0.1:8080/api'
const OUT = '.shots/moderation'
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
const regA = await api('POST', '/auth/register', { loginName: 'pA_' + suffix, password: 'island-web-2026', nickname: '看关注的人' })
const regB = await api('POST', '/auth/register', { loginName: 'pB_' + suffix, password: 'island-web-2026', nickname: '写待审内容的人' })
const A = { token: regA.json.data.token, ...regA.json.data.user }
const B = { token: regB.json.data.token, ...regB.json.data.user }
console.log('A:', A.userNo, 'B:', B.userNo)

// A 关注 B
await api('POST', `/users/${B.userNo}/follow`, null, A.token)

// B 发一篇含测试关键词的内容 → 机器拦下，待审
const pendingTitle = '这篇需要岛上的人看一眼（联调）'
const pending = await api('POST', '/posts', {
  postType: 1,
  title: pendingTitle,
  stageReef: '第一幕：测试关键词 需要人工看一眼的测试词。',
  stageAnchor: '第二幕：如果通过，关注我的人应该能在关注动态里看到。',
  stageCoast: '第三幕：如果驳回，作者会收到回声。',
  quote: '人工过一眼再放上篝火',
  isAnonymous: false,
  tagIds: [],
  submit: true,
}, B.token)
console.log('pending post:', pending.status, pending.json.data)

// A 发一篇正常内容，给 B 举报
const normal = await api('POST', '/posts', {
  postType: 2,
  content: '这是一篇用于举报台账联调的漂流瓶。',
  isAnonymous: true,
  tagIds: [],
  submit: true,
}, A.token)
const normalId = normal.json.data.id
const report = await api('POST', '/reports', {
  targetType: 1,
  targetId: normalId,
  reasonCode: 'spam',
  description: '联调举报：这条看起来像广告。',
}, B.token)
console.log('report:', report.status, report.json.data)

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
  if (text.includes('status of 40')) return
  errors.push('CONSOLE ' + text.slice(0, 200))
})
const wait = (ms) => page.waitForTimeout(ms)
const shot = (name) => page.screenshot({ path: `${OUT}/${name}.png` })

try {
  // 管理员登录
  await page.goto(BASE + '/admin/login', { waitUntil: 'networkidle' })
  await wait(900)
  await page.locator('.form-input').nth(0).fill('island')
  await page.locator('.form-input').nth(1).fill('island-admin-2026')
  await page.getByRole('button', { name: '进值班室' }).click()
  await wait(1800)
  console.log('admin url:', page.url())

  // 内容审核：待审列表
  await page.goto(BASE + '/admin/posts', { waitUntil: 'networkidle' })
  await wait(1600)
  console.log('admin tabs:', await page.locator('.admin-tabs__link').count())
  console.log('pending items:', await page.locator('.mod-item').count())
  const titleCount = await page.locator('.mod-item__title', { hasText: pendingTitle }).count()
  console.log('pending item found:', titleCount)
  if (titleCount > 0) {
    await page.locator('.mod-item', { hasText: pendingTitle }).first().click()
    await wait(900)
    console.log('detail sections:', await page.locator('.mod-section').count())
    await shot('01-admin-posts-pending')
    await page.locator('.mod-actions .admin-chat__input').fill('看过了，可以放上篝火。')
    await page.getByRole('button', { name: '通过，放上篝火' }).click()
    await wait(1600)
    console.log('after approve reason:', (await page.locator('.mod-detail__meta').textContent())?.trim().slice(0, 40))
    await shot('02-admin-posts-approved')
  }

  // 举报台账
  await page.goto(BASE + '/admin/reports', { waitUntil: 'networkidle' })
  await wait(1500)
  console.log('open reports:', await page.locator('.mod-item').count())
  if (await page.locator('.mod-item').count()) {
    await page.locator('.mod-item').first().click()
    await wait(700)
    await shot('03-admin-reports')
    await page.locator('.mod-actions .admin-chat__input').fill('已核实，标记处理。')
    await page.getByRole('button', { name: '标记已处理' }).click()
    await wait(1400)
    console.log('reports after handle:', await page.locator('.mod-item').count())
  }

  // A 的关注动态
  await page.evaluate(({ token, user }) => {
    localStorage.setItem('island.token', token)
    localStorage.setItem('island.user', JSON.stringify(user))
    localStorage.setItem('island.registered', '1')
  }, { token: A.token, user: regA.json.data.user })
  await page.goto(BASE + '/fire', { waitUntil: 'networkidle' })
  await wait(1400)
  await page.locator('.feed-scope button', { hasText: '关注' }).click()
  await wait(1600)
  const followingTitle = await page.locator('.feed-list', { hasText: pendingTitle }).count()
  console.log('following feed shows approved post:', followingTitle)
  console.log('following feed rows:', await page.locator('.feed-list .post-row').count().catch(() => -1))
  await shot('04-following-feed')

  // 管理员页面截图控制台已保存；顺便检查导航切换
  await page.goto(BASE + '/admin', { waitUntil: 'networkidle' })
  await wait(1200)
  console.log('keeper console with tabs:', await page.locator('.admin-tabs__link').count())
  await shot('05-admin-keeper')
} catch (error) {
  errors.push('E2E ' + error.message)
  await shot('99-failure')
} finally {
  console.log(errors.length ? 'problems:\n' + errors.slice(0, 10).join('\n') : 'moderation/following e2e ok')
  await browser.close()
}
