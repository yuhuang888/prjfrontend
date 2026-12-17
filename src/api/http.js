// 呼叫後端 API 的共用函式
// 開發時網址開頭是 /api，由 vite.config.js 的 proxy 轉給後端
// 後端錯誤統一回傳 Problem Details：{ title, status, detail, errors? }
import { currentMember, expireLogin, getAccessToken } from '@/composables/useAuth'

export class ApiError extends Error {
  constructor(status, message) {
    super(message)
    this.status = status
  }
}

// 從 Problem Details 取出給使用者看的訊息
function errorMessage(status, body) {
  if (body && typeof body === 'object') {
    if (body.detail) return body.detail
    if (body.message) return body.message
    // [ApiController] 的模型驗證錯誤：{ errors: { Title: ['…'] } }，取第一則
    const first = body.errors && Object.values(body.errors).flat()[0]
    if (first) return first
    if (body.title) return body.title
  }
  if (typeof body === 'string' && body) return body
  if (status === 403) return '你沒有權限進行這個動作'
  if (status === 404) return '找不到資料'
  return `發生錯誤（HTTP ${status}）`
}

async function readBody(response) {
  const text = await response.text()
  if (!text) return null
  try {
    return JSON.parse(text)
  } catch {
    return text
  }
}

/**
 * @param {string} url
 * @param {{ method?: string, query?: Record<string, any>, json?: any, body?: BodyInit }} [options]
 */
export async function request(url, { method = 'GET', query, json, body } = {}) {
  if (query) {
    const params = new URLSearchParams()
    for (const [key, rawValue] of Object.entries(query)) {
      const values = Array.isArray(rawValue) ? rawValue : [rawValue]
      for (const value of values) {
        if (value !== undefined && value !== null && value !== '') params.append(key, value)
      }
    }
    const qs = params.toString()
    if (qs) url += `?${qs}`
  }

  const init = { method, headers: { Accept: 'application/json' } }
  const path = url.split('?')[0]

  // 需登入的 API：會員、收藏、預約、議價、訂單、賣車申請、論壇（/api/posts）
  const isMemberApi =
    (path.startsWith('/api/UsersJwt/') && !['/api/UsersJwt/login', '/api/UsersJwt/google'].includes(path)) ||
    path === '/api/UserFavorites' ||
    path.startsWith('/api/UserFavorites/') ||
    path.startsWith('/api/reservations') ||
    path.startsWith('/api/offers') ||
    path.startsWith('/api/orders') ||
    path.startsWith('/api/tradeinrequests') ||
    path.startsWith('/api/posts')

  const hadMember = !!currentMember.value
  const token = isMemberApi ? getAccessToken() : null
  if (isMemberApi && hadMember && !token && !(method === 'GET' && path.startsWith('/api/posts'))) {
    throw new ApiError(401, '登入已逾期，請重新登入。')
  }
  if (token) {
    init.headers.Authorization = `Bearer ${token}`
  }
  if (json !== undefined) {
    init.headers['Content-Type'] = 'application/json'
    init.body = JSON.stringify(json)
  } else if (body !== undefined) {
    init.body = body
  }

  let response
  try {
    response = await fetch(url, init)
  } catch {
    throw new ApiError(0, '無法連線到伺服器，請確認後端已啟動')
  }

  if (response.status === 401 && token) {
    expireLogin(token)
    throw new ApiError(401, '登入已逾期，請重新登入。')
  }
  const data = await readBody(response)
  if (!response.ok) throw new ApiError(response.status, errorMessage(response.status, data))
  return data
}