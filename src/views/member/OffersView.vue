<script setup>
import { onMounted, ref } from 'vue'
import SectionCard from '@/components/common/SectionCard.vue'
import CarCell from '@/components/car/CarCell.vue'
import AlertBox from '@/components/common/AlertBox.vue'
import { getCarDetail, normalizeCar } from '@/api/cars'
import { getMyOffers } from '@/api/offers'
import { formatDateTime, formatPriceWan } from '@/utils/format'

const list = ref([])
const loading = ref(true)
const error = ref('')

onMounted(async () => {
  try {
    const result = await getMyOffers()
    const items = Array.isArray(result) ? result : result?.data
    if (!Array.isArray(items)) throw new Error('議價 API 回傳格式不正確。')

    const uniqueCarIds = [...new Set(items.map((item) => Number(item.carId)).filter((id) => Number.isInteger(id) && id > 0))]
    const cars = await Promise.all(uniqueCarIds.map(async (id) => [id, normalizeCar(await getCarDetail(id))]))
    const carsById = Object.fromEntries(cars.map(([id, car]) => [String(id), car]))
    list.value = items.map((item) => ({ ...item, car: carsById[String(item.carId)] })).filter((item) => item.car)
  } catch (cause) {
    error.value = cause.message || '載入議價紀錄失敗，請稍後再試。'
  } finally {
    loading.value = false
  }
})

function statusClass(status) {
  if (status === '已取消') return 'bg-gray-100 text-gray-600 border-gray-200'
  if (status === '已接受' || status === 'Accepted') return 'bg-emerald-50 text-emerald-700 border-emerald-100'
  if (status === '已拒絕' || status === 'Rejected') return 'bg-red-50 text-red-700 border-red-100'
  return 'bg-amber-50 text-amber-700 border-amber-100'
}
</script>

<template>
  <SectionCard title="議價紀錄" description="出價必須低於售價；每台車同時只能有一筆審核中的議價。">
    <div v-if="loading" class="py-8 text-sm text-gray-500">正在載入議價紀錄…</div>
    <AlertBox v-else-if="error">{{ error }}</AlertBox>
    <p v-else-if="!list.length" class="py-8 text-sm text-gray-500">目前沒有議價紀錄。</p>
    <div v-else class="divide-y divide-gray-100">
      <div v-for="o in list" :key="o.id" class="py-5 first:pt-0 last:pb-0 grid grid-cols-1 md:grid-cols-12 gap-4 items-center">
        <div class="md:col-span-5"><CarCell :car="o.car" /></div>
        <div class="md:col-span-5 grid grid-cols-3 gap-3 text-sm">
          <div><p class="text-xs text-gray-400">售價</p><p class="font-semibold text-gray-500 line-through decoration-gray-300">{{ formatPriceWan(o.car.sellingPrice) }}</p></div>
          <div><p class="text-xs text-gray-400">我的出價</p><p class="font-bold">{{ formatPriceWan(o.offerPrice) }}</p></div>
          <div><p class="text-xs text-gray-400">差額</p><p class="font-semibold text-brand-accent">{{ o.offerPrice <= o.car.sellingPrice ? '-' : '+' }}{{ formatPriceWan(Math.abs(o.car.sellingPrice - o.offerPrice)) }}</p></div>
          <p class="col-span-3 text-xs text-gray-400">送出於 {{ formatDateTime(o.createdAt) }}</p>
        </div>
        <div class="md:col-span-2 md:text-right">
          <span :class="statusClass(o.status)" class="inline-flex items-center px-2.5 py-0.5 rounded-full border text-[11px] font-semibold whitespace-nowrap">
            {{ o.status || '待確認' }}
          </span>
        </div>
      </div>
    </div>
  </SectionCard>
</template>
