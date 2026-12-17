<script setup>
import { CreditCard, ChevronRight, LoaderCircle, ShieldCheck, Wifi } from 'lucide-vue-next'
import { useDeposit } from '@/composables/useDeposit'
import BaseModal from '@/components/common/BaseModal.vue'
import CarSummary from '@/components/car/CarSummary.vue'
import { DEPOSIT_RATE } from '@/constants'
import { depositOf, formatPrice, carTitle } from '@/utils/format'

const { step, approved, checkout } = useDeposit()
defineEmits(['close'])
defineProps({ open: Boolean, car: { type: Object, required: true } })
</script>

<template>
  <BaseModal :open="open" @close="$emit('close')">
    <div class="text-emerald-800 text-xs font-bold tracking-widest flex gap-2 items-center mb-5">
      <ShieldCheck class="w-4" /> 綠界金流 · 不會扣款或保留車輛
    </div>
    <ol class="grid grid-cols-3 gap-2 mb-6 text-xs font-semibold">
      <li v-for="(label, i) in ['確認訂金', '信用卡付款', '授權結果']" :key="label"
        class="border-t-4 pt-2" :class="i < step ? 'border-emerald-600 text-emerald-800' : 'text-gray-400'">
        0{{ i + 1 }}　{{ label }}
      </li>
    </ol>
    <div v-if="step === 3" role="status" class="text-center py-16">
      <LoaderCircle class="animate-spin text-emerald-600 w-12 h-12 mx-auto mb-5" />
      <h2 class="font-bold text-xl">正在請求銀行授權…</h2>
      <p class="text-gray-500 mt-3">{{ carTitle(car) }} · {{ formatPrice(depositOf(car)) }}</p>
    </div>
    <template v-else>
      <div v-if="step === 1" class="space-y-5">
        <h2 class="font-bold text-2xl">確認車輛與訂金</h2>
        <CarSummary :car="car" />
        <p class="text-sm text-gray-600">車輛售價 {{ formatPrice(car.sellingPrice) }} × 訂金比例 {{ DEPOSIT_RATE * 100 }}%</p>
      </div>
      <div v-else class="space-y-4">
        <div class="relative overflow-hidden rounded-2xl bg-gradient-to-br from-emerald-700 to-emerald-950 text-white p-5 shadow-lg">
          <div class="absolute w-72 h-72 rounded-full border-[36px] border-white/10 -right-28 -top-20"></div>
          <div class="flex justify-between font-bold"><span>好車行　｜　展示卡</span><Wifi class="rotate-90" /></div>
          <div class="my-5 font-mono sm:text-xl tracking-widest">•••• •••• •••• 0428</div>
          <div class="flex justify-between text-xs tracking-widest"><span>DEMO ONLY</span><b>VISA</b></div>
        </div>
        <p class="text-sm">{{ carTitle(car) }} · 信用卡一次付清</p>
        <fieldset>
          <legend class="text-gray-500 text-xs mb-2">選擇模擬授權結果</legend>
          <div class="flex gap-2">
            <label v-for="ok in [true, false]" :key="String(ok)" class="flex-1 text-center border rounded-xl py-3 text-sm cursor-pointer"
              :class="approved === ok ? 'border-emerald-600 bg-emerald-50 text-emerald-900' : ''">
              <input type="radio" v-model="approved" :value="ok" class="accent-emerald-700 mr-1" />
              {{ ok ? '授權成功' : '授權失敗' }}
            </label>
          </div>
        </fieldset>
      </div>
      <div class="flex items-center justify-between border-t mt-5 py-5">
        <b>應付訂金</b><strong class="text-2xl">{{ formatPrice(depositOf(car)) }}</strong>
      </div>
      <button type="button" class="w-full p-4 rounded-xl text-white font-bold flex items-center justify-center gap-2"
        :class="step === 1 ? 'bg-brand-accent hover:bg-red-800' : 'bg-emerald-700 hover:bg-emerald-800'"
        @click="step === 1 ? step = 2 : checkout(car)">
        <CreditCard class="w-5" />{{ step === 1 ? '前往綠界付款' : '確認付款' }}<ChevronRight class="w-4" />
      </button>
      <button class="w-full text-sm text-gray-600 mt-4" @click="step === 1 ? $emit('close') : step = 1">
        {{ step === 1 ? '取消付訂' : '返回確認訂金' }}
      </button>
    </template>
  </BaseModal>
</template>
