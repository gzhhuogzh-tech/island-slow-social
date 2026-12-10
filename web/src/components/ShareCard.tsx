// 模块：组件 · 分享卡（ShareCard）
// 职责：把一段故事画成 1080×1350 的夜海卡片（Canvas），可预览、保存图片、复制链接
// 说明：只在浏览器本地绘制，不上传；卡片不含用户账号信息，匿名故事只显示「一位岛民」

import { useEffect, useRef, useState } from 'react'
import { Sheet } from './Sheet'
import { useToast } from './Toast'
import type { PostDetail } from '../lib/types'

const CARD_WIDTH = 1080
const CARD_HEIGHT = 1350

interface ShareCardSheetProps {
  post: PostDetail
  open: boolean
  onClose: () => void
}

function wrapText(context: CanvasRenderingContext2D, text: string, maxWidth: number, maxLines: number): string[] {
  const lines: string[] = []
  let current = ''
  for (const char of text) {
    const next = current + char
    if (context.measureText(next).width > maxWidth && current.length > 0) {
      lines.push(current)
      current = char
      if (lines.length === maxLines) break
    } else {
      current = next
    }
  }
  if (lines.length < maxLines && current) lines.push(current)
  if (lines.length === maxLines) {
    const last = lines[maxLines - 1]
    if (context.measureText(last + '…').width <= maxWidth) lines[maxLines - 1] = last + '…'
  }
  return lines
}

async function drawCard(post: PostDetail): Promise<string> {
  const canvas = document.createElement('canvas')
  canvas.width = CARD_WIDTH
  canvas.height = CARD_HEIGHT
  const ctx = canvas.getContext('2d')
  if (!ctx) throw new Error('canvas unavailable')

  try {
    await document.fonts.ready
  } catch {
    /* 字体没就绪时用回退字体 */
  }

  // 夜海底色
  const bg = ctx.createLinearGradient(0, 0, CARD_WIDTH * 0.4, CARD_HEIGHT)
  bg.addColorStop(0, '#0a1222')
  bg.addColorStop(0.55, '#0b1424')
  bg.addColorStop(1, '#060b16')
  ctx.fillStyle = bg
  ctx.fillRect(0, 0, CARD_WIDTH, CARD_HEIGHT)

  // 左下暖光
  const glow = ctx.createRadialGradient(180, CARD_HEIGHT - 160, 20, 180, CARD_HEIGHT - 160, 720)
  glow.addColorStop(0, 'rgba(255, 217, 138, 0.18)')
  glow.addColorStop(0.5, 'rgba(255, 217, 138, 0.05)')
  glow.addColorStop(1, 'rgba(255, 217, 138, 0)')
  ctx.fillStyle = glow
  ctx.fillRect(0, 0, CARD_WIDTH, CARD_HEIGHT)

  // 固定的“星”（用固定种子，保证分享卡每次一致）
  let seed = 20261119
  const random = () => {
    seed = (seed * 1103515245 + 12345) % 2147483648
    return seed / 2147483648
  }
  for (let index = 0; index < 120; index += 1) {
    const x = random() * CARD_WIDTH
    const y = random() * CARD_HEIGHT * 0.9
    const radius = random() * 1.7 + 0.4
    ctx.beginPath()
    ctx.arc(x, y, radius, 0, Math.PI * 2)
    ctx.fillStyle = `rgba(247, 243, 233, ${0.08 + random() * 0.4})`
    ctx.fill()
  }

  // 内框
  ctx.strokeStyle = 'rgba(247, 243, 233, 0.14)'
  ctx.lineWidth = 1.5
  ctx.beginPath()
  ctx.roundRect(44, 44, CARD_WIDTH - 88, CARD_HEIGHT - 88, 26)
  ctx.stroke()

  // 顶部字标（逐字拉开）
  ctx.fillStyle = 'rgba(247, 243, 233, 0.9)'
  ctx.font = '600 22px "IBM Plex Mono", monospace'
  const brand = 'ISLAND'
  let brandX = 92
  for (const char of brand) {
    ctx.fillText(char, brandX, 132)
    brandX += 26
  }
  ctx.fillStyle = 'rgba(247, 243, 233, 0.38)'
  ctx.font = '400 19px "IBM Plex Mono", monospace'
  ctx.fillText('情绪生活慢社区', 300, 132)
  ctx.textAlign = 'right'
  ctx.fillText(post.postNo, CARD_WIDTH - 92, 132)
  ctx.textAlign = 'left'

  // 标题
  const title = (post.title ?? '').trim() || '一段没有命名的故事'
  ctx.fillStyle = '#f7f3e9'
  ctx.font = '600 64px "LXGW WenKai", "Noto Serif CJK SC", serif'
  const titleLines = wrapText(ctx, title, CARD_WIDTH - 184, 3)
  let y = 330
  for (const line of titleLines) {
    ctx.fillText(line, 92, y)
    y += 88
  }

  // 分隔线
  y += 18
  ctx.strokeStyle = 'rgba(255, 217, 138, 0.28)'
  ctx.lineWidth = 1.5
  ctx.beginPath()
  ctx.moveTo(92, y)
  ctx.lineTo(300, y)
  ctx.stroke()

  // 正文摘录（第一幕或漂流瓶）
  const raw = post.postType === 1
    ? (post.stageReef ?? '')
    : (post.content ?? '')
  const excerpt = raw.replace(/\s+/g, ' ').trim()
  if (excerpt) {
    ctx.fillStyle = 'rgba(247, 243, 233, 0.72)'
    ctx.font = '400 30px "LXGW WenKai", "Noto Serif CJK SC", serif'
    const excerptLines = wrapText(ctx, excerpt, CARD_WIDTH - 184, 5)
    y += 62
    for (const line of excerptLines) {
      ctx.fillText(line, 92, y)
      y += 58
    }
  }

  // 金句
  if (post.quote) {
    y += 34
    ctx.fillStyle = '#ffd98a'
    ctx.font = '400 38px "LXGW WenKai", "Noto Serif CJK SC", serif'
    const quoteLines = wrapText(ctx, `「${post.quote}」`, CARD_WIDTH - 184, 2)
    for (const line of quoteLines) {
      ctx.fillText(line, 92, y)
      y += 62
    }
  }

  // 页脚
  const author = post.isAnonymous ? '一位岛民' : post.authorAlias
  ctx.fillStyle = 'rgba(247, 243, 233, 0.42)'
  ctx.font = '400 21px "IBM Plex Mono", monospace'
  ctx.fillText(author, 92, CARD_HEIGHT - 112)
  ctx.textAlign = 'right'
  ctx.fillText('岛上 · 不必时刻破浪', CARD_WIDTH - 92, CARD_HEIGHT - 112)
  ctx.textAlign = 'left'

  return canvas.toDataURL('image/png')
}

