// 模块：组件 · 岛上电台（MusicPlayer）
// 职责：全站音乐：11 首曲库、每个页面一首、可开关/手动切歌/跟随页面；黑胶唱机样式 + 频谱可视化
// 说明：浏览器禁止无手势自动播放，所以默认「开启但等第一次点击/按键」才真正出声；用户暂停后不会被强行恢复

import { AnimatePresence, motion } from 'framer-motion'
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react'
import { useLocation } from 'react-router-dom'
import { DEFAULT_TRACK_ID, TRACKS, formatTime, soundForPath, trackById, type PageSound, type Track } from '../lib/tracks'
import { usePrefersReducedMotion } from './Typewriter'
import { IconClose, IconMusicNote, IconPause, IconPlay, IconVolume, IconVolumeMute } from './icons'

const STORAGE = {
  on: 'island.music.on',
  volume: 'island.music.volume',
  follow: 'island.music.follow',
  track: 'island.music.track',
}

function readBool(key: string, fallback: boolean): boolean {
  try {
    const value = localStorage.getItem(key)
    return value === null ? fallback : value === '1'
  } catch {
    return fallback
  }
}

function readNumber(key: string, fallback: number): number {
  try {
    const value = Number(localStorage.getItem(key))
    return Number.isFinite(value) && value >= 0 && value <= 1 ? value : fallback
  } catch {
    return fallback
  }
}

function readTrackId(): string | null {
  try {
    return localStorage.getItem(STORAGE.track)
  } catch {
    return null
  }
}

interface MusicValue {
  enabled: boolean
  playing: boolean
  loading: boolean
  follow: boolean
  volume: number
  mute: boolean
  track: Track
  page: PageSound
  time: number
  duration: number
  getAnalyser: () => AnalyserNode | null
  togglePlay: () => void
  setEnabled: (value: boolean) => void
  setVolume: (value: number) => void
  setFollow: (value: boolean) => void
  selectTrack: (id: string) => void
  seek: (ratio: number) => void
}

const MusicContext = createContext<MusicValue | null>(null)

export function useMusic(): MusicValue {
  const value = useContext(MusicContext)
  if (!value) throw new Error('useMusic 必须在 MusicProvider 里使用')
  return value
}

