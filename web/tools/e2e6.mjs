// 模块：工具 · 头像 / 相册 / 隐私验收（Web）
// 职责：头像上传与全站头像、相册上传/删除、两级隐私（公开/仅自己）在资料页的真实表现
// 用法：node tools/e2e6.mjs

import { chromium } from 'playwright-core'
import { mkdirSync, readFileSync } from 'node:fs'

const EDGE = 'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe'
const BASE = process.env.SHOOT_BASE || 'http://127.0.0.1:5173'
const API = 'http://127.0.0.1:8080/api'
const OUT = '.shots/media'
mkdirSync(OUT, { recursive: true })

const PNG = readFileSync(new URL('./fixtures/avatar.png', import.meta.url))
const ALBUM_PNG = readFileSync(new URL('./fixtures/album.png', import.meta.url))

const api = async (method, path, body, token, form) => {
  const headers = { ...(token ? { Authorization: 'Bearer ' + token } : {}) }
  if (body) headers['Content-Type'] = 'application/json'
  const response = await fetch(API + path, {
    method,
    headers,
    body: form ?? (body ? JSON.stringify(body) : undefined),
  })
  return { status: response.status, json: await response.json() }
}

const upload = async (path, token, bytes = PNG) => {
  const form = new FormData()
  form.append('file', new Blob([bytes], { type: 'image/png' }), 'photo.png')
  return api('POST', path, null, token, form)
}

const suffix = String(Date.now()).slice(-5)
const regA = await api('POST', '/auth/register', {
  loginName: 'avA_' + suffix,
  password: 'island-web-2026',
  nickname: '有头像的人',
})
const userA = regA.json.data.user
const tokenA = regA.json.data.token
const avA = await upload('/users/me/avatar', tokenA)
await upload('/users/me/photos', tokenA, ALBUM_PNG)
await upload('/users/me/photos', tokenA, ALBUM_PNG)
const post = await api('POST', '/posts', {
  postType: 2,
  content: '头像和相册的联调故事。',
  isAnonymous: false,
  tagIds: [],
  submit: true,
}, tokenA)
const postId = post.json.data.id

const regB = await api('POST', '/auth/register', {
  loginName: 'avB_' + suffix,
  password: 'island-web-2026',
  nickname: '留言的人',
})
const userB = regB.json.data.user
const tokenB = regB.json.data.token
await upload('/users/me/avatar', tokenB)
await api('POST', `/posts/${postId}/comments`, {
  content: '留言也带着头像来。',
  clientUuid: 'av' + suffix,
}, tokenB)
const conv = await api('POST', '/messages/conversations', { toUserNo: userA.userNo }, tokenB)

console.log('A:', userA.userNo, avA.json.data?.avatarUrl, '| B:', userB.userNo, '| post:', postId)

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
const guestContext = await browser.newContext({ viewport: { width: 1440, height: 900 }, locale: 'zh-CN' })
await guestContext.addInitScript(() => {
  try {
    localStorage.setItem('island.themeMode', 'night')
    sessionStorage.setItem('island.entered', '1')
  } catch {
    /* ignore */
  }
})
const guest = await guestContext.newPage()
const errors = []
for (const p of [page, guest]) {
  p.on('pageerror', (error) => errors.push('PAGEERROR ' + error.message))
  p.on('console', (message) => {
    if (message.type() !== 'error') return
    const text = message.text()
    if (text.includes('status of 40')) return
    errors.push('CONSOLE ' + text.slice(0, 160))
  })
}
const wait = (ms) => page.waitForTimeout(ms)
const shot = (name) => page.screenshot({ path: `${OUT}/${name}.png` })

