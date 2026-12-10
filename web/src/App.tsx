// 模块：启动 · 路由与入场（App）
// 职责：启动时领游客身份 + 取文案；路由按「从哪来」区分转场方向（tokens §9）；决定是否渲染贴底导航

import { AnimatePresence, motion, type Variants } from 'framer-motion'
import { useEffect, useState } from 'react'
import { BrowserRouter, Route, Routes, useLocation, useNavigate } from 'react-router-dom'
import { LoginProvider } from './components/LoginSheet'
import { MusicDock, MusicProvider } from './components/MusicPlayer'
import { CursorGlow } from './components/CursorGlow'
import { MoodWeather } from './components/MoodWeather'
import { NavBar } from './components/NavBar'
import { ScrollProgress } from './components/ScrollProgress'
import { ToastProvider } from './components/Toast'
import { Wordmark } from './components/Wordmark'
import { AdminConsole } from './pages/AdminConsole'
import { AdminPosts } from './pages/AdminPosts'
import { AdminReports } from './pages/AdminReports'
import { AdminLogin } from './pages/AdminLogin'
import { Bay } from './pages/Bay'
import { Compose } from './pages/Compose'
import { Cove } from './pages/Cove'
import { Discover } from './pages/Discover'
import { Echo } from './pages/Echo'
import { Feed } from './pages/Feed'
import { Glimmer } from './pages/Glimmer'
import { Home } from './pages/Home'
import { Keeper } from './pages/Keeper'
import { Lighthouse } from './pages/Lighthouse'
import { Messages } from './pages/Messages'
import { Mine } from './pages/Mine'
import { Monthly } from './pages/Monthly'
import { Profile } from './pages/Profile'
import { PenPal } from './pages/PenPal'
import { People } from './pages/People'
import { StoryDetail } from './pages/StoryDetail'
import { Welcome } from './pages/Welcome'
import { loadCopy } from './lib/copy'
import { ensureSession, refreshProfile } from './lib/session'
import { useResolvedTheme } from './lib/theme'

const EASE_ENTER: [number, number, number, number] = [0.22, 0.8, 0.28, 1]
const EASE_EXIT: [number, number, number, number] = [0.4, 0, 1, 1]

interface PageMotion {
  initial: Record<string, number>
  animate: Record<string, number>
  exit: Record<string, number>
  duration: number
  exitDuration: number
}

const HOME: PageMotion = { initial: { opacity: 0 }, animate: { opacity: 1 }, exit: { opacity: 0 }, duration: 0.5, exitDuration: 0.28 }
const WELCOME: PageMotion = { initial: { opacity: 0, scale: 1.02 }, animate: { opacity: 1, scale: 1 }, exit: { opacity: 0, scale: 1.01 }, duration: 0.6, exitDuration: 0.32 }
const FEED: PageMotion = { initial: { opacity: 0, y: 48 }, animate: { opacity: 1, y: 0 }, exit: { opacity: 0, y: -12 }, duration: 0.4, exitDuration: 0.26 }
const STORY: PageMotion = { initial: { opacity: 0, scale: 1.04 }, animate: { opacity: 1, scale: 1 }, exit: { opacity: 0, scale: 0.97 }, duration: 0.4, exitDuration: 0.24 }
const KEEPER: PageMotion = { initial: { opacity: 0, y: -40 }, animate: { opacity: 1, y: 0 }, exit: { opacity: 0 }, duration: 0.34, exitDuration: 0.22 }
const ECHO: PageMotion = { initial: { opacity: 0, x: -56 }, animate: { opacity: 1, x: 0 }, exit: { opacity: 0, x: 24 }, duration: 0.36, exitDuration: 0.24 }
const FADE: PageMotion = { initial: { opacity: 0 }, animate: { opacity: 1 }, exit: { opacity: 0 }, duration: 0.4, exitDuration: 0.24 }

function motionFor(pathname: string): PageMotion {
  if (pathname === '/') return HOME
  if (pathname === '/welcome') return WELCOME
  if (pathname === '/fire') return FEED
  if (pathname.startsWith('/fire/')) return STORY
  if (pathname === '/keeper') return KEEPER
  if (pathname === '/echo') return ECHO
  if (pathname === '/mine') return FEED
  if (pathname === '/glimmer') return FEED
  if (pathname === '/discover') return ECHO
  if (pathname === '/cove') return STORY
  if (pathname === '/bay') return FADE
  if (pathname === '/lighthouse') return FEED
  if (pathname === '/penpal') return ECHO
  if (pathname.startsWith('/u/')) return FEED
  if (pathname === '/messages') return ECHO
  if (pathname === '/monthly') return FEED
  if (pathname === '/people') return FEED
  if (pathname.startsWith('/compose')) return STORY
  if (pathname.startsWith('/admin')) return FADE
  return FADE
}

