<script setup>
import { ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import BaseModal from '@/components/common/BaseModal.vue'
import ModalHeader from '@/components/common/ModalHeader.vue'
import CarSummary from '@/components/car/CarSummary.vue'
import AlertBox from '@/components/common/AlertBox.vue'
import { getCarCards, getCarDetail, normalizeCar } from '@/api/cars'
import { createReservation } from '@/api/reservations'
import { currentMember, getAccessToken } from '@/composables/useAuth'
import { currentMember, getAccessToken } from '@/composables/useAuth'
import { carTitle } from '@/utils/format'

const props = defineProps({ open: { type: Boolean, required: true }, carId: { type: Number, default: null } })
const route = useRoute()
const router = useRouter()
const availableCars = ref([])
const carSearch = ref('')
const searchKeyword = ref('')
const selectedCarId = ref('')
const selectedCar = ref(null)
const reservationDate = ref('')
const loadingCars = ref(false)
const searchingCars = ref(false)
const submitting = ref(false)
const error = ref('')
const success = ref('')
let searchTimer
let searchRequestId = 0
const minDate = (() => {
  const now = new Date()
  now.setMinutes(now.getMinutes() - now.getTimezoneOffset())
  return now.toISOString().slice(0, 16)
})()

watch(() => [props.open, props.carId], async ([open, carId]) => {
  if (!open) return
  selectedCarId.value = carId ? String(carId) : ''
  selectedCar.value = null
  carSearch.value = ''
  searchKeyword.value = ''
  availableCars.value = []
  reservationDate.value = ''
  error.value = ''
  success.value = ''
  loadingCars.value = true
  try {
    if (carId) {
      const car = normalizeCar(await getCarDetail(carId))
      availableCars.value = car.status === 'Available' ? [car] : []
      selectedCar.value = availableCars.value[0] ?? null
    }
    if (carId && !availableCars.value.length) error.value = '這台車目前無法預約。'
  } catch (cause) {
    error.value = cause.message || '載入可預約車輛失敗，請稍後再試。'
  } finally {
    loadingCars.value = false
  }
}, { immediate: true })

watch(searchKeyword, (keyword) => {
  clearTimeout(searchTimer)
  const requestId = ++searchRequestId

  const trimmedKeyword = keyword.trim()
  if (!trimmedKeyword) {
    availableCars.value = []
    searchingCars.value = false
    return
  }

  selectedCarId.value = ''
  selectedCar.value = null
  searchingCars.value = true
  searchTimer = setTimeout(async () => {
    try {
      const result = await getCarCards({ page: 1, keyword: trimmedKeyword })
      if (requestId === searchRequestId) {
        availableCars.value = (result.data ?? []).map(normalizeCar).filter((car) => car.status === 'Available')
      }
    } catch (cause) {
      if (requestId === searchRequestId) {
        availableCars.value = []
        error.value = cause.message || '搜尋車輛失敗，請稍後再試。'
      }
    } finally {
      if (requestId === searchRequestId) searchingCars.value = false
    }
  }, 300)
})

function selectCar(car) {
  selectedCarId.value = String(car.id)
  selectedCar.value = car
  carSearch.value = carTitle(car)
  searchKeyword.value = ''
  availableCars.value = []
  error.value = ''
}

function onCarSearchInput(event) {
  carSearch.value = event.target.value
  searchKeyword.value = event.target.value
  selectedCarId.value = ''
  selectedCar.value = null
}

async function submitReservation() {
  error.value = ''
  success.value = ''

  if (!getAccessToken()) {
  if (!getAccessToken()) {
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
    <ModalHeader kicker="預約賞車" title="選擇想看的時間" description="送出後會寄確認信到你的 Email。" />
    <form class="space-y-5" @submit.prevent="submitReservation">
      <CarSummary v-if="selectedCar" :car="selectedCar" />
      <div v-else-if="!carId">
        <label for="bk-car" class="form-label">想看的車 <span class="text-brand-accent">*</span></label>
        <input id="bk-car" :value="carSearch" type="search" autocomplete="off" required placeholder="輸入品牌或車款，例如 Honda、CR-V" class="form-input" @input="onCarSearchInput" />
        <p class="form-hint">{{ searchingCars ? '正在搜尋車輛…' : '輸入品牌或車款後選擇結果' }}</p>
        <div v-if="availableCars.length" class="mt-2 rounded-xl border border-gray-200 overflow-hidden">
          <button v-for="car in availableCars" :key="car.id" type="button" class="w-full px-4 py-3 text-left border-b last:border-b-0 border-gray-100 hover:bg-brand-gray" @click="selectCar(car)">
            <span class="block text-sm font-semibold">{{ carTitle(car) }}</span>
            <span class="block text-xs text-gray-500 mt-0.5">{{ car.productionYear }} 年式 · {{ car.branch?.name ?? '分店未提供' }}</span>
          </button>
        </div>
        <p class="form-hint">只會列出目前上架中的車輛</p>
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
        {{ success ? '已送出預約' : '送出預約' }}
      </button>
    </form>
  </BaseModal>
</template>
