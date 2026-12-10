// 模块：组件 · 顶栏（TopBar）
// 职责：字标 / 返回 / 页面标签 / 时钟 / 搜索 / 回声 / 私信 / 昼夜切换 / 用户菜单（个人中心、退出）
// 说明：游客只看到「登录」；注册用户看到头像缩略 + 下拉菜单，不用再猜个人中心在哪

import { useEffect, useRef, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { clearSession } from '../lib/session'
import { useSession, useUnread } from '../lib/hooks'
import { cycleThemeMode, useThemeMode } from '../lib/theme'
import { formatClock } from '../lib/time'
import { IconAuto, IconBack, IconBell, IconMessage, IconMoon, IconSearch, IconSun } from './icons'
import { useLogin } from './LoginSheet'
import { Avatar } from './Avatar'
import { Wordmark } from './Wordmark'

interface TopBarProps {
  /** 显示返回；不传则不显示 */
  back?: boolean
  /** 返回目标；不传走浏览器后退 */
  backTo?: string
  /** 页面 mono 标签（如 02 / 篝火） */
  label?: string
  /** 是否显示时钟（首页用） */
  clock?: boolean
  /** 悬浮在头图上，需要压暗渐变 */
  overlay?: boolean
}

function ThemeToggle() {
  const mode = useThemeMode()
  const Icon = mode === 'night' ? IconMoon : mode === 'day' ? IconSun : IconAuto
  const label = mode === 'night' ? '星夜（点击切换晨雾）' : mode === 'day' ? '晨雾（点击跟随时间）' : '跟随时间（点击切到星夜）'
  return (
    <button type="button" className="icon-btn topbar__theme" onClick={cycleThemeMode} title={label} aria-label={label}>
      <Icon />
    </button>
  )
}

export function TopBar({ back = false, backTo, label, clock = false, overlay = false }: TopBarProps) {
  const navigate = useNavigate()
  const session = useSession()
  const { open: openLogin } = useLogin()
  const { unread } = useUnread()
  const [time, setTime] = useState(() => formatClock())
  const [menuOpen, setMenuOpen] = useState(false)
  const menuRef = useRef<HTMLDivElement | null>(null)

  useEffect(() => {
    if (!clock) return
    const timer = window.setInterval(() => setTime(formatClock()), 20_000)
    return () => window.clearInterval(timer)
  }, [clock])

  useEffect(() => {
    if (!menuOpen) return
    const onDown = (event: PointerEvent) => {
      if (!menuRef.current?.contains(event.target as Node)) setMenuOpen(false)
    }
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setMenuOpen(false)
    }
    document.addEventListener('pointerdown', onDown)
    document.addEventListener('keydown', onKey)
    return () => {
      document.removeEventListener('pointerdown', onDown)
      document.removeEventListener('keydown', onKey)
    }
  }, [menuOpen])

  const nickname = session.user?.nickname ?? ''

  const go = (path: string) => {
    setMenuOpen(false)
    navigate(path)
  }

  const logout = () => {
    setMenuOpen(false)
    clearSession()
    window.location.assign('/')
  }

  return (
    <header className={`topbar ${overlay ? 'topbar--overlay' : ''}`}>
      <div className="topbar__left">
        {back ? (
          <button
            type="button"
            className="icon-btn topbar__back"
            onClick={() => (backTo ? navigate(backTo) : navigate(-1))}
            aria-label="返回"
          >
            <IconBack />
          </button>
        ) : null}
        <Link to="/" className="topbar__brand" aria-label="回到海岸">
          <Wordmark size="sm" />
        </Link>
        {label ? <span className="topbar__label label">{label}</span> : null}
      </div>
      <div className="topbar__right">
        {clock ? <span className="topbar__clock mono">{time}</span> : null}
        <button type="button" className="icon-btn topbar__tool" onClick={() => navigate('/discover')} aria-label="搜索岛上内容" title="搜索">
          <IconSearch />
        </button>
        <button type="button" className="icon-btn topbar__tool" onClick={() => navigate('/messages')} aria-label="私信" title="私信">
          <IconMessage />
        </button>
        <button type="button" className="icon-btn topbar__tool" onClick={() => navigate('/echo')} aria-label="回声" title="回声">
          <IconBell />
          {unread > 0 ? <span className="topbar__dot" aria-hidden="true" /> : null}
        </button>
        {session.registered ? (
          <div className="topbar__user-wrap" ref={menuRef}>
            <button
              type="button"
              className={`topbar__user ${menuOpen ? 'is-open' : ''}`}
              onClick={() => setMenuOpen((value) => !value)}
              aria-haspopup="menu"
              aria-expanded={menuOpen}
            >
              <Avatar size="sm" src={session.user?.avatarUrl} name={nickname} />
              <span className="topbar__user-name">{nickname || '岛民'}</span>
            </button>
            {menuOpen ? (
              <div className="user-menu" role="menu">
                <p className="user-menu__head mono">
                  {session.user?.userNo ?? ''} · {nickname}
                </p>
                <button type="button" className="user-menu__item" role="menuitem" onClick={() => go('/mine')}>
                  个人中心
                </button>
                <button type="button" className="user-menu__item" role="menuitem" onClick={() => go('/messages')}>
                  私信
                </button>
                <button type="button" className="user-menu__item" role="menuitem" onClick={() => go('/monthly')}>
                  月度来信
                </button>
                <button type="button" className="user-menu__item" role="menuitem" onClick={() => go('/people')}>
                  找岛民
                </button>
                <button type="button" className="user-menu__item user-menu__item--danger" role="menuitem" onClick={logout}>
                  退出登录
                </button>
              </div>
            ) : null}
          </div>
        ) : (
          <button type="button" className="topbar__login mono" onClick={() => openLogin()}>
            登录
          </button>
        )}
        <ThemeToggle />
      </div>
    </header>
  )
}
