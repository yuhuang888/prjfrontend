<script setup>
import { inject } from 'vue'
import { Heart, ArrowRight } from 'lucide-vue-next'
import SectionCard from '@/components/common/SectionCard.vue'
import StatusBadge from '@/components/common/StatusBadge.vue'
import EmptyState from '@/components/common/EmptyState.vue'
import { CAR_STATUS } from '@/constants'
import { formatDate, formatMileageWan, formatPrice } from '@/utils/format'

const {
  list,
  loading,
  errorMessage,
  loadFavorites,
  pendingIds: removingIds,
  actionError: removeError,
  removeFromFavorites: handleRemove,
} = inject('memberFavorites')
</script>

<template>
  <SectionCard title="我的收藏" description="收藏的車輛會顯示目前狀態，可以隨時回來查看。">
    <p v-if="removeError" class="mb-3 text-sm text-red-600" role="alert">
      {{ removeError }}
    </p>
    <p v-if="loading" class="py-8 text-gray-500" role="status">
      <span class="mx-auto block h-5 w-5 rounded-full border-2 border-current border-t-transparent motion-safe:animate-spin" aria-hidden="true"></span><span class="sr-only">正在載入收藏清單…</span>
    </p>

    <div v-else-if="errorMessage" class="py-8" role="alert">
      <p class="text-red-600">{{ errorMessage }}</p>
      <button type="button" class="mt-2 underline" @click="loadFavorites">
        重新載入
      </button>
    </div>

    <div v-else-if="list.length"
      class="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5"
    >
      <article v-for="{ car, createdAt } in list" :key="car.id" :class="{ 'opacity-60': car.status === 'Sold' }" class="rounded-2xl border border-gray-200 overflow-hidden flex flex-col">
        <RouterLink :to="`/cars/${car.id}`" class="relative aspect-[16/9] bg-gray-100">
          <img
            v-if="car.imageUrl"
            :src="car.imageUrl"
            :alt="`${car.brand} ${car.model}`"
            class="w-full h-full object-cover"
          />
          <span v-else class="grid h-full place-items-center text-sm text-gray-500">
            暫無圖片
          </span>

          <StatusBadge
            v-if="CAR_STATUS[car.status]"
            :status="car.status"
            class="absolute top-3 left-3 shadow-sm"
          />
          <span
            v-else
            class="absolute top-3 left-3 rounded-full bg-white px-2.5 py-0.5 text-xs shadow-sm"
          >
            {{ car.status || '狀態未提供' }}
          </span>
        </RouterLink>
        <div class="p-5 flex-1 flex flex-col">
          <p class="text-[11px] font-bold tracking-[0.16em] text-gray-400 uppercase">{{ car.brand }}</p>
          <p class="font-bold">{{ car.model }}</p>
          <p class="text-xs text-gray-500 mt-1">
            {{ car.productionYear }} 年式 · {{ formatMileageWan(car.mileage) }}
            <span v-if="car.branchName"> · {{ car.branchName }}</span>
          </p>
          <div class="flex items-end justify-between gap-3 mt-auto pt-4">
            <div><p class="text-[11px] text-gray-400">售價</p><p class="text-lg font-bold whitespace-nowrap">{{ formatPrice(car.sellingPrice) }}</p></div>
            <div class="flex gap-2">
              <button
                type="button"
                :disabled="removingIds.has(car.id)"
                class="px-3 py-2 rounded-xl border border-gray-200 hover:border-brand-accent hover:text-brand-accent text-xs font-semibold text-gray-600 disabled:opacity-50"
                @click="handleRemove(car.id)"
              >
                移除
              </button>
              <RouterLink :to="`/cars/${car.id}`" class="px-4 py-2 rounded-xl bg-brand-black hover:bg-brand-accent text-white text-xs font-semibold">查看</RouterLink>
            </div>
          </div>
          <p class="text-[11px] text-gray-400 mt-3">收藏於 {{ formatDate(createdAt) }}</p>
        </div>
      </article>
    </div>
    <EmptyState v-else :icon="Heart" title="還沒有收藏的車輛" description="在車輛卡片或車輛頁按愛心，就能收藏追蹤。">
      <RouterLink to="/cars" class="inline-flex items-center gap-2 px-6 py-3 rounded-full bg-brand-black hover:bg-brand-accent text-white text-sm font-semibold">去逛車輛<ArrowRight class="w-4 h-4" /></RouterLink>
    </EmptyState>
  </SectionCard>
</template>
