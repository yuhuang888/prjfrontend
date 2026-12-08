<script setup>
import { computed, onMounted, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { Search, ChevronDown, X, PenSquare, MessageSquareDashed, RotateCcw, AlertCircle } from 'lucide-vue-next'
import PostRow from '@/components/forum/PostRow.vue'
import AppPagination from '@/components/common/AppPagination.vue'
import EmptyState from '@/components/common/EmptyState.vue'
import { getPostBrands, getPosts } from '@/api/posts'
import { CATEGORY_LABEL } from '@/constants'

// 篩選條件放在網址（?keyword=&category=&brand=&carId=&sort=&page=），重新整理、上一頁都能保留
const PAGE_SIZE = 20
const route = useRoute()
const router = useRouter()

const filters = computed(() => ({
  keyword: typeof route.query.keyword === 'string' ? route.query.keyword : '',
  category: CATEGORY_LABEL[route.query.category] ? route.query.category : '',
  brand: typeof route.query.brand === 'string' ? route.query.brand : '',
  carId: Number(route.query.carId) > 0 ? Number(route.query.carId) : null,
  sort: route.query.sort === 'comments' ? 'comments' : 'newest',
  page: Number(route.query.page) > 1 ? Number(route.query.page) : 1,
}))

// 改條件時回到第 1 頁；值是空的就從網址拿掉
function setFilters(changes, { resetPage = true } = {}) {
  const query = { ...route.query, ...changes }
  if (resetPage && !('page' in changes)) delete query.page
  for (const key of Object.keys(query)) {
    if (query[key] === '' || query[key] === null || query[key] === undefined) delete query[key]
  }
  if (query.sort === 'newest') delete query.sort
  if (Number(query.page) === 1) delete query.page
  router.push({ path: route.path, query })
}

// ---- 關鍵字：停止輸入 0.4 秒後才查詢，按 Enter 立即查詢 ----
const keywordInput = ref(filters.value.keyword)
let keywordTimer
watch(keywordInput, (value) => {
  clearTimeout(keywordTimer)
  keywordTimer = setTimeout(() => applyKeyword(value), 400)
})
function applyKeyword(value = keywordInput.value) {
  clearTimeout(keywordTimer)
  if (value.trim() !== filters.value.keyword) setFilters({ keyword: value.trim() })
}
watch(() => filters.value.keyword, (value) => {
  if (value !== keywordInput.value.trim()) keywordInput.value = value
})

// ---- 品牌選項 ----
const brands = ref([])
onMounted(async () => {
  try {
    brands.value = await getPostBrands()
  } catch {
    brands.value = [] // 品牌選項載入失敗不影響文章列表
  }
})

// ---- 文章列表 ----
const posts = ref([])
const totalCount = ref(0)
const loading = ref(true)
const error = ref('')
let requestId = 0

async function load() {
  const id = ++requestId // 連續換條件時，只採用最後一次的結果
  loading.value = true
  error.value = ''
  try {
    const { carId, ...rest } = filters.value
    const result = await getPosts({ ...rest, carId: carId ?? undefined, pageSize: PAGE_SIZE })
    if (id !== requestId) return
    posts.value = result.items
    totalCount.value = result.totalCount
  } catch (e) {
    if (id !== requestId) return
    posts.value = []
    totalCount.value = 0
    error.value = e.message
  } finally {
    if (id === requestId) loading.value = false
  }
}
// 比較字串：條件真的變了才重新查詢（離開這一頁時不會多查一次）
watch(() => (route.name === 'forum' ? JSON.stringify(filters.value) : null), (key) => key && load(), { immediate: true })

const totalPages = computed(() => Math.max(1, Math.ceil(totalCount.value / PAGE_SIZE)))
function changePage(page) {
  setFilters({ page }, { resetPage: false })
  window.scrollTo({ top: 0, behavior: 'smooth' })
}

// ---- 已套用的篩選 ----
const chips = computed(() => {
  const f = filters.value
  const list = []
  if (f.keyword) list.push({ key: 'keyword', label: `關鍵字：${f.keyword}` })
  if (f.category) list.push({ key: 'category', label: `分類：${CATEGORY_LABEL[f.category]}` })
  if (f.brand) list.push({ key: 'brand', label: `品牌：${f.brand}` })
  if (f.carId) {
    // 從車輛頁進來（?carId=）：車名用文章上的 carName
    const name = posts.value.find((p) => p.carId === f.carId)?.carName
    list.push({ key: 'carId', label: `車輛：${name ?? '#' + f.carId}` })
  }
  return list
})
const hasFilters = computed(() => chips.value.length > 0)
function resetFilters() {
  keywordInput.value = ''
  router.push({ path: route.path })
}

const selectCls = 'w-full appearance-none bg-brand-gray border border-gray-200 text-sm font-medium rounded-xl px-3.5 py-2.5 pr-9 focus:outline-none focus:border-brand-black cursor-pointer'
</script>

<template>
  <main class="pt-20 min-h-screen">
    <div class="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-8 lg:py-10">
      <h1 class="sr-only">車主論壇</h1>
      <!-- 搜尋與篩選 -->
      <div class="bg-white rounded-2xl p-5 sm:p-6 shadow-sm border border-gray-100">
        <div class="grid grid-cols-2 lg:grid-cols-12 gap-3">
          <form class="relative flex items-center col-span-2 lg:col-span-6" role="search" @submit.prevent="applyKeyword()">
            <Search class="w-4 h-4 text-gray-400 absolute left-3.5 pointer-events-none" />
            <input v-model="keywordInput" type="search" maxlength="50" aria-label="搜尋文章" placeholder="搜尋文章標題或車名，例如：保養、Altis" class="w-full bg-brand-gray border border-gray-200 text-sm rounded-xl pl-10 pr-3.5 py-2.5 focus:bg-white focus:outline-none focus:border-brand-black" />
          </form>
          <div class="relative lg:col-span-2">
            <select :class="selectCls" aria-label="分類" :value="filters.category" @change="setFilters({ category: $event.target.value })">
              <option value="">全部分類</option>
              <option v-for="(l, k) in CATEGORY_LABEL" :key="k" :value="k">{{ l }}</option>
            </select>
            <ChevronDown class="w-4 h-4 text-gray-500 absolute right-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          </div>
          <div class="relative lg:col-span-2">
            <select :class="selectCls" aria-label="品牌" :value="filters.brand" @change="setFilters({ brand: $event.target.value })">
              <option value="">全部品牌</option>
              <option v-for="b in brands" :key="b" :value="b">{{ b }}</option>
              <!-- 網址帶了不在清單裡的品牌時，仍顯示目前的值 -->
              <option v-if="filters.brand && !brands.includes(filters.brand)" :value="filters.brand">{{ filters.brand }}</option>
            </select>
            <ChevronDown class="w-4 h-4 text-gray-500 absolute right-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          </div>
          <div class="relative col-span-2 lg:col-span-2">
            <select :class="selectCls" aria-label="排序" :value="filters.sort" @change="setFilters({ sort: $event.target.value })">
              <option value="newest">最新發表</option>
              <option value="comments">留言最多</option>
            </select>
            <ChevronDown class="w-4 h-4 text-gray-500 absolute right-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          </div>
        </div>
        <div v-if="hasFilters" class="flex flex-wrap items-center gap-2 mt-4 pt-4 border-t border-gray-100">
          <span class="text-xs text-gray-400 mr-1">已套用篩選：</span>
          <span v-for="ch in chips" :key="ch.key" class="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-brand-gray text-xs font-medium border border-gray-200">
            {{ ch.label }}<button type="button" :aria-label="`移除篩選：${ch.label}`" class="w-4 h-4 rounded-full hover:bg-gray-300 flex items-center justify-center text-gray-500" @click="setFilters({ [ch.key]: '' })"><X class="w-3 h-3" /></button>
          </span>
          <button type="button" class="text-xs text-brand-accent hover:underline font-medium ml-auto" @click="resetFilters">重設全部</button>
        </div>
      </div>

      <div class="flex items-center justify-between gap-4 mt-8 mb-4">
        <p class="flex items-center gap-2.5 text-sm text-gray-600" aria-live="polite"><span class="w-1.5 h-6 rounded-full bg-brand-accent"></span>共 <span class="text-lg font-bold text-brand-black">{{ totalCount }}</span> 篇文章</p>
        <RouterLink to="/forum/new" class="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-brand-accent hover:bg-red-700 text-white text-sm font-semibold shadow-sm transition-colors"><PenSquare class="w-4 h-4" />發表文章</RouterLink>
      </div>

      <div v-if="error" class="flex flex-wrap items-center gap-3 p-4 rounded-xl bg-red-50 border border-red-100 text-sm text-red-800" role="alert">
        <AlertCircle class="w-5 h-5 shrink-0 text-brand-accent" />文章載入失敗：{{ error }}
        <button type="button" class="ml-auto px-4 py-1.5 rounded-lg bg-white border border-red-200 text-xs font-semibold hover:bg-red-100" @click="load">重新載入</button>
      </div>
      <template v-else-if="posts.length">
        <div :class="loading ? 'opacity-50' : ''" class="bg-white rounded-2xl shadow-sm border border-gray-100 divide-y divide-gray-100 overflow-hidden transition-opacity">
          <PostRow v-for="p in posts" :key="p.id" :post="p" />
        </div>
        <AppPagination :page="filters.page" :total-pages="totalPages" @update:page="changePage" />
      </template>
      <div v-else-if="loading" class="bg-white rounded-2xl border border-gray-100 shadow-sm py-24 text-center text-sm text-gray-400">載入中…</div>
      <div v-else class="bg-white rounded-2xl border border-gray-100 shadow-sm">
        <EmptyState :icon="MessageSquareDashed" :title="hasFilters ? '找不到符合條件的文章' : '目前還沒有文章'" :description="hasFilters ? '試試其他關鍵字，或清除篩選條件看看全部的討論。' : '成為第一個分享用車經驗的車主吧！'">
          <button v-if="hasFilters" type="button" class="inline-flex items-center gap-2 px-6 py-3 rounded-full bg-white border border-gray-300 hover:bg-brand-gray text-sm font-semibold" @click="resetFilters"><RotateCcw class="w-4 h-4" />清除篩選</button>
          <RouterLink to="/forum/new" class="inline-flex items-center gap-2 px-6 py-3 rounded-full bg-brand-black hover:bg-brand-accent text-white text-sm font-semibold"><PenSquare class="w-4 h-4" />發表文章</RouterLink>
        </EmptyState>
      </div>
    </div>
  </main>
</template>
