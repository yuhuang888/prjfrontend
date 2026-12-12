import { onScopeDispose, ref, watch } from 'vue'
import { getFavorites, addFavorite, removeFavorite } from '@/api/favorites'
import { currentMember } from '@/composables/useAuth'
import { useFavoritesChannel } from '@/composables/useFavoritesChannel'

export function useFavoriteList() {
    const list = ref([])
    const favoriteIds = ref(new Set())
    const loading = ref(false)
    const ready = ref(false)
    const errorMessage = ref('')
    const pendingIds = ref(new Set())
    const actionError = ref('')

    let requestVersion = 0
    let disposed = false

    async function loadFavorites() {
        const member = currentMember.value
        if (disposed || !member) return

        const version = ++requestVersion
        const isCurrent = () =>
            !disposed &&
            version === requestVersion &&
            currentMember.value === member

        loading.value = !ready.value
        errorMessage.value = ''

        try {
            const rows = await getFavorites()
            if (!isCurrent()) return

            list.value = rows
            favoriteIds.value = new Set(rows.map(item => item.car.id))
            ready.value = true
        } catch (error) {
            if (!isCurrent()) return

            errorMessage.value = error.status === 401
                ? '登入已失效，請重新登入後查看收藏。'
                : '收藏清單載入失敗，請再試一次。'
        } finally {
            if (isCurrent()) loading.value = false
        }
    }

    const { notifyFavoritesChanged } = useFavoritesChannel(loadFavorites)

    // 本頁的 POST 或 DELETE 成功後，通知其他分頁，也更新本頁。
    function refreshAfterChange() {
        if (disposed) return

        notifyFavoritesChanged()
        void loadFavorites()
    }

    async function setFavorite(carId, shouldFavorite) {
        const member = currentMember.value
        if (disposed || !member || pendingIds.value.has(carId)) return

        if (shouldFavorite && (!ready.value || favoriteIds.value.has(carId))) {
            return
        }

        pendingIds.value.add(carId)
        actionError.value = ''

        try {
            if (shouldFavorite) {
                await addFavorite(carId)
            } else {
                await removeFavorite(carId)
            }

            if (disposed || currentMember.value !== member) return

            if (shouldFavorite) {
                favoriteIds.value.add(carId)
            } else {
                favoriteIds.value.delete(carId)
                list.value = list.value.filter(item => item.car.id !== carId)
            }

            refreshAfterChange()
        } catch (error) {
            if (disposed || currentMember.value !== member) return

            if (error.status === 401) {
                actionError.value = '登入已失效，請重新登入。'
            } else {
                actionError.value = shouldFavorite
                    ? '加入收藏失敗，請再試一次。'
                    : '移除收藏失敗，請再試一次。'
            }
        } finally {
            if (currentMember.value === member) {
                pendingIds.value.delete(carId)
            }
        }
    }

    watch(currentMember, () => {
        requestVersion++
        list.value = []
        favoriteIds.value = new Set()
        pendingIds.value = new Set()
        actionError.value = ''
        ready.value = false
        loading.value = false
        errorMessage.value = ''

        void loadFavorites()
    }, { immediate: true })

    onScopeDispose(() => {
        disposed = true
        requestVersion++
    })

    function addToFavorites(carId) {
        return setFavorite(carId, true)
    }

    function removeFromFavorites(carId) {
        return setFavorite(carId, false)
    }

    return {
        list,
        favoriteIds,
        loading,
        ready,
        errorMessage,
        actionError,
        pendingIds,
        loadFavorites,
        addToFavorites,
        removeFromFavorites,
    }
}