const variantsFor = (pageMotion: PageMotion): Variants => ({
  initial: pageMotion.initial,
  animate: { ...pageMotion.animate, transition: { duration: pageMotion.duration, ease: EASE_ENTER } },
  exit: { ...pageMotion.exit, transition: { duration: pageMotion.exitDuration, ease: EASE_EXIT } },
})

function AnimatedRoutes() {
  const location = useLocation()
  const theme = useResolvedTheme()
  const pageMotion = motionFor(location.pathname)
  const immersive =
    location.pathname === '/' ||
    location.pathname === '/welcome' ||
    location.pathname.startsWith('/fire/') ||
    location.pathname.startsWith('/compose') ||
    location.pathname === '/cove' ||
    location.pathname === '/bay' ||
    location.pathname === '/keeper' ||
    location.pathname.startsWith('/admin')

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'auto' })
  }, [location.pathname])

  return (
    <>
      <AnimatePresence mode="wait" initial={false}>
        <motion.div
          key={location.pathname}
          className="route"
          variants={variantsFor(pageMotion)}
          initial="initial"
          animate="animate"
          exit="exit"
        >
          <Routes location={location}>
            <Route path="/" element={<Home />} />
            <Route path="/welcome" element={<Welcome />} />
            <Route path="/fire" element={<Feed />} />
            <Route path="/fire/:id" element={<StoryDetail />} />
            <Route path="/keeper" element={<Keeper />} />
            <Route path="/mine" element={<Mine />} />
            <Route path="/glimmer" element={<Glimmer />} />
            <Route path="/discover" element={<Discover />} />
            <Route path="/cove" element={<Cove />} />
            <Route path="/bay" element={<Bay />} />
            <Route path="/lighthouse" element={<Lighthouse />} />
            <Route path="/penpal" element={<PenPal />} />
            <Route path="/compose" element={<Compose />} />
            <Route path="/compose/:id" element={<Compose />} />
            <Route path="/echo" element={<Echo />} />
            <Route path="/admin/login" element={<AdminLogin />} />
            <Route path="/admin" element={<AdminConsole />} />
            <Route path="/admin/posts" element={<AdminPosts />} />
            <Route path="/admin/reports" element={<AdminReports />} />
            <Route path="/u/:userNo" element={<Profile />} />
            <Route path="/messages" element={<Messages />} />
            <Route path="/monthly" element={<Monthly />} />
            <Route path="/people" element={<People />} />
            <Route path="*" element={<Home />} />
          </Routes>
        </motion.div>
      </AnimatePresence>
      {location.pathname === '/welcome' || location.pathname.startsWith('/admin') ? null : (
        <>
          <MoodWeather theme={theme} />
          <CursorGlow />
          <ScrollProgress />
        </>
      )}
      {immersive ? null : <NavBar />}
      {location.pathname === '/welcome' || location.pathname.startsWith('/admin') ? null : <MusicDock />}
    </>
  )
}

/** 首次打开（每个新会话）先看封面；直接点进内页也会被带回封面 */
function WelcomeGate() {
  const location = useLocation()
  const navigate = useNavigate()

  useEffect(() => {
    let entered = false
    try {
      entered = sessionStorage.getItem('island.entered') === '1'
    } catch {
      entered = false
    }
    if (!entered && location.pathname !== '/welcome' && !location.pathname.startsWith('/admin')) {
      navigate('/welcome', { replace: true })
    }
  }, [location.pathname, navigate])

  return null
}

function BootScreen() {
  return (
    <div className="boot" role="status">
      <Wordmark size="sm" />
      <p className="boot__line mono">正在靠岸…</p>
    </div>
  )
}

export function App() {
  const [ready, setReady] = useState(false)

  useEffect(() => {
    let alive = true
    Promise.allSettled([ensureSession(), loadCopy()]).then(() => {
      if (alive) setReady(true)
      refreshProfile()
    })
    return () => {
      alive = false
    }
  }, [])

  return (
    <BrowserRouter>
      <MusicProvider>
        <ToastProvider>
          <LoginProvider>
          <WelcomeGate />
            {ready ? <AnimatedRoutes /> : <BootScreen />}
          </LoginProvider>
        </ToastProvider>
      </MusicProvider>
    </BrowserRouter>
  )
}

