// 模块：基础 · HTTP（Web）
// 职责：唯一网络出口的底层封装：拼基址、解 {code,message,data}、错误码归一、限流不重试

export const API_BASE: string = import.meta.env.VITE_API_BASE ?? '/api'

/** 业务错误：code 为后端错误码（40101 / 42901 / 40301 …）；status 为 HTTP 状态 */
export class ApiError extends Error {
  readonly code: number
  readonly status: number

  constructor(code: number, message: string, status = 200) {
    super(message)
    this.name = 'ApiError'
    this.code = code
    this.status = status
  }

  get isAuth(): boolean {
    return this.code === 40101
  }
  get isRateLimit(): boolean {
    return this.code === 42901
  }
  get isForbidden(): boolean {
    return this.code === 40301
  }
  get isNotFound(): boolean {
    return this.code === 40401
  }
  /** 断网 / 后端没起 */
  get isOffline(): boolean {
    return this.code === -1
  }
}

interface Envelope<T> {
  code: number
  message: string
  data: T
}

export interface HttpOptions {
  method?: 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE'
  body?: unknown
  token?: string | null
  signal?: AbortSignal
}

const NETWORK_FAIL = '海面信号不太好，等会儿再试'

export async function http<T>(path: string, options: HttpOptions = {}): Promise<T> {
  const { method = 'GET', body, token, signal } = options
  const headers: Record<string, string> = { Accept: 'application/json' }
  if (body !== undefined) headers['Content-Type'] = 'application/json; charset=utf-8'
  if (token) headers.Authorization = `Bearer ${token}`

  let response: Response
  try {
    response = await fetch(API_BASE + path, {
      method,
      headers,
      body: body === undefined ? undefined : JSON.stringify(body),
      signal,
    })
  } catch (err) {
    if ((err as DOMException)?.name === 'AbortError') throw err
    throw new ApiError(-1, NETWORK_FAIL, 0)
  }

  const text = await response.text()
  let envelope: Envelope<T> | null = null
  if (text) {
    try {
      envelope = JSON.parse(text) as Envelope<T>
    } catch {
      throw new ApiError(50000, NETWORK_FAIL, response.status)
    }
  }

  if (!envelope) {
    throw new ApiError(response.ok ? 0 : 50000, NETWORK_FAIL, response.status)
  }
  if (envelope.code !== 0) {
    throw new ApiError(envelope.code, envelope.message || NETWORK_FAIL, response.status)
  }
  return envelope.data
}

/** 32 位幂等串：同一操作重复点击不会重复写 */
export function clientUuid(): string {
  if (typeof crypto !== 'undefined' && 'randomUUID' in crypto) {
    return crypto.randomUUID().replace(/-/g, '').slice(0, 32)
  }
  let out = ''
  const chars = 'abcdef0123456789'
  for (let i = 0; i < 32; i += 1) out += chars[(Math.random() * chars.length) | 0]
  return out
}


/** multipart 上传：FormData 不走 JSON 头，其余错误处理与 http 一致 */
export async function httpForm<T>(path: string, form: FormData, token?: string | null): Promise<T> {
  const headers: Record<string, string> = { Accept: 'application/json' }
  if (token) headers.Authorization = `Bearer ${token}`
  let response: Response
  try {
    response = await fetch(API_BASE + path, { method: 'POST', headers, body: form })
  } catch {
    throw new ApiError(-1, NETWORK_FAIL, 0)
  }
  const text = await response.text()
  let envelope: Envelope<T> | null = null
  if (text) {
    try {
      envelope = JSON.parse(text) as Envelope<T>
    } catch {
      throw new ApiError(50000, NETWORK_FAIL, response.status)
    }
  }
  if (!envelope) throw new ApiError(response.ok ? 0 : 50000, NETWORK_FAIL, response.status)
  if (envelope.code !== 0) throw new ApiError(envelope.code, envelope.message || NETWORK_FAIL, response.status)
  return envelope.data
}

/** 需要身份才能看的文件（如相册照片）：拿 Blob 后由调用方转 object URL */
export async function httpBlob(path: string, token?: string | null): Promise<Blob> {
  const headers: Record<string, string> = {}
  if (token) headers.Authorization = `Bearer ${token}`
  let response: Response
  try {
    response = await fetch(API_BASE + path, { headers })
  } catch {
    throw new ApiError(-1, NETWORK_FAIL, 0)
  }
  const type = response.headers.get('content-type') ?? ''
  if (!response.ok || type.includes('application/json')) {
    let message = NETWORK_FAIL
    let code = 50000
    const text = await response.text()
    try {
      const envelope = JSON.parse(text) as Envelope<unknown>
      if (envelope?.message) message = envelope.message
      if (typeof envelope?.code === 'number') code = envelope.code
    } catch {
      /* 非 JSON 错误体，用默认文案 */
    }
    throw new ApiError(code, message, response.status)
  }
  return response.blob()
}
