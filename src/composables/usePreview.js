import { computed } from 'vue'
import { currentMember } from './useAuth'
import { useRoute } from 'vue-router'

/**
 * 版面預覽用（使用模擬會員狀態）：
 * 從網址參數決定要顯示哪一種狀態，接上互動後刪除這個檔案。
 *   ?modal=login       顯示彈窗：login／register／forgot-password／complete／booking／booking-pick／offer／deposit
 *   ?state=xxx         頁面狀態：empty／filter／edit／reply／delete／owner／deletepost／error／leave／menu／mobilemenu…
 */
export function usePreview() {
  const route = useRoute()
  const isLoggedIn = computed(() => Boolean(currentMember.value))
  const modal = computed(() => route.query.modal ?? null)
  const state = computed(() => route.query.state ?? null)
  return { isLoggedIn, modal, state }
}
