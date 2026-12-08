import { ref } from 'vue'
import { useRouter } from 'vue-router'

const key = 'haoche.member'
function readMember() {
  try {
    const member = JSON.parse(sessionStorage.getItem(key))
    return typeof member?.name === 'string' && typeof member.email === 'string' ? member : null
  } catch {
    return null
  }
}

export const currentMember = ref(readMember())

export function signIn({ name, account }) {
  const member = { name, email: account }
  sessionStorage.setItem(key, JSON.stringify(member))
  currentMember.value = member
}

export function useLogout() {
  const router = useRouter()
  return function logout() {
    sessionStorage.removeItem(key)
    currentMember.value = null
    return router.replace('/')
  }
}
