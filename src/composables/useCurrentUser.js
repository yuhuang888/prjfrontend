import { computed, ref, watch } from 'vue'
import { currentMember } from './useAuth'
import { request } from '@/api/http'

// 論壇用的「目前會員 Id」，跟著登入狀態（useAuth 的 currentMember）走
// 後端論壇 API 需要 userId，但登入 API 只回傳 name、account（Email），沒有 Id
//   → 有 Id 就直接用；沒有時用 GET /api/Users 依 Email 找出 Id
// 之後登入 API 回傳 Id（或改用 JWT）時，就不需要查詢
const CACHE_KEY = 'haoche.memberId' // { email, id }，和登入狀態一樣存在 sessionStorage

const userId = ref(null)
const resolving = ref(false)

function readCache(email) {
  try {
    const cache = JSON.parse(sessionStorage.getItem(CACHE_KEY))
    return cache?.email === email && Number.isInteger(cache.id) ? cache.id : null
  } catch {
    return null
  }
}

async function findIdByEmail(email) {
  const users = await request('/api/Users')
  const user = users.find((u) => u.email?.toLowerCase() === email.toLowerCase())
  return user?.id ?? null
}

let requestId = 0
watch(currentMember, async (member) => {
  const id = ++requestId
  if (!member) {
    userId.value = null
    sessionStorage.removeItem(CACHE_KEY)
    return
  }
  const known = Number.isInteger(member.id) ? member.id : readCache(member.email)
  if (known) {
    userId.value = known
    return
  }
  resolving.value = true
  try {
    const found = await findIdByEmail(member.email)
    if (id !== requestId) return
    userId.value = found
    if (found) sessionStorage.setItem(CACHE_KEY, JSON.stringify({ email: member.email, id: found }))
  } catch {
    if (id === requestId) userId.value = null
  } finally {
    if (id === requestId) resolving.value = false
  }
}, { immediate: true })

export function useCurrentUser() {
  return {
    userId,
    isLoggedIn: computed(() => userId.value !== null),
    resolving, // 已登入、正在查會員 Id
  }
}
