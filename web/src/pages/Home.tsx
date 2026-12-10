// 模块：页面 · 海岸首页（Home）
// 职责：海水波动 + 终端问候 + 选今日海况 + 守岛人玻璃卡 + 编号导航 + 今晚的一篇
// 数据：/auth/guest（App 里保证）、/moods、/copy、/quotes、/posts/feed

import { useEffect, useMemo, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { KeeperCard } from '../components/KeeperCard'
import { IslandMap } from '../components/IslandMap'
import { FourPlaces } from '../components/FourPlaces'
import { Marquee } from '../components/Marquee'
import { MoodPicker } from '../components/MoodPicker'
import { Reveal } from '../components/Reveal'
import { SeaWaves } from '../components/SeaWaves'
import { useToast } from '../components/Toast'
import { TopBar } from '../components/TopBar'
import { Typewriter, usePrefersReducedMotion } from '../components/Typewriter'
import { IconArrow } from '../components/icons'
import { apiCreateMood, apiFeed, apiQuotes, apiRecentMoods } from '../lib/api'
import { greetingCopy, loadCopy } from '../lib/copy'
import { describeError } from '../lib/errors'
import { useBayPresence, useSession } from '../lib/hooks'
import { greetingForMood } from '../lib/moods'
import { useMood, setMood } from '../lib/moodState'
import { useResolvedTheme } from '../lib/theme'
import { formatMonthDay, formatRelative, nowHour } from '../lib/time'
import type { MoodCode, PostFeedItem } from '../lib/types'

const FALLBACK_QUOTE = '不必时刻破浪，岛永远为你留着浅滩。'
const FALLBACK_KEEPER_QUOTE = '有句话，只说给你听。'
const WEEK = ['日', '一', '二', '三', '四', '五', '六']

const todayKey = (): string => {
  const now = new Date()
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`
}

/** 跳过标题/摘要都是问号或空串的坏数据，不让首页露出乱码卡片 */
function readablePost(items: PostFeedItem[]): PostFeedItem | null {
  for (const item of items) {
    const text = `${item.title ?? ''}${item.excerpt ?? ''}`.replace(/[?？\s]/g, '')
    if (text.length > 0) return item
  }
  return null
}

export function Home() {
  const theme = useResolvedTheme()
  const reduced = usePrefersReducedMotion()
  const session = useSession()
  const { toast } = useToast()

  const [copyTick, setCopyTick] = useState(0)
  const mood = useMood()
  const [moodPending, setMoodPending] = useState(false)
  const [typedDone, setTypedDone] = useState(reduced)
  const [quote, setQuote] = useState(FALLBACK_QUOTE)
  const [footerQuote, setFooterQuote] = useState('')
  const [keeperQuote, setKeeperQuote] = useState(FALLBACK_KEEPER_QUOTE)
  const [todayPost, setTodayPost] = useState<PostFeedItem | null>(null)
  const [todayLoading, setTodayLoading] = useState(true)

  const nickname = session.user?.nickname ?? '岛民'
  const presence = useBayPresence(mood)
  const innerRef = useRef<HTMLDivElement | null>(null)
  const [horizonRatio, setHorizonRatio] = useState(0.66)

  // 地平线跟着首屏内容底边走：问候/海况/语录永远在水面之上
  useEffect(() => {
    const measure = () => {
      const node = innerRef.current
      if (!node) return
      const paddingBottom = parseFloat(window.getComputedStyle(node).paddingBottom || '0')
      const contentBottom = node.getBoundingClientRect().bottom - paddingBottom
      const ratio = (contentBottom + 26) / window.innerHeight
      setHorizonRatio(Math.min(0.84, Math.max(0.52, ratio)))
    }
    measure()
    const timer = window.setTimeout(measure, 600)
    window.addEventListener('resize', measure)
    if (document.fonts?.ready) document.fonts.ready.then(measure).catch(() => {})
    return () => {
      window.clearTimeout(timer)
      window.removeEventListener('resize', measure)
    }
  }, [])

  const greeting = useMemo(
    () => greetingCopy(mood, nowHour(), greetingForMood),
    [mood, copyTick],
  )

  const todayLabel = useMemo(() => {
    const now = new Date()
    return `${now.getMonth() + 1}月${now.getDate()}日 · 周${WEEK[now.getDay()]}`
  }, [])

  useEffect(() => {
    let alive = true
    loadCopy().then(() => {
      if (alive) setCopyTick((tick) => tick + 1)
    })
    return () => {
      alive = false
    }
  }, [])

  useEffect(() => {
    let alive = true
    apiQuotes('home', 2)
      .then((data) => {
        if (!alive) return
        const [first, second] = data.items
        if (first?.content) setQuote(first.content)
        if (second?.content) setFooterQuote(second.content)
      })
      .catch(() => {
        /* 语录失败用兜底 */
      })
    apiQuotes('keeper', 1)
      .then((data) => {
        if (alive && data.items[0]?.content) setKeeperQuote(data.items[0].content)
      })
      .catch(() => {
        /* 同上 */
      })
    return () => {
      alive = false
    }
  }, [])

  useEffect(() => {
    let alive = true
    // 今天已经记过海况：直接恢复，不让人再选一次
    apiRecentMoods(1)
      .then((data) => {
        const latest = data.items[0]
        if (!alive || !latest) return
        if (latest.recordedDate === todayKey()) setMood(latest.moodCode)
      })
      .catch(() => {
        /* 没登岛成功也不影响看海 */
      })
    return () => {
      alive = false
    }
  }, [])

  useEffect(() => {
    let alive = true
    apiFeed({ limit: 3 })
      .then((data) => {
        if (alive) setTodayPost(readablePost(data.items))
      })
      .catch(() => {
        /* 首页空态兜底 */
      })
      .finally(() => {
        if (alive) setTodayLoading(false)
      })
    return () => {
      alive = false
    }
  }, [])

  useEffect(() => {
    if (reduced) setTypedDone(true)
  }, [reduced])

  const handlePick = async (code: MoodCode) => {
    setMood(code)
    setMoodPending(true)
    try {
      await apiCreateMood(code)
    } catch (error) {
      toast(describeError(error))
    } finally {
      setMoodPending(false)
    }
  }

  const handleReset = () => setMood('')

  const scrollToEntries = () => {
    document.getElementById('entries')?.scrollIntoView({
      behavior: reduced ? 'auto' : 'smooth',
      block: 'start',
    })
  }

  const postTitle = todayPost
    ? todayPost.title ?? `${(todayPost.excerpt ?? '').slice(0, 24)}${(todayPost.excerpt ?? '').length > 24 ? '…' : ''}`
    : ''

  return (
    <main className="home">
      <SeaWaves
        mood={mood}
        theme={theme}
        reduceMotion={reduced}
        horizonRatio={horizonRatio}
        className="home__sea"
      />
      <div className="home__veil" aria-hidden="true" />

      <TopBar clock overlay />

      <section className="home-hero">
        <div className="home-hero__inner shell" ref={innerRef}>
          <p className="home-hero__kicker">
            <span className="home-hero__prompt mono">~/island</span>
            <span className="home-hero__dash" aria-hidden="true">
              —
            </span>
            <span className="home-hero__tagline">情绪生活慢社区</span>
            <span className="home-hero__date mono">{todayLabel}</span>
          </p>

          <h1 className="home-hero__greeting t-display">
            <Typewriter
              text={`你好，${nickname}`}
              speed={82}
              startDelay={420}
              onDone={() => setTypedDone(true)}
            />
          </h1>

          <p key={greeting} className={`home-hero__sub ${typedDone ? 'is-in' : ''}`}>
            {mood ? greeting : '不必立刻准备好。今天海面是什么样子？'}
          </p>

          <div className={`home-hero__mood ${typedDone ? 'is-in' : ''}`}>
            <MoodPicker value={mood} pending={moodPending} onPick={handlePick} onReset={handleReset} />
          </div>

          <div className={`home-hero__meta ${typedDone ? 'is-in' : ''}`}>
            <p className="home-hero__quote">「{quote}」</p>
            <p className="home-hero__presence mono">
              {presence === null
                ? ''
                : presence <= 1
                  ? '此刻 · 只有你这盏灯，也没关系'
                  : `此刻 · 海上还有 ${presence - 1} 盏灯亮着`}
            </p>
          </div>
        </div>

        <KeeperCard quote={keeperQuote} />

        <button type="button" className="home__scrollcue" onClick={scrollToEntries} aria-label="往下看看岛上的四件事">
          <span className="home__scrollcue-text mono">往下</span>
          <span className="home__scrollcue-line" aria-hidden="true" />
        </button>
      </section>

      <div className="home-scroll" id="entries">
        <Marquee className="home-marquee">
          允许自己暂时靠岸 <i>·</i> 直到准备好重新出海 <i>·</i> 不必时刻破浪 <i>·</i> 岛上一直有人醒着 <i>·</i>{' '}
          风大的时候，先收帆 <i>·</i>
        </Marquee>

        <div className="shell">
          <Reveal>
            <FourPlaces />
          </Reveal>

          <Reveal delay={90}>
            <section className="today" aria-labelledby="today-title">
              <div className="today__head">
                <h2 id="today-title" className="today__title t-section">
                  今晚，岛上有人写下
                </h2>
                <Link to="/fire" className="btn-text">
                  全部
                  <IconArrow size={14} />
                </Link>
              </div>
              {todayPost ? (
                <Link className="today__card" to={`/fire/${todayPost.id}`}>
                  <p className="today__label label">{todayPost.postType === 2 ? '漂流瓶' : '三幕故事'}</p>
                  <p className="today__post-title">{postTitle}</p>
                  {todayPost.quote ? <p className="today__quote">「{todayPost.quote}」</p> : null}
                  <p className="today__meta mono">
                    {todayPost.authorAlias} · {formatRelative(todayPost.publishedAt)} · 浪 {todayPost.waveCount} · 柴{' '}
                    {todayPost.fireCount}
                  </p>
                  <span className="today__go" aria-hidden="true">
                    <IconArrow size={16} />
                  </span>
                </Link>
              ) : (
                <div className="today__empty card">
                  <p className="today__empty-line">
                    {todayLoading ? '正在把海面上的故事捞上来…' : '岛上还没有人被写下来'}
                  </p>
                  <p className="today__empty-hint">
                    {todayLoading ? '等一会儿，浪会把它带过来。' : '去篝火边坐一会儿，故事会慢慢回来的。'}
                  </p>
                </div>
              )}
            </section>
          </Reveal>

          <Reveal delay={60}>
            <IslandMap />
          </Reveal>

          <Reveal delay={60}>
            <footer className="home-footer">
              <p className="home-footer__quote">「{footerQuote || quote}」</p>
              <p className="home-footer__slogan">允许自己暂时靠岸，直到准备好重新出海。</p>
              <p className="home-footer__meta mono">ISLAND · 情绪生活慢社区 · 本地运行 v0.1</p>
              <p className="home-footer__date mono">{formatMonthDay(new Date().toISOString())} · 潮位平稳</p>
              <p className="home-footer__revisit">
                <Link to="/welcome" className="btn-text">
                  回到封面
                </Link>
              </p>
            </footer>
          </Reveal>
        </div>
      </div>
    </main>
  )
}


