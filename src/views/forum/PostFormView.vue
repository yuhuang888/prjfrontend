<script setup>
import { computed, ref, watch } from 'vue'
import { onBeforeRouteLeave, useRoute, useRouter } from 'vue-router'
import { ChevronDown, CircleHelp, NotebookPen, MessagesSquare, Wrench, AlertCircle, Lock } from 'lucide-vue-next'
import PageBreadcrumb from '@/components/common/PageBreadcrumb.vue'
import ConfirmDialog from '@/components/common/ConfirmDialog.vue'
import RichEditor from '@/components/forum/RichEditor.vue'
import { createPost, getPost, updatePost } from '@/api/posts'
// 【假資料】關聯車輛選項的資料來源
import { cars } from '@/mock'
// 【正式版】關聯車輛選項的資料來源
// import { request } from '@/api/http'
import { CATEGORY_LABEL, CONTENT_MAX_LENGTH, TITLE_MAX_LENGTH } from '@/constants'
import { carTitle, formatDateTime } from '@/utils/format'
import { useCurrentUser } from '@/composables/useCurrentUser'

// 發文 /forum/new（從車輛頁進來會帶 ?carId=）、編輯 /forum/:id/edit 共用這一頁
const props = defineProps({ id: String })
const route = useRoute()
const router = useRouter()
const { userId, isLoggedIn } = useCurrentUser()
const isEdit = computed(() => !!props.id)

const form = ref({ category: null, title: '', carId: null, content: '' })
const post = ref(null)      // 編輯時的原文章
const loading = ref(false)
const loadError = ref('')
let savedSnapshot = ''      // 用來判斷有沒有改過（離開提醒）
const snapshot = () => JSON.stringify(form.value)

async function init() {
  loadError.value = ''
  post.value = null
  if (!isEdit.value) {
    const carId = Number(route.query.carId)
    form.value = { category: null, title: '', carId: carId > 0 ? carId : null, content: '' }
    savedSnapshot = snapshot()
    return
  }
  loading.value = true
  try {
    post.value = await getPost(Number(props.id))
    const { category, title, carId, content } = post.value
    form.value = { category, title, carId, content }
  } catch (e) {
    loadError.value = e.status === 404 ? '找不到這篇文章，可能已經被刪除。' : e.message
  } finally {
    loading.value = false
    savedSnapshot = snapshot()
  }
}
watch(() => props.id, init, { immediate: true })

const isAuthor = computed(() => !isEdit.value || post.value?.authorId === userId.value)

// 關聯車輛的選項

// 【假資料】
// 車輛清單取自前端假資料（src/mock），Id 對應資料庫 Cars 資料表。
const carList = ref(cars)

// 【正式版】
// 車輛清單取自後端 GET /api/Cars，載入失敗時清單為空。
// const carList = ref([])
// onMounted(async () => {
//   try {
//     carList.value = await request('/api/Cars')
//   } catch {
//     carList.value = []
//   }
// })

// 編輯時原本關聯的車輛若不在清單中，仍列入選項
const carOptions = computed(() => {
  const options = carList.value.map((c) => ({ id: c.id, name: carTitle(c) }))
  if (post.value?.carId && !options.some((o) => o.id === post.value.carId)) {
    options.unshift({ id: post.value.carId, name: post.value.carName })
  }
  return options
})

// ---- 驗證 ----
const submitted = ref(false) // 按過送出後才顯示錯誤
const hasContent = (html) => {
  const doc = new DOMParser().parseFromString(html, 'text/html')
  return !!doc.body.textContent.trim() || !!doc.querySelector('img[src]')
}
const errors = computed(() => {
  const f = form.value
  const e = {}
  if (!f.category) e.category = '請選擇分類'
  if (!f.title.trim()) e.title = '請輸入標題'
  else if (f.title.trim().length > TITLE_MAX_LENGTH) e.title = `標題最多 ${TITLE_MAX_LENGTH} 個字`
  if (!f.carId) e.carId = '請選擇關聯車輛'
  if (!hasContent(f.content)) e.content = '請輸入內文或插入照片'
  else if (f.content.length > CONTENT_MAX_LENGTH) e.content = `內文太長了（最多 ${CONTENT_MAX_LENGTH.toLocaleString()} 字元，含格式）`
  return e
})
const errorCount = computed(() => Object.keys(errors.value).length)
const showErrors = computed(() => submitted.value && errorCount.value > 0)

// ---- 送出 ----
const saving = ref(false)
const submitError = ref('')

const editor = ref(null)

