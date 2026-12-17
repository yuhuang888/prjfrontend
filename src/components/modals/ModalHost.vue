<script setup>
// 網址的 modal 參數同時支援預覽連結和頁首登入入口。
import { computed, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import AuthModal from './AuthModal.vue'
import CompleteProfileModal from './CompleteProfileModal.vue'
import BookingModal from './BookingModal.vue'
import OfferModal from './OfferModal.vue'
import DepositModal from './DepositModal.vue'
import { usePreview } from '@/composables/usePreview'
import { getCarDetail, normalizeCar } from '@/api/cars'

const route = useRoute()
const router = useRouter()
const { modal, state } = usePreview()
const car = ref(null)
const carId = computed(() => Number(route.params.id) || null)
const showErrors = computed(() => state.value === 'error')
const authTab = computed(() => {
  const current = modal.value
  return current === 'login' || current === 'register' || current === 'forgot-password' ? current : null
})

function changeAuthTab(tab) {
  const query = { ...route.query }
  if (tab) query.modal = tab
  else delete query.modal
  if (query.state === 'error') delete query.state
  return router.replace({ path: route.path, query, hash: route.hash })
}

watch(
  () => [route.params.id, modal.value],
  async ([id, activeModal]) => {
    if (!id || !['offer', 'deposit'].includes(activeModal)) {
      car.value = null
      return
    }
    try {
      car.value = normalizeCar(await getCarDetail(id))
    } catch {
      car.value = null
    }
  },
  { immediate: true },
)
</script>

<template>
  <AuthModal :tab="authTab" :show-errors="showErrors" @change-tab="changeAuthTab" />
  <CompleteProfileModal :open="modal === 'complete'" />
  <BookingModal :open="modal === 'booking' || modal === 'booking-pick'" :car-id="modal === 'booking' ? carId : null" />
  <OfferModal v-if="car" :open="modal === 'offer'" :car="car" :show-errors="showErrors" />
  <DepositModal v-if="car" :open="modal === 'deposit'" :car="car" />
</template>
