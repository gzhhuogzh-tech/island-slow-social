// 模块：基础 · 错误文案（Web）
// 职责：把 ApiError 翻成岛上说话的方式（同鸿蒙端 ApiClient.describeError）

import { ApiError } from './http'

export function describeError(error: unknown, fallback = '海面信号不太好，等会儿再试'): string {
  if (error instanceof ApiError) {
    if (error.isRateLimit) return '有点频繁，慢一点'
    if (error.isAuth) return '登录已失效，重新登岛一次'
    if (error.isForbidden) return error.message || '登录后才能继续'
    if (error.isNotFound) return error.message || '没有找到它'
    if (error.code === 40001) return error.message || '这一格还空着，慢慢补。'
    if (error.isOffline) return '海面信号不太好，等会儿再试'
    return error.message || fallback
  }
  return fallback
}
