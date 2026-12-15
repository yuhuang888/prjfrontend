<script setup>
import { Timer, ShieldCheck, Calculator, ExternalLink } from 'lucide-vue-next'
import { useDeposit } from '@/composables/useDeposit'
import BaseModal from '@/components/common/BaseModal.vue'
import ModalHeader from '@/components/common/ModalHeader.vue'
import CarSummary from '@/components/car/CarSummary.vue'
import { DEPOSIT_RATE } from '@/constants'
import { depositOf, formatPrice } from '@/utils/format'
const { checkout, submitting, error } = useDeposit()
defineEmits(['close'])
defineProps({ open: { type: Boolean, required: true }, car: { type: Object, required: true } })
</script>

<template>
  <BaseModal :open="open" @close="!submitting && $emit('close')">
    <ModalHeader kicker="線上付訂" title="付訂保留這台車" description="付款完成後，車輛會為你保留，分店會聯繫你安排後續簽約與交車。" />
    <div class="space-y-5">
      <CarSummary :car="car" />
      <div class="rounded-2xl border border-gray-200 divide-y divide-gray-100 text-sm">
        <div class="flex justify-between px-5 py-3.5"><span class="text-gray-500">車輛售價</span><span class="font-semibold">{{ formatPrice(car.sellingPrice) }}</span></div>
        <div class="flex justify-between px-5 py-3.5"><span class="text-gray-500">訂金比例</span><span class="font-semibold">{{ DEPOSIT_RATE * 100 }}%</span></div>
        <div class="flex justify-between items-baseline px-5 py-4 bg-brand-gray/60"><span class="font-semibold">應付訂金</span><span class="text-2xl font-bold text-brand-accent">{{ formatPrice(depositOf(car)) }}</span></div>
      </div>
      <ul class="space-y-2 text-sm text-gray-600">
        <li class="flex gap-2"><Timer class="w-4 h-4 text-brand-accent shrink-0 mt-0.5" /><span>建立訂單後，車輛會暫時保留 <b class="text-brand-black">15 分鐘</b>，請在時間內完成付款。</span></li>
        <li class="flex gap-2"><ShieldCheck class="w-4 h-4 text-brand-accent shrink-0 mt-0.5" />付款頁面由綠界科技提供，好車行不會取得你的信用卡資料。</li>
        <li class="flex gap-2"><Calculator class="w-4 h-4 text-brand-accent shrink-0 mt-0.5" />訂金金額由系統依售價計算。</li>
      </ul>
      <p v-if="error" role="alert" class="text-sm text-red-700">{{ error }}</p>
      <button type="button" :disabled="submitting" @click="checkout(car)" class="disabled:opacity-60 w-full py-4 rounded-xl bg-brand-accent hover:bg-red-700 text-white font-bold text-sm transition-colors shadow-lg flex items-center justify-center gap-2">
        {{ submitting ? '正在建立訂單…' : '前往綠界信用卡付款' }}<ExternalLink class="w-4 h-4" />
      </button>
    </div>
  </BaseModal>
</template>
