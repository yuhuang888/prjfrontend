<script setup>
import { computed, provide } from 'vue'
import { useRoute } from 'vue-router'
import { UserRound, Heart, CalendarCheck, HandCoins, Car, Receipt, NotebookPen, LogOut } from 'lucide-vue-next'
import PageBreadcrumb from '@/components/common/PageBreadcrumb.vue'
import { onMounted, ref } from 'vue'
import { currentMember, useLogout } from '@/composables/useAuth'
import { useFavoriteList } from '@/composables/useFavoriteList'
import { useMyPostCount } from '@/composables/useMyPostCount'
import { getMyOffers } from '@/api/offers'
import { getMyOrders } from '@/api/orders'
import { getMyTradeIns } from '@/api/tradeIns'

const logout = useLogout()

const route = useRoute()
const title = computed(() => route.meta.title ?? '會員中心')

const {
  list,
  loading,
  errorMessage,
  actionError,
  pendingIds,
  loadFavorites,
  removeFromFavorites,
} = useFavoriteList()

provide('memberFavorites', {
  list,
  loading,
  errorMessage,
  actionError,
  pendingIds,
  loadFavorites,
  removeFromFavorites,
})

const { count: myPostCount } = useMyPostCount()
const offerCount = ref(undefined)
const orderCount = ref(undefined)
const tradeInCount = ref(undefined)

onMounted(async () => {
  try {
    const result = await getMyOffers()
    const items = Array.isArray(result) ? result : result?.data
    offerCount.value = Array.isArray(items) ? items.length : undefined
  } catch {
    offerCount.value = undefined
  }
})

onMounted(async () => {
  try {
    const result = await getMyTradeIns()
    const items = Array.isArray(result) ? result : result?.data
    tradeInCount.value = Array.isArray(items) ? items.length : undefined
  } catch {
    tradeInCount.value = undefined
  }
})

onMounted(async () => {
  try {
    const result = await getMyOrders()
    const items = Array.isArray(result) ? result : result?.data
    orderCount.value = Array.isArray(items) ? items.length : undefined
  } catch {
    orderCount.value = undefined
  }
})

const tabs = computed(() => [
  { to: '/member/profile', label: '個人資料', icon: UserRound },
  {
    to: '/member/favorites',
    label: '我的收藏',
    icon: Heart,
    count: loading.value || errorMessage.value ? undefined : list.value.length,
  },
  { to: '/member/reservations', label: '預約紀錄', icon: CalendarCheck },
  { to: '/member/offers', label: '議價紀錄', icon: HandCoins, count: offerCount.value },
  { to: '/member/trade-ins', label: '賣車申請', icon: Car, count: tradeInCount.value },
  { to: '/member/orders', label: '我的訂單', icon: Receipt, count: orderCount.value },
  { to: '/member/posts', label: '我的文章', icon: NotebookPen, count: myPostCount.value },
])
const isActive = (to) => route.path.startsWith(to)
</script>

<template>
  <main class="pt-20 min-h-screen">
    <PageBreadcrumb :items="[{ label: '首頁', to: '/' }, { label: '會員中心', to: '/member/profile' }, { label: title }]" />
    <div class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 lg:py-10 grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
      <aside class="lg:col-span-3 lg:sticky lg:top-24 space-y-4">
        <div class="bg-brand-black text-white rounded-2xl p-6 shadow-lg">
          <div class="flex items-center gap-3">
            <span class="w-12 h-12 rounded-full bg-brand-accent flex items-center justify-center text-lg font-bold">{{ currentMember?.name.slice(0, 1) }}</span>
            <div class="min-w-0"><p class="font-bold text-lg truncate">{{ currentMember?.name }}</p><p class="text-xs text-gray-400 truncate">{{ currentMember?.email }}</p></div>
          </div>
        </div>
        <nav class="bg-white rounded-2xl p-2 shadow-sm border border-gray-100 flex lg:flex-col gap-1 overflow-x-auto no-scrollbar" aria-label="會員中心">
          <RouterLink v-for="t in tabs" :key="t.to" :to="t.to"
            :class="isActive(t.to) ? 'bg-brand-black text-white' : 'text-gray-600 hover:bg-brand-gray hover:text-brand-black'"
            class="flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-semibold whitespace-nowrap transition-colors">
            <component :is="t.icon" class="w-4 h-4" /><span class="flex-1">{{ t.label }}</span>
            <span v-if="t.count !== undefined" :class="isActive(t.to) ? 'text-gray-300' : 'text-gray-400'" class="text-xs">{{ t.count }}</span>
          </RouterLink>
          <button type="button" @click="logout" class="hidden lg:flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-semibold text-gray-400 hover:bg-brand-gray hover:text-brand-black border-t border-gray-100 mt-1"><LogOut class="w-4 h-4" />登出</button>
        </nav>
      </aside>
      <div class="lg:col-span-9 min-w-0"><RouterView /></div>
    </div>
  </main>
</template>