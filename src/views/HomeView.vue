<script setup>
import { onMounted, onUnmounted, ref } from 'vue'
import { currentMember } from '@/composables/useAuth'
import { useFavorites } from '@/composables/useFavorites'
import { ArrowLeft, ArrowRight, Award, CarFront, MessageSquare, Pause, Play } from 'lucide-vue-next'
import CarCard from '@/components/car/CarCard.vue'
import AlertBox from '@/components/common/AlertBox.vue'
import { photo } from '@/mock'
import { getCarCards, normalizeCar } from '@/api/cars'
import { getPosts } from '@/api/posts'
import { CATEGORY_LABEL } from '@/constants'
import { formatDate, primaryImage } from '@/utils/format'

const latestCars = ref([])
const heroCars = ref([])
const heroImageIndex = ref(0)
const heroCarsError = ref('')
const heroCarouselPaused = ref(false)
const availableCount = ref(0)
const carsLoading = ref(true)
const carsError = ref('')
let heroCarouselTimer
let isHomeActive = true

function moveHeroImage(step) {
  if (heroCars.value.length < 2) return
  heroImageIndex.value = (heroImageIndex.value + step + heroCars.value.length) % heroCars.value.length
}

function updateHeroCarouselTimer() {
  clearInterval(heroCarouselTimer)
  if (heroCars.value.length < 2 || heroCarouselPaused.value) return
  heroCarouselTimer = setInterval(() => moveHeroImage(1), 5000)
}

function toggleHeroCarousel() {
  heroCarouselPaused.value = !heroCarouselPaused.value
  updateHeroCarouselTimer()
}

// 車主論壇最新討論：GET /api/posts?pageSize=3
const latestPosts = ref([])
onMounted(async () => {
  try {
    const result = await getCarCards({ page: 1, pageSize: 3, sortBy: 'createdAt', sortOrder: 'desc' })
    if (!isHomeActive) return
    latestCars.value = (result.data ?? []).slice(0, 3).map(normalizeCar)
    heroCars.value = latestCars.value.filter((car) => primaryImage(car))
    availableCount.value = Number(result.totalCount) || 0
    updateHeroCarouselTimer()
  } catch (cause) {
    carsError.value = cause.message || '載入最新上架車輛失敗，請稍後再試。'
    heroCarsError.value = cause.message || '載入車輛主圖失敗，請稍後再試。'
    return
  } finally {
    carsLoading.value = false
  }
})
onMounted(async () => {
  try {
    latestPosts.value = (await getPosts({ pageSize: 3 })).items
  } catch {
    latestPosts.value = [] // 載入失敗就不顯示，不影響首頁其他區塊
  }
})
onUnmounted(() => {
  isHomeActive = false
  clearInterval(heroCarouselTimer)
})
const {
  favoriteIds,
  pendingIds,
  favoritesReady,
  favoriteError,
  toggleFavorite,
} = useFavorites()

const stats = [
  ['3', ' 家', '台北、台中、高雄分店', '預約時間到店賞車'],
  ['5', '%', '線上付訂訂金', '付款後車輛為你保留'],
  ['賣車', '', '線上估價申請', '上傳照片，分店幫你估價'],
]
</script>

