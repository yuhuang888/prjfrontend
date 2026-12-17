<script setup>
import { useRoute } from 'vue-router'
import { CircleCheck, CircleAlert } from 'lucide-vue-next'
import { carTitle, formatDateTime, formatPrice } from '@/utils/format'
import { useOrder } from '@/composables/useOrders'

const route = useRoute()
const { order, loading, error, reload, notice } = useOrder(() => route.query.orderId)
</script>

<template>
  <main class="pt-20 min-h-screen">
    <div class="max-w-xl mx-auto px-4 py-12 sm:py-20">
      <div class="bg-white rounded-2xl p-8 sm:p-10 shadow-sm border border-gray-100 text-center">
        <p v-if="loading" role="status"><span class="mx-auto block h-5 w-5 rounded-full border-2 border-current border-t-transparent motion-safe:animate-spin" aria-hidden="true"></span><span class="sr-only">正在載入訂單明細…</span></p>
        <div v-else-if="error" role="alert">
          {{ error }}
          <button type="button" class="ml-2 underline" @click="reload">重新載入</button>
        </div>
        <template v-else-if="order">
          <div :class="order.status.cls" class="w-16 h-16 rounded-full flex items-center justify-center mx-auto mb-5">
            <component :is="order.paid ? CircleCheck : CircleAlert" class="w-9 h-9" />
          </div>
          <p v-if="order.sandbox" class="mb-2 text-amber-700">綠界測試訂單，未實際扣款</p>
          <h1 class="text-2xl sm:text-3xl font-bold">{{ order.status.label }}</h1>
          <p v-if="notice" role="alert" class="mt-3 text-amber-700">{{ notice }}</p>
          <p v-if="order.pending" class="mt-3 text-sm text-gray-600">若已完成付款，請稍後再查詢，請勿重複付款。</p>
          <p v-if="order.status.label === '已收款待人工確認'" class="mt-3 text-sm text-amber-700">車輛保留已失效，請聯絡分店確認款項。</p>
          <button type="button" class="text-sm text-gray-600 underline mt-3" @click="reload">重新查詢付款狀態</button>
          <dl class="mt-8 rounded-2xl border border-gray-200 divide-y divide-gray-100 text-sm text-left">
            <div class="flex justify-between gap-4 px-5 py-3.5"><dt class="text-gray-500">訂單編號</dt><dd class="font-mono font-semibold">{{ order.orderNo }}</dd></div>
            <div class="flex justify-between gap-4 px-5 py-3.5"><dt class="text-gray-500">車輛</dt><dd class="font-semibold text-right">{{ carTitle(order) }}</dd></div>
            <div class="flex justify-between gap-4 px-5 py-3.5"><dt class="text-gray-500">訂金</dt><dd class="font-semibold">{{ formatPrice(order.depositAmount) }}</dd></div>
            <div class="flex justify-between gap-4 px-5 py-3.5"><dt class="text-gray-500">付款方式</dt><dd class="font-semibold">{{ order.paymentMethod }}</dd></div>
            <div v-if="order.paidAt" class="flex justify-between gap-4 px-5 py-3.5"><dt class="text-gray-500">付款時間</dt><dd class="font-semibold">{{ formatDateTime(order.paidAt) }}</dd></div>
          </dl>
        </template>
        <div class="grid grid-cols-1 sm:grid-cols-2 gap-3 mt-8">
          <RouterLink to="/member/orders" class="py-3.5 rounded-xl bg-brand-black hover:bg-brand-accent text-white text-sm font-semibold transition-colors">查看我的訂單</RouterLink>
          <RouterLink to="/cars" class="py-3.5 rounded-xl border border-gray-300 hover:bg-brand-gray text-sm font-semibold">繼續逛車</RouterLink>
        </div>
      </div>
    </div>
  </main>
</template>