try {
  await page.goto(BASE + '/welcome', { waitUntil: 'networkidle' })
  await page.waitForTimeout(1500)
  await page.evaluate(({ token, user }) => {
    localStorage.setItem('island.token', token)
    localStorage.setItem('island.user', JSON.stringify(user))
    localStorage.setItem('island.registered', '1')
  }, { token: tokenA, user: userA })

  // 1) 我的岛：头像 + 相册
  await page.goto(BASE + '/mine', { waitUntil: 'networkidle' })
  await page.reload({ waitUntil: 'networkidle' })
  await wait(1600)
  console.log('mine avatar img:', await page.locator('.mine-identity .avatar img').count())
  await shot('01-mine-avatar')
  await page.locator('.mine-avatar-input').setInputFiles({ name: 'avatar2.png', mimeType: 'image/png', buffer: PNG })
  await wait(1600)
  console.log('after ui avatar upload:', await page.locator('.mine-identity .avatar img').count())
  await page.locator('.tabs button', { hasText: '相册' }).click()
  await wait(1200)
  console.log('album cells:', await page.locator('.album-cell').count())
  await page.locator('.album-upload input').setInputFiles({ name: 'album.png', mimeType: 'image/png', buffer: ALBUM_PNG })
  await wait(1600)
  console.log('album cells after upload:', await page.locator('.album-cell').count())
  await page.locator('.album-cell__delete').first().click()
  await wait(1200)
  console.log('album cells after delete:', await page.locator('.album-cell').count())

  // 2) 隐私：两档都设为仅自己
  await page.getByRole('button', { name: '隐私', exact: true }).click()
  await wait(600)
  await shot('02-privacy-sheet')
  const rows = page.locator('.privacy-row')
  for (let i = 0; i < 2; i += 1) {
    await rows.nth(i).getByRole('button', { name: '仅自己' }).click()
  }
  await page.getByRole('button', { name: '保存', exact: true }).click()
  await wait(1500)
  console.log('privacy saved')

  // 2.5) 只隐藏相册、主页公开：访客看不到照片但能看到资料
  await api('PUT', '/users/me/privacy', { profileVisibility: 0, albumVisibility: 1 }, tokenA)
  await guest.goto(BASE + '/u/' + userA.userNo, { waitUntil: 'networkidle' })
  await wait(1400)
  console.log('album-only-private cells:', await guest.locator('.profile-album .album-cell').count())
  console.log('album-only-private note:', await guest.locator('.profile-album-private').count())
  console.log('album-only-private stats visible:', await guest.locator('.profile-stats').count())

  // 3) 访客看隐藏后的资料页：只留故事和提示
  await api('PUT', '/users/me/privacy', { profileVisibility: 1, albumVisibility: 1 }, tokenA)
  await guest.goto(BASE + '/u/' + userA.userNo, { waitUntil: 'networkidle' })
  await wait(1400)
  console.log('visitor hidden note:', await guest.locator('.profile-hidden-note').count())
  console.log('visitor hidden stats:', await guest.locator('.profile-stats').count())
  console.log('visitor posts visible:', await guest.locator('.profile-row').count())
  console.log('visitor dm button still there:', await guest.getByRole('button', { name: '私聊' }).count())
  await guest.screenshot({ path: `${OUT}/03-profile-hidden.png` })

  // 4) 恢复公开，访客能看到相册与头像
  await api('PUT', '/users/me/privacy', { profileVisibility: 0, albumVisibility: 0 }, tokenA)
  await guest.goto(BASE + '/u/' + userA.userNo, { waitUntil: 'networkidle' })
  await guest.reload({ waitUntil: 'networkidle' })
  await wait(1600)
  console.log('visitor profile avatar:', await guest.locator('.profile-head__avatar .avatar img').count())
  console.log('visitor album cells:', await guest.locator('.profile-album .album-cell').count())
  await guest.screenshot({ path: `${OUT}/04-profile-public.png` })

  // 5) 头像会出现在：篝火 / 详情留言 / 找岛民 / 私信
  await guest.goto(BASE + '/fire', { waitUntil: 'networkidle' })
  await wait(1500)
  console.log('feed deck avatars:', await guest.locator('.deck-card__author-row .avatar img').count())
  console.log('feed row avatars:', await guest.locator('.post-meta__author .avatar img').count())
  await guest.goto(BASE + '/fire/' + postId, { waitUntil: 'networkidle' })
  await wait(1400)
  console.log('story author avatar:', await guest.locator('.story-meta__alias .avatar img').count())
  console.log('comment avatars:', await guest.locator('.comment__alias-row .avatar img').count())
  await guest.screenshot({ path: `${OUT}/05-story-avatars.png` })

  await guest.goto(BASE + '/people', { waitUntil: 'networkidle' })
  await wait(700)
  await guest.locator('.people-search__input').fill(userA.nickname)
  await wait(1400)
  console.log('people avatar:', await guest.locator('.people-row .avatar img').count())
  await guest.screenshot({ path: `${OUT}/06-people-avatar.png` })

  // 私信：A 打开与 B 的会话（B 有头像）
  await page.evaluate(({ token, user }) => {
    localStorage.setItem('island.token', token)
    localStorage.setItem('island.user', JSON.stringify(user))
    localStorage.setItem('island.registered', '1')
  }, { token: tokenB, user: userB })
  await page.goto(BASE + '/messages?c=' + conv.json.data.id, { waitUntil: 'networkidle' })
  await page.reload({ waitUntil: 'networkidle' })
  await wait(1600)
  console.log('messages peer avatar:', await page.locator('.messages-item__top .avatar img').count())
  await shot('07-messages-avatar')
} catch (error) {
  errors.push('E2E ' + error.message)
  await shot('99-failure')
} finally {
  console.log(errors.length ? 'problems:\n' + errors.slice(0, 10).join('\n') : 'avatar/album/privacy e2e ok')
  await browser.close()
}
