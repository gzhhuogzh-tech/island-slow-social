// 模块：页面 · 避风湾（Cove）
// 职责：风大的时候先收帆：呼吸节律（按活动配置驱动）、五感着陆、三段环境音；每次练习落一条记录
// 数据：GET /selfcare/activities、POST /selfcare/records、POST /selfcare/records/{id}/finish

import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { Atmosphere } from '../components/Atmosphere'
import { ErrorState, LoadingLine } from '../components/Feedback'
import { PageHead } from '../components/PageHead'
import { Tabs } from '../components/Tabs'
import { TopBar } from '../components/TopBar'
import { useToast } from '../components/Toast'
import { apiCareActivities, apiFinishCare, apiStartCare } from '../lib/api'
import { copy } from '../lib/copy'
import { describeError } from '../lib/errors'
import type { CareActivity } from '../lib/types'

type Mode = 'breath' | 'sense' | 'sound'

interface BreathPhase {
  label: string
  seconds: number
  kind: 'inhale' | 'hold1' | 'exhale' | 'hold2'
}

const SOUNDS = [
  { code: 'waves', name: '礁石慢浪', file: '/amb/waves.wav', hint: '海一直在' },
  { code: 'rain', name: '细雨敲窗', file: '/amb/rain.wav', hint: '外面下着，里面干着' },
  { code: 'fire', name: '篝火木柴', file: '/amb/fire.wav', hint: '火在响' },
]

const scaleFor = (phase: BreathPhase, progress: number): number => {
  if (phase.kind === 'inhale') return 0.62 + 0.38 * progress
  if (phase.kind === 'exhale') return 1 - 0.38 * progress
  if (phase.kind === 'hold1') return 1
  return 0.62
}

const num = (value: unknown, fallback: number): number => {
  const parsed = Number(value)
  return Number.isFinite(parsed) && parsed > 0 ? parsed : fallback
}

