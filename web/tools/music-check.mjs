// 模块：工具 · 音乐与封面改动验收（Web）
// 职责：封面不再整页点击进入；游客模式按钮；首页四个地方 2×2；右下角唱片可开合、能播、切页改文案
// 用法：node tools/music-check.mjs

import { chromium } from 'playwright-core'
import { mkdirSync } from 'node:fs'

const EDGE = 'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe'
const BASE = process.env.SHOOT_BASE || 'http://127.0.0.1:5173'
const OUT = '.shots/music'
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
page.on('pageerror', (e) => errors.push('PAGEERROR ' + e.message))
page.on('console', (m) => {
  if (m.type() === 'error') errors.push('CONSOLE ' + m.text().slice(0, 200))
})
const wait = (ms) => page.waitForTimeout(ms)
const shot = (name) => page.screenshot({ path: `${OUT}/${name}.png` })

try {
  // 1. 封面：没有「跳过」、没有整页点击提示，只有 游客模式 + 登录/注册
  await page.goto(BASE + '/welcome', { waitUntil: 'networkidle' })
  await wait(1600)
  const guestText = await page.locator('.welcome__enter').textContent()
  const skipCount = await page.locator('.welcome__skip').count()
  const hint = await page.locator('.welcome__hint').textContent()
  console.log('封面按钮:', guestText?.trim(), '| 跳过按钮:', skipCount, '| 提示:', hint?.trim())
  await shot('01-welcome')

  // 整页点击不应再进站
  await page.mouse.click(720, 780)
  await wait(900)
  console.log('点空白后 url:', page.url())
  if (!page.url().includes('/welcome')) throw new Error('整页点击仍然会进入')

  // 2. 游客模式进站 → 音乐开始
  await page.locator('.welcome__enter').click()
  await wait(2600)
  console.log('进站 url:', page.url())
  const musicPlaying = await page.locator('.music.is-playing').count()
  const discSpinning = await page.locator('.music-dock__disc.is-spinning').count()
  const loadedMusic = await page.evaluate(() =>
    performance.getEntriesByType('resource').filter((entry) => String(entry.name).includes('/music/')).map((entry) => entry.name),
  )
  console.log('音乐播放中:', musicPlaying, '| 唱片转动:', discSpinning, '| 已请求音乐资源:', loadedMusic.length)

  // 3. 首页四个地方（2×2，不再横拖）
  const cards = await page.locator('.place-link').count()
  const railTracks = await page.locator('.rail__track').count()
  console.log('四个地方卡片:', cards, '| 横向轨道:', railTracks)
  await page.evaluate(() => document.querySelector('.four-places')?.scrollIntoView({ behavior: 'instant', block: 'center' }))
  await wait(700)
  await shot('02-four-places')

  // 4. 打开唱片面板
  await page.locator('.music-dock').click()
  await wait(900)
  const panel = page.locator('.music-panel')
  console.log('面板打开:', await panel.count(), '| 本页:', (await page.locator('.music-now__page').textContent())?.trim())
  console.log('曲目:', (await page.locator('.music-now__title').textContent())?.trim())
  console.log('曲目列表:', await page.locator('.music-track').count())
  await shot('03-music-panel')

  // 手动切一首（最后一首），验证多曲目
  const trackCount = await page.locator('.music-track').count()
  if (trackCount > 1) {
    const before = (await page.locator('.music-now__title').textContent())?.trim()
    await page.locator('.music-track').last().click()
    await wait(900)
    const after = (await page.locator('.music-now__title').textContent())?.trim()
    console.log('手动切歌:', before, '->', after, '| 跟随页面:', await page.locator('.music-follow input').isChecked())
    await page.locator('.music-track').first().click()
    await wait(700)
  }

  // 5. 暂停/继续、音量、跟随页面开关
  await page.locator('.music-play').click()
  await wait(500)
  console.log('暂停后 is-playing:', await page.locator('.music.is-playing').count())
  await page.locator('.music-play').click()
  await wait(800)
  console.log('继续后 is-playing:', await page.locator('.music.is-playing').count())
  await page.locator('.music-volume__range').fill('22')
  console.log('音量设为:', await page.locator('.music-volume__range').inputValue())
  const followChecked = await page.locator('.music-follow input').isChecked()
  console.log('跟随页面默认:', followChecked)

  // 6. 翻页 → 本页文案变化、音乐继续
  await page.locator('.music-panel .music-close').click()
  await page.locator('.topbar__brand').click()
  await wait(600)
  await page.goto(BASE + '/fire', { waitUntil: 'networkidle' })
  await wait(2200)
  await page.locator('.music-dock').click()
  await wait(800)
  console.log('篝火页本页:', (await page.locator('.music-now__page').textContent())?.trim())
  console.log('翻页后仍在播:', await page.locator('.music.is-playing').count())
  await shot('04-music-fire')

  // 7. 窄屏
  const mobile = await context.newPage()
  await mobile.setViewportSize({ width: 390, height: 844 })
  await mobile.goto(BASE + '/', { waitUntil: 'networkidle' })
  await wait(2000)
  await mobile.locator('.music-dock').click()
  await wait(800)
  await mobile.screenshot({ path: `${OUT}/05-music-mobile.png` })
} catch (error) {
  errors.push('CHECK ' + error.message)
  await shot('99-failure')
} finally {
  console.log(errors.length ? 'problems:\n' + errors.slice(0, 10).join('\n') : 'music/welcome check ok')
  await browser.close()
}

