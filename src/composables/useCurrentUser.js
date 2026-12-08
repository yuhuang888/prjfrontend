import { computed, ref } from 'vue'

// 目前登入的會員 Id（暫時版）
// 後端還沒有 JWT，論壇需要會員的 API 由前端帶 userId，這裡先存在 localStorage。
//   登入成功後呼叫 setCurrentUserId(member.id)，登出時呼叫 setCurrentUserId(null)
//   開發測試：在瀏覽器 Console 執行 localStorage.setItem('userId', '1') 後重新整理
// 之後做 JWT 時，改成從 token 取得會員資料，論壇 API 也不用再帶 userId。
const STORAGE_KEY = 'userId'

function load() {
  const id = Number(localStorage.getItem(STORAGE_KEY))
  return Number.isInteger(id) && id > 0 ? id : null
}

const userId = ref(load())

export function setCurrentUserId(id) {
  userId.value = id ?? null
  if (id) localStorage.setItem(STORAGE_KEY, String(id))
  else localStorage.removeItem(STORAGE_KEY)
}

export function useCurrentUser() {
  return {
    userId,
    isLoggedIn: computed(() => userId.value !== null),
  }
}
