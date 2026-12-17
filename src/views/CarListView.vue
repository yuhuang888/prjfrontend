<script setup>
import { computed, onMounted, onBeforeUnmount, ref, watch } from 'vue'
import { currentMember } from '@/composables/useAuth'
import { useFavorites } from '@/composables/useFavorites'
import { ChevronRight, ChevronDown, Filter, SlidersHorizontal, Search, X, Car as CarIcon, RotateCcw } from 'lucide-vue-next'
import CarCard from '@/components/car/CarCard.vue'
import EmptyState from '@/components/common/EmptyState.vue'
import AlertBox from '@/components/common/AlertBox.vue'
import AppPagination from '@/components/common/AppPagination.vue'
import { getCars, getCarCards, normalizeCar } from '@/api/cars'
import { CAR_SORTS, FUEL_LABEL, PRICE_PRESETS, TRANSMISSION_LABEL } from '@/constants'
import { getBranches } from '@/api/branches'

const cars = ref([])
const branches = ref([]) // 分店選單：從後端 GET /api/branches 載入
const filterOptionsCars = ref([])
const loading = ref(true)
const error = ref('')
const page = ref(1)
const pageSize = ref(3)
const totalCount = ref(0)
const totalPages = ref(0)
const selectedBranch = ref('')
const selectedBrands = ref([])
const minPriceWan = ref('')
const maxPriceWan = ref('')
const selectedPricePreset = ref('')
const selectedFuel = ref('')
const selectedTransmission = ref('')
const selectedSeats = ref('')
const keywordInput = ref('')
const keyword = ref('')
const sort = ref('newest')
const mobileFiltersOpen = ref(false)
let latestRequestId = 0
let keywordTimer

const available = computed(() => filterOptionsCars.value.filter((car) => car.status === 'Available'))
const brands = computed(() => [...new Set(available.value.map((car) => car.brand))].sort())
const branchCount = (branchId) => available.value.filter((car) => String(car.branchId ?? car.branch?.id) === String(branchId)).length
const fuelCount = (fuelType) => available.value.filter((car) => car.fuelType === fuelType).length
const transmissionCount = (transmission) => available.value.filter((car) => car.transmission === transmission).length
const seatCount = (seats) => available.value.filter((car) => car.seats === Number.parseInt(seats, 10)).length
const tags = computed(() => {
  const active = []
  if (selectedBranch.value) {
    const branch = branches.value.find((item) => String(item.id) === String(selectedBranch.value))
    if (branch) active.push({ type: 'branch', label: `分店：${branch.name}` })
  }
  selectedBrands.value.forEach((brand) => active.push({ type: 'brand', value: brand, label: `品牌：${brand}` }))
  if (minPriceWan.value !== '' || maxPriceWan.value !== '') {
    const preset = PRICE_PRESETS.find((item) => item.key === selectedPricePreset.value)
    active.push({
      type: 'price',
      label: preset ? `價格：${preset.label}` : `價格：${minPriceWan.value || '0'}–${maxPriceWan.value || '不限'} 萬`,
    })
  }
  if (selectedFuel.value) active.push({ type: 'fuel', label: `燃料：${FUEL_LABEL[selectedFuel.value]}` })
  if (selectedTransmission.value) active.push({ type: 'transmission', label: `變速箱：${TRANSMISSION_LABEL[selectedTransmission.value]}` })
  if (selectedSeats.value) active.push({ type: 'seats', label: `座位數：${selectedSeats.value} 人座` })
  if (keyword.value) active.push({ type: 'keyword', label: `關鍵字：${keyword.value}` })
  return active
})
const {
  favoriteIds,
  pendingIds,
  favoritesReady,
  favoriteError,
  toggleFavorite,
} = useFavorites()

const chip = (on) => (on ? 'bg-brand-black text-white' : 'bg-brand-gray text-gray-700 hover:bg-gray-200')

const sortParams = {
  newest: { sortBy: 'createdAt', sortOrder: 'desc' },
  'price-asc': { sortBy: 'price', sortOrder: 'asc' },
  'price-desc': { sortBy: 'price', sortOrder: 'desc' },
  'year-desc': { sortBy: 'productionYear', sortOrder: 'desc' },
  'mileage-asc': { sortBy: 'mileage', sortOrder: 'asc' },
}

