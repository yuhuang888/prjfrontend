import { computed } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { currentMember } from '@/composables/useAuth'
import { useFavoriteList } from '@/composables/useFavoriteList'

export function useFavorites() {
  const route = useRoute()
  const router = useRouter()

  const {
    favoriteIds,
    pendingIds,
    ready: favoritesReady,
    errorMessage,
    actionError,
    addToFavorites,
    removeFromFavorites,
  } = useFavoriteList()

  const favoriteError = computed(() => actionError.value || errorMessage.value)

  function toggleFavorite(carId) {
    if (!currentMember.value) {
      return router.push({
        path: route.path,
        query: { ...route.query, modal: 'login' },
        hash: route.hash,
      })
    }

    if (!favoritesReady.value) return

    if (favoriteIds.value.has(carId)) {
      return removeFromFavorites(carId)
    }

    return addToFavorites(carId)
  }

  return {
    favoriteIds,
    pendingIds,
    favoritesReady,
    favoriteError,
    toggleFavorite,
  }
}