import { computed, ref, watch } from 'vue'
import { currentMember } from './useAuth'
import { getMyOrders, getOrder, refreshPayment } from '@/api/orders'
import { PAYMENT_STATUS } from '@/constants'

function withStatus(order) {
  const key = { 已付款: 'Paid', 未付款: 'Pending', 待付款: 'Pending', 付款失敗: 'Failed', 已逾期: 'Expired' }[order.paymentStatus] ?? order.paymentStatus
  const status = PAYMENT_STATUS[key] ?? { label: order.paymentStatus || '狀態未知', cls: 'bg-gray-100 text-gray-600' }
  return { ...order, sandbox: order.paymentMethod === '綠界信用卡' && order.orderNo?.startsWith('HCT'), status, paid: key === 'Paid', pending: key === 'Pending' }
}

function useOrderQuery(load, source) {
  const data = ref(null)
  const loading = ref(false)
  const error = ref('')
  let version = 0

  async function reload() {
    const requestId = ++version
    data.value = null
    error.value = ''
    loading.value = true
    try {
      if (!currentMember.value) throw new Error('請先登入會員')
      const result = await load()
      if (version === requestId) data.value = result
    } catch (e) {
      if (version === requestId) error.value = e.status === 401 ? '請重新登入會員' : e.message
    } finally {
      if (version === requestId) loading.value = false
    }
  }

  watch(source, reload, { immediate: true })
  return { data, loading, error, reload }
}

export function useOrders() {
  const { data, ...state } = useOrderQuery(async () => {
    const list = await getMyOrders()
    if (!Array.isArray(list)) throw new Error('無法讀取訂單清單')
    return list.map(withStatus)
  }, currentMember)
  return { ...state, orders: data, count: computed(() => data.value?.length) }
}

export function useOrder(orderId) {
  const notice = ref('')
  const { data, ...state } = useOrderQuery(async () => {
    notice.value = ''
    const id = orderId()
    if (typeof id !== 'string' || !/^[1-9]\d*$/.test(id) || Number(id) > 2147483647) {
      throw new Error('請從「我的訂單」選擇要查看的訂單')
    }
    let order = await getOrder(id)
    if (!order || order.id !== Number(id)) throw new Error('找不到此訂單')
    if (order.paymentMethod === '綠界信用卡' && !order.paidAt && order.paymentStatus === '未付款') {
      try {
        const { confirmed } = await refreshPayment(id)
        const latest = await getOrder(id)
        if (latest?.id === Number(id)) order = latest
        if (!confirmed && !order.paidAt && orderId() === id) {
          notice.value = '尚未取得綠界的最終付款結果，請稍後再查詢。'
        }
      } catch {
        if (orderId() === id) notice.value = '綠界暫時無法查詢，以下為上次的付款狀態。'
      }
    }
    return withStatus(order)
  }, [currentMember, orderId])
  return { ...state, order: data, notice }
}