export function MusicProvider({ children }: { children: ReactNode }) {
  const location = useLocation()
  const page = soundForPath(location.pathname)

  const [enabled, setEnabledState] = useState(() => readBool(STORAGE.on, true))
  const [volume, setVolumeState] = useState(() => readNumber(STORAGE.volume, 0.45))
  const [follow, setFollowState] = useState(() => readBool(STORAGE.follow, true))
  const [manualTrackId, setManualTrackId] = useState<string | null>(readTrackId)
  const [playing, setPlaying] = useState(false)
  const [loading, setLoading] = useState(false)
  const [time, setTime] = useState(0)
  const [duration, setDuration] = useState(0)

  const audioRef = useRef<HTMLAudioElement | null>(null)
  const ctxRef = useRef<AudioContext | null>(null)
  const analyserRef = useRef<AnalyserNode | null>(null)
  const gainRef = useRef<GainNode | null>(null)
  const startedRef = useRef(false)

  const enabledRef = useRef(enabled)
  enabledRef.current = enabled
  const volumeRef = useRef(volume)
  volumeRef.current = volume
  const followRef = useRef(follow)
  followRef.current = follow
  const playingRef = useRef(playing)
  playingRef.current = playing
  const manualRef = useRef(manualTrackId)
  manualRef.current = manualTrackId

  const targetTrackId = follow ? page.trackId : (manualTrackId ?? DEFAULT_TRACK_ID)
  const track = useMemo(() => trackById(targetTrackId), [targetTrackId])
  const trackRef = useRef(track)
  trackRef.current = track

  const persist = (key: string, value: string) => {
    try {
      localStorage.setItem(key, value)
    } catch {
      /* 存不了就算了 */
    }
  }

  const ensureAudio = useCallback((): HTMLAudioElement | null => {
    if (audioRef.current) return audioRef.current
    const audio = new Audio()
    audio.loop = true
    audio.preload = 'none'
    audio.src = trackRef.current.src
    audio.dataset.trackId = trackRef.current.id
    audio.addEventListener('timeupdate', () => setTime(audio.currentTime))
    audio.addEventListener('loadedmetadata', () => setDuration(Number.isFinite(audio.duration) ? audio.duration : 0))
    audio.addEventListener('play', () => setPlaying(true))
    audio.addEventListener('pause', () => setPlaying(false))
    audio.addEventListener('error', () => setPlaying(false))
    audioRef.current = audio
    return audio
  }, [])

  const ensureGraph = useCallback(() => {
    const audio = audioRef.current
    if (!audio) return
    if (ctxRef.current) {
      if (ctxRef.current.state === 'suspended') void ctxRef.current.resume()
      return
    }
    const AudioCtor =
      window.AudioContext ??
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext
    if (!AudioCtor) return
    const ctx = new AudioCtor()
    const source = ctx.createMediaElementSource(audio)
    const analyser = ctx.createAnalyser()
    analyser.fftSize = 256
    analyser.smoothingTimeConstant = 0.82
    const gain = ctx.createGain()
    gain.gain.value = enabledRef.current ? volumeRef.current : 0
    source.connect(analyser)
    analyser.connect(gain)
    gain.connect(ctx.destination)
    ctxRef.current = ctx
    analyserRef.current = analyser
    gainRef.current = gain
  }, [])

  const fadeTo = useCallback((target: number, ms: number, done?: () => void) => {
    const ctx = ctxRef.current
    const gain = gainRef.current
    if (!ctx || !gain) {
      done?.()
      return
    }
    const now = ctx.currentTime
    gain.gain.cancelScheduledValues(now)
    gain.gain.setValueAtTime(gain.gain.value, now)
    gain.gain.linearRampToValueAtTime(target, now + ms / 1000)
    if (done) window.setTimeout(done, ms + 30)
  }, [])

  const start = useCallback(async () => {
    const audio = ensureAudio()
    if (!audio) return
    ensureGraph()
    try {
      setLoading(true)
      await audio.play()
      startedRef.current = true
      setPlaying(true)
    } catch {
      setPlaying(false)
    } finally {
      setLoading(false)
    }
  }, [ensureAudio, ensureGraph])

  const pause = useCallback(() => {
    audioRef.current?.pause()
    setPlaying(false)
  }, [])

  /** 切到某一首：播放中就先淡出再换源，淡入由 start 之后补 */
  const applyTrack = useCallback(
    (trackId: string) => {
      const audio = ensureAudio()
      if (!audio) return
      const next = trackById(trackId)
      if (audio.dataset.trackId === next.id) {
        if (enabledRef.current) void start()
        return
      }
      const swap = () => {
        audio.src = next.src
        audio.dataset.trackId = next.id
        audio.load()
        setTime(0)
        setDuration(0)
        if (enabledRef.current) {
          void start().then(() => {
            if (!gainRef.current || !enabledRef.current) return
            const ctx = ctxRef.current
            if (!ctx) return
            gainRef.current.gain.cancelScheduledValues(ctx.currentTime)
            gainRef.current.gain.setValueAtTime(0, ctx.currentTime)
            fadeTo(volumeRef.current, 600)
          })
        }
      }
      if (playingRef.current) fadeTo(0, 320, swap)
      else swap()
    },
    [ensureAudio, start, fadeTo],
  )

  // 换页：跟随页面时切到该页的歌（同一首时只是标签变）
  useEffect(() => {
    if (!followRef.current) return
    const audio = audioRef.current
    if (!audio) return
    if (audio.dataset.trackId === page.trackId) return
    applyTrack(page.trackId)
  }, [page.trackId, applyTrack])

  // 第一次点击/按键后再出声（绕过自动播放限制）
  useEffect(() => {
    if (!enabled) return
    const unlock = () => {
      if (startedRef.current) return
      void start()
    }
    document.addEventListener('pointerdown', unlock)
    document.addEventListener('keydown', unlock)
    document.addEventListener('touchstart', unlock, { passive: true })
    return () => {
      document.removeEventListener('pointerdown', unlock)
      document.removeEventListener('keydown', unlock)
      document.removeEventListener('touchstart', unlock)
    }
  }, [enabled, start])

  // 系统媒体面板（耳机/键盘上的播放键）
  useEffect(() => {
    if (!('mediaSession' in navigator) || typeof MediaMetadata === 'undefined') return
    navigator.mediaSession.metadata = new MediaMetadata({
      title: track.title,
      artist: track.artist,
      album: 'ISLAND · 岛上电台',
    })
    navigator.mediaSession.setActionHandler('play', () => void start())
    navigator.mediaSession.setActionHandler('pause', () => pause())
  }, [track.title, track.artist, start, pause])

  useEffect(
    () => () => {
      audioRef.current?.pause()
      if (ctxRef.current) void ctxRef.current.close()
    },
    [],
  )

  const togglePlay = useCallback(() => {
    if (playingRef.current) {
      pause()
      return
    }
    if (!enabledRef.current) {
      enabledRef.current = true
      setEnabledState(true)
      persist(STORAGE.on, '1')
    }
    void start()
  }, [pause, start])

  const setEnabled = useCallback(
    (value: boolean) => {
      setEnabledState(value)
      persist(STORAGE.on, value ? '1' : '0')
      if (!value) {
        pause()
      } else {
        void start()
      }
    },
    [pause, start],
  )

  const setVolume = useCallback((value: number) => {
    const next = Math.min(1, Math.max(0, value))
    setVolumeState(next)
    persist(STORAGE.volume, String(next))
    if (gainRef.current && enabledRef.current) gainRef.current.gain.value = next
  }, [])

  const setFollow = useCallback(
    (value: boolean) => {
      setFollowState(value)
      persist(STORAGE.follow, value ? '1' : '0')
      followRef.current = value
      if (value) applyTrack(soundForPath(window.location.pathname).trackId)
      else if (manualRef.current) applyTrack(manualRef.current)
    },
    [applyTrack],
  )

  const selectTrack = useCallback(
    (id: string) => {
      setFollowState(false)
      persist(STORAGE.follow, '0')
      setManualTrackId(id)
      persist(STORAGE.track, id)
      followRef.current = false
      applyTrack(id)
    },
    [applyTrack],
  )

  const seek = useCallback((ratio: number) => {
    const audio = audioRef.current
    if (!audio || !Number.isFinite(audio.duration) || audio.duration <= 0) return
    audio.currentTime = Math.min(audio.duration - 0.5, Math.max(0, audio.duration * ratio))
  }, [])

  const value: MusicValue = useMemo(
    () => ({
      enabled,
      playing,
      loading,
      follow,
      volume,
      mute: volume === 0,
      track,
      page,
      time,
      duration,
      getAnalyser: () => analyserRef.current,
      togglePlay,
      setEnabled,
      setVolume,
      setFollow,
      selectTrack,
      seek,
    }),
    [
      enabled,
      playing,
      loading,
      follow,
      volume,
      track,
      page,
      time,
      duration,
      togglePlay,
      setEnabled,
      setVolume,
      setFollow,
      selectTrack,
      seek,
    ],
  )

  return <MusicContext.Provider value={value}>{children}</MusicContext.Provider>
}

