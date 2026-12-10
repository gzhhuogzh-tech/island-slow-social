// 模块：页面 · 同频海湾（Bay）
// 职责：不说话的共在：挂一颗光点、跟着服务器节拍呼吸、看此刻有多少人一起靠岸；离开即熄灭
// 数据：POST /bay/presence（8s 心跳）、GET /bay/state、POST /bay/leave

import { useEffect, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Atmosphere } from '../components/Atmosphere'
import { LoadingLine } from '../components/Feedback'
import { TopBar } from '../components/TopBar'
import { apiBayLeave, apiBayPresence, apiBayState } from '../lib/api'
import { useMood } from '../lib/moodState'
import type { BayState } from '../lib/types'

const hash = (text: string): number => {
  let value = 2166136261
  for (let index = 0; index < text.length; index += 1) {
    value ^= text.charCodeAt(index)
    value = Math.imul(value, 16777619)
  }
  return Math.abs(value)
}

const ratioOf = (text: string, salt: number): number => ((hash(text) >> salt) % 1000) / 1000

export function Bay() {
  const navigate = useNavigate()
  const mood = useMood()
  const [state, setState] = useState<BayState | null>(null)
  const [count, setCount] = useState<number | null>(null)
  const [ownLight, setOwnLight] = useState<string | null>(null)
  const [scale, setScale] = useState(0.9)
  const [leaving, setLeaving] = useState(false)
  const rafRef = useRef(0)
  const epochRef = useRef<number>(Date.now())
  const breathRef = useRef({ inhaleMs: 4000, exhaleMs: 6000 })

  // 挂灯 + 8 秒心跳
  useEffect(() => {
    let alive = true
    let timer = 0
    const beat = () => {
      apiBayPresence(mood || '')
        .then((result) => {
          if (!alive) return
          setOwnLight(result.lightId)
          setCount(result.count)
        })
        .catch(() => {
          /* 海湾只是氛围，失败不打扰 */
        })
    }
    beat()
    timer = window.setInterval(beat, 8000)
    return () => {
      alive = false
      window.clearInterval(timer)
      apiBayLeave().catch(() => {})
    }
  }, [mood])

  // 拉状态 + 卡组呼吸
  useEffect(() => {
    let alive = true
    let timer = 0
    const pull = () => {
      apiBayState()
        .then((data) => {
          if (!alive) return
          setState(data)
          // 人数只认 presence 的返回值：它包含自己，且 8 秒心跳会持续刷新
          setCount((prev) => (prev === null ? data.count : prev))
          if (data.breath) {
            breathRef.current = { inhaleMs: data.breath.inhaleMs, exhaleMs: data.breath.exhaleMs }
            epochRef.current = data.breath.epochMs
          }
        })
        .catch(() => {
          /* 静默 */
        })
    }
    pull()
    timer = window.setInterval(pull, 8000)
    return () => {
      alive = false
      window.clearInterval(timer)
    }
  }, [])

  // 呼吸环按服务器 epoch 对齐
  useEffect(() => {
    const tick = () => {
      const { inhaleMs, exhaleMs } = breathRef.current
      const cycle = inhaleMs + exhaleMs
      const phase = ((Date.now() - epochRef.current) % cycle + cycle) % cycle
      if (phase <= inhaleMs) {
        const p = phase / inhaleMs
        setScale(0.78 + 0.32 * p)
      } else {
        const p = (phase - inhaleMs) / exhaleMs
        setScale(1.1 - 0.32 * p)
      }
      rafRef.current = requestAnimationFrame(tick)
    }
    rafRef.current = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(rafRef.current)
  }, [])

  const lights = state?.lights ?? []
  const others = Math.max(0, (count ?? 1) - 1)

  const leave = () => {
    if (leaving) return
    setLeaving(true)
    apiBayLeave()
      .catch(() => {})
      .finally(() => navigate('/'))
  }

  return (
    <main className="page page--immersive bay-page">
      <Atmosphere variant="quiet" />
      <TopBar back backTo="/" label="同频海湾" />

      <div className="bay">
        <header className="bay-head">
          <p className="label">BAY · 不说话的共在</p>
          <h1 className="bay-title t-display">
            此刻有 <span className="mono">{count ?? '·'}</span> 个人和你一样靠岸
          </h1>
          <p className="bay-sub">不说话，也知道彼此在。离开即熄灭，不留名字，不留历史。</p>
        </header>

        <div className="bay-stage">
          <span className="bay-ring bay-ring--outer" aria-hidden="true" />
          <span className="bay-ring bay-ring--inner" aria-hidden="true" />
          <span className="bay-breath" aria-hidden="true" style={{ transform: `scale(${scale})` }}>
            <span className="bay-breath__core" />
          </span>

          <div className="bay-lights" aria-hidden="true">
            {lights.map((light) => {
              const isMine = light.lightId === ownLight
              const x = 8 + ratioOf(light.lightId, 3) * 84
              const y = 12 + ratioOf(light.lightId, 9) * 68
              const size = 4 + ratioOf(light.lightId, 15) * 5
              const delay = ratioOf(light.lightId, 21) * 5
              return (
                <span
                  key={light.lightId}
                  className={`bay-light ${isMine ? 'is-mine' : ''} ${light.moodCode ? `mood-${light.moodCode}` : ''}`}
                  style={{
                    left: `${x}%`,
                    top: `${y}%`,
                    width: `${size}px`,
                    height: `${size}px`,
                    animationDelay: `${delay}s`,
                  }}
                />
              )
            })}
          </div>

          <p className="bay-hint mono">
            {count === null ? '正在找海湾…' : others === 0 ? '现在只有你这盏灯，也没关系' : `还有 ${others} 盏灯亮着 · 一起呼吸 4 秒吸 / 6 秒呼`}
          </p>
          {count === null ? <LoadingLine text="正在找海湾…" /> : null}
        </div>

        <div className="bay-foot">
          <p className="bay-foot__note">同一个节拍里，各自呼吸。走的时候，灯就灭了。</p>
          <button type="button" className="btn btn-ghost" onClick={leave} disabled={leaving}>
            {leaving ? '正在离开…' : '离开海湾'}
          </button>
        </div>
      </div>
    </main>
  )
}

