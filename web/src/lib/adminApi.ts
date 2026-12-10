// 模块：基础 · 后台接口（adminApi）
// 职责：后台专用请求：管理员登录/资料/改密、守岛人接线台（列表、详情、回复、结束）
// 说明：只使用 island.admin.token，不碰用户 token；401 时清掉后台登录态

import { http } from './http'
import { ApiError } from './http'
import { clearAdmin, getAdminToken } from './adminSession'
import type {
  AdminKeeperReply,
  AdminModerationSummary,
  AdminPostDetail,
  AdminPostItem,
  AdminPostStatusView,
  AdminReportItem,
  AdminKeeperSessionDetail,
  AdminKeeperSessionItem,
  AdminLoginData,
  AdminView,
  CursorPage,
  Items,
} from './types'

async function adminRequest<T>(
  path: string,
  options: { method?: 'GET' | 'POST' | 'DELETE' | 'PATCH' | 'PUT'; body?: unknown } = {},
): Promise<T> {
  const token = getAdminToken()
  if (!token) throw new ApiError(-1, '请先登录后台', 0)
  try {
    return await http<T>(path, { ...options, token })
  } catch (error) {
    if (error instanceof ApiError && error.isAuth) {
      clearAdmin()
    }
    throw error
  }
}

export const adminLogin = (username: string, password: string): Promise<AdminLoginData> =>
  http<AdminLoginData>('/admin/auth/login', { method: 'POST', body: { username, password } })

export const adminMe = (): Promise<AdminView> => adminRequest<AdminView>('/admin/auth/me')

export const adminChangePassword = (oldPassword: string, newPassword: string): Promise<null> =>
  adminRequest<null>('/admin/auth/password', { method: 'POST', body: { oldPassword, newPassword } })

export const adminKeeperSessions = (scope: 'open' | 'all' = 'open'): Promise<Items<AdminKeeperSessionItem>> =>
  adminRequest<Items<AdminKeeperSessionItem>>(`/admin/keeper/sessions?scope=${scope}&limit=60`)

export const adminKeeperDetail = (id: number): Promise<AdminKeeperSessionDetail> =>
  adminRequest<AdminKeeperSessionDetail>(`/admin/keeper/sessions/${id}`)

export const adminKeeperReply = (id: number, content: string): Promise<AdminKeeperReply> =>
  adminRequest<AdminKeeperReply>(`/admin/keeper/sessions/${id}/reply`, { method: 'POST', body: { content } })

export const adminKeeperClose = (id: number): Promise<AdminKeeperSessionItem> =>
  adminRequest<AdminKeeperSessionItem>(`/admin/keeper/sessions/${id}/close`, { method: 'POST' })


/* ------------------------------ 内容审核 / 举报 ------------------------------ */
export const adminModerationSummary = (): Promise<AdminModerationSummary> =>
  adminRequest<AdminModerationSummary>('/admin/moderation/summary')

export const adminModerationPosts = (
  status: 'pending' | 'published' | 'rejected' | 'offline' | 'all',
  cursor?: number | null,
  limit = 20,
): Promise<CursorPage<AdminPostItem>> =>
  adminRequest<CursorPage<AdminPostItem>>(
    `/admin/moderation/posts?status=${status}&limit=${limit}${cursor ? `&cursor=${cursor}` : ''}`,
  )

export const adminModerationPost = (id: number): Promise<AdminPostDetail> =>
  adminRequest<AdminPostDetail>(`/admin/moderation/posts/${id}`)

export const adminReviewPost = (
  id: number,
  action: 'approve' | 'reject',
  note?: string,
): Promise<AdminPostStatusView> =>
  adminRequest<AdminPostStatusView>(`/admin/moderation/posts/${id}/review`, {
    method: 'POST',
    body: { action, note },
  })

export const adminOfflinePost = (id: number, note?: string): Promise<AdminPostStatusView> =>
  adminRequest<AdminPostStatusView>(`/admin/moderation/posts/${id}/offline`, {
    method: 'POST',
    body: { action: 'offline', note },
  })

export const adminReports = (
  status: 'open' | 'handled' | 'rejected' | 'all',
  limit = 50,
): Promise<Items<AdminReportItem>> =>
  adminRequest<Items<AdminReportItem>>(`/admin/moderation/reports?status=${status}&limit=${limit}`)

export const adminHandleReport = (
  id: number,
  action: 'handled' | 'rejected',
  note?: string,
): Promise<AdminReportItem> =>
  adminRequest<AdminReportItem>(`/admin/moderation/reports/${id}/handle`, {
    method: 'POST',
    body: { action, note },
  })