/* -------------------------------------------------------------------------- */
/* 播放器界面                                                                  */
/* -------------------------------------------------------------------------- */

function Spectrum({ playing, getAnalyser }: { playing: boolean; getAnalyser: () => AnalyserNode | null }) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null)
  const reduced = usePrefersReducedMotion()

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    const context2d = canvas.getContext('2d')
    if (!context2d) return
    let raf = 0
    let data = new Uint8Array(0)

    const draw = () => {
      const ratio = Math.min(window.devicePixelRatio || 1, 2)
      const width = canvas.clientWidth
      const height = canvas.clientHeight
      if (canvas.width !== Math.round(width * ratio) || canvas.height !== Math.round(height * ratio)) {
        canvas.width = Math.round(width * ratio)
        canvas.height = Math.round(height * ratio)
      }
      context2d.setTransform(ratio, 0, 0, ratio, 0, 0)
      context2d.clearRect(0, 0, width, height)

      const analyser = getAnalyser()
      const barCount = 46
      const gap = 3
      const barWidth = (width - gap * (barCount - 1)) / barCount
      let levels: number[] = []

      if (analyser && playing) {
        if (data.length !== analyser.frequencyBinCount) data = new Uint8Array(analyser.frequencyBinCount)
        analyser.getByteFrequencyData(data)
        levels = Array.from({ length: barCount }, (_, index) => {
          const bin = Math.floor(Math.pow(index / barCount, 1.35) * (data.length * 0.62)) + 1
          const raw = (data[bin] ?? 0) / 255
          // 高频本来能量就小：开方提一下，再给一个最小高度，避免频谱只挤在左半边
          return Math.min(1, Math.pow(raw, 0.55) * 1.2)
        })
      } else {
        levels = Array.from({ length: barCount }, (_, index) => {
          const wave = Math.sin(index * 0.62) * 0.5 + 0.5
          return reduced ? 0.16 : 0.06 + wave * 0.1 + (index % 7 === 0 ? 0.06 : 0)
        })
      }

      const gradient = context2d.createLinearGradient(0, height, 0, 0)
      gradient.addColorStop(0, 'rgba(255, 217, 138, 0.32)')
      gradient.addColorStop(1, 'rgba(255, 217, 138, 0.92)')
      context2d.fillStyle = gradient
      for (let index = 0; index < barCount; index += 1) {
        const level = levels[index] ?? 0
        const barHeight = Math.max(2, level * (height - 6))
        const x = index * (barWidth + gap)
        const y = height - barHeight
        context2d.beginPath()
        context2d.roundRect(x, y, barWidth, barHeight, Math.min(barWidth / 2, 2))
        context2d.fill()
      }
      raf = requestAnimationFrame(draw)
    }
    draw()
    return () => cancelAnimationFrame(raf)
  }, [playing, getAnalyser, reduced])

  return <canvas className="music-spectrum__canvas" ref={canvasRef} aria-hidden="true" />
}

