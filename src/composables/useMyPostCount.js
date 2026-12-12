import { ref, watch } from 'vue'
import { getUserPosts } from '@/api/posts'
import { useCurrentUser } from './useCurrentUser'

// 會員中心選單「我的文章」的篇數
// 由 GET /api/users/{userId}/posts 的 totalCount 取得；未登入或載入失敗時為 undefined（不顯示）。
// 「我的文章」頁面載入或刪除文章後，以 setMyPostCount 同步更新。

const count = ref()

export function setMyPostCount(value) {
  count.value = value
}

export function useMyPostCount() {
  const { userId } = useCurrentUser()

  async function load() {
    if (!userId.value) {
      count.value = undefined
      return
    }
    try {
      const result = await getUserPosts(userId.value, { page: 1, pageSize: 1 })
      count.value = result.totalCount
    } catch {
      count.value = undefined
    }
  }

  watch(userId, load, { immediate: true })

  return { count, reload: load }
}
