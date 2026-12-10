// 模块：组件 · 卡片叠（StoryDeck）
// 职责：篝火故事流的 3D 卡组滚动：滚动时一张一张翻过，未来卡片叠在上方，读过的卡片倒扣在下方
// 交互：滚动 / 拖拽 / 方向键 / 上下按钮切换；点当前卡翻开详情
// 纪律：只动 transform/opacity；滚动用 rAF 合并；reduced-motion 不做 3D 倾斜

import { useCallback, useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { formatRelative } from '../lib/time'
import type { PostFeedItem } from '../lib/types'
import { Avatar } from './Avatar'

const VISIBLE_TONES = ['tone-a', 'tone-b', 'tone-c', 'tone-d']

interface StoryDeckProps {
  items: PostFeedItem[]
  /** 判断是否减少动态（3D 倾斜关闭） */
  reduceMotion?: boolean
}

function cardTitle(post: PostFeedItem): string {
  if (post.title && post.title.trim().length > 0) return post.title
  const text = (post.excerpt ?? '').trim()
  return text.length > 0 ? `${text.slice(0, 24)}${text.length > 24 ? '…' : ''}` : '未命名的故事'
}

function cardType(post: PostFeedItem): string {
  return post.postType === 2 ? '漂流瓶' : '三幕'
}

export function StoryDeck({ items, reduceMotion = false }: StoryDeckProps) {
  const sectionRef = useRef<HTMLElement | null>(null)
  const stageRef = useRef<HTMLDivElement | null>(null)
  const drumRef = useRef<HTMLDivElement | null>(null)
  const hudIndexRef = useRef<HTMLSpanElement | null>(null)
  const hudBarRef = useRef<HTMLSpanElement | null>(null)
  const [activeIndex, setActiveIndex] = useState(0)
  const activeRef = useRef(0)

  const total = items.length

  const applyProgress = useCallback(
    (progress: number) => {
      const drum = drumRef.current
      if (!drum) return
      const cards = drum.children
      const rounded = Math.round(progress)
      for (let index = 0; index < cards.length; index += 1) {
        const card = cards[index] as HTMLElement
        const distance = index - progress
        const abs = Math.abs(distance)

        // 平铺卡组：未来卡叠在上方、读过的卡倒扣在下方；当前卡平放居中
        // 交接期：下一张从上方落进来但先藏在当前卡后面，上一张先平着略下沉，被盖住后才翻面
        let transform: string
        let z: number
        if (reduceMotion) {
          transform = `translate3d(0, ${(distance * -84).toFixed(1)}px, 0)`
          z = 1000 - Math.round(abs * 40)
        } else if (distance < 0) {
          const d = Math.min(6, abs)
          const flipping = abs > 0.6
          transform = `perspective(1600px) translate3d(0, ${(d * 96).toFixed(1)}px, 0) rotateX(${flipping ? 180 : 0}deg) scale(${Math.max(0.8, 1 - d * 0.03).toFixed(3)})`
          z = flipping ? 300 - Math.round(d * 20) : 1000 - Math.round(abs * 40)
        } else {
          const d = Math.min(6, distance)
          transform = `perspective(1600px) translate3d(0, ${(-d * 72).toFixed(1)}px, 0) rotateX(${(-d * 2.1).toFixed(2)}deg) scale(${Math.max(0.84, 1 - d * 0.026).toFixed(3)})`
          // 未来卡永远比当前卡低一层，避免它的内容盖在正在读的卡上
          z = 1000 - Math.round(d * 40) - 4
        }
        card.style.transform = transform
        // 卡片保持不透明（半透明会互相透字），远近只靠位置与压暗区分
        card.style.opacity = abs > 3.2 ? '0' : '1'
        card.style.zIndex = String(z)
        card.style.filter = `brightness(${Math.max(0.42, 1 - abs * 0.12).toFixed(3)})`
        const dim = Math.min(0.6, Math.max(0, (abs - 0.12) * 0.42))
        card.style.setProperty('--dim', dim.toFixed(3))
        card.dataset.focus = index === rounded ? 'true' : 'false'
        card.style.pointerEvents = index === rounded ? 'auto' : 'none'
      }
      if (rounded !== activeRef.current) {
        activeRef.current = rounded
        setActiveIndex(rounded)
      }
      if (hudIndexRef.current) hudIndexRef.current.textContent = String(rounded + 1).padStart(2, '0')
      if (hudBarRef.current) hudBarRef.current.style.transform = `scaleX(${total > 1 ? progress / (total - 1) : 0})`
    },
    [reduceMotion, total],
  )

  useEffect(() => {
    const section = sectionRef.current
    if (!section) return
    let ticking = false
    let raf = 0

    const update = () => {
      ticking = false
      const rect = section.getBoundingClientRect()
      const scrollable = section.offsetHeight - window.innerHeight
      if (scrollable <= 0) {
        applyProgress(0)
        return
      }
      const scrolled = Math.min(scrollable, Math.max(0, -rect.top))
      const progress = (scrolled / scrollable) * Math.max(0, total - 1)
      applyProgress(progress)
    }

    const onScroll = () => {
      if (ticking) return
      ticking = true
      raf = requestAnimationFrame(update)
    }

    update()
    window.addEventListener('scroll', onScroll, { passive: true })
    window.addEventListener('resize', onScroll)
    return () => {
      cancelAnimationFrame(raf)
      window.removeEventListener('scroll', onScroll)
      window.removeEventListener('resize', onScroll)
    }
  }, [applyProgress, total])

  // 上/下一张：把窗口滚到对应进度
  const goTo = useCallback(
    (target: number) => {
      const section = sectionRef.current
      if (!section) return
      const clamped = Math.max(0, Math.min(total - 1, target))
      const scrollable = section.offsetHeight - window.innerHeight
      const progress = total > 1 ? clamped / (total - 1) : 0
      const sectionTop = section.getBoundingClientRect().top + window.scrollY
      window.scrollTo({ top: sectionTop + progress * scrollable, behavior: 'smooth' })
    },
    [total],
  )

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      const section = sectionRef.current
      if (!section) return
      const rect = section.getBoundingClientRect()
      if (rect.top > window.innerHeight * 0.5 || rect.bottom < window.innerHeight * 0.5) return
      if (event.key === 'ArrowDown' || event.key === 'ArrowRight') {
        event.preventDefault()
        goTo(activeRef.current + 1)
      }
      if (event.key === 'ArrowUp' || event.key === 'ArrowLeft') {
        event.preventDefault()
        goTo(activeRef.current - 1)
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [goTo])

  // 拖拽：像翻一叠卡一样拉着走（鼠标/触控笔；触屏交给原生滚动）
  useEffect(() => {
    const stage = stageRef.current
    if (!stage) return
    let pressed = false
    let dragging = false
    let startY = 0
    let startScroll = 0
    let moved = 0
    let suppressClick = false

    const onDown = (event: PointerEvent) => {
      if (event.button !== 0 || event.pointerType === 'touch') return
      pressed = true
      dragging = false
      moved = 0
      startY = event.clientY
      startScroll = window.scrollY
    }
    const onMove = (event: PointerEvent) => {
      if (!pressed) return
      const delta = event.clientY - startY
      moved = Math.max(moved, Math.abs(delta))
      if (moved > 6) {
        if (!dragging) {
          dragging = true
          stage.classList.add('is-dragging')
        }
        window.scrollTo(0, startScroll - delta * 1.35)
      }
    }
    const onUp = () => {
      if (!pressed) return
      pressed = false
      stage.classList.remove('is-dragging')
      if (dragging) {
        // 拖完的那一下 click 不算"翻开"
        suppressClick = true
        window.setTimeout(() => {
          suppressClick = false
        }, 0)
      }
      dragging = false
    }

    const onClickCapture = (event: MouseEvent) => {
      if (!suppressClick) return
      event.preventDefault()
      event.stopPropagation()
    }

    stage.addEventListener('pointerdown', onDown)
    window.addEventListener('pointermove', onMove, { passive: true })
    window.addEventListener('pointerup', onUp)
    window.addEventListener('pointercancel', onUp)
    stage.addEventListener('click', onClickCapture, true)
    return () => {
      stage.removeEventListener('pointerdown', onDown)
      window.removeEventListener('pointermove', onMove)
      window.removeEventListener('pointerup', onUp)
      window.removeEventListener('pointercancel', onUp)
      stage.removeEventListener('click', onClickCapture, true)
    }
  }, [])

  if (total === 0) return null

  return (
    <section className="deck" ref={sectionRef} style={{ height: `calc(100svh + ${Math.max(0, total - 1)} * 58svh)` }}>
      <div className="deck__sticky">
        <div className="deck__stage" ref={stageRef}>
          <div className="deck__drum" ref={drumRef}>
            {items.map((post, index) => (
              <Link
                key={post.id}
                to={`/fire/${post.id}`}
                className={`deck-card ${VISIBLE_TONES[index % VISIBLE_TONES.length]}`}
                aria-label={`翻开：${cardTitle(post)}`}
                tabIndex={index === activeIndex ? 0 : -1}
              >
                <header className="deck-card__head">
                  <span className="deck-card__no mono">No.{String(index + 1).padStart(2, '0')}</span>
                  <span className="deck-card__type mono">{cardType(post)}</span>
                </header>
                <h3 className="deck-card__title">{cardTitle(post)}</h3>
                {post.quote ? <p className="deck-card__quote">「{post.quote}」</p> : null}
                <p className="deck-card__excerpt">{post.excerpt ?? ''}</p>
                <footer className="deck-card__foot">
                  <span className="deck-card__author-row">
            <Avatar size="xs" src={post.authorAvatarUrl} name={post.authorAlias} />
            <span className="deck-card__author">{post.authorAlias}</span>
          </span>
                  <span className="deck-card__dot" aria-hidden="true" />
                  <span className="deck-card__time mono">{formatRelative(post.publishedAt)}</span>
                  <span className="deck-card__tags">
                    {post.tags.slice(0, 2).map((tag) => (
                      <span key={tag.id} className="tag">
                        {tag.name}
                      </span>
                    ))}
                  </span>
                  <span className="deck-card__counts mono">
                    浪 {post.waveCount} · 柴 {post.fireCount}
                  </span>
                </footer>
                <span className="deck-card__open mono">翻开 →</span>
              </Link>
            ))}
          </div>

          <div className="deck__hud">
            <div className="deck__counter mono">
              <span ref={hudIndexRef}>01</span>
              <span className="deck__counter-sep">/</span>
              <span>{String(total).padStart(2, '0')}</span>
            </div>
            <div className="deck__bar">
              <span className="deck__bar-fill" ref={hudBarRef} />
            </div>
            <div className="deck__hint label">滚动 · 拖动 · 一张一张听</div>
          </div>

          <div className="deck__controls">
            <button
              type="button"
              className="deck__control"
              onClick={() => goTo(activeIndex - 1)}
              disabled={activeIndex <= 0}
              aria-label="上一张"
            >
              ↑
            </button>
            <button
              type="button"
              className="deck__control"
              onClick={() => goTo(activeIndex + 1)}
              disabled={activeIndex >= total - 1}
              aria-label="下一张"
            >
              ↓
            </button>
          </div>
        </div>
      </div>
    </section>
  )
}