export function MusicDock() {
  const music = useMusic()
  const reduced = usePrefersReducedMotion()
  const [open, setOpen] = useState(false)
  const rootRef = useRef<HTMLDivElement | null>(null)
  const spinning = music.playing && !reduced
  const progress = music.duration > 0 ? Math.min(1, music.time / music.duration) : 0

  useEffect(() => {
    if (!open) return
    const onDown = (event: PointerEvent) => {
      if (!rootRef.current?.contains(event.target as Node)) setOpen(false)
    }
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setOpen(false)
    }
    document.addEventListener('pointerdown', onDown)
    document.addEventListener('keydown', onKey)
    return () => {
      document.removeEventListener('pointerdown', onDown)
      document.removeEventListener('keydown', onKey)
    }
  }, [open])

  return (
    <div className={`music ${open ? 'is-open' : ''} ${music.playing ? 'is-playing' : ''}`} ref={rootRef}>
      <AnimatePresence>
        {open ? (
          <motion.section
            className="music-panel glass-strong"
            aria-label="岛上电台"
            initial={{ opacity: 0, y: 18, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 12, scale: 0.98 }}
            transition={{ duration: 0.28, ease: [0.22, 0.8, 0.28, 1] }}
          >
            <header className="music-panel__head">
              <p className="label">ISLAND RADIO · 本页的声音</p>
              <button type="button" className="music-close" onClick={() => setOpen(false)} aria-label="收起播放器">
                <IconClose size={14} />
              </button>
            </header>

            <div className="music-stage">
              <div className="music-vinyl-wrap">
                <span className={`music-vinyl ${spinning ? 'is-spinning' : ''}`} aria-hidden="true">
                  <span className="music-vinyl__grooves" />
                  <span className="music-vinyl__label">
                    <em className="mono">ISLAND</em>
                    <i className="mono">audio</i>
                  </span>
                  <span className="music-vinyl__hole" />
                </span>
                <span className={`music-arm ${music.playing ? 'is-down' : ''}`} aria-hidden="true">
                  <span className="music-arm__base" />
                  <span className="music-arm__rod" />
                  <span className="music-arm__head" />
                </span>
              </div>

              <div className="music-now">
                <p className="music-now__page label">
                  {music.page.label} <i>·</i> {music.page.note}
                </p>
                <p className="music-now__title t-kai">{music.track.title}</p>
                <p className="music-now__artist mono">{music.track.artist}</p>
                <p className="music-now__state mono">
                  {music.loading ? '正在起针…' : music.playing ? '正在播 · 单曲循环' : music.enabled ? '暂停中' : '音乐已关'}
                </p>
              </div>
            </div>

            <div className="music-spectrum">
              <Spectrum playing={music.playing} getAnalyser={music.getAnalyser} />
              <div className="music-progress" role="presentation" onClick={(event) => {
                const rect = event.currentTarget.getBoundingClientRect()
                music.seek((event.clientX - rect.left) / rect.width)
              }}>
                <span className="music-progress__fill" style={{ width: `${progress * 100}%` }} />
              </div>
              <div className="music-times mono">
                <span>{formatTime(music.time)}</span>
                <span>{formatTime(music.duration)}</span>
              </div>
            </div>

            <div className="music-transport">
              <button
                type="button"
                className="music-play"
                onClick={music.togglePlay}
                aria-label={music.playing ? '暂停' : '播放'}
              >
                {music.loading ? <span className="music-play__dot" /> : music.playing ? <IconPause size={20} /> : <IconPlay size={20} />}
              </button>
              <div className="music-volume">
                <button
                  type="button"
                  className="music-volume__btn"
                  onClick={() => music.setVolume(music.mute ? 0.45 : 0)}
                  aria-label={music.mute ? '取消静音' : '静音'}
                >
                  {music.mute ? <IconVolumeMute size={17} /> : <IconVolume size={17} />}
                </button>
                <input
                  className="music-volume__range"
                  type="range"
                  min={0}
                  max={100}
                  value={Math.round(music.volume * 100)}
                  aria-label="音量"
                  onChange={(event) => music.setVolume(Number(event.target.value) / 100)}
                />
              </div>
            </div>

            <div className="music-follow">
              <span className="music-follow__text">
                跟着页面换
                <em>每页一首，翻页就换</em>
              </span>
              <label className="switch">
                <input type="checkbox" checked={music.follow} onChange={(event) => music.setFollow(event.target.checked)} />
                <span className="switch__track" aria-hidden="true" />
              </label>
            </div>

            <ul className="music-tracks">
              {TRACKS.map((item, index) => {
                const active = item.id === music.track.id
                return (
                  <li key={item.id}>
                    <button
                      type="button"
                      className={`music-track ${active ? 'is-active' : ''}`}
                      onClick={() => music.selectTrack(item.id)}
                    >
                      <span className="music-track__no mono">{String(index + 1).padStart(2, '0')}</span>
                      <span className="music-track__main">
                        <span className="music-track__title">{item.title}</span>
                        <span className="music-track__artist mono">{item.artist}</span>
                      </span>
                      {music.follow && active ? (
                        <span className="music-track__page mono">本页</span>
                      ) : null}
                      {active && music.playing ? (
                        <span className="music-track__eq" aria-hidden="true">
                          <i />
                          <i />
                          <i />
                        </span>
                      ) : (
                        <span className="music-track__play mono" aria-hidden="true">
                          ▶
                        </span>
                      )}
                    </button>
                  </li>
                )
              })}
            </ul>
            <p className="music-panel__note mono">
              共 {TRACKS.length} 首 · 点一首就换 · 手动选歌会关闭「跟随页面」
            </p>
          </motion.section>
        ) : null}
      </AnimatePresence>

      <button
        type="button"
        className="music-dock"
        onClick={() => setOpen((value) => !value)}
        aria-label={open ? '收起岛上电台' : '打开岛上电台'}
        aria-expanded={open}
      >
        <span className={`music-dock__disc ${spinning ? 'is-spinning' : ''}`} aria-hidden="true">
          <span className="music-dock__hole" />
        </span>
        <span className="music-dock__eq" aria-hidden="true">
          <i />
          <i />
          <i />
        </span>
      </button>
      {music.playing ? (
        <span className="music-tip" aria-hidden="true">
          <IconMusicNote size={12} />
          {music.page.label}
        </span>
      ) : null}
    </div>
  )
}