function priceInCurrency(wan) {
  if (wan === '' || wan === null || wan === undefined) return undefined
  const value = Number(wan)
  return Number.isFinite(value) ? Math.round(value * 10000) : undefined
}

function buildQuery() {
  return {
    page: page.value,
    pageSize: pageSize.value,
    branchId: selectedBranch.value || undefined,
    brands: selectedBrands.value,
    minPrice: priceInCurrency(minPriceWan.value),
    maxPrice: priceInCurrency(maxPriceWan.value),
    fuelType: selectedFuel.value ? FUEL_LABEL[selectedFuel.value] : undefined,
    transmission: selectedTransmission.value ? TRANSMISSION_LABEL[selectedTransmission.value] : undefined,
    seats: selectedSeats.value ? Number.parseInt(selectedSeats.value, 10) : undefined,
    keyword: keyword.value || undefined,
    ...sortParams[sort.value],
  }
}

async function fetchCars() {
  const requestId = ++latestRequestId
  error.value = ''

  const minimum = priceInCurrency(minPriceWan.value)
  const maximum = priceInCurrency(maxPriceWan.value)
  if ((minPriceWan.value !== '' && minimum === undefined) || (maxPriceWan.value !== '' && maximum === undefined)) {
    loading.value = false
    error.value = '請輸入有效的價格範圍。'
    return
  }
  if (minimum !== undefined && maximum !== undefined && minimum > maximum) {
    loading.value = false
    error.value = '最低價格不可高於最高價格。'
    return
  }

  loading.value = true
  try {
    const result = await getCarCards(buildQuery())
    const loadedCars = (result.data ?? []).map(normalizeCar)
    if (requestId === latestRequestId) {
      cars.value = loadedCars
      page.value = Number(result.page) || page.value
      pageSize.value = Number(result.pageSize) || pageSize.value
      totalCount.value = Number(result.totalCount) || 0
      totalPages.value = Number(result.totalPages) || 0
    }
  } catch (cause) {
    if (requestId === latestRequestId) error.value = cause.message || '載入車輛資料失敗，請稍後再試。'
  } finally {
    if (requestId === latestRequestId) loading.value = false
  }
}

async function fetchFilterOptions() {
  try {
    const cars = await getCars()
    filterOptionsCars.value = (Array.isArray(cars) ? cars : []).map(normalizeCar)
  } catch (cause) {
    error.value = cause.message || '載入篩選選項失敗，請稍後再試。'
  }
}

function applyFilters() {
  page.value = 1
  fetchCars()
}

function applyKeyword(value = keywordInput.value) {
  clearTimeout(keywordTimer)
  const nextKeyword = value.trim()
  if (nextKeyword !== keyword.value) {
    keyword.value = nextKeyword
    applyFilters()
  }
}

watch(keywordInput, (value) => {
  clearTimeout(keywordTimer)
  keywordTimer = setTimeout(() => applyKeyword(value), 400)
})

function goToPage(nextPage) {
  page.value = nextPage
  fetchCars()
}

function setPricePreset(preset) {
  const ranges = {
    under50: ['', 50],
    '50to100': [50, 100],
    '100to150': [100, 150],
    over150: [150, ''],
  }
  const [minimum, maximum] = ranges[preset.key]
  minPriceWan.value = minimum
  maxPriceWan.value = maximum
  selectedPricePreset.value = preset.key
  applyFilters()
}

function clearPricePreset() {
  selectedPricePreset.value = ''
}

function toggleFuel(value) {
  selectedFuel.value = selectedFuel.value === value ? '' : value
  applyFilters()
}

function toggleTransmission(value) {
  selectedTransmission.value = selectedTransmission.value === value ? '' : value
  applyFilters()
}

function toggleSeats(value) {
  selectedSeats.value = selectedSeats.value === value ? '' : value
  applyFilters()
}

