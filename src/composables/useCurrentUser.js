import { computed } from 'vue'
import { currentMember } from './useAuth'

// 論壇使用的目前會員 Id
// 發文、留言、編輯、刪除時帶給後端，並用來判斷文章與留言是否為本人所有；未登入時為 null。

// 【假資料】
// 登入 API 目前只回傳姓名與帳號，沒有會員 Id。
// 登入狀態下以固定的會員 Id 代表目前會員，需為資料庫 Users 資料表中存在的 Id。
const FAKE_USER_ID = 1
const userId = computed(() => (currentMember.value ? FAKE_USER_ID : null))

// 【正式版】
// 會員 Id 取自登入後保存的會員資料（currentMember.id），需登入 API 回傳會員 Id。
// const userId = computed(() => currentMember.value?.id ?? null)

export function useCurrentUser() {
  return {
    userId,
    isLoggedIn: computed(() => userId.value !== null),
  }
}
