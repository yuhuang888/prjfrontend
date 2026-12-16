import { computed, ref, watch } from 'vue'
import { currentMember } from './useAuth'
import { PAYMENT_STATUS } from '@/constants'
import { depositOf, primaryImage } from '@/utils/format'

// 每個會員各自保存模擬訂單。登出只清空畫面，保留本機紀錄。
const storageKey = computed(() => {
  const email = currentMember.value?.email?.trim()
  return email ? 'haoche.demoOrders.v1:' + email : null
})
const orders = ref([])
export const orderStorageWarning = ref('')

function readOrders(key) {
  const rows = JSON.parse(localStorage.getItem(key) ?? '[]')
  if (!Array.isArray(rows)) throw new Error('訂單格式錯誤')
  return rows.filter(o =>
    typeof o?.id === 'string' && o.id.startsWith('DEMO-') &&
    typeof o.paid === 'boolean' && Number.isFinite(o.depositAmount) &&
    Number.isFinite(Date.parse(o.createdAt)) &&
    (!o.paid || Number.isFinite(Date.parse(o.paidAt)))
  )
}

watch(storageKey, key => {
  orders.value = []
  orderStorageWarning.value = ''
  if (!key) return
  try {
    orders.value = readOrders(key)
  } catch {
    orderStorageWarning.value = '無法讀取此瀏覽器的訂單紀錄。'
  }
}, { immediate: true, flush: 'sync' })

export function recordDemoOrder(car, paid) {
  const now = new Date()
  const id = 'DEMO-' + now.getTime()
  const order = {
    id, orderNo: id, createdAt: now.toISOString(),
    carId: car.id, brand: car.brand, model: car.model,
    productionYear: car.productionYear, imageUrl: primaryImage(car),
    depositAmount: depositOf(car), paymentMethod: '綠界信用卡（模擬）',
    paid, paidAt: paid ? now.toISOString() : null,
  }

  try {
    const key = storageKey.value
    if (!key) throw new Error('沒有登入會員')
    // 寫入前重新讀取，保留其他分頁剛新增的訂單。
    const next = [order, ...readOrders(key)]
    localStorage.setItem(key, JSON.stringify(next))
    orders.value = next
    orderStorageWarning.value = ''
  } catch {
    orders.value.unshift(order)
    orderStorageWarning.value = '無法儲存訂單，重新整理後可能遺失本次紀錄。'
  }
  return id
}

// 樣式沿用目前的狀態設定，不寫入瀏覽器。
const displayOrders = computed(() => orders.value.map(order => ({
  ...order,
  status: PAYMENT_STATUS[order.paid ? 'Paid' : 'Failed'],
})))

export function useOrders() {
  return { orders: displayOrders, count: computed(() => orders.value.length) }
}

export function useOrder(orderId) {
  return computed(() => displayOrders.value.find(order => order.id === orderId()))
}
