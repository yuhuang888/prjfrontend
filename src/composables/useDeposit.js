import { ref } from 'vue'
import { createOrder, resumePayment } from '@/api/orders'
import { depositOf } from '@/utils/format'

const stageUrl = 'https://payment-stage.ecpay.com.tw/Cashier/AioCheckOut/V5'

export function useDeposit() {
  const submitting = ref(false)
  const error = ref('')

  function checkout(car) {
    const amount = depositOf(car)
    return submit(() => createOrder(car.id, amount), amount)
  }

  function resume(order) {
    return submit(() => resumePayment(order.id), order.depositAmount, order.id)
  }

  async function submit(load, amount, orderId) {
    if (submitting.value) return
    submitting.value = true
    error.value = ''
    try {
      const { id, action, fields, sandbox, settled } = await load()
      if (orderId && id !== orderId) throw new Error('訂單編號不符，請重新整理。')
      if (settled) {
        submitting.value = false
        return true
      }
      if (sandbox !== true || action !== stageUrl || fields?.MerchantID !== '3002607' || Number(fields.TotalAmount) !== amount) {
        throw new Error('付款資料不符，請至我的訂單確認。')
      }
      const form = document.createElement('form')
      form.method = 'POST'
      form.action = action
      form.acceptCharset = 'UTF-8'
      for (const [name, value] of Object.entries(fields)) {
        const input = document.createElement('input')
        input.type = 'hidden'
        input.name = name
        input.value = value
        form.append(input)
      }
      document.body.append(form)
      form.submit()
      form.remove()
    } catch (e) {
      error.value = e.status === 401 ? '請重新登入後再試。' : e.message
      submitting.value = false
    }
  }

  return { checkout, resume, submitting, error }
}
