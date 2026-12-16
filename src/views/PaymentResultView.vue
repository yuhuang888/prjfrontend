<script setup>
import { useRoute } from 'vue-router'
import { CircleCheck, CircleAlert } from 'lucide-vue-next'
import { carTitle, formatDateTime, formatPrice } from '@/utils/format'
import { useOrder, orderStorageWarning } from '@/composables/useOrders'

const route = useRoute()
const order = useOrder(() => route.query.orderId)
</script>

<template>
  <main class="pt-20 min-h-screen">
    <div class="max-w-xl mx-auto px-4 py-12 sm:py-20">
      <div class="bg-white rounded-2xl p-8 sm:p-10 shadow-sm border border-gray-100 text-center">
        <p v-if="orderStorageWarning" role="alert" class="mb-4 text-sm text-amber-800">{{ orderStorageWarning }}</p>
        <p v-if="!order">找不到這筆模擬訂單，請確認登入帳號及使用的瀏覽器。</p>
        <template v-else>
          <div :class="order.status.cls" class="w-16 h-16 rounded-full flex items-center justify-center mx-auto mb-5">
            <component :is="order.paid ? CircleCheck : CircleAlert" class="w-9 h-9" />
          </div>
          <h1 class="text-2xl sm:text-3xl font-bold">{{ order.paid ? '訂金付款成功' : '付款失敗' }}</h1>
          <p class="mt-3 text-sm text-gray-600">{{ order.paid ? '保留成功，實際車況維持不變。' : '銀行拒絕授權，請重新付訂。' }}</p>
          <RouterLink v-if="!order.paid" :to="'/cars/' + order.carId + '?modal=deposit'" class="inline-block mt-4 text-brand-accent underline">重新付訂</RouterLink>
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
