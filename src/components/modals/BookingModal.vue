<script setup>
import { computed, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { ChevronDown } from 'lucide-vue-next'
import BaseModal from '@/components/common/BaseModal.vue'
import ModalHeader from '@/components/common/ModalHeader.vue'
import CarSummary from '@/components/car/CarSummary.vue'
import AlertBox from '@/components/common/AlertBox.vue'
import { getCarCards, getCarDetail, normalizeCar } from '@/api/cars'
import { createReservation } from '@/api/reservations'
import { currentMember } from '@/composables/useAuth'
import { carTitle } from '@/utils/format'

const props = defineProps({ open: { type: Boolean, required: true }, carId: { type: Number, default: null } })
const route = useRoute()
const router = useRouter()
const availableCars = ref([])
const selectedCarId = ref('')
const reservationDate = ref('')
const loadingCars = ref(false)
const submitting = ref(false)
const error = ref('')
const success = ref('')
const selectedCar = computed(() => availableCars.value.find((car) => String(car.id) === selectedCarId.value) ?? null)
const minDate = (() => {
  const now = new Date()
  now.setMinutes(now.getMinutes() - now.getTimezoneOffset())
  return now.toISOString().slice(0, 16)
})()

watch(() => [props.open, props.carId], async ([open, carId]) => {
  if (!open) return
  selectedCarId.value = carId ? String(carId) : ''
  reservationDate.value = ''
  error.value = ''
  success.value = ''
  loadingCars.value = true
  try {
    if (carId) {
      const car = normalizeCar(await getCarDetail(carId))
      availableCars.value = car.status === 'Available' ? [car] : []
    } else {
      const firstPage = await getCarCards({ page: 1, pageSize: 12 })
      const cars = [...(firstPage.data ?? [])]
      for (let page = 2; page <= Number(firstPage.totalPages); page += 1) {
        const result = await getCarCards({ page, pageSize: Number(firstPage.pageSize) || 12 })
        cars.push(...(result.data ?? []))
      }
      availableCars.value = cars.map(normalizeCar).filter((car) => car.status === 'Available')
    }
    if (carId && !availableCars.value.length) error.value = '這台車目前無法預約。'
    if (!selectedCarId.value && availableCars.value.length === 1) selectedCarId.value = String(availableCars.value[0].id)
  } catch (cause) {
    error.value = cause.message || '載入可預約車輛失敗，請稍後再試。'
  } finally {
    loadingCars.value = false
  }
}, { immediate: true })

async function submitReservation() {
  error.value = ''
  success.value = ''

  if (!sessionStorage.getItem('accessToken')) {
    error.value = '請先登入會員，再送出預約。'
    return
  }
  if (!selectedCarId.value) {
    error.value = '請選擇想看的車輛。'
    return
  }
  if (!reservationDate.value || new Date(reservationDate.value) <= new Date()) {
    error.value = '請選擇未來的預約時間。'
    return
  }

  submitting.value = true
  try {
    const date = reservationDate.value.length === 16 ? `${reservationDate.value}:00` : reservationDate.value
    await createReservation({ carId: Number(selectedCarId.value), reservationDate: date })
    success.value = '預約已送出，可至會員中心查看紀錄。'
  } catch (cause) {
    error.value = cause.message || '送出預約失敗，請稍後再試。'
  } finally {
    submitting.value = false
  }
}

function openLogin() {
  return router.push({ path: router.currentRoute.value.path, query: { ...router.currentRoute.value.query, modal: 'login' } })
}

function closeModal() {
  const query = { ...route.query }
  delete query.modal
  return router.replace({ path: route.path, query, hash: route.hash })
}
</script>

<template>
  <BaseModal :open="open" @close="closeModal">
    <ModalHeader kicker="預約賞車" title="選擇想看的時間" description="送出後會寄確認信到你的 Email，狀態為「審核中」。" />
    <form class="space-y-5" @submit.prevent="submitReservation">
      <CarSummary v-if="selectedCar" :car="selectedCar" />
      <div v-else-if="!carId">
        <label for="bk-car" class="form-label">想看的車 <span class="text-brand-accent">*</span></label>
        <div class="relative">
          <select id="bk-car" v-model="selectedCarId" class="form-input appearance-none pr-10 cursor-pointer" required :disabled="loadingCars">
            <option value="">請選擇車輛</option>
            <option v-for="c in availableCars" :key="c.id" :value="c.id">{{ carTitle(c) }}（{{ c.branch?.name ?? '分店未提供' }}）</option>
          </select>
          <ChevronDown class="w-4 h-4 text-gray-500 absolute right-4 top-1/2 -translate-y-1/2 pointer-events-none" />
        </div>
        <p class="form-hint">{{ loadingCars ? '正在載入上架車輛…' : '只會列出目前上架中的車輛' }}</p>
      </div>
      <div>
        <label for="bk-date" class="form-label">希望的日期與時間 <span class="text-brand-accent">*</span></label>
        <input id="bk-date" v-model="reservationDate" type="datetime-local" :min="minDate" step="60" required class="form-input" />
        <p class="form-hint">請選擇未來的時間</p>
      </div>
      <div v-if="currentMember" class="p-4 rounded-xl bg-brand-gray/70 text-sm text-gray-600">
        <p class="font-semibold text-brand-black mb-1">聯絡資料</p>
        <p>{{ currentMember.name }} · {{ currentMember.email }}</p>
        <p class="text-xs text-gray-400 mt-1">預約將綁定目前登入的會員。</p>
      </div>
      <div v-if="!currentMember" class="p-4 rounded-xl bg-brand-gray/70 text-sm text-gray-600">
        預約前請先登入會員。
        <button type="button" class="ml-1 font-semibold text-brand-accent underline" @click="openLogin">立即登入</button>
      </div>
      <AlertBox v-if="error">{{ error }}</AlertBox>
      <p v-if="success" role="status" class="p-3 rounded-xl bg-green-50 text-green-700 text-sm">{{ success }}</p>
      <button type="submit" :disabled="loadingCars || submitting || Boolean(success)" class="w-full py-4 rounded-xl bg-brand-accent hover:bg-red-700 disabled:opacity-50 disabled:cursor-not-allowed text-white font-bold text-sm transition-colors shadow-lg">
        {{ submitting ? '送出中…' : success ? '已送出預約' : '送出預約' }}
      </button>
    </form>
  </BaseModal>
</template>
