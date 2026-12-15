<script setup>
import { inject } from 'vue'
import SectionCard from '@/components/common/SectionCard.vue'
import CarCell from '@/components/car/CarCell.vue'
import { formatDateTime, formatPrice } from '@/utils/format'

const { orders, loading, error, reload } = inject('memberOrders')
</script>

<template>
  <SectionCard title="我的訂單" description="查看線上付訂的訂單與付款狀態。">
    <p v-if="loading" role="status">正在載入訂單…</p>
    <div v-else-if="error" role="alert">
      {{ error }}
      <button type="button" class="ml-2 underline" @click="reload">重新載入</button>
    </div>
    <p v-else-if="!orders?.length" class="text-gray-500">目前沒有訂單。</p>
    <div v-else class="space-y-4">
      <div v-for="o in orders" :key="o.id" :class="o.pending ? 'border-amber-200' : 'border-gray-200'" class="rounded-2xl border overflow-hidden">
        <div class="flex flex-wrap items-center justify-between gap-3 px-5 py-3 bg-brand-gray/70 border-b border-gray-100 text-xs">
          <span class="text-gray-500"><span v-if="o.sandbox" class="text-amber-700">測試訂單 · </span>訂單編號 <b class="font-mono text-brand-black">{{ o.orderNo }}</b></span>
          <span class="text-gray-400">建立於 {{ formatDateTime(o.createdAt) }}</span>
        </div>
        <div class="p-5 grid grid-cols-1 md:grid-cols-12 gap-4 items-center">
          <div class="md:col-span-5">
            <CarCell
              :car="{ id: o.carId, brand: o.brand, model: o.model, images: [{ imageUrl: o.imageUrl }] }"
              :sub="o.productionYear + ' 年式'"
            />
          </div>
          <div class="md:col-span-4 grid grid-cols-2 gap-3 text-sm">
            <div><p class="text-xs text-gray-400">訂金</p><p class="font-bold">{{ formatPrice(o.depositAmount) }}</p></div>
            <div><p class="text-xs text-gray-400">{{ o.paid ? '付款時間' : '付款方式' }}</p><p class="font-semibold">{{ o.paid ? formatDateTime(o.paidAt) : (o.paymentMethod ?? '—') }}</p></div>
          </div>
          <div class="md:col-span-3 flex flex-wrap md:flex-col md:items-end items-center gap-2">
            <span :class="o.status.cls" class="px-2.5 py-0.5 rounded-full border text-xs font-semibold">{{ o.status.label }}</span>
            <RouterLink
              :to="{ name: 'payment-result', query: { orderId: o.id } }"
              class="text-xs font-semibold text-gray-600 hover:text-brand-black underline underline-offset-2"
            >查看明細</RouterLink>
          </div>
        </div>
      </div>
    </div>
  </SectionCard>
</template>
