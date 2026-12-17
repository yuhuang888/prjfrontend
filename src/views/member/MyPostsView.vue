<script setup>
import { computed, ref, watch } from 'vue'
import { PenSquare, Pencil, Trash2, CarFront, NotebookPen, AlertCircle } from 'lucide-vue-next'
import SectionCard from '@/components/common/SectionCard.vue'
import EmptyState from '@/components/common/EmptyState.vue'
import ConfirmDialog from '@/components/common/ConfirmDialog.vue'
import AppPagination from '@/components/common/AppPagination.vue'
import CategoryPill from '@/components/forum/CategoryPill.vue'
import { deletePost, getUserPosts } from '@/api/posts'
import { formatDateTime } from '@/utils/format'
import { useCurrentUser } from '@/composables/useCurrentUser'
import { setMyPostCount } from '@/composables/useMyPostCount'

// GET /api/users/{userId}/posts，userId 為登入 JWT 中的會員 Id
const PAGE_SIZE = 20
const { userId } = useCurrentUser()

const posts = ref([])
const totalCount = ref(0)
const page = ref(1)
const loading = ref(true)
const error = ref('')

async function load() {
  if (!userId.value) {
    posts.value = []
    totalCount.value = 0
    loading.value = false
    return
  }
  loading.value = true
  error.value = ''
  try {
    const result = await getUserPosts(userId.value, { page: page.value, pageSize: PAGE_SIZE })
    posts.value = result.items
    totalCount.value = result.totalCount
    setMyPostCount(result.totalCount) // 同步會員中心選單的篇數
    // 刪掉最後一頁唯一的一篇時，回到上一頁
    if (!result.items.length && page.value > 1) {
      page.value -= 1
    }
  } catch (e) {
    error.value = e.message
  } finally {
    loading.value = false
  }
}
watch([userId, page], load, { immediate: true })
const totalPages = computed(() => Math.max(1, Math.ceil(totalCount.value / PAGE_SIZE)))

// ---- 刪除 ----
const deleting = ref(null)
const busy = ref(false)
const deleteError = ref('')
function askDelete(post) {
  deleteError.value = ''
  deleting.value = post
}
async function doDelete() {
  busy.value = true
  deleteError.value = ''
  try {
    await deletePost(deleting.value.id)
    deleting.value = null
    await load()
  } catch (e) {
    deleteError.value = e.message
  } finally {
    busy.value = false
  }
}
</script>

<template>
  <SectionCard title="我的文章" description="你在車主論壇發表的文章，可以在這裡查看、編輯或刪除。">
    <template #action>
      <RouterLink to="/forum/new" class="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-brand-accent hover:bg-red-700 text-white text-sm font-semibold self-start"><PenSquare class="w-4 h-4" />發表文章</RouterLink>
    </template>
    <div v-if="loading && !posts.length" class="py-16 text-center text-sm text-gray-400"><span class="mx-auto block h-5 w-5 rounded-full border-2 border-current border-t-transparent motion-safe:animate-spin" aria-hidden="true"></span><span class="sr-only">載入中…</span></div>
    <div v-else-if="error" class="flex flex-wrap items-center gap-3 p-4 rounded-xl bg-red-50 border border-red-100 text-sm text-red-800" role="alert">
      <AlertCircle class="w-5 h-5 shrink-0 text-brand-accent" />文章載入失敗：{{ error }}
      <button type="button" class="ml-auto px-4 py-1.5 rounded-lg bg-white border border-red-200 text-xs font-semibold hover:bg-red-100" @click="load">重新載入</button>
    </div>
    <template v-else-if="posts.length">
      <div :class="loading ? 'opacity-50' : ''" class="divide-y divide-gray-100 transition-opacity">
        <div v-for="p in posts" :key="p.id" class="py-5 first:pt-0 last:pb-0 grid grid-cols-1 md:grid-cols-12 gap-3 md:gap-4 items-center">
          <RouterLink :to="`/forum/${p.id}`" class="md:col-span-7 group min-w-0">
            <span class="flex flex-wrap items-center gap-2 mb-1.5"><CategoryPill :category="p.category" /><span v-if="p.carName" class="text-xs text-gray-500 inline-flex items-center gap-1"><CarFront class="w-3.5 h-3.5" />{{ p.carName }}</span></span>
            <span class="block font-bold group-hover:text-brand-accent transition-colors leading-snug">{{ p.title }}</span>
            <span class="block text-xs text-gray-400 mt-1">發表於 {{ formatDateTime(p.createdAt) }}</span>
          </RouterLink>
          <div class="md:col-span-2 flex md:flex-col md:items-center items-baseline gap-1.5">
            <span :class="p.commentCount ? 'text-brand-black' : 'text-gray-300'" class="text-xl font-light">{{ p.commentCount }}</span><span class="text-xs text-gray-400">則留言</span>
          </div>
          <div class="md:col-span-3 flex md:justify-end gap-2">
            <RouterLink :to="`/forum/${p.id}/edit`" class="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-gray-200 hover:border-brand-black text-xs font-semibold"><Pencil class="w-3.5 h-3.5" />編輯</RouterLink>
            <button type="button" class="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-gray-200 hover:border-brand-accent hover:text-brand-accent text-xs font-semibold text-gray-600" @click="askDelete(p)"><Trash2 class="w-3.5 h-3.5" />刪除</button>
          </div>
        </div>
      </div>
      <AppPagination :page="page" :total-pages="totalPages" @update:page="page = $event" />
    </template>
    <EmptyState v-else :icon="NotebookPen" title="還沒有發表過文章" description="分享你的用車心得或提出問題，車主們會一起幫你解答。">
      <RouterLink to="/forum/new" class="inline-flex items-center gap-2 px-6 py-3 rounded-full bg-brand-black hover:bg-brand-accent text-white text-sm font-semibold"><PenSquare class="w-4 h-4" />發表文章</RouterLink>
    </EmptyState>

    <ConfirmDialog :open="!!deleting" title="刪除這篇文章？" confirm-text="刪除文章" :busy="busy" @cancel="deleting = null" @confirm="doDelete">
      「{{ deleting?.title }}」和底下的 <b class="text-brand-black">{{ deleting?.commentCount }}</b> 則留言會一起刪除，刪除後無法復原。
      <span v-if="deleteError" class="block mt-3 text-brand-accent" role="alert">{{ deleteError }}</span>
    </ConfirmDialog>
  </SectionCard>
</template>
