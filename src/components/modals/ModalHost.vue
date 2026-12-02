<script setup lang="ts">
// 網址的 modal 參數同時支援預覽連結和頁首登入入口。
import { computed } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import AuthModal from './AuthModal.vue'
import type { AuthTab } from '@/composables/usePreview'
import CompleteProfileModal from './CompleteProfileModal.vue'
import BookingModal from './BookingModal.vue'
import OfferModal from './OfferModal.vue'
import DepositModal from './DepositModal.vue'
import { usePreview } from '@/composables/usePreview'
import { carById } from '@/mock'

const route = useRoute()
const router = useRouter()
const { modal, state } = usePreview()
const car = computed(() => carById(Number(route.params.id) || 1))
const showErrors = computed(() => state.value === 'error')
const authTab = computed(() => {
  const current = modal.value
  return current === 'login' || current === 'register' || current === 'forgot-password' ? current : null
})

function changeAuthTab(tab: AuthTab | null) {
  const query = { ...route.query }
  if (tab) query.modal = tab
  else delete query.modal
  if (query.state === 'error') delete query.state
  return router.replace({ path: route.path, query, hash: route.hash })
}
</script>

<template>
  <AuthModal :tab="authTab" :show-errors="showErrors" @change-tab="changeAuthTab" />
  <CompleteProfileModal :open="modal === 'complete'" />
  <BookingModal :open="modal === 'booking' || modal === 'booking-pick'" :car="modal === 'booking' ? car : null" :show-errors="showErrors" />
  <OfferModal :open="modal === 'offer'" :car="car" :show-errors="showErrors" />
  <DepositModal :open="modal === 'deposit'" :car="car" />
</template>
