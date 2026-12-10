// 模块：基础 · 管理员登录态（Web）
// 职责：后台 token 与管理员资料的本地保存；与普通用户 token 完全分开，互不覆盖
// 说明：后台 token 只发给 /api/admin/** 请求；用户 token 不能访问后台，反之亦然

import { useSyncExternalStore } from 'react'
import type { AdminView } from './types'

const TOKEN_KEY = 'island.admin.token'
const ADMIN_KEY = 'island.admin.view'

const listeners = new Set<() => void>()
let version = 0

function notify() {
  version += 1
  listeners.forEach((listener) => listener())
}

function subscribe(listener: () => void) {
  listeners.add(listener)
  return () => listeners.delete(listener)
}

function getSnapshotVersion(): number {
  return version
}

function readJson<T>(key: string): T | null {
  try {
    const raw = localStorage.getItem(key)
    return raw ? (JSON.parse(raw) as T) : null
  } catch {
    return null
  }
}

export function getAdminToken(): string | null {
  try {
    return localStorage.getItem(TOKEN_KEY)
  } catch {
    return null
  }
}

export function getAdmin(): AdminView | null {
  return readJson<AdminView>(ADMIN_KEY)
}

export function applyAdminLogin(token: string, admin: AdminView) {
  try {
    localStorage.setItem(TOKEN_KEY, token)
    localStorage.setItem(ADMIN_KEY, JSON.stringify(admin))
  } catch {
    /* 存不了就算了 */
  }
  notify()
}

export function clearAdmin() {
  try {
    localStorage.removeItem(TOKEN_KEY)
    localStorage.removeItem(ADMIN_KEY)
  } catch {
    /* ignore */
  }
  notify()
}

/** 后台页统一用这个判断登录态（跨标签页与组件内同步）。 */
export function useAdminSession(): { token: string | null; admin: AdminView | null } {
  useSyncExternalStore(subscribe, getSnapshotVersion, getSnapshotVersion)
  return { token: getAdminToken(), admin: getAdmin() }
}
