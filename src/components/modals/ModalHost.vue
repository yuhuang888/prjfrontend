<script setup>
import { computed, onMounted, provide, ref } from 'vue'
import { useRoute } from 'vue-router'
import { UserRound, Heart, CalendarCheck, HandCoins, Car, Receipt, NotebookPen, LogOut } from 'lucide-vue-next'
import PageBreadcrumb from '@/components/common/PageBreadcrumb.vue'

import { currentMember, useLogout } from '@/composables/useAuth'
import { useFavoriteList } from '@/composables/useFavoriteList'
import { useOrders } from '@/composables/useOrders'
import { useMyPostCount } from '@/composables/useMyPostCount'
import { getMyOffers } from '@/api/offers'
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

// 訂單：用 dev/zot 的 useOrders，並提供給 OrdersView 使用
const memberOrders = useOrders()
provide('memberOrders', memberOrders)

// 議價、賣車申請：用 dev/chuan 的 API 抓數量
const offerCount = ref(undefined)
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
  { to: '/member/orders', label: '我的訂單', icon: Receipt, count: memberOrders.count.value },
  { to: '/member/posts', label: '我的文章', icon: NotebookPen, count: myPostCount.value },
])
const isActive = (to) => route.path.startsWith(to)
</script>

<template>
  <AuthModal :tab="authTab" :show-errors="showErrors" @change-tab="changeAuthTab" />
  <CompleteProfileModal v-if="modal === 'complete'" @close="changeAuthTab(null)" />
  <BookingModal :open="modal === 'booking' || modal === 'booking-pick'" :car-id="modal === 'booking' ? carId : null" />
<OfferModal v-if="car" :open="modal === 'offer'" :car="car" :show-errors="showErrors" />
</template>
