<script setup>
import { onMounted, ref } from 'vue'
import SectionCard from '@/components/common/SectionCard.vue'
import ConfirmDialog from '@/components/common/ConfirmDialog.vue'
import CarCell from '@/components/car/CarCell.vue'
import AlertBox from '@/components/common/AlertBox.vue'
import { getCarDetail, normalizeCar } from '@/api/cars'
import { cancelOffer, getMyOffers } from '@/api/offers'
import { formatDateTime, formatPriceWan } from '@/utils/format'

const list = ref([])
const loading = ref(true)
const error = ref('')
const successMessage = ref('')
const offerToCancel = ref(null)
const cancelling = ref(false)

async function loadOffers() {
  const result = await getMyOffers()
  const items = Array.isArray(result) ? result : result?.data
  if (!Array.isArray(items)) throw new Error('議價 API 回傳格式不正確。')

  const uniqueCarIds = [...new Set(items.map((item) => Number(item.carId)).filter((id) => Number.isInteger(id) && id > 0))]
  // 車輛詳情 API 只回傳上架中的車；已售出或下架的車查不到時，改成 null，不要讓整頁失敗
  const cars = await Promise.all(uniqueCarIds.map(async (id) => {
    try {
      return [id, normalizeCar(await getCarDetail(id))]
    } catch {
      return [id, null]
    }
  }))
  const carsById = Object.fromEntries(cars.map(([id, car]) => [String(id), car]))
  list.value = items.map((item) => ({ ...item, car: carsById[String(item.carId)] ?? null }))
}

onMounted(async () => {
  try {
    await loadOffers()
  } catch (cause) {
    error.value = cause.message || '載入議價紀錄失敗，請稍後再試。'
  } finally {
    loading.value = false
  }
})

function statusClass(status) {
  if (['已取消', 'Cancelled', 'Canceled'].includes(status)) return 'bg-gray-100 text-gray-600 border-gray-200'
  if (['已接受', 'Accepted', 'Approved'].includes(status)) return 'bg-emerald-50 text-emerald-700 border-emerald-100'
  if (['已拒絕', 'Rejected'].includes(status)) return 'bg-red-50 text-red-700 border-red-100'
  return 'bg-amber-50 text-amber-700 border-amber-100'
}

function statusText(status) {
  const names = { Pending: '審核中', Cancelled: '已取消', Accepted: '已接受', Rejected: '已拒絕' }
  if (!status) return '審核中'
  if (names[status]) return names[status]
  return status
}

function isPending(status) {
  if (!status) return true
  return ['pending', '待確認', '待審核', '審核中', '議價中'].includes(String(status).trim().toLowerCase())
}

async function confirmCancellation() {
  if (!offerToCancel.value || cancelling.value) return
  const offerId = Number(offerToCancel.value.id)
  if (!Number.isInteger(offerId) || offerId <= 0) {
    error.value = '議價資料缺少有效的編號，無法取消。'
    offerToCancel.value = null
    return
  }

  cancelling.value = true
  error.value = ''
  successMessage.value = ''
  try {
    await cancelOffer(offerId)
    offerToCancel.value = null
    try {
      await loadOffers()
      successMessage.value = '議價已取消。'
    } catch (cause) {
      error.value = `議價已取消，但重新載入紀錄失敗：${cause.message || '請重新整理頁面。'}`
    }
  } catch (cause) {
    error.value = cause.message || '取消議價失敗，請稍後再試。'
    offerToCancel.value = null
  } finally {
    cancelling.value = false
  }
}
</script>

<template>
  <SectionCard title="議價紀錄">
    <AlertBox v-if="error" class="mb-4">{{ error }}</AlertBox>
    <p v-if="successMessage" role="status" class="mb-4 text-sm text-green-700">{{ successMessage }}</p>
    <div v-if="loading" class="py-8 text-sm text-gray-500">正在載入議價紀錄…</div>
    <p v-else-if="!list.length && !error" class="py-8 text-sm text-gray-500">目前沒有議價紀錄。</p>
    <div v-else class="divide-y divide-gray-100">
      <div v-for="o in list" :key="o.id" class="py-5 first:pt-0 last:pb-0 grid grid-cols-1 md:grid-cols-12 gap-4 items-center">
        <div class="md:col-span-5">
          <CarCell v-if="o.car" :car="o.car" />
          <p v-else class="text-sm text-gray-500">車輛 #{{ o.carId }}（已售出或下架）</p>
        </div>
        <div class="md:col-span-5 grid grid-cols-3 gap-3 text-sm">
          <div><p class="text-xs text-gray-400">售價</p><p class="font-semibold text-gray-500 line-through decoration-gray-300">{{ o.car ? formatPriceWan(o.car.sellingPrice) : '—' }}</p></div>
          <div><p class="text-xs text-gray-400">我的出價</p><p class="font-bold">{{ formatPriceWan(o.offerPrice) }}</p></div>
          <div><p class="text-xs text-gray-400">差額</p><p v-if="o.car" class="font-semibold text-brand-accent">{{ o.offerPrice <= o.car.sellingPrice ? '-' : '+' }}{{ formatPriceWan(Math.abs(o.car.sellingPrice - o.offerPrice)) }}</p>
            <p v-else class="font-semibold text-gray-400">—</p></div>
          <p class="col-span-3 text-xs text-gray-400">送出於 {{ formatDateTime(o.createdAt) }}</p>
        </div>
        <div class="md:col-span-2 flex md:flex-col items-start md:items-end gap-3">
          <span :class="statusClass(o.status)" class="inline-flex items-center px-2.5 py-0.5 rounded-full border text-[11px] font-semibold whitespace-nowrap">
            {{ statusText(o.status) }}
          </span>
          <button
            v-if="isPending(o.status)"
            type="button"
            :disabled="cancelling"
            class="text-xs font-semibold text-red-600 hover:text-red-800 underline underline-offset-2 disabled:opacity-50"
            @click="offerToCancel = o"
          >
            取消議價
          </button>
        </div>
      </div>
    </div>
  </SectionCard>
  <ConfirmDialog
    :open="Boolean(offerToCancel)"
    title="取消這筆議價？"
    confirm-text="確認取消"
    :busy="cancelling"
    @cancel="offerToCancel = null"
    @confirm="confirmCancellation"
  >
    <template v-if="offerToCancel">
      確定要取消 {{ offerToCancel.car?.brand }} {{ offerToCancel.car?.model }} 的議價嗎？
    </template>
  </ConfirmDialog>
</template>
