// 模块：页面 · 后台登录（AdminLogin）
// 职责：管理员账号密码登录；成功写入独立后台 token，进入守岛人接线台
// 说明：与普通用户登录完全分开；后台页面不渲染全站导航、天气与音乐

import { motion } from 'framer-motion'
import { useEffect, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Wordmark } from '../components/Wordmark'
import { adminLogin } from '../lib/adminApi'
import { applyAdminLogin, useAdminSession } from '../lib/adminSession'
import { describeError } from '../lib/errors'

export function AdminLogin() {
  const navigate = useNavigate()
  const session = useAdminSession()
  const [username, setUsername] = useState('')
  const [password, setPassword] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const inputRef = useRef<HTMLInputElement | null>(null)

  useEffect(() => {
    if (session.token) navigate('/admin', { replace: true })
    const timer = window.setTimeout(() => inputRef.current?.focus(), 400)
    return () => window.clearTimeout(timer)
  }, [session.token, navigate])

  const submit = async () => {
    if (busy) return
    if (!username.trim() || !password) {
      setError('账号和密码都要填。')
      return
    }
    setBusy(true)
    setError('')
    try {
      const data = await adminLogin(username.trim(), password)
      applyAdminLogin(data.token, data.admin)
      navigate('/admin', { replace: true })
    } catch (failure) {
      setError(describeError(failure, '后台登录失败'))
    } finally {
      setBusy(false)
    }
  }

  return (
    <main className="admin-login">
      <div className="admin-login__sky" aria-hidden="true" />
      <motion.section
        className="admin-login__card"
        initial={{ opacity: 0, y: 18 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5, ease: [0.22, 0.8, 0.28, 1] }}
      >
        <div className="admin-login__brand">
          <Wordmark size="sm" />
          <span className="admin-login__badge mono">ISLAND · 岛务台</span>
        </div>
        <h1 className="admin-login__title t-kai">守岛人接线台</h1>
        <p className="admin-login__desc">
          这里是岛上的值班室。用管理员账号登录，看谁在等一句回话。
        </p>

        <label className="form-field">
          <span className="form-label">账号</span>
          <input
            ref={inputRef}
            className="form-input"
            value={username}
            autoComplete="username"
            placeholder="管理员账号"
            onChange={(event) => setUsername(event.target.value)}
          />
        </label>
        <label className="form-field">
          <span className="form-label">密码</span>
          <input
            className="form-input"
            type="password"
            value={password}
            autoComplete="current-password"
            placeholder="••••••••"
            onChange={(event) => setPassword(event.target.value)}
            onKeyDown={(event) => {
              if (event.key === 'Enter' && !event.nativeEvent.isComposing) void submit()
            }}
          />
        </label>

        {error ? <p className="admin-login__error">{error}</p> : null}

        <button type="button" className="btn btn-primary admin-login__submit" disabled={busy} onClick={() => void submit()}>
          {busy ? '正在开灯…' : '进值班室'}
        </button>

        <p className="admin-login__note mono">
          仅限岛上管理员 · 账号由后台创建 · 忘了密码找超级管理员重置
        </p>
      </motion.section>
    </main>
  )
}
