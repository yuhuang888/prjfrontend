<script setup>
import { computed, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import BaseModal from '@/components/common/BaseModal.vue'
import ModalHeader from '@/components/common/ModalHeader.vue'
import CarSummary from '@/components/car/CarSummary.vue'
import AlertBox from '@/components/common/AlertBox.vue'
import { createOffer } from '@/api/offers'
import { formatPrice } from '@/utils/format'
// 線上議價：Offers（OfferPrice 必須大於 0 且低於售價；同一台車只能有一筆審核中）
const props = defineProps({ open: { type: Boolean, required: true }, car: { type: Object, required: true }, showErrors: Boolean })
const route = useRoute()
const router = useRouter()
const offerPrice = ref('')
const submitting = ref(false)
const error = ref('')
const success = ref('')

const validOffer = computed(() => {
  const price = Number(offerPrice.value)
  return Number.isFinite(price) && price > 0 && price < Number(props.car?.sellingPrice)
})

watch(() => props.open, (open) => {
  if (!open) return
  offerPrice.value = ''
  error.value = ''
  success.value = ''
})

function closeModal() {
  const query = { ...route.query }
  delete query.modal
  return router.replace({ path: route.path, query, hash: route.hash })
}

async function submitOffer() {
  error.value = ''
  success.value = ''
  if (!validOffer.value) {
    error.value = '出價必須高於 0 且低於售價。'
    return
  }
  submitting.value = true
  try {
    await createOffer({ carId: Number(props.car.id), offerPrice: Number(offerPrice.value) })
    success.value = '議價已送出，可至會員中心查看紀錄。'
  } catch (cause) {
    error.value = cause.message || '送出議價失敗，請稍後再試。'
  } finally {
    submitting.value = false
  }
}
</script>

<template>
  <BaseModal :open="open" @close="closeModal">
    <ModalHeader kicker="線上議價" title="提出你的期望價格" description="送出後狀態為「審核中」，分店會在確認後與你聯繫。" />
    <form class="space-y-5" novalidate @submit.prevent="submitOffer">
      <CarSummary :car="car" />
      <div>
        <label for="of-price" class="form-label">我的出價（元） <span class="text-brand-accent">*</span></label>
        <div class="relative">
          <span class="absolute left-4 top-1/2 -translate-y-1/2 text-sm font-semibold text-gray-400">NT$</span>
          <input id="of-price" v-model.number="offerPrice" type="number" min="1" step="1000" :placeholder="String(car.sellingPrice - 30000)" :class="{ 'is-invalid': showErrors || (offerPrice !== '' && !validOffer) }" class="form-input pl-14 text-lg font-bold" />
        </div>
        <p v-if="showErrors" class="form-error">出價必須低於售價</p>
        <p v-else class="form-hint">必須低於售價 {{ formatPrice(car.sellingPrice) }}</p>
      </div>
      <AlertBox v-if="error">{{ error }}</AlertBox>
      <p v-if="success" role="status" class="p-3 rounded-xl bg-green-50 text-green-700 text-sm">{{ success }}</p>
      <button type="submit" :disabled="submitting || Boolean(success)" class="w-full py-4 rounded-xl bg-brand-black hover:bg-gray-800 disabled:opacity-50 text-white font-bold text-sm transition-colors shadow-lg">
        {{ submitting ? '送出中…' : success ? '已送出議價' : '送出議價' }}
      </button>
    </form>
  </BaseModal>
</template>
