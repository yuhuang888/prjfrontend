<script setup>
import { onMounted, ref } from 'vue'
import { Pencil, Plus, Trash2 } from 'lucide-vue-next'
import SectionCard from '@/components/common/SectionCard.vue'
import AlertBox from '@/components/common/AlertBox.vue'
import ConfirmDialog from '@/components/common/ConfirmDialog.vue'
import { cancelTradeIn, getMyTradeIns } from '@/api/tradeIns'
import { formatDateTime, formatMileageWan, formatPriceWan } from '@/utils/format'

const tradeIns = ref([])
const loading = ref(true)
const error = ref('')
const successMessage = ref('')
const tradeInToCancel = ref(null)
const cancelling = ref(false)

async function loadTradeIns() {
  const result = await getMyTradeIns()
  const items = Array.isArray(result) ? result : result?.data
  if (!Array.isArray(items)) throw new Error('賣車申請 API 回傳格式不正確。')
  tradeIns.value = items
}

onMounted(async () => {
  try {
    await loadTradeIns()
  } catch (cause) {
    error.value = cause.message || '載入賣車申請失敗，請稍後再試。'
  } finally {
    loading.value = false
  }
})

function statusClass(status) {
  if (status === '已完成' || status === 'Accepted' || status === 'Approved') return 'bg-emerald-50 text-emerald-700 border-emerald-100'
  if (status === '已拒絕' || status === 'Rejected') return 'bg-red-50 text-red-700 border-red-100'
  if (status === 'Cancelled' || status === 'Canceled' || status === '已取消') return 'bg-gray-100 text-gray-600 border-gray-200'
  return 'bg-amber-50 text-amber-700 border-amber-100'
}

function imageUrl(url) {
  if (!url) return ''
  if (/^https?:\/\//i.test(url)) return url
  return url.startsWith('/') ? url : `/${url}`
}

function isPending(status) {
  if (!status) return true
  const normalized = String(status).trim().toLowerCase()
  return ['pending', '審核中', '待審核', '申請中', '待處理'].includes(normalized)
}

async function confirmCancellation() {
  if (!tradeInToCancel.value || cancelling.value) return
  const id = Number(tradeInToCancel.value.id)
  if (!Number.isInteger(id) || id <= 0) {
    error.value = '賣車申請資料缺少有效的編號，無法取消。'
    tradeInToCancel.value = null
    return
  }
  cancelling.value = true
  error.value = ''
  successMessage.value = ''
  try {
    await cancelTradeIn(id)
    tradeInToCancel.value = null
    await loadTradeIns()
    successMessage.value = '賣車申請已取消。'
  } catch (cause) {
    error.value = cause.message || '取消賣車申請失敗，請稍後再試。'
  } finally {
    cancelling.value = false
  }
}
</script>

<template>
  <SectionCard title="賣車申請" description="填寫你的車輛資料並上傳照片，分店估價後會與你聯繫。">
    <template #action>
      <RouterLink to="/member/trade-ins/new" class="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-brand-accent hover:bg-red-700 text-white text-sm font-semibold self-start"><Plus class="w-4 h-4" />新增賣車申請</RouterLink>
    </template>
    <AlertBox v-if="error" class="mb-4">{{ error }}</AlertBox>
    <p v-if="successMessage" role="status" class="mb-4 text-sm text-green-700">{{ successMessage }}</p>
    <div v-if="loading" class="py-8 text-sm text-gray-500">正在載入賣車申請…</div>
    <p v-else-if="!tradeIns.length && !error" class="py-8 text-sm text-gray-500">目前沒有賣車申請。</p>
    <div v-else class="divide-y divide-gray-100">
      <div v-for="t in tradeIns" :key="t.id" class="py-5 first:pt-0 last:pb-0 grid grid-cols-1 md:grid-cols-12 gap-4 items-center">
        <div class="md:col-span-5 flex items-center gap-4">
          <div class="grid grid-cols-2 gap-1 w-28 shrink-0">
            <img v-for="(u, index) in (t.imageUrls ?? []).slice(0, 4)" :key="`${u}-${index}`" :src="imageUrl(u)" alt="" class="w-full h-9 object-cover rounded-md bg-gray-100" />
          </div>
          <div class="min-w-0">
            <p class="text-[11px] font-bold tracking-[0.16em] text-gray-400 uppercase">{{ t.brand }}</p>
            <p class="font-bold truncate">{{ t.model }}</p>
            <p class="text-xs text-gray-500 mt-0.5">{{ (t.imageUrls ?? []).length }} 張照片</p>
          </div>
        </div>
        <div class="md:col-span-5 grid grid-cols-3 gap-3 text-sm">
          <div><p class="text-xs text-gray-400">年份</p><p class="font-semibold">{{ t.productionYear }}</p></div>
          <div><p class="text-xs text-gray-400">里程</p><p class="font-semibold">{{ formatMileageWan(t.mileage) }}</p></div>
          <div><p class="text-xs text-gray-400">期望價格</p><p class="font-bold">{{ formatPriceWan(t.expectedPrice) }}</p></div>
          <p class="col-span-3 text-xs text-gray-400">送出於 {{ formatDateTime(t.createdAt) }}</p>
        </div>
        <div class="md:col-span-2 flex md:flex-col items-start md:items-end gap-3">
          <span :class="statusClass(t.status)" class="inline-flex items-center px-2.5 py-0.5 rounded-full border text-[11px] font-semibold whitespace-nowrap">
            {{ t.status || '審核中' }}
          </span>
          <div v-if="isPending(t.status)" class="flex items-center gap-3">
            <RouterLink :to="`/member/trade-ins/${t.id}/edit`" class="inline-flex items-center gap-1 text-xs font-semibold text-brand-black hover:text-brand-accent">
              <Pencil class="w-3.5 h-3.5" />修改
            </RouterLink>
            <button type="button" :disabled="cancelling" class="inline-flex items-center gap-1 text-xs font-semibold text-red-600 hover:text-red-800 disabled:opacity-50" @click="tradeInToCancel = t">
              <Trash2 class="w-3.5 h-3.5" />取消
            </button>
          </div>
        </div>
      </div>
    </div>
  </SectionCard>
  <ConfirmDialog
    :open="Boolean(tradeInToCancel)"
    title="取消這筆賣車申請？"
    confirm-text="確認取消"
    :busy="cancelling"
    @cancel="tradeInToCancel = null"
    @confirm="confirmCancellation"
  >
    <template v-if="tradeInToCancel">
      確定要取消 {{ tradeInToCancel.brand }} {{ tradeInToCancel.model }} 的賣車申請嗎？
    </template>
  </ConfirmDialog>
</template>