function removeFilter(filter) {
  if (filter.type === 'branch') selectedBranch.value = ''
  if (filter.type === 'brand') selectedBrands.value = selectedBrands.value.filter((brand) => brand !== filter.value)
  if (filter.type === 'price') {
    minPriceWan.value = ''
    maxPriceWan.value = ''
    selectedPricePreset.value = ''
  }
  if (filter.type === 'fuel') selectedFuel.value = ''
  if (filter.type === 'transmission') selectedTransmission.value = ''
  if (filter.type === 'seats') selectedSeats.value = ''
  if (filter.type === 'keyword') {
    keyword.value = ''
    keywordInput.value = ''
  }
  applyFilters()
}

function resetFilters() {
  selectedBranch.value = ''
  selectedBrands.value = []
  minPriceWan.value = ''
  maxPriceWan.value = ''
  selectedPricePreset.value = ''
  selectedFuel.value = ''
  selectedTransmission.value = ''
  selectedSeats.value = ''
  keyword.value = ''
  keywordInput.value = ''
  sort.value = 'newest'
  applyFilters()
}

async function fetchBranches() {
  try {
    branches.value = await getBranches()
  } catch {
    branches.value = [] // 載入失敗時只顯示「全部分店」，不影響車輛列表
  }
}

onMounted(() => {
  fetchCars()
  fetchFilterOptions()
  fetchBranches()
})

onBeforeUnmount(() => clearTimeout(keywordTimer))
</script>