async function submit() {
  form.value.content = editor.value?.getData() ?? form.value.content // 取編輯器最新內容（見 RichEditor.vue）
  submitted.value = true
  submitError.value = ''
  if (errorCount.value) {
    window.scrollTo({ top: 0, behavior: 'smooth' })
    return
  }
  saving.value = true
  try {
    const f = form.value
    const data = { carId: f.carId, title: f.title.trim(), content: f.content, category: f.category }
    let postId
    if (isEdit.value) {
      await updatePost(post.value.id, data)
      postId = post.value.id
    } else {
      postId = await createPost(data)
    }
    savedSnapshot = snapshot() // 已儲存，離開時不用提醒
    router.push(`/forum/${postId}`)
  } catch (e) {
    submitError.value = e.message
    window.scrollTo({ top: 0, behavior: 'smooth' })
  } finally {
    saving.value = false
  }
}

function cancel() {
  router.push(isEdit.value && post.value ? `/forum/${post.value.id}` : '/forum')
}

function openLogin() {
  router.push({ path: route.path, query: { ...route.query, modal: 'login' } })
}

// ---- 有改過內容卻要離開：先確認 ----
const leaveTarget = ref(null)
onBeforeRouteLeave((to) => {
  if (editor.value) form.value.content = editor.value.getData()
  if (leaveTarget.value || saving.value || snapshot() === savedSnapshot) return true
  leaveTarget.value = to.fullPath
  return false
})
function confirmLeave() {
  const target = leaveTarget.value
  savedSnapshot = snapshot()
  leaveTarget.value = null
  router.push(target)
}

const icons = { Question: CircleHelp, Review: NotebookPen, Discussion: MessagesSquare, Maintenance: Wrench }
const crumbs = computed(() => [
  { label: '首頁', to: '/' }, { label: '車主論壇', to: '/forum' },
  ...(post.value ? [{ label: post.value.title.length > 18 ? post.value.title.slice(0, 18) + '…' : post.value.title, to: `/forum/${post.value.id}` }] : []),
  { label: isEdit.value ? '編輯文章' : '發表文章' },
])
</script>

