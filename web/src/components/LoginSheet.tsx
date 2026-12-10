// 模块：组件 · 登录 / 注册浮层（LoginSheet）
// 职责：游客随时可登岛；留言、收信需要注册账号。全站共用一个入口，登录后回调重试挂起的操作

import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { apiLogin, apiRegister } from '../lib/api'
import { describeError } from '../lib/errors'
import { useSession } from '../lib/hooks'
import { ApiError } from '../lib/http'
import { applyLogin } from '../lib/session'
import { Sheet } from './Sheet'
import { useToast } from './Toast'

interface LoginOptions {
  reason?: string
  onSuccess?: () => void
}

interface LoginApi {
  open: (options?: LoginOptions) => void
}

const LoginContext = createContext<LoginApi>({ open: () => {} })

export function useLogin(): LoginApi {
  return useContext(LoginContext)
}

type Tab = 'login' | 'register'

export function LoginProvider({ children }: { children: ReactNode }) {
  const { toast } = useToast()
  const session = useSession()
  const [open, setOpen] = useState(false)
  const [tab, setTab] = useState<Tab>('login')
  const [reason, setReason] = useState('')
  const [loginName, setLoginName] = useState('')
  const [password, setPassword] = useState('')
  const [nickname, setNickname] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const onSuccessRef = useRef<(() => void) | undefined>(undefined)

  const openSheet = useCallback((options?: LoginOptions) => {
    setReason(options?.reason ?? '')
    setError('')
    onSuccessRef.current = options?.onSuccess
    setOpen(true)
  }, [])

  const api = useMemo(() => ({ open: openSheet }), [openSheet])

  useEffect(() => {
    if (session.registered) setOpen(false)
  }, [session.registered])

  const submit = async () => {
    if (busy) return
    const name = loginName.trim()
    if (name.length < 4 || name.length > 32) {
      setError('登录名 4–32 位，字母、数字或下划线。')
      return
    }
    if (password.length < 8 || password.length > 64) {
      setError('密码 8–64 位。')
      return
    }
    setBusy(true)
    setError('')
    try {
      const data =
        tab === 'login'
          ? await apiLogin(name, password)
          : await apiRegister(name, password, nickname.trim() || undefined)
      applyLogin(data)
      toast(tab === 'login' ? '回到你的岛了。' : '岛建好了。')
      setOpen(false)
      setPassword('')
      const callback = onSuccessRef.current
      onSuccessRef.current = undefined
      window.setTimeout(() => callback?.(), 60)
    } catch (err) {
      if (err instanceof ApiError && err.code === 40101) {
        setError('登录名或密码不对。')
      } else if (err instanceof ApiError && err.isRateLimit) {
        setError('试了太多次，过一会儿再来。')
      } else {
        setError(describeError(err, '这会儿海上有点远，等会儿再试。'))
      }
    } finally {
      setBusy(false)
    }
  }

  return (
    <LoginContext.Provider value={api}>
      {children}
      <Sheet
        open={open}
        onClose={() => {
          if (!busy) setOpen(false)
        }}
        title={tab === 'login' ? '回到你的岛' : '建一座岛'}
        subtitle={reason || '游客也能看故事、互动。留言和收信，需要一座有名字的岛。'}
        footer={
          <>
            <button type="button" className="btn btn-ghost" onClick={() => setOpen(false)} disabled={busy}>
              先逛逛
            </button>
            <button type="button" className="btn btn-primary" onClick={() => void submit()} disabled={busy}>
              {busy ? '正在靠岸…' : tab === 'login' ? '登岛' : '建岛'}
            </button>
          </>
        }
      >
        <div className="form-tabs" role="tablist" aria-label="登录或注册">
          <button
            type="button"
            role="tab"
            aria-selected={tab === 'login'}
            className={`form-tab ${tab === 'login' ? 'is-active' : ''}`}
            onClick={() => {
              setTab('login')
              setError('')
            }}
          >
            登录
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={tab === 'register'}
            className={`form-tab ${tab === 'register' ? 'is-active' : ''}`}
            onClick={() => {
              setTab('register')
              setError('')
            }}
          >
            注册
          </button>
        </div>

        <label className="form-field">
          <span className="form-label">登录名</span>
          <input
            className="form-input"
            value={loginName}
            autoComplete="username"
            placeholder="4–32 位字母、数字或下划线"
            onChange={(event) => setLoginName(event.target.value)}
          />
        </label>

        <label className="form-field">
          <span className="form-label">密码</span>
          <input
            className="form-input"
            type="password"
            value={password}
            autoComplete={tab === 'login' ? 'current-password' : 'new-password'}
            placeholder="8–64 位"
            onChange={(event) => setPassword(event.target.value)}
            onKeyDown={(event) => {
              if (event.key === 'Enter' && !event.nativeEvent.isComposing) void submit()
            }}
          />
        </label>

        {tab === 'register' ? (
          <label className="form-field">
            <span className="form-label">岛上的名字（可以不填）</span>
            <input
              className="form-input"
              value={nickname}
              maxLength={24}
              placeholder="不填就由岛来取"
              onChange={(event) => setNickname(event.target.value)}
            />
          </label>
        ) : null}

        {error ? (
          <p className="form-error" role="alert">
            {error}
          </p>
        ) : null}
        <p className="form-note">游客身份下写的东西会留在游客岛上；注册后，留言和故事才算真的落款。</p>
      </Sheet>
    </LoginContext.Provider>
  )
}
