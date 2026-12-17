<script setup>
// 網址的 modal 參數同時支援預覽連結和頁首登入入口。
import { computed, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import AuthModal from './AuthModal.vue'
import CompleteProfileModal from './CompleteProfileModal.vue'
import BookingModal from './BookingModal.vue'
import OfferModal from './OfferModal.vue'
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
  async ([id, activeModal], _, onCleanup) => {
    car.value = null
    if (!id || activeModal !== 'offer') return
    let cancelled = false
    onCleanup(() => { cancelled = true })
    try {
      const detail = await getCarDetail(id)
      if (!cancelled) car.value = normalizeCar(detail)
    } catch {
      if (!cancelled) car.value = null
    }
  },
  { immediate: true },
)
</script>

<template>
  <AuthModal :tab="authTab" :show-errors="showErrors" @change-tab="changeAuthTab" />
  <CompleteProfileModal v-if="modal === 'complete'" @close="changeAuthTab(null)" />
  <BookingModal :open="modal === 'booking' || modal === 'booking-pick'" :car-id="modal === 'booking' ? carId : null" />
  <OfferModal v-if="car" :open="modal === 'offer'" :car="car" :show-errors="showErrors" />
</template>