<template>
  <main class="pt-20 min-h-screen">
    <PageBreadcrumb :items="crumbs" />
    <div class="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 py-8 lg:py-10">
      <div v-if="loading" class="py-24 text-center text-sm text-gray-400"><span class="mx-auto block h-5 w-5 rounded-full border-2 border-current border-t-transparent motion-safe:animate-spin" aria-hidden="true"></span><span class="sr-only">載入中…</span></div>

      <div v-else-if="loadError || !isLoggedIn || !isAuthor" class="bg-white rounded-2xl p-10 shadow-sm border border-gray-100 text-center">
        <component :is="loadError ? AlertCircle : Lock" class="w-10 h-10 mx-auto text-gray-300" />
        <p class="mt-4 font-bold">{{ loadError || (!isLoggedIn ? (isEdit ? '請先登入才能編輯文章' : '請先登入才能發表文章') : '只有作者可以編輯這篇文章') }}</p>
        <div class="flex justify-center gap-3 mt-6">
          <button v-if="!loadError && !isLoggedIn" type="button" class="px-6 py-3 rounded-full bg-brand-accent hover:bg-red-700 text-white text-sm font-semibold" @click="openLogin">立即登入</button>
          <RouterLink to="/forum" class="px-6 py-3 rounded-full bg-white border border-gray-300 hover:bg-brand-gray text-sm font-semibold">回到車主論壇</RouterLink>
        </div>
      </div>

      <form v-else class="bg-white rounded-2xl p-6 sm:p-10 shadow-sm border border-gray-100" novalidate @submit.prevent="submit">
        <div class="flex items-center gap-2.5 mb-2">
          <span class="w-1.5 h-7 rounded-full bg-brand-accent"></span>
          <h1 class="text-2xl sm:text-3xl font-bold">{{ isEdit ? '編輯文章' : '發表文章' }}</h1>
        </div>
        <p class="text-sm text-gray-500 mb-8">{{ isEdit ? '修改後按「儲存變更」，文章會立即更新。' : '分享你的用車經驗或提出問題，車主們會一起幫你解答。' }}</p>

        <div v-if="showErrors || submitError" class="flex items-start gap-3 p-4 rounded-xl bg-red-50 border border-red-100 text-sm text-red-800 mb-8" role="alert">
          <AlertCircle class="w-5 h-5 shrink-0 text-brand-accent" />
          <span v-if="showErrors">還有 {{ errorCount }} 個欄位需要修正，請檢查下方標示紅色的地方。</span>
          <span v-else>{{ isEdit ? '儲存失敗' : '發表失敗' }}：{{ submitError }}</span>
        </div>

        <fieldset class="mb-7">
          <legend class="text-sm font-bold mb-2.5">分類 <span class="text-xs font-normal text-gray-400 ml-1">必填</span></legend>
          <div class="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
            <button v-for="(label, key) in CATEGORY_LABEL" :key="key" type="button" :aria-pressed="form.category === key"
              :class="form.category === key ? 'bg-brand-black border-brand-black text-white shadow-sm' : showErrors && errors.category ? 'border-brand-accent text-gray-700 bg-white' : 'border-gray-200 text-gray-700 bg-brand-gray/60 hover:border-brand-black'"
              class="flex items-center justify-center gap-2 py-3 rounded-xl border text-sm font-semibold transition-all" @click="form.category = key">
              <component :is="icons[key]" class="w-4 h-4" />{{ label }}
            </button>
          </div>
          <p v-if="showErrors && errors.category" class="form-error">{{ errors.category }}</p>
        </fieldset>

        <div class="mb-7">
          <label for="pf-title" class="block text-sm font-bold mb-2.5">標題 <span class="text-xs font-normal text-gray-400 ml-1">必填</span></label>
          <input id="pf-title" v-model="form.title" type="text" :maxlength="TITLE_MAX_LENGTH" placeholder="例如：Altis 開了一年的真實油耗與保養花費"
            :class="showErrors && errors.title ? 'border-brand-accent bg-white' : 'border-gray-200 bg-brand-gray/60'" class="w-full px-4 py-3.5 rounded-xl border text-sm focus:bg-white focus:outline-none focus:border-brand-black" />
          <div class="flex justify-between mt-1.5 text-xs">
            <span class="text-brand-accent">{{ showErrors && errors.title ? errors.title : '' }}</span>
            <span class="text-gray-400">{{ form.title.length }} / {{ TITLE_MAX_LENGTH }}</span>
          </div>
        </div>

        <div class="mb-7">
          <label for="pf-car" class="block text-sm font-bold mb-2.5">關聯車輛 <span class="text-xs font-normal text-gray-400 ml-1">必填</span></label>
          <div class="relative">
            <select id="pf-car" v-model="form.carId" :class="showErrors && errors.carId ? 'border-brand-accent bg-white' : 'border-gray-200 bg-brand-gray/60'" class="w-full appearance-none px-4 py-3.5 pr-10 rounded-xl border text-sm focus:bg-white focus:outline-none focus:border-brand-black cursor-pointer">
              <option :value="null" disabled>請選擇車輛</option>
              <option v-for="c in carOptions" :key="c.id" :value="c.id">{{ c.name }}</option>
            </select>
            <ChevronDown class="w-4 h-4 text-gray-500 absolute right-4 top-1/2 -translate-y-1/2 pointer-events-none" />
          </div>
          <p v-if="showErrors && errors.carId" class="form-error">{{ errors.carId }}</p>
          <p v-else class="form-hint">文章會出現在那台車頁面的「車主論壇討論」中。</p>
        </div>

        <div class="mb-8">
          <p class="text-sm font-bold mb-2.5">內文 <span class="text-xs font-normal text-gray-400 ml-1">必填</span></p>
          <RichEditor ref="editor" v-model="form.content" :invalid="showErrors && !!errors.content" :disabled="saving" />
          <p v-if="showErrors && errors.content" class="form-error">{{ errors.content }}</p>
        </div>

        <div class="flex flex-col-reverse sm:flex-row sm:items-center justify-between gap-3 pt-6 border-t border-gray-100">
          <span class="text-xs text-gray-400">{{ post ? '發表於 ' + formatDateTime(post.createdAt) : '發表後可以隨時編輯或刪除' }}</span>
          <div class="grid grid-cols-2 sm:flex gap-3">
            <button type="button" :disabled="saving" class="px-6 py-3 rounded-xl border border-gray-300 hover:bg-brand-gray text-sm font-semibold" @click="cancel">取消</button>
            <button type="submit" :disabled="saving" class="px-7 py-3 rounded-xl bg-brand-accent hover:bg-red-700 disabled:opacity-60 text-white text-sm font-bold shadow-sm">{{ isEdit ? '儲存變更' : '發表文章' }}</button>
          </div>
        </div>
      </form>
    </div>
    <ConfirmDialog :open="!!leaveTarget" title="離開這個頁面？" confirm-text="離開" @cancel="leaveTarget = null" @confirm="confirmLeave">
      你輸入的內容還沒有{{ isEdit ? '儲存' : '發表' }}，離開後會遺失。
    </ConfirmDialog>
  </main>
</template>
