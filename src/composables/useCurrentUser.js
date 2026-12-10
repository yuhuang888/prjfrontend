import { computed } from 'vue'
import { currentMember } from './useAuth'

// 論壇使用的目前會員 Id
// 取自登入時取得的 JWT（sessionStorage 的 accessToken）中的 Uid，未登入時為 null。
// 用於畫面判斷文章與留言是否為本人所有；實際權限由後端驗證 JWT 後判斷。

const TOKEN_KEY = 'accessToken'

/** 目前登入的 JWT，未登入時為 null */
export function getAccessToken() {
  return sessionStorage.getItem(TOKEN_KEY)
}

// 讀取 JWT 內容（payload）中的 Uid；格式不正確時回傳 null
function readUserId(token) {
  try {
    const base64 = token.split('.')[1].replace(/-/g, '+').replace(/_/g, '/')
    const json = decodeURIComponent(
      [...atob(base64)].map((c) => '%' + c.charCodeAt(0).toString(16).padStart(2, '0')).join(''),
    )
    const id = Number(JSON.parse(json).Uid)
    return Number.isInteger(id) && id > 0 ? id : null
  } catch {
    return null
  }
}

// 登入、登出時 currentMember 會更新，此時重新讀取 JWT
const userId = computed(() => {
  if (!currentMember.value) return null
  const token = getAccessToken()
  return token ? readUserId(token) : null
})

export function useCurrentUser() {
  return {
    userId,
    isLoggedIn: computed(() => userId.value !== null),
  }
}