export function Cove() {
  const { toast } = useToast()
  const [mode, setMode] = useState<Mode>('breath')
  const [activities, setActivities] = useState<CareActivity[]>([])
  const [state, setState] = useState<'loading' | 'ready' | 'error'>('loading')
  const [activityId, setActivityId] = useState<number | null>(null)

  const [running, setRunning] = useState(false)
  const [phaseLabel, setPhaseLabel] = useState('准备好了吗')
  const [remaining, setRemaining] = useState(0)
  const [scale, setScale] = useState(0.9)
  const [cycleDone, setCycleDone] = useState(false)
  const recordRef = useRef<number | null>(null)
  const rafRef = useRef(0)
  const phaseListRef = useRef<BreathPhase[]>([])
  const toastRef = useRef(toast)
  toastRef.current = toast

  const [groundingId, setGroundingId] = useState<number | null>(null)
  const [groundingLeft, setGroundingLeft] = useState(0)
  const groundingTimer = useRef(0)
  const groundingRecord = useRef<number | null>(null)

  const [sound, setSound] = useState<string | null>(null)
  const audioRef = useRef<HTMLAudioElement | null>(null)

  const load = useCallback(() => {
    setState('loading')
    apiCareActivities()
      .then((data) => {
        setActivities(data.items)
        const firstBreath = data.items.find((item) => item.type === 1)
        setActivityId((prev) => prev ?? firstBreath?.id ?? null)
        setState('ready')
      })
      .catch(() => setState('error'))
  }, [])

  useEffect(() => {
    load()
    return () => {
      cancelAnimationFrame(rafRef.current)
      window.clearInterval(groundingTimer.current)
      if (recordRef.current) apiFinishCare(recordRef.current, false).catch(() => {})
      if (groundingRecord.current) apiFinishCare(groundingRecord.current, false).catch(() => {})
      audioRef.current?.pause()
    }
  }, [load])

  const breathActivities = useMemo(() => activities.filter((item) => item.type === 1), [activities])
  const groundingActivities = useMemo(() => activities.filter((item) => item.type === 2), [activities])
  const activity = breathActivities.find((item) => item.id === activityId) ?? null
  const grounding = groundingActivities.find((item) => item.id === groundingId) ?? null

  const phaseList = useMemo<BreathPhase[]>(() => {
    if (!activity) return []
    const config = activity.config as Record<string, unknown>
    const inhale = num(config.inhale_sec, 4)
    const hold1 = Number(config.hold1_sec ?? 0)
    const exhale = num(config.exhale_sec, 6)
    const hold2 = Number(config.hold2_sec ?? 0)
    const cycles = Math.max(1, num(config.cycles, 4))
    const rounds = Math.max(1, num(config.inhale_rounds, 1))
    const list: BreathPhase[] = []
    for (let cycle = 0; cycle < cycles; cycle += 1) {
      for (let round = 0; round < rounds; round += 1) {
        list.push({ label: round === 0 ? '慢慢吸气' : '再吸一点', seconds: inhale, kind: 'inhale' })
      }
      if (hold1 > 0) list.push({ label: '停一下', seconds: hold1, kind: 'hold1' })
      list.push({ label: '慢慢呼气', seconds: exhale, kind: 'exhale' })
      if (hold2 > 0) list.push({ label: '再停一下', seconds: hold2, kind: 'hold2' })
    }
    return list
  }, [activity])

  const finishRecord = async (completed: boolean) => {
    const id = recordRef.current
    recordRef.current = null
    if (!id) return
    try {
      await apiFinishCare(id, completed)
    } catch {
      /* 记录失败不挡呼吸 */
    }
  }

  const startBreath = async () => {
    if (!activity || running) return
    try {
      const record = await apiStartCare(activity.id)
      recordRef.current = record.id
      phaseListRef.current = phaseList
      setCycleDone(false)
      setRunning(true)
      setRemaining(Math.ceil(phaseList[0]?.seconds ?? 4))
      const start = performance.now()
      const total = phaseList.reduce((sum, phase) => sum + phase.seconds, 0)
      const tick = (now: number) => {
        const elapsed = (now - start) / 1000
        if (elapsed >= total) {
          setRunning(false)
          setPhaseLabel('记下了')
          setCycleDone(true)
          setScale(0.9)
          void finishRecord(true)
          return
        }
        let acc = 0
        let currentPhase = phaseList[0]
        for (const phase of phaseList) {
          if (elapsed < acc + phase.seconds) {
            currentPhase = phase
            break
          }
          acc += phase.seconds
        }
        const local = (elapsed - acc) / currentPhase.seconds
        setPhaseLabel(currentPhase.label)
        setRemaining(Math.max(0, Math.ceil(currentPhase.seconds * (1 - local))))
        setScale(scaleFor(currentPhase, local))
        rafRef.current = requestAnimationFrame(tick)
      }
      rafRef.current = requestAnimationFrame(tick)
    } catch (error) {
      toast(describeError(error))
    }
  }

  const stopBreath = () => {
    cancelAnimationFrame(rafRef.current)
    setRunning(false)
    setPhaseLabel('随时可以停')
    setScale(0.9)
    void finishRecord(false)
  }

  const startGrounding = async (item: CareActivity) => {
    if (groundingTimer.current) window.clearInterval(groundingTimer.current)
    try {
      const record = await apiStartCare(item.id)
      groundingRecord.current = record.id
      const config = item.config as Record<string, unknown>
      const duration = Math.max(5, num(config.duration_sec, 30))
      setGroundingId(item.id)
      setGroundingLeft(duration)
      let left = duration
      groundingTimer.current = window.setInterval(() => {
        left -= 1
        setGroundingLeft(left)
        if (left <= 0) {
          window.clearInterval(groundingTimer.current)
          groundingTimer.current = 0
          const id = groundingRecord.current
          groundingRecord.current = null
          if (id) apiFinishCare(id, true).catch(() => {})
          setGroundingId(null)
          toast('做完了，回来吧。')
        }
      }, 1000)
    } catch (error) {
      toast(describeError(error))
    }
  }

  const stopGrounding = () => {
    if (groundingTimer.current) window.clearInterval(groundingTimer.current)
    groundingTimer.current = 0
    const id = groundingRecord.current
    groundingRecord.current = null
    if (id) apiFinishCare(id, false).catch(() => {})
    setGroundingId(null)
  }

  const toggleSound = (code: string) => {
    const audio = audioRef.current
    if (!audio) return
    if (sound === code) {
      audio.pause()
      setSound(null)
      return
    }
    const track = SOUNDS.find((item) => item.code === code)
    if (!track) return
    audio.src = track.file
    audio.loop = true
    audio.volume = 0.55
    audio.play().then(() => setSound(code)).catch(() => toast('声音没放出来，点一下再试。'))
  }

  return (
    <main className="page page--immersive cove-page">
      <Atmosphere variant="quiet" />
      <TopBar back backTo="/" label="避风湾" />
      <audio ref={audioRef} hidden />

      <div className={`cove ${running ? 'is-running' : ''}`}>
        <PageHead
          kicker="COVE · 风大的时候先收帆"
          title="避风湾"
          subtitle="什么都不做也可以。跟着光晕呼吸，或者随便挑一张五感卡，做完就回来。"
          actions={
            <Tabs
              ariaLabel="避风湾分区"
              value={mode}
              onChange={setMode}
              items={[
                { value: 'breath', label: '跟着呼吸' },
                { value: 'sense', label: '五感着陆' },
                { value: 'sound', label: '自然声景' },
              ]}
            />
          }
        />

        {state === 'loading' ? <LoadingLine text="正在把海湾铺开…" /> : null}
        {state === 'error' ? <ErrorState text="海面信号不太好，等会儿再试" onRetry={load} /> : null}

        {state === 'ready' && mode === 'breath' ? (
          <section className="cove-breathe" aria-label="呼吸练习">
            <div className="cove-breath-picker">
              {breathActivities.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  className="cove-breath-option"
                  data-active={item.id === activityId}
                  disabled={running}
                  onClick={() => setActivityId(item.id)}
                >
                  <span className="cove-breath-option__name">{item.name}</span>
                  <span className="cove-breath-option__desc">{item.description}</span>
                </button>
              ))}
            </div>

            <div className="cove-stage">
              <span className="cove-ring cove-ring--outer" aria-hidden="true" />
              <span className="cove-ring cove-ring--inner" aria-hidden="true" />
              <span
                className="cove-orb"
                aria-hidden="true"
                style={{ transform: `scale(${running ? scale : 0.9})` }}
              />
              <div className="cove-phase">
                <p className="cove-phase__label t-kai">{running ? phaseLabel : cycleDone ? '记下了' : copy('cove.hint_start', '准备好了吗')}</p>
                {running ? <p className="cove-phase__count mono">{remaining}</p> : null}
              </div>
            </div>

            <div className="cove-controls">
              {running ? (
                <button type="button" className="btn btn-ghost" onClick={stopBreath}>
                  可以先停
                </button>
              ) : (
                <button type="button" className="btn btn-primary" onClick={() => void startBreath()} disabled={!activity}>
                  开始
                </button>
              )}
              <p className="cove-controls__hint mono">
                {running ? '不用做得标准，跟着光走就行' : cycleDone ? '这次算数。想再来一次也可以。' : copy('cove.hint_end', '不用做完，随时可以停。')}
              </p>
            </div>
          </section>
        ) : null}

        {state === 'ready' && mode === 'sense' ? (
          <section className="cove-sense" aria-label="五感着陆">
            <p className="cove-sense__hint">{copy('cove.hint_sense', '五感着陆：随便挑一张，做完就回来。')}</p>
            <div className="cove-sense-grid">
              {groundingActivities.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  className="cove-sense-card"
                  data-active={groundingId === item.id}
                  onClick={() => (groundingId === item.id ? stopGrounding() : void startGrounding(item))}
                >
                  <span className="cove-sense-card__name">{item.name}</span>
                  <span className="cove-sense-card__desc">{item.description}</span>
                  <span className="cove-sense-card__time mono">
                    {groundingId === item.id ? `${groundingLeft}s · 点一下停` : `${num((item.config as Record<string, unknown>).duration_sec, 30)} 秒`}
                  </span>
                </button>
              ))}
            </div>
          </section>
        ) : null}

        {state === 'ready' && mode === 'sound' ? (
          <section className="cove-sound" aria-label="自然声景">
            <div className="cove-sound-grid">
              {SOUNDS.map((track) => (
                <button
                  key={track.code}
                  type="button"
                  className="cove-sound-card"
                  data-active={sound === track.code}
                  onClick={() => toggleSound(track.code)}
                >
                  <span className="cove-sound-card__glyph" aria-hidden="true">
                    {sound === track.code ? '❚❚' : '▶'}
                  </span>
                  <span className="cove-sound-card__name">{track.name}</span>
                  <span className="cove-sound-card__hint">{track.hint}</span>
                </button>
              ))}
            </div>
            <p className="cove-sound__note mono">循环播放 · 一次只放一段 · 想关就再点一次</p>
          </section>
        ) : null}

        {grounding ? (
          <p className="cove-floating mono">
            {grounding.name} · 还剩 {groundingLeft}s
          </p>
        ) : null}
      </div>
    </main>
  )
}
