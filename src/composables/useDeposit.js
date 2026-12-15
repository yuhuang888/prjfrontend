import { ref } from 'vue'
import { createOrder } from '@/api/orders'
import { depositOf } from '@/utils/format'

const checkoutUrls = [
  'https://payment-stage.ecpay.com.tw/Cashier/AioCheckOut/V5',
  'https://payment.ecpay.com.tw/Cashier/AioCheckOut/V5',
]

export function useDeposit() {
  const submitting = ref(false)
  const error = ref('')

  async function checkout(car) {
    if (submitting.value) return
    submitting.value = true
    error.value = ''
    try {
      const amount = depositOf(car)
      const { action, fields, sandbox } = await createOrder(car.id, amount)
      if (action !== checkoutUrls[sandbox ? 0 : 1] || Number(fields.TotalAmount) !== amount) {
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

  return { checkout, submitting, error }
}
