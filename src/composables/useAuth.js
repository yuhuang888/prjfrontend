import { ref } from 'vue'
import { useRouter } from 'vue-router'

const authKey = 'haoche.auth'
const hour = 60 * 60 * 1000
export const loginExpired = ref(false)

// 前端只用 JWT 時間判斷何時要求重登，簽章仍由後端驗證。
function isExpired(auth) {
  try {
    const payload = auth.accessToken.split('.')[1].replace(/-/g, '+').replace(/_/g, '/')
    const { exp, iat } = JSON.parse(atob(payload))
    if (!Number.isFinite(exp)) return true
    // 舊版沒有 signedInAt，目前後端的 JWT 效期為 8 小時。
    const start = auth.signedInAt ?? (Number.isFinite(iat) ? iat * 1000 : exp * 1000 - 8 * hour)
    return !Number.isFinite(start) || Date.now() >= Math.min(start + 4 * hour, exp * 1000)
  } catch {
    return true
  }
}

function readAuth() {
  try {
    const auth = JSON.parse(localStorage.getItem(authKey))

    if (
      typeof auth?.member?.name !== 'string' ||
      typeof auth.member.email !== 'string' ||
      typeof auth.accessToken !== 'string' ||
      !auth.accessToken
    ) {
      return null
    }

    return auth
  } catch {
    return null
  }
}

export const currentMember = ref(readAuth()?.member ?? null)

export function expireLogin(token) {
  // 避免舊請求的 401 清掉剛重新登入的帳號。
  if (!token || readAuth()?.accessToken !== token) return
  localStorage.removeItem(authKey)
  currentMember.value = null
  loginExpired.value = true
}

export function getAccessToken() {
  const auth = readAuth()
  if (!auth) return null
  if (isExpired(auth)) {
    expireLogin(auth.accessToken)
    return null
  }
  return auth.accessToken
}

export function signIn({ name, account, accessToken }) {
  const member = { name, email: account }

  localStorage.setItem(authKey, JSON.stringify({ member, accessToken, signedInAt: Date.now() }))
  loginExpired.value = false
  currentMember.value = member
}

export function updateMemberName(name) {
  const auth = readAuth()
  if (!auth || auth.member.email !== currentMember.value?.email) return
  auth.member.name = name
  localStorage.setItem(authKey, JSON.stringify(auth))
  currentMember.value = auth.member
}

export function useLogout() {
  const router = useRouter()

  return function logout() {
    localStorage.removeItem(authKey)
    currentMember.value = null
    loginExpired.value = false
    return router.replace('/')
  }
}

function syncAuth(event) {
  if (event.storageArea !== localStorage) return
  if (event.key !== authKey && event.key !== null) return

  // 另一個分頁登入、登出或切換帳號時，重新初始化目前頁面。
  // 若正在會員中心，重新載入也會重新執行既有的路由權限檢查。
  window.location.reload()
}

window.addEventListener('storage', syncAuth)

if (import.meta.hot) {
  import.meta.hot.dispose(() => {
    window.removeEventListener('storage', syncAuth)
  })
}