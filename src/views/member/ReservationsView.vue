<script setup>
import { onMounted, ref, watch } from 'vue'
import { useRoute } from 'vue-router'
import { Plus } from 'lucide-vue-next'
import SectionCard from '@/components/common/SectionCard.vue'
import ConfirmDialog from '@/components/common/ConfirmDialog.vue'
import CarCell from '@/components/car/CarCell.vue'
import AlertBox from '@/components/common/AlertBox.vue'
import { getCarDetail, normalizeCar } from '@/api/cars'
import { cancelReservation, getMyReservations } from '@/api/reservations'
import { formatDateTime } from '@/utils/format'

const reservations = ref([])
const carsById = ref({})
const loading = ref(true)
const error = ref('')
const successMessage = ref('')
const reservationToCancel = ref(null)
const cancelling = ref(false)
const route = useRoute()

async function loadReservations() {
  const result = await getMyReservations()
  const items = Array.isArray(result) ? result : result?.data
  if (!Array.isArray(items)) throw new Error('預約 API 回傳格式不正確。')
  reservations.value = items

  const cars = {}
  for (const reservation of items) {
    const carId = Number(reservation.carId ?? reservation.car?.id)
    if (!Number.isInteger(carId) || carId <= 0) throw new Error('預約資料缺少有效的車輛編號。')
    if (reservation.car) cars[carId] = normalizeCar(reservation.car)
  }
  const missingCarIds = [...new Set(items.map((item) => Number(item.carId ?? item.car?.id)))].filter((id) => !cars[id])
  // 車輛詳情 API 只回傳上架中的車；付訂或售出後查不到，就改用預約資料裡的車名、年份、分店、圖片
  const details = await Promise.all(missingCarIds.map(async (id) => {
    try {
      return [id, normalizeCar(await getCarDetail(id))]
    } catch {
      const item = items.find((reservation) => Number(reservation.carId) === id)
      const fallback = {
        id,
        brand: '',
        model: item?.carName ?? `車輛 #${id}`,
        productionYear: item?.productionYear,
        branch: { name: item?.branchName ?? '分店未提供' },
        images: item?.imageUrl ? [{ imageUrl: item.imageUrl, isPrimary: true }] : [],
      }
      return [id, fallback]
    }
  }))
  carsById.value = Object.fromEntries([...Object.entries(cars), ...details.map(([id, car]) => [String(id), car])])
}

async function refreshReservations() {
  loading.value = true
  error.value = ''
  try {
    await loadReservations()
  } catch (cause) {
    error.value = cause.message || '載入預約紀錄失敗，請稍後再試。'
  } finally {
    loading.value = false
  }
}

onMounted(refreshReservations)
watch(() => route.query.modal, (modal, previousModal) => {
  if (previousModal === 'booking-pick' && modal !== 'booking-pick') refreshReservations()
})

function isCancelled(reservation) {
  return reservation.status === '已取消'
}

async function confirmCancellation() {
  if (!reservationToCancel.value || cancelling.value) return

  const reservationId = Number(reservationToCancel.value.id)
  if (!Number.isInteger(reservationId) || reservationId <= 0) {
    error.value = '預約資料缺少有效的編號，無法取消。'
    reservationToCancel.value = null
    return
  }

  cancelling.value = true
  error.value = ''
  successMessage.value = ''
  try {
    await cancelReservation(reservationId)
    reservationToCancel.value = null
    loading.value = true
    try {
      await loadReservations()
      successMessage.value = '預約已取消。'
    } catch (cause) {
      error.value = `預約已取消，但重新載入紀錄失敗：${cause.message || '請重新整理頁面。'}`
    }
  } catch (cause) {
    error.value = cause.message || '取消預約失敗，請稍後再試。'
    reservationToCancel.value = null
  } finally {
    loading.value = false
    cancelling.value = false
  }
}
</script>

<template>
  <SectionCard title="預約紀錄">
    <template #action>
      <RouterLink to="/member/reservations?modal=booking-pick" class="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-brand-accent hover:bg-red-700 text-white text-sm font-semibold self-start"><Plus class="w-4 h-4" />新增預約</RouterLink>
    </template>
    <AlertBox v-if="error" class="mb-4">{{ error }}</AlertBox>
    <p v-if="successMessage" role="status" class="mb-4 text-sm text-green-700">{{ successMessage }}</p>
    <div v-if="loading" class="py-8 text-sm text-gray-500"><span class="mx-auto block h-5 w-5 rounded-full border-2 border-current border-t-transparent motion-safe:animate-spin" aria-hidden="true"></span><span class="sr-only">正在載入預約紀錄…</span></div>
    <p v-else-if="!reservations.length && !error" class="py-8 text-sm text-gray-500">目前沒有預約紀錄。</p>
    <div v-else-if="reservations.length" class="divide-y divide-gray-100">
      <div v-for="r in reservations" :key="r.id" class="py-5 first:pt-0 last:pb-0 grid grid-cols-1 md:grid-cols-12 gap-4 items-center">
        <div class="md:col-span-6">
          <CarCell :car="carsById[String(r.carId ?? r.car?.id)]" :sub="`${carsById[String(r.carId ?? r.car?.id)]?.productionYear ?? ''} 年式 · ${carsById[String(r.carId ?? r.car?.id)]?.branch?.name ?? '分店未提供'}`" />
        </div>
        <div class="md:col-span-4 text-sm">
          <p class="text-xs text-gray-400">預約時間</p>
          <p class="font-bold">{{ formatDateTime(r.reservationDate) }}</p>
          <p class="text-xs text-gray-400 mt-1">送出於 {{ formatDateTime(r.createdAt) }}</p>
        </div>
        <div class="md:col-span-2 flex md:flex-col items-start md:items-end gap-3">
          <span :class="isCancelled(r) ? 'bg-gray-100 text-gray-600 border-gray-200' : 'bg-amber-50 text-amber-700 border-amber-100'" class="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full border text-[11px] font-semibold whitespace-nowrap">
            {{ r.status || '待確認' }}
          </span>
          <button v-if="!isCancelled(r)" type="button" :disabled="cancelling" class="text-xs font-semibold text-red-600 hover:text-red-800 underline underline-offset-2 disabled:opacity-50" @click="reservationToCancel = r">
            取消預約
          </button>
        </div>
      </div>
    </div>
  </SectionCard>
  <ConfirmDialog
    :open="Boolean(reservationToCancel)"
    title="取消這筆預約？"
    confirm-text="確認取消"
    :busy="cancelling"
    @cancel="reservationToCancel = null"
    @confirm="confirmCancellation"
  >
    <template v-if="reservationToCancel">
      確定要取消 {{ formatDateTime(reservationToCancel.reservationDate) }} 的預約嗎？
    </template>
  </ConfirmDialog>
</template>