<template>
  <main>
    <!-- 主視覺 -->
    <section class="relative w-full min-h-[88vh] lg:min-h-[92vh] flex items-center pt-20 overflow-hidden bg-brand-black">
      <img :src="heroCars.length ? primaryImage(heroCars[heroImageIndex]) : photo(2, 2000)" alt="" class="absolute inset-0 w-full h-full object-cover" />
      <div class="absolute inset-0 bg-gradient-to-b md:bg-gradient-to-r from-brand-black/90 via-brand-black/60 to-brand-black/20"></div>
      <div class="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 w-full py-16 md:py-24">
        <div class="max-w-2xl">
          <h1 class="text-4xl sm:text-5xl lg:text-6xl font-bold text-white tracking-tight leading-[1.18] mb-6">
            駕馭非凡，<br /><span class="text-transparent bg-clip-text bg-gradient-to-r from-white via-gray-200 to-gray-400">嚴選每一哩信任</span>
          </h1>
          <div class="flex flex-col sm:flex-row items-stretch sm:items-center gap-4">
            <RouterLink to="/cars" class="inline-flex items-center justify-center gap-3 bg-white text-brand-black hover:bg-gray-100 font-semibold px-8 py-4 rounded-xl shadow-lg transition-all">看全部車輛<ArrowRight class="w-4 h-4" /></RouterLink>
            <RouterLink to="/?modal=booking-pick" class="inline-flex items-center justify-center gap-3 text-white border border-white/40 hover:border-white hover:bg-white/10 font-medium px-8 py-4 rounded-xl transition-all">預約賞車</RouterLink>
          </div>
          <p v-if="heroCarsError" role="status" class="mt-4 text-sm text-gray-300">{{ heroCarsError }}</p>
        </div>
      </div>
      <div v-if="heroCars.length > 1" class="absolute bottom-6 right-6 z-10 flex items-center gap-2 text-white">
        <span class="rounded-full bg-black/50 px-3 py-2 text-xs font-medium tabular-nums">{{ heroImageIndex + 1 }} / {{ heroCars.length }}</span>
        <button type="button" aria-label="上一張車輛主圖" class="rounded-full bg-black/50 p-2.5 hover:bg-black/70 transition-colors" @click="moveHeroImage(-1)">
          <ArrowLeft class="w-4 h-4" />
        </button>
        <button type="button" :aria-label="heroCarouselPaused ? '播放輪播' : '暫停輪播'" class="rounded-full bg-black/50 p-2.5 hover:bg-black/70 transition-colors" @click="toggleHeroCarousel">
          <Play v-if="heroCarouselPaused" class="w-4 h-4" />
          <Pause v-else class="w-4 h-4" />
        </button>
        <button type="button" aria-label="下一張車輛主圖" class="rounded-full bg-black/50 p-2.5 hover:bg-black/70 transition-colors" @click="moveHeroImage(1)">
          <ArrowRight class="w-4 h-4" />
        </button>
      </div>
    </section>

    <!-- 最新上架 -->
    <section id="featured" class="py-20 lg:py-28 bg-brand-gray scroll-mt-20">
      <div class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div class="flex flex-col lg:flex-row lg:items-end justify-between gap-6 mb-12">
          <div>
            <p class="text-xs font-bold tracking-[0.25em] text-brand-accent uppercase mb-2">NEW ARRIVALS</p>
            <h2 class="text-3xl sm:text-4xl font-bold tracking-tight">最新上架車輛</h2>
          </div>
        </div>
        <div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
          <p v-if="favoriteError" role="alert" class="mb-3 text-sm text-red-600">
            {{ favoriteError }}
          </p>
          <p v-if="carsLoading" class="col-span-full py-12 text-center text-gray-500"><span class="mx-auto block h-5 w-5 rounded-full border-2 border-current border-t-transparent motion-safe:animate-spin" aria-hidden="true"></span><span class="sr-only">載入最新上架車輛中…</span></p>
          <AlertBox v-else-if="carsError" class="col-span-full">{{ carsError }}</AlertBox>
          <template v-else-if="latestCars.length">
            <CarCard
              v-for="car in latestCars"
              :key="car.id"
              :car="car"
              :favorited="favoriteIds.has(car.id)"
              :favorite-disabled="!!currentMember && (!favoritesReady || pendingIds.has(car.id))"
              :open-in-new-tab="false"
              @toggle-favorite="toggleFavorite"
            />
          </template>
          <p v-else class="col-span-full py-12 text-center text-gray-500">目前沒有上架車輛。</p>
        </div>
        <div class="mt-12 text-center">
          <RouterLink to="/cars" class="inline-flex items-center gap-3 px-8 py-4 rounded-full bg-brand-black hover:bg-brand-accent text-white text-sm font-semibold shadow-md transition-all">
            看全部車輛（共 {{ availableCount }} 輛上架中）<ArrowRight class="w-4 h-4" />
          </RouterLink>
        </div>
      </div>
    </section>

    <!-- 關於 -->
    <section id="about" class="py-20 lg:py-28 bg-white scroll-mt-20">
      <div class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-16 items-center">
        <div class="lg:col-span-6 relative">
          <div class="relative rounded-2xl overflow-hidden shadow-2xl aspect-[4/3] bg-gray-100">
            <img :src="photo(11)" alt="" class="w-full h-full object-cover" />
            <div class="absolute inset-0 bg-gradient-to-t from-black/50 via-transparent to-transparent"></div>
            <div class="absolute bottom-6 left-6 right-6 flex items-center justify-between text-white">
              <div><p class="text-xs tracking-widest uppercase text-gray-300">OUR BRANCHES</p><p class="text-lg font-semibold">台北、台中、高雄三家分店</p></div>
              <span class="px-3 py-1 rounded-full bg-white/20 backdrop-blur-md text-xs font-medium">預約賞車</span>
            </div>
          </div>
          <div class="hidden sm:flex items-center gap-4 bg-brand-black text-white p-5 rounded-2xl shadow-xl absolute -bottom-6 -right-6 max-w-xs border border-white/10">
            <div class="w-12 h-12 rounded-xl bg-brand-accent/20 text-brand-accent flex items-center justify-center shrink-0"><Award class="w-7 h-7" /></div>
            <div><p class="text-sm font-bold">線上付訂，車輛為你保留</p><p class="text-xs text-gray-400 mt-0.5">訂金為售價 5%，由綠界安全付款</p></div>
          </div>
        </div>
        <div class="lg:col-span-6">
          <p class="text-xs font-bold tracking-[0.25em] text-brand-accent uppercase mb-3">ABOUT HAOCHE</p>
          <h2 class="text-3xl sm:text-4xl font-bold tracking-tight leading-tight mb-6">買二手車，<br />從看得清楚開始。</h2>
          <p class="text-gray-600 leading-relaxed mb-6">每台車都標出年份、里程、排氣量、燃料與所在分店，價格公開透明。想看車就線上預約，覺得價格可以談就送出議價。</p>
          <p class="text-gray-600 leading-relaxed mb-10">看中了就線上付訂，付款完成後車輛會為你保留；也可以到車主論壇看看其他車主的心得與保養紀錄。</p>
          <div class="grid grid-cols-1 sm:grid-cols-3 gap-6 pt-8 border-t border-gray-200">
            <div v-for="[n, unit, title, desc] in stats" :key="title" class="p-4 rounded-xl bg-brand-gray/70">
              <div class="text-2xl sm:text-3xl font-bold mb-1">{{ n }}<span class="text-brand-accent">{{ unit }}</span></div>
              <div class="text-sm font-semibold text-gray-900">{{ title }}</div>
              <p class="text-xs text-gray-500 mt-1">{{ desc }}</p>
            </div>
          </div>
        </div>
      </div>
    </section>

    <!-- 車主論壇最新討論 -->
    <section id="social" class="py-20 lg:py-28 bg-brand-black text-white scroll-mt-20">
      <div class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div class="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-12">
          <div>
            <p class="text-xs font-bold tracking-[0.25em] text-brand-accent uppercase mb-2">OWNERS COMMUNITY</p>
            <h2 class="text-3xl sm:text-4xl font-bold tracking-tight">車主論壇最新討論</h2>
          </div>
          <RouterLink to="/forum" class="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-white/10 hover:bg-white hover:text-brand-black text-sm font-semibold transition-colors self-start sm:self-auto">前往車主論壇<ArrowRight class="w-4 h-4" /></RouterLink>
        </div>
        <div class="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <RouterLink v-for="p in latestPosts" :key="p.id" :to="`/forum/${p.id}`" class="bg-brand-dark border border-white/10 rounded-2xl p-6 flex flex-col hover:border-white/30 transition-all">
            <div class="flex items-center justify-between gap-2 mb-4">
              <span class="px-2.5 py-0.5 rounded-full bg-white/10 text-xs font-semibold">{{ CATEGORY_LABEL[p.category] }}</span>
              <span class="text-xs text-gray-500">{{ formatDate(p.createdAt) }}</span>
            </div>
            <h3 class="text-lg font-bold leading-snug">{{ p.title }}</h3>
            <p v-if="p.carName" class="text-xs text-gray-400 mt-2 flex items-center gap-1.5"><CarFront class="w-3.5 h-3.5" />{{ p.carName }}</p>
            <div class="mt-auto pt-6 flex items-center justify-between text-sm text-gray-400">
              <span>{{ p.authorName }}</span>
              <span class="inline-flex items-center gap-1.5"><MessageSquare class="w-4 h-4" />{{ p.commentCount }}</span>
            </div>
          </RouterLink>
        </div>
      </div>
    </section>
  </main>
</template>
