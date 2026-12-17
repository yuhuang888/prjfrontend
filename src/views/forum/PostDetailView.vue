<script setup>
import { computed, nextTick, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { Pencil, Trash2, Lock, ChevronRight, AlertCircle, CarFront } from 'lucide-vue-next'
import PageBreadcrumb from '@/components/common/PageBreadcrumb.vue'
import ConfirmDialog from '@/components/common/ConfirmDialog.vue'
import CategoryPill from '@/components/forum/CategoryPill.vue'
import CommentItem from '@/components/forum/CommentItem.vue'
import CommentForm from '@/components/forum/CommentForm.vue'
import { createComment, deleteComment, deletePost, getPost, getPosts, updateComment } from '@/api/posts'
import { CAR_STATUS, CATEGORY_LABEL } from '@/constants'
import { formatDateTime, formatPrice } from '@/utils/format'
import { useCurrentUser } from '@/composables/useCurrentUser'

const props = defineProps({ id: { type: String, required: true } })
const route = useRoute()
const router = useRouter()
const { userId: currentUserId, isLoggedIn } = useCurrentUser()

// ---- 載入文章 ----
const post = ref(null)
const loading = ref(true)
const notFound = ref(false)
const loadError = ref('')
const sameCar = ref([]) // 同一台車的其他討論

async function load({ silent = false } = {}) {
  const postId = Number(props.id)
  if (!silent) loading.value = true
  notFound.value = false
  loadError.value = ''
  try {
    if (!Number.isInteger(postId) || postId <= 0) throw Object.assign(new Error(), { status: 404 })
    post.value = await getPost(postId)
  } catch (e) {
    post.value = null
    if (e.status === 404) notFound.value = true
    else loadError.value = e.message
  } finally {
    loading.value = false
  }
}

async function loadSameCar(carId) {
  sameCar.value = []
  if (!carId) return
  try {
    const result = await getPosts({ carId, pageSize: 4 })
    sameCar.value = result.items.filter((p) => p.id !== post.value?.id).slice(0, 3)
  } catch {
    sameCar.value = [] // 側欄載入失敗不影響文章
  }
}

const isAuthor = computed(() => !!post.value && post.value.authorId === currentUserId.value)
const commentCount = computed(() => post.value?.comments.reduce((n, c) => n + 1 + (c.replies?.length ?? 0), 0) ?? 0)
// 車輛狀態為中文（上架中／付款中／已保留／已售出），依標籤對應 CAR_STATUS 的顯示樣式
const carStatus = computed(() => Object.values(CAR_STATUS).find((s) => s.label === post.value?.carStatus))
const avatarBg = (id) => ['bg-slate-700', 'bg-rose-800', 'bg-emerald-800', 'bg-indigo-800', 'bg-amber-800'][id % 5]
const onlyOp = ref(false) // 只看發文者

function openLogin() {
  router.push({ path: route.path, query: { ...route.query, modal: 'login' } })
}

// ---- 留言：新增、回覆、編輯 ----
const newCommentForm = ref(null)
const posting = ref(false)
const postingError = ref('')
const replyingId = ref(null)
const editingId = ref(null)
const formBusy = ref(false)
const formError = ref('')

function cancelForm() {
  replyingId.value = null
  editingId.value = null
  formError.value = ''
}
function startReply(comment) {
  cancelForm()
  replyingId.value = comment.id
}
function startEdit(comment) {
  cancelForm()
  editingId.value = comment.id
}

// 送出後重新載入文章，畫面上的留言和後端一致；捲到新留言
async function reloadAndScrollTo(commentId) {
  await load({ silent: true })
  await nextTick()
  document.getElementById(`comment-${commentId}`)?.scrollIntoView({ behavior: 'smooth', block: 'center' })
}

async function submitNewComment(content) {
  posting.value = true
  postingError.value = ''
  try {
    const commentId = await createComment(post.value.id, { content })
    newCommentForm.value?.reset()
    await reloadAndScrollTo(commentId)
  } catch (e) {
    postingError.value = e.message
  } finally {
    posting.value = false
  }
}

async function submitReply(target, content) {
  formBusy.value = true
  formError.value = ''
  try {
    // 只有兩層：回覆「回覆」時，後端會把它掛到第一層留言底下，所以開頭加上 @名字 標示在回覆誰
    const text = target.parentId != null ? `@${target.authorName} ${content}` : content
    const commentId = await createComment(post.value.id, { content: text, parentId: target.id })
    cancelForm()
    await reloadAndScrollTo(commentId)
  } catch (e) {
    formError.value = e.message
  } finally {
    formBusy.value = false
  }
}

async function submitEdit(target, content) {
  formBusy.value = true
  formError.value = ''
  try {
    await updateComment(post.value.id, target.id, { content })
    cancelForm()
    await load({ silent: true })
  } catch (e) {
    formError.value = e.message
  } finally {
    formBusy.value = false
  }
}

// ---- 刪除留言、刪除文章 ----
const deletingComment = ref(null) // 準備刪除的留言
const confirmDeletePost = ref(false)
const deleting = ref(false)
const deleteError = ref('')

function askDeleteComment(comment) {
  deleteError.value = ''
  deletingComment.value = comment
}

async function doDeleteComment() {
  deleting.value = true
  deleteError.value = ''
  try {
    await deleteComment(post.value.id, deletingComment.value.id)
    deletingComment.value = null
    cancelForm()
    await load({ silent: true })
  } catch (e) {
    deleteError.value = e.message
  } finally {
    deleting.value = false
  }
}

async function doDeletePost() {
  deleting.value = true
  deleteError.value = ''
  try {
    await deletePost(post.value.id)
    confirmDeletePost.value = false
    router.replace('/forum')
  } catch (e) {
    deleteError.value = e.message
  } finally {
    deleting.value = false
  }
}

// 換文章（例如點側欄的其他討論）時重新載入；放在最後，上面的變數都宣告完才執行
watch(() => props.id, async () => {
  cancelForm()
  onlyOp.value = false
  await load()
  loadSameCar(post.value?.carId)
}, { immediate: true })
</script>

<template>
  <main class="pt-20 min-h-screen">
    <div v-if="loading" class="py-32 text-center text-sm text-gray-400"><span class="mx-auto block h-5 w-5 rounded-full border-2 border-current border-t-transparent motion-safe:animate-spin" aria-hidden="true"></span><span class="sr-only">載入中…</span></div>

    <template v-else-if="loadError">
      <PageBreadcrumb :items="[{ label: '首頁', to: '/' }, { label: '車主論壇', to: '/forum' }]" :back="{ label: '返回車主論壇', to: '/forum' }" />
      <div class="max-w-xl mx-auto px-4 py-24 text-center">
        <AlertCircle class="w-12 h-12 mx-auto text-brand-accent" />
        <h1 class="text-2xl font-bold mt-4">文章載入失敗</h1>
        <p class="text-gray-500 mt-2">{{ loadError }}</p>
        <button type="button" class="mt-8 px-6 py-3 rounded-full bg-brand-black hover:bg-brand-accent text-white text-sm font-semibold" @click="load()">重新載入</button>
      </div>
    </template>

    <template v-else-if="notFound || !post">
      <PageBreadcrumb :items="[{ label: '首頁', to: '/' }, { label: '車主論壇', to: '/forum' }, { label: '找不到文章' }]" :back="{ label: '返回車主論壇', to: '/forum' }" />
      <div class="max-w-xl mx-auto px-4 py-24 text-center">
        <p class="text-7xl font-bold text-gray-200 tracking-tight">404</p>
        <h1 class="text-2xl font-bold mt-4">找不到這篇文章</h1>
        <p class="text-gray-500 mt-2">文章可能已經被作者刪除，或網址有誤。</p>
        <div class="flex justify-center gap-3 mt-8">
          <RouterLink to="/forum" class="px-6 py-3 rounded-full bg-brand-black hover:bg-brand-accent text-white text-sm font-semibold">回到車主論壇</RouterLink>
          <RouterLink to="/forum/new" class="px-6 py-3 rounded-full bg-white border border-gray-300 hover:bg-brand-gray text-sm font-semibold">發表文章</RouterLink>
        </div>
      </div>
    </template>

    <template v-else>
      <PageBreadcrumb :items="[{ label: '首頁', to: '/' }, { label: '車主論壇', to: '/forum' }, { label: post.title }]" :back="{ label: '返回車主論壇', to: '/forum' }" />
      <div class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 lg:py-10 grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        <div :class="post.carId ? 'lg:col-span-8' : 'lg:col-span-12 w-full max-w-4xl mx-auto'" class="space-y-8 min-w-0">
          <article class="bg-white rounded-2xl p-6 sm:p-10 shadow-sm border border-gray-100">
            <CategoryPill :category="post.category" class="mb-4" />
            <h1 class="text-2xl sm:text-3xl font-bold leading-snug break-words">{{ post.title }}</h1>
            <div class="flex flex-wrap items-center gap-3 mt-5 pb-6 border-b border-gray-100">
              <span :class="avatarBg(post.authorId)" class="w-10 h-10 rounded-full text-white flex items-center justify-center text-sm font-bold">{{ post.authorName.slice(0, 1) }}</span>
              <div>
                <p class="text-sm font-bold">{{ post.authorName }}</p>
                <p class="text-xs text-gray-400">發表於 {{ formatDateTime(post.createdAt) }}</p>
              </div>
              <div v-if="isAuthor" class="ml-auto flex items-center gap-2">
                <RouterLink :to="`/forum/${post.id}/edit`" class="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-gray-200 hover:border-brand-black text-xs font-semibold"><Pencil class="w-3.5 h-3.5" />編輯文章</RouterLink>
                <button type="button" class="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-gray-200 hover:border-brand-accent hover:text-brand-accent text-xs font-semibold text-gray-600" @click="deleteError = ''; confirmDeletePost = true"><Trash2 class="w-3.5 h-3.5" />刪除文章</button>
              </div>
            </div>
            <!-- 內文是後端 HtmlSanitizer 過濾過的 HTML，才可以用 v-html -->
            <div class="post-body mt-6" v-html="post.content"></div>
          </article>

          <section class="bg-white rounded-2xl p-6 sm:p-8 shadow-sm border border-gray-100">
            <div class="flex flex-wrap items-center justify-between gap-3 pb-5 mb-5 border-b border-gray-100">
              <div class="flex items-center gap-2.5">
                <span class="w-1.5 h-6 rounded-full bg-brand-accent"></span>
                <h2 class="text-xl font-bold">留言</h2>
                <span class="px-2.5 py-0.5 rounded-full bg-brand-gray text-xs font-bold">{{ commentCount }}</span>
              </div>
              <div class="flex items-center bg-brand-gray p-1 rounded-full text-xs font-semibold" role="group" aria-label="留言篩選">
                <button type="button" :aria-pressed="!onlyOp" :class="!onlyOp ? 'bg-white shadow-sm' : 'text-gray-500'" class="px-3.5 py-1.5 rounded-full" @click="onlyOp = false">全部</button>
                <button type="button" :aria-pressed="onlyOp" :class="onlyOp ? 'bg-white shadow-sm' : 'text-gray-500'" class="px-3.5 py-1.5 rounded-full" @click="onlyOp = true">只看發文者</button>
              </div>
            </div>
            <CommentForm v-if="isLoggedIn" ref="newCommentForm" :busy="posting" :error="postingError" @submit="submitNewComment" />
            <div v-else class="flex flex-wrap items-center justify-between gap-3 p-4 rounded-xl bg-brand-gray border border-dashed border-gray-300 text-sm text-gray-600">
              <span class="flex items-center gap-2"><Lock class="w-4 h-4 text-gray-400" />登入後就能留言和回覆。</span>
              <button type="button" class="px-5 py-2 rounded-xl bg-brand-accent hover:bg-red-700 text-white text-xs font-semibold" @click="openLogin">立即登入</button>
            </div>
            <div v-if="post.comments.length" class="mt-4 divide-y divide-gray-100">
              <CommentItem v-for="cm in post.comments" :key="cm.id" :comment="cm" :post-author-id="post.authorId" :current-user-id="currentUserId"
                :editing-id="editingId" :replying-id="replyingId" :dim-non-author="onlyOp" :busy="formBusy" :form-error="formError"
                @reply="startReply" @edit="startEdit" @delete="askDeleteComment" @cancel="cancelForm"
                @submit-reply="submitReply" @submit-edit="submitEdit" />
            </div>
            <p v-else class="text-center py-10 text-sm text-gray-400">還沒有人留言，搶先分享你的看法。</p>
          </section>
        </div>

        <aside v-if="post.carId" class="lg:col-span-4 space-y-6 lg:sticky lg:top-24">
          <div class="bg-white rounded-2xl overflow-hidden shadow-sm border border-gray-100">
            <div class="relative aspect-[16/10] bg-gray-100">
              <img v-if="post.carImageUrl" :src="post.carImageUrl" alt="" class="w-full h-full object-cover" />
              <div v-else class="w-full h-full flex items-center justify-center text-gray-300"><CarFront class="w-12 h-12" /></div>
              <span class="absolute top-3 left-3 bg-black/80 text-white text-[11px] font-semibold px-3 py-1 rounded-full">這篇文章關聯的車輛</span>
              <span v-if="carStatus && post.carStatus !== '上架中'" :class="carStatus.cls" class="absolute top-3 right-3 text-[11px] font-semibold px-2.5 py-1 rounded-full border">{{ carStatus.label }}</span>
            </div>
            <div class="p-5">
              <p class="text-base font-bold leading-snug">{{ post.carName }}</p>
              <div class="flex items-end justify-between gap-2 mt-4">
                <div><p class="text-[11px] text-gray-400">售價</p><p class="text-xl font-bold">{{ post.carPrice != null ? formatPrice(post.carPrice) : '—' }}</p></div>
                <!-- 車輛詳情頁只提供上架中的車輛，其他狀態不連結 -->
                <RouterLink v-if="post.carStatus === '上架中'" :to="`/cars/${post.carId}`" class="bg-brand-black hover:bg-brand-accent text-white text-xs font-semibold px-4 py-2.5 rounded-full inline-flex items-center gap-1.5">查看車輛<ChevronRight class="w-4 h-4" /></RouterLink>
                <span v-else class="bg-gray-100 text-gray-400 text-xs font-semibold px-4 py-2.5 rounded-full cursor-not-allowed">車輛已下架</span>
              </div>
            </div>
          </div>
          <div v-if="sameCar.length" class="bg-white rounded-2xl p-5 shadow-sm border border-gray-100">
            <p class="text-xs font-bold tracking-wider text-gray-500 mb-2">同一台車的其他討論</p>
            <div class="divide-y divide-gray-100">
              <RouterLink v-for="x in sameCar" :key="x.id" :to="`/forum/${x.id}`" class="block py-3 group">
                <p class="text-sm font-semibold group-hover:text-brand-accent leading-snug line-clamp-2">{{ x.title }}</p>
                <p class="text-[11px] text-gray-400 mt-1">{{ CATEGORY_LABEL[x.category] }} · {{ x.commentCount }} 則留言</p>
              </RouterLink>
            </div>
          </div>
        </aside>
      </div>

      <ConfirmDialog :open="!!deletingComment" title="刪除這則留言？" confirm-text="刪除留言" :busy="deleting" @cancel="deletingComment = null" @confirm="doDeleteComment">
        <template v-if="deletingComment?.replies?.length">這則留言的 <b class="text-brand-black">{{ deletingComment.replies.length }}</b> 則回覆也會一起刪除，</template>刪除後無法復原。
        <span v-if="deleteError" class="block mt-3 text-brand-accent" role="alert">{{ deleteError }}</span>
      </ConfirmDialog>
      <ConfirmDialog :open="confirmDeletePost" title="刪除這篇文章？" confirm-text="刪除文章" :busy="deleting" @cancel="confirmDeletePost = false" @confirm="doDeletePost">
        文章和底下的 <b class="text-brand-black">{{ commentCount }}</b> 則留言會一起刪除，刪除後無法復原。
        <span v-if="deleteError" class="block mt-3 text-brand-accent" role="alert">{{ deleteError }}</span>
      </ConfirmDialog>
    </template>
  </main>
</template>
