import { ref, onUnmounted } from 'vue'
import { useRouter } from 'vue-router'
import { recordDemoOrder } from './useOrders'

export function useDeposit() {
  const router = useRouter()
  const step = ref(1)
  const approved = ref(true)
  let timer

  function checkout(car) {
    if (step.value !== 2) return
    step.value = 3
    timer = setTimeout(() => {
      const orderId = recordDemoOrder(car, approved.value)
      router.replace({ name: 'payment-result', query: { orderId } })
    }, 1600)
  }

  onUnmounted(() => clearTimeout(timer))
  return { step, approved, checkout }
}
