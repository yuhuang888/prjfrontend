import { ref } from 'vue'
import { useRouter } from 'vue-router'

const authKey = 'haoche.auth'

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

export function getAccessToken() {
  return readAuth()?.accessToken ?? null
}

export function signIn({ name, account, accessToken }) {
  const member = { name, email: account }

  localStorage.setItem(authKey, JSON.stringify({ member, accessToken }))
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