export function ShareCardSheet({ post, open, onClose }: ShareCardSheetProps) {
  const { toast } = useToast()
  const [image, setImage] = useState('')
  const [drawing, setDrawing] = useState(false)
  const [saving, setSaving] = useState(false)
  const linkHandled = useRef(false)

  useEffect(() => {
    if (!open || linkHandled.current) return
    linkHandled.current = true
    setDrawing(true)
    drawCard(post)
      .then((dataUrl) => setImage(dataUrl))
      .catch(() => toast('这张卡没画出来，可以稍后再试。'))
      .finally(() => setDrawing(false))
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, post])

  const save = async () => {
    if (!image || saving) return
    setSaving(true)
    try {
      const response = await fetch(image)
      const blob = await response.blob()
      const url = URL.createObjectURL(blob)
      const anchor = document.createElement('a')
      anchor.href = url
      anchor.download = `island-${post.postNo}.png`
      anchor.click()
      window.setTimeout(() => URL.revokeObjectURL(url), 2000)
      toast('卡片已经存好了。')
    } catch {
      toast('保存失败，可以长按图片保存。')
    } finally {
      setSaving(false)
    }
  }

  const copyLink = async () => {
    try {
      await navigator.clipboard.writeText(window.location.href)
      toast('链接复制好了。')
    } catch {
      toast('复制失败，可以手动复制地址栏。')
    }
  }

  return (
    <Sheet
      open={open}
      onClose={onClose}
      title="把这段分享出去"
      subtitle="只在你的浏览器里生成，不发到任何地方。"
      footer={
        <>
          <button type="button" className="btn btn-ghost" onClick={() => void copyLink()}>
            复制链接
          </button>
          <button type="button" className="btn btn-primary" disabled={!image || saving} onClick={() => void save()}>
            {saving ? '正在保存…' : '保存图片'}
          </button>
        </>
      }
    >
      <div className="share-card">
        {drawing || !image ? (
          <div className="share-card__placeholder mono">{drawing ? '正在画这张卡…' : '…'}</div>
        ) : (
          <img className="share-card__img" src={image} alt="分享卡预览" />
        )}
        <p className="share-card__note mono">
          卡片只包含标题、这一段和署名，不会带上你的岛号或账号。
        </p>
      </div>
    </Sheet>
  )
}
