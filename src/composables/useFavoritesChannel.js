import { onScopeDispose } from 'vue'
import { currentMember } from '@/composables/useAuth'

export function useFavoritesChannel(onFavoritesChanged) {
  const channel = new BroadcastChannel('haoche.favorites')
  let closed = false

  channel.onmessage = (event) => {
    const member = currentMember.value
    if (member && event.data?.email === member.email) {
      onFavoritesChanged()
    }
  }

  function notifyFavoritesChanged() {
    const member = currentMember.value
    if (closed || !member) return

    channel.postMessage({ email: member.email })
  }

  onScopeDispose(() => {
    closed = true
    channel.close()
  })

  return { notifyFavoritesChanged }
}