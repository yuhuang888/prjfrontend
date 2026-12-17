<script setup>
import { onMounted, ref } from 'vue'
import SectionCard from '@/components/common/SectionCard.vue'
import CarCell from '@/components/car/CarCell.vue'
import AlertBox from '@/components/common/AlertBox.vue'
import { DEPOSIT_RATE, PAYMENT_STATUS } from '@/constants'
import { getMyOrders } from '@/api/orders'
import { getCarDetail, normalizeCar } from '@/api/cars'
import { formatDateTime, formatPrice } from '@/utils/format'

const orders = ref([])
const loading = ref(true)
const error = ref('')

function normalizeStatus(status) {
  const normalized = String(status ?? '')
  if (['Pending', 'Unpaid', '待付款'].includes(normalized)) return 'Pending'
  if (['Paid', '已付款'].includes(normalized)) return 'Paid'
  if (['Failed', '付款失敗'].includes(normalized)) return 'Failed'
  if (['Expired', '已逾期', 'Cancelled', '已取消'].includes(normalized)) return 'Expired'
  return 'Pending'
}

onMounted(async () => {
  try {
    const result = await getMyOrders()
    const items = Array.isArray(result) ? result : result?.data
    if (!Array.isArray(items)) throw new Error('訂單 API 回傳格式不正確。')

    const uniqueCarIds = [...new Set(items.map((item) => Number(item.carId ?? item.car?.id)).filter((id) => Number.isInteger(id) && id > 0))]
    const carEntries = await Promise.all(uniqueCarIds.map(async (id) => [id, normalizeCar(await getCarDetail(id))]))
    const carsById = Object.fromEntries(carEntries.map(([id, car]) => [String(id), car]))

    orders.value = items.map((item) => {
      const carId = Number(item.carId ?? item.car?.id)
      return {
        orderNo: item.orderNo ?? item.orderNumber ?? item.id ?? '',
        carId,
        car: carsById[String(carId)] ?? (item.car ? normalizeCar(item.car) : null),
        depositAmount: Number(item.depositAmount ?? item.amount ?? 0),
        paymentStatus: normalizeStatus(item.paymentStatus ?? item.status),
        paymentMethod: item.paymentMethod ?? null,
        createdAt: item.createdAt ?? item.createdDate,
        expiresAt: item.expiresAt ?? item.expiredAt,
        paidAt: item.paidAt ?? item.paymentTime ?? null,
      }
    })
  } catch (cause) {
    error.value = cause.message || '載入訂單資料失敗，請稍後再試。'
  } finally {
    loading.value = false
  }
})

function remainingMinutes(expiresAt) {
  if (!expiresAt) return null
  const milliseconds = new Date(expiresAt).getTime() - Date.now()
  if (!Number.isFinite(milliseconds)) return null
  return Math.max(0, Math.ceil(milliseconds / 60000))
}
</script>

<template>
  <SectionCard title="我的訂單" :description="`線上付訂的訂單與付款狀態。訂金為售價的 ${DEPOSIT_RATE * 100}%。`">
    <div v-if="loading" class="py-8 text-sm text-gray-500">正在載入訂單資料…</div>
    <AlertBox v-else-if="error">{{ error }}</AlertBox>
    <p v-else-if="!orders.length" class="py-8 text-sm text-gray-500">目前沒有訂單。</p>
    <div v-else class="space-y-4">
      <div v-for="o in orders" :key="o.orderNo" :class="o.paymentStatus === 'Pending' ? 'border-amber-200' : 'border-gray-200'" class="rounded-2xl border overflow-hidden">
        <div class="flex flex-wrap items-center justify-between gap-3 px-5 py-3 bg-brand-gray/70 border-b border-gray-100 text-xs">
          <span class="text-gray-500">訂單編號 <b class="font-mono text-brand-black">{{ o.orderNo }}</b></span>
          <span class="text-gray-400">建立於 {{ formatDateTime(o.createdAt) }}</span>
        </div>
        <div class="p-5 grid grid-cols-1 md:grid-cols-12 gap-4 items-center">
          <div class="md:col-span-5"><CarCell v-if="o.car" :car="o.car" /></div>
          <div class="md:col-span-4 grid grid-cols-2 gap-3 text-sm">
            <div><p class="text-xs text-gray-400">訂金</p><p class="font-bold">{{ formatPrice(o.depositAmount) }}</p></div>
            <div><p class="text-xs text-gray-400">{{ o.paymentStatus === 'Paid' ? '付款時間' : '付款方式' }}</p><p class="font-semibold">{{ o.paymentStatus === 'Paid' ? formatDateTime(o.paidAt) : (o.paymentMethod ?? '—') }}</p></div>
          </div>
          <div class="md:col-span-3 flex flex-wrap md:flex-col md:items-end items-center gap-2">
            <span :class="PAYMENT_STATUS[o.paymentStatus].cls" class="inline-flex items-center px-2.5 py-0.5 rounded-full border text-[11px] font-semibold whitespace-nowrap">{{ PAYMENT_STATUS[o.paymentStatus].label }}</span>
            <template v-if="o.paymentStatus === 'Pending'">
              <button type="button" class="px-4 py-2 rounded-xl bg-brand-accent hover:bg-red-700 text-white text-xs font-semibold whitespace-nowrap">繼續付款</button>
              <span v-if="remainingMinutes(o.expiresAt) !== null" class="text-[11px] text-amber-700">剩 {{ remainingMinutes(o.expiresAt) }} 分鐘，逾時自動取消</span>
            </template>
            <RouterLink v-if="o.paymentStatus === 'Paid'" to="/payment/result" class="text-xs font-semibold text-gray-600 hover:text-brand-black underline underline-offset-2">付款明細</RouterLink>
          </div>
        </div>
      </div>
    </div>
  </SectionCard>
</template>
