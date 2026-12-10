// 模块：基础 · 身份与登录态（Web）
// 职责：游客登岛的本地会话存储（token / 用户信息 / 过期时间），供 api 与页面共用
// 纪律：token 7 天；40101 → 清掉再游客登岛一次；不做 refresh token

import { http } from './http'
import type { LoginData, User } from './types'

const TOKEN_KEY = 'island.token'
const USER_KEY = 'island.user'
const EXP_KEY = 'island.tokenExpiresAt'
const REG_KEY = 'island.registered'

export interface SessionState {
  ready: boolean
  token: string | null
  user: User | null
  expiresAt: string | null
  /** 是否注册账号（游客为 false）。留言、写故事需要注册 */
  registered: boolean
}

type Listener = () => void

let state: SessionState = { ready: false, token: null, user: null, expiresAt: null, registered: false }
let inflight: Promise<SessionState> | null = null
const listeners = new Set<Listener>()

function emit(): void {
  listeners.forEach((fn) => fn())
}

export function subscribeSession(fn: Listener): () => void {
  listeners.add(fn)
  return () => listeners.delete(fn)
}

export function getSession(): SessionState {
  return state
}

function readStored(): SessionState {
  try {
    const token = localStorage.getItem(TOKEN_KEY)
    const userRaw = localStorage.getItem(USER_KEY)
    const expiresAt = localStorage.getItem(EXP_KEY)
    const user = userRaw ? (JSON.parse(userRaw) as User) : null
    const registered = localStorage.getItem(REG_KEY) === '1'
    if (token && user) return { ready: false, token, user, expiresAt, registered }
  } catch {
    /* 本地存储不可用时按未登录处理 */
  }
  return { ready: false, token: null, user: null, expiresAt: null, registered: false }
}

function persist(data: LoginData): void {
  const next: SessionState = {
    ready: true,
    token: data.token,
    user: data.user,
    expiresAt: data.expiresAt ?? null,
    registered: data.registered === true,
  }
  state = next
  try {
    localStorage.setItem(TOKEN_KEY, data.token)
    localStorage.setItem(USER_KEY, JSON.stringify(data.user))
    if (data.expiresAt) localStorage.setItem(EXP_KEY, data.expiresAt)
    localStorage.setItem(REG_KEY, data.registered ? '1' : '0')
  } catch {
    /* 忽略：隐私模式 */
  }
  emit()
}

/** 登录 / 注册成功后写入登录态（由 LoginSheet 调用） */
export function applyLogin(data: LoginData): void {
  persist(data)
}

function isExpired(expiresAt: string | null): boolean {
  if (!expiresAt) return false
  const time = Date.parse(expiresAt)
  if (Number.isNaN(time)) return false
  return time - Date.now() < 60_000
}

export function clearSession(): void {
  state = { ready: true, token: null, user: null, expiresAt: null, registered: false }
  try {
    localStorage.removeItem(TOKEN_KEY)
    localStorage.removeItem(USER_KEY)
    localStorage.removeItem(EXP_KEY)
    localStorage.removeItem(REG_KEY)
  } catch {
    /* 忽略 */
  }
  emit()
}

/**
 * 确保有可用身份。
 * - force=true：忽略本地 token，重新领一个游客身份（40101 时用）
 * - 游客昵称交给后端生成（岛民·xxxx），不在前端编人名
 */
export function ensureSession(force = false): Promise<SessionState> {
  if (!force && state.ready && state.token && !isExpired(state.expiresAt)) {
    return Promise.resolve(state)
  }
  if (inflight) return inflight

  if (!force) {
    const stored = readStored()
    if (stored.token && !isExpired(stored.expiresAt)) {
      state = { ...stored, ready: true }
      emit()
      return Promise.resolve(state)
    }
  } else {
    clearSession()
  }

  inflight = http<LoginData>('/auth/guest', {
    method: 'POST',
    body: {},
    token: null,
  })
    .then((data) => {
      persist(data)
      return state
    })
    .catch(() => {
      state = { ready: true, token: null, user: null, expiresAt: null, registered: false }
      emit()
      return state
    })
    .finally(() => {
      inflight = null
    })

  return inflight
}

/** 静默刷新一次昵称等资料（失败不打断页面） */
export async function refreshProfile(): Promise<void> {
  const token = state.token
  if (!token) return
  try {
    const user = await http<User>('/users/me', { token })
    if (!user?.id) return
    state = { ...state, user }
    try {
      localStorage.setItem(USER_KEY, JSON.stringify(user))
    } catch {
      /* 忽略 */
    }
    emit()
  } catch {
    /* 忽略：身份仍可用本地缓存 */
  }
}