<template>
  <main class="pt-20 min-h-screen">
    <div class="bg-brand-black text-white border-b border-white/10">
      <div class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 md:py-12 flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <nav class="flex items-center gap-2 text-xs text-gray-400 mb-3"><RouterLink to="/" class="hover:text-white">首頁</RouterLink><ChevronRight class="w-3.5 h-3.5" /><span class="text-white font-medium">車輛列表</span></nav>
          <h1 class="text-3xl sm:text-4xl font-bold tracking-tight">車輛列表</h1>
          <p class="text-gray-400 text-sm sm:text-base mt-2">三家分店的上架車輛，點進去可以預約賞車、議價或線上付訂。</p>
        </div>
        <button type="button" @click="mobileFiltersOpen = !mobileFiltersOpen" class="lg:hidden inline-flex items-center justify-center gap-2 bg-white text-brand-black font-semibold text-sm px-5 py-3 rounded-xl shadow-sm">
          <SlidersHorizontal class="w-4 h-4 text-brand-accent" />條件篩選
          <span v-if="tags.length" class="px-2 py-0.5 text-xs rounded-full bg-brand-accent text-white">{{ tags.length }}</span>
        </button>
      </div>
    </div>

    <div class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 lg:py-12 flex flex-col lg:flex-row items-start gap-8">
      <div class="w-full lg:w-3/4 order-2 lg:order-1">
        <div class="bg-white rounded-2xl p-4 sm:p-5 shadow-sm border border-gray-100 mb-6">
          <form class="relative mb-4" role="search" @submit.prevent="applyKeyword()">
            <Search class="w-4 h-4 text-gray-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input v-model="keywordInput" type="search" maxlength="50" aria-label="搜尋車輛" placeholder="搜尋品牌、車款、顏色或車況，例如：Honda、CR-V" class="w-full bg-brand-gray border border-gray-200 text-sm rounded-xl pl-10 pr-12 py-3 focus:bg-white focus:outline-none focus:border-brand-black" />
            <button v-if="keywordInput" type="button" aria-label="清除搜尋" @click="keywordInput = ''" class="absolute right-3 top-1/2 -translate-y-1/2 w-7 h-7 rounded-full hover:bg-gray-200 text-gray-400 flex items-center justify-center"><X class="w-4 h-4" /></button>
          </form>
          <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <p class="flex items-center gap-2.5 text-sm sm:text-base text-gray-700"><span class="w-2.5 h-2.5 rounded-full bg-brand-accent"></span>共 <span class="text-xl font-bold text-brand-black mx-1">{{ totalCount }}</span> 輛車</p>
            <div class="flex items-center gap-2.5">
              <label for="sort" class="text-xs font-medium text-gray-500 whitespace-nowrap">排序：</label>
              <select id="sort" v-model="sort" @change="applyFilters" class="bg-brand-gray border border-gray-200 text-sm font-medium rounded-xl px-3.5 py-2 focus:outline-none focus:border-brand-black cursor-pointer">
                <option v-for="s in CAR_SORTS" :key="s.key" :value="s.key">{{ s.label }}</option>
              </select>
            </div>
          </div>
          <div v-if="tags.length" class="flex flex-wrap items-center gap-2 mt-4 pt-3.5 border-t border-gray-100">
            <span class="text-xs text-gray-400 mr-1">已套用篩選：</span>
            <span v-for="t in tags" :key="`${t.type}-${t.value ?? ''}`" class="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-brand-gray text-xs font-medium border border-gray-200">
              {{ t.label }}<button type="button" aria-label="移除篩選" @click="removeFilter(t)" class="w-4 h-4 rounded-full hover:bg-gray-300 flex items-center justify-center text-gray-500"><X class="w-3 h-3" /></button>
            </span>
            <button type="button" @click="resetFilters" class="text-xs text-brand-accent hover:underline font-medium ml-auto">重設全部</button>
          </div>
        </div>
        <p v-if="favoriteError" role="alert" class="mb-3 text-sm text-red-600">
          {{ favoriteError }}
        </p>
        <p v-if="loading" class="py-12 text-center text-sm text-gray-500"><span class="mx-auto block h-5 w-5 rounded-full border-2 border-current border-t-transparent motion-safe:animate-spin" aria-hidden="true"></span><span class="sr-only">正在載入車輛資料…</span></p>
        <AlertBox v-else-if="error">{{ error }}</AlertBox>
        <div v-else-if="cars.length" class="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">
          <CarCard
            v-for="car in cars"
            :key="car.id"
            :car="car"
            :favorited="favoriteIds.has(car.id)"
            :favorite-disabled="!!currentMember && (!favoritesReady || pendingIds.has(car.id))"
            @toggle-favorite="toggleFavorite"
          />
        </div>
        <div v-else class="bg-white rounded-2xl border border-gray-100 shadow-sm">
          <EmptyState :icon="CarIcon" title="找不到符合條件的車輛" description="放寬價格或其他條件試試看，或重設篩選瀏覽全部車輛。">
            <button type="button" @click="resetFilters" class="inline-flex items-center gap-2 px-6 py-3 rounded-full bg-brand-black hover:bg-brand-accent text-white text-sm font-semibold"><RotateCcw class="w-4 h-4" />重設所有篩選</button>
          </EmptyState>
        </div>
        <p v-if="!loading && !error && totalCount" class="mt-4 text-center text-xs text-gray-500">
          第 {{ (page - 1) * pageSize + 1 }}–{{ Math.min(page * pageSize, totalCount) }} 筆，共 {{ totalCount }} 輛
        </p>
        <AppPagination v-if="!loading && !error" :page="page" :total-pages="totalPages" @update:page="goToPage" />
      </div>

      <aside :class="mobileFiltersOpen ? 'block' : 'hidden lg:block'" class="w-full lg:w-1/4 order-1 lg:order-2 lg:sticky lg:top-24">
        <div class="bg-white rounded-2xl p-6 shadow-sm border border-gray-100 space-y-6">
          <div class="flex items-center justify-between pb-4 border-b border-gray-100">
            <h2 class="flex items-center gap-2 text-base font-bold"><Filter class="w-4 h-4 text-brand-accent" />條件篩選</h2>
            <div class="flex items-center gap-3">
              <button type="button" @click="resetFilters" class="text-xs font-medium text-gray-500 hover:text-brand-accent underline underline-offset-2">清除全部</button>
              <button type="button" @click="mobileFiltersOpen = false" class="lg:hidden text-xs text-gray-500">關閉</button>
            </div>
          </div>
          <div>
            <p class="text-xs font-bold tracking-wider text-gray-700 mb-2.5">分店</p>
            <div class="relative">
              <select v-model="selectedBranch" @change="applyFilters" class="w-full appearance-none bg-brand-gray border border-gray-200 text-sm font-medium rounded-xl px-3.5 py-2.5 pr-9 focus:outline-none focus:border-brand-black cursor-pointer">
                <option value="">全部分店</option>
                <option v-for="b in branches" :key="b.id" :value="b.id">{{ b.name }}（{{ branchCount(b.id) }}）</option>
              </select>
              <ChevronDown class="w-4 h-4 text-gray-500 absolute right-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            </div>
          </div>
          <div class="pt-4 border-t border-gray-100">
            <p class="text-xs font-bold tracking-wider text-gray-700 mb-3">品牌</p>
            <div class="space-y-2.5">
              <label v-for="b in brands" :key="b" class="flex items-center justify-between cursor-pointer group">
                <span class="flex items-center gap-2.5"><input v-model="selectedBrands" :value="b" @change="applyFilters" type="checkbox" class="brand-checkbox w-4 h-4 rounded border-gray-300" /><span class="text-sm font-medium text-gray-700 group-hover:text-brand-black">{{ b }}</span></span>
                <span class="text-xs text-gray-400 bg-brand-gray px-2 py-0.5 rounded-full">{{ available.filter((c) => c.brand === b).length }}</span>
              </label>
            </div>
          </div>
          <div class="pt-4 border-t border-gray-100">
            <p class="text-xs font-bold tracking-wider text-gray-700 mb-3">價格區間</p>
            <div class="grid grid-cols-2 gap-2 mb-3">
              <button v-for="p in PRICE_PRESETS" :key="p.key" type="button" @click="setPricePreset(p)" :class="chip(selectedPricePreset === p.key)" class="px-3 py-2 rounded-xl text-xs font-medium">{{ p.label }}</button>
            </div>
            <div class="flex items-center gap-2">
              <input v-model.number="minPriceWan" type="number" min="0" step="1" placeholder="最低（萬）" @input="clearPricePreset" class="w-full bg-brand-gray border border-gray-200 rounded-lg px-3 py-2 text-xs focus:bg-white focus:outline-none focus:border-brand-black" />
              <span class="text-gray-400 text-xs">—</span>
              <input v-model.number="maxPriceWan" type="number" min="0" step="1" placeholder="最高（萬）" @input="clearPricePreset" class="w-full bg-brand-gray border border-gray-200 rounded-lg px-3 py-2 text-xs focus:bg-white focus:outline-none focus:border-brand-black" />
            </div>
            <button type="button" @click="applyFilters" class="w-full mt-3 px-3 py-2 rounded-lg bg-brand-black text-white text-xs font-semibold hover:bg-brand-accent">套用價格範圍</button>
          </div>
          <div class="pt-4 border-t border-gray-100">
            <p class="text-xs font-bold tracking-wider text-gray-700 mb-3">燃料</p>
            <div class="grid grid-cols-2 gap-2"><button v-for="(l, k) in FUEL_LABEL" :key="k" type="button" @click="toggleFuel(k)" :aria-pressed="selectedFuel === k" :class="chip(selectedFuel === k)" class="inline-flex items-center justify-center gap-1 px-3 py-2 rounded-xl text-xs font-medium">{{ l }}<span class="text-[10px] opacity-70">({{ fuelCount(k) }})</span></button></div>
          </div>
          <div class="pt-4 border-t border-gray-100">
            <p class="text-xs font-bold tracking-wider text-gray-700 mb-3">變速箱</p>
            <div class="grid grid-cols-2 gap-2"><button v-for="(l, k) in TRANSMISSION_LABEL" :key="k" type="button" @click="toggleTransmission(k)" :aria-pressed="selectedTransmission === k" :class="chip(selectedTransmission === k)" class="inline-flex items-center justify-center gap-1 px-3 py-2 rounded-xl text-xs font-medium">{{ l }}<span class="text-[10px] opacity-70">({{ transmissionCount(k) }})</span></button></div>
          </div>
          <div class="pt-4 border-t border-gray-100">
            <p class="text-xs font-bold tracking-wider text-gray-700 mb-3">座位數</p>
            <div class="grid grid-cols-4 gap-2"><button v-for="s in ['2', '4', '5', '7+']" :key="s" type="button" @click="toggleSeats(s)" :aria-pressed="selectedSeats === s" :class="chip(selectedSeats === s)" class="inline-flex items-center justify-center gap-1 px-2 py-2 rounded-xl text-xs font-medium">{{ s }}<span class="text-[10px] opacity-70">({{ seatCount(s) }})</span></button></div>
          </div>
        </div>
      </aside>
    </div>
  </main>
</template>
