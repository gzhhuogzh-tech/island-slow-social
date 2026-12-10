// 模块：页面 · 封面 / 引导页（Welcome）
// 职责：打开网站的第一页：星野 + 人物线稿 + 大字标题；游客模式直接进，登录/注册走浮层
// 参考：poulo.site 的引导首屏结构（左标题 / 中人物 / 右介绍），内容用 Island 的欢迎文案

import { motion } from 'framer-motion'
import { useEffect, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { StarField } from '../components/StarField'
import { useLogin } from '../components/LoginSheet'
import { Magnetic } from '../components/Magnetic'
import { usePrefersReducedMotion } from '../components/Typewriter'
import { IconArrow } from '../components/icons'
import { Wordmark } from '../components/Wordmark'
import { useSession } from '../lib/hooks'
import { ensureSession } from '../lib/session'

const ENTER_KEY = 'island.entered'

const LINES = ['把心事，', '留在岛上']

export function Welcome() {
  const navigate = useNavigate()
  const { open: openLogin } = useLogin()
  const reduced = usePrefersReducedMotion()
  const session = useSession()
  const entering = useRef(false)
  const [busy, setBusy] = useState(false)

  const goInside = () => {
    try {
      sessionStorage.setItem(ENTER_KEY, '1')
    } catch {
      /* 忽略 */
    }
    navigate('/')
  }

  /** 继续用当前身份进入（登录成功回调也走这里，不能清 token） */
  const enterCurrent = () => {
    if (entering.current) return
    entering.current = true
    goInside()
  }

  /**
   * 游客模式必须拿一个全新的游客身份。
   * 之前这里只 navigate，登录用户会继续使用旧 token，造成“点游客还是原账号”。
   */
  const enterAsGuest = async () => {
    if (entering.current || busy) return
    entering.current = true
    setBusy(true)
    try {
      // force=true：先清本地登录态，再向 /auth/guest 领一个新的游客 token
      await ensureSession(true)
    } catch {
      /* 网络失败也让 App 后续按无 token 处理，不把用户卡在封面 */
    } finally {
      goInside()
      setBusy(false)
    }
  }

  useEffect(() => {
    // 保留一个「回车也能进」的快捷键，但不做整页点击进入
    const onKey = (event: KeyboardEvent) => {
      if (event.target instanceof HTMLInputElement || event.target instanceof HTMLTextAreaElement) return
      if (event.key === 'Enter') {
        if (session.registered) enterCurrent()
        else void enterAsGuest()
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [session.registered])


  return (
    <main className="welcome">
      <div className="welcome__sky" aria-hidden="true" />
      <StarField className="welcome__stars" reduceMotion={reduced} density={1.15} horizon={false} />
      <div className="welcome__glow" aria-hidden="true" />

      <header className="welcome__top">
        <Wordmark size="sm" />
        <div className="welcome__top-right">
          <span className="welcome__est label mono">EST. 2026 · 一座不催你的岛</span>
        </div>
      </header>

      <div className="welcome__grid">
        <div className="welcome__left">
          <motion.p
            className="welcome__kicker label"
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.7, delay: 0.15 }}
          >
            ISLAND — 情绪生活慢社区
          </motion.p>

          <h1 className="welcome__title t-display" aria-label={LINES.join('')}>
            {LINES.map((line, index) => (
              <motion.span
                key={line}
                className="welcome__line"
                initial={{ opacity: 0, y: '0.5em' }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.85, delay: 0.28 + index * 0.12, ease: [0.22, 0.8, 0.28, 1] }}
              >
                {line}
              </motion.span>
            ))}
          </h1>

          <motion.p
            className="welcome__en t-serif"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ duration: 1, delay: 0.7 }}
          >
            a slow community for feelings
          </motion.p>

          <motion.div
            className="welcome__actions"
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.7, delay: 0.85 }}
          >
            <Magnetic>
              <button
                type="button"
                className="btn btn-primary welcome__enter"
                onClick={() => (session.registered ? enterCurrent() : void enterAsGuest())}
                disabled={busy}
              >
                {busy ? '正在上岸…' : session.registered ? '继续进入' : '游客模式'}
                <IconArrow size={15} />
              </button>
            </Magnetic>
            <Magnetic strength={9}>
              {session.registered ? (
                <button type="button" className="btn btn-ghost welcome__login" onClick={() => void enterAsGuest()} disabled={busy}>
                  切换为游客
                </button>
              ) : (
                <button
                  type="button"
                  className="btn btn-ghost welcome__login"
                  onClick={() => {
                    openLogin({ onSuccess: enterCurrent })
                  }}
                >
                  登录 / 注册
                </button>
              )}
            </Magnetic>
          </motion.div>

          {session.registered && session.user ? (
            <motion.p
              className="welcome__identity mono"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ duration: 0.7, delay: 1 }}
            >
              当前身份：{session.user.nickname} · {session.user.userNo}
              <span>切换游客不会删除账号</span>
            </motion.p>
          ) : null}

          <motion.p
            className="welcome__hint mono"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ duration: 1, delay: 1.1 }}
          >
            游客模式不用注册，先上岸看看 · 进站后右下角有唱片
          </motion.p>
        </div>

        <motion.div
          className="welcome__figure"
          initial={{ opacity: 0, y: 26, scale: 0.98 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          transition={{ duration: 1.1, delay: 0.35, ease: [0.22, 0.8, 0.28, 1] }}
        >
          <div className="welcome__halo" aria-hidden="true" />
          <img className="welcome__portrait" src="/scenes/portrait-lineart.png" alt="" aria-hidden="true" />
          <span className="welcome__figure-note t-hand">this is you, on the shore</span>
        </motion.div>

        <motion.div
          className="welcome__right"
          initial={{ opacity: 0, y: 18 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.9, delay: 0.75 }}
        >
          <p className="welcome__hi t-hand">嗨，你来了</p>
          <p className="welcome__line-1">这是一座不催你的岛。</p>
          <p className="welcome__p">
            先安顿自己，再看别人的故事。
            <br />
            记录今日海况、拾贝、篝火与守岛人；
            <br />
            也可以只是坐着，什么都不做。
          </p>
          <p className="welcome__meta mono">
            岛上一直有人醒着 · <span className="accent">不必时刻破浪</span>
          </p>
        </motion.div>
      </div>

      <div className="welcome__marquee" aria-hidden="true">
        <div className="welcome__marquee-track">
          {Array.from({ length: 2 }).map((_, index) => (
            <span key={index} className="welcome__marquee-item t-kai">
              允许自己暂时靠岸 <i>·</i> 直到准备好重新出海 <i>·</i> 不必时刻破浪 <i>·</i> 岛上一直有人醒着 <i>·</i>
              允许自己暂时靠岸 <i>·</i> 直到准备好重新出海 <i>·</i>
            </span>
          ))}
        </div>
      </div>
    </main>
  )
}


