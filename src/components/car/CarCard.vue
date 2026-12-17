<script setup>
import { computed } from 'vue'
import { useRouter } from 'vue-router'
import { Heart, MapPin, ChevronRight } from 'lucide-vue-next'
import { FUEL_LABEL, TRANSMISSION_LABEL } from '@/constants'
import { branchById } from '@/mock'
import { formatDisplacement, formatMileageWan, formatPrice, primaryImage, carTitle } from '@/utils/format'

const props = defineProps({
  car: { type: Object, required: true },
  favorited: Boolean,
  favoriteDisabled: Boolean,
  openInNewTab: Boolean,
})

const emit = defineEmits(['toggle-favorite'])
const router = useRouter()
const branch = computed(() => props.car.branch ?? branchById(props.car.branchId) ?? { name: '未提供分店' })
const specs = computed(() => [
  props.car.displacement ? formatDisplacement(props.car.displacement) : '電動',
  TRANSMISSION_LABEL[props.car.transmission] ?? props.car.transmission ?? '未提供',
  `${props.car.seats} 人座`,
  props.car.color,
])

function handleCardClick(event) {
  if (event.target.closest('a, button')) return

  const route = router.resolve(`/cars/${props.car.id}`)
  if (props.openInNewTab) {
    window.open(route.href, '_blank', 'noopener,noreferrer')
    return
  }
  router.push(route)
}
</script>

<template>
  <article class="group relative rounded-2xl overflow-hidden bg-white shadow-sm hover:shadow-xl border border-gray-100 transition-all duration-300 flex flex-col justify-between cursor-pointer" @click="handleCardClick">
    <RouterLink
      :to="`/cars/${car.id}`"
      :target="openInNewTab ? '_blank' : null"
      :rel="openInNewTab ? 'noopener noreferrer' : null"
      class="flex flex-col flex-1"
    >
      <div class="relative">
        <div class="relative aspect-[16/10] bg-gray-100 overflow-hidden">
          <img v-if="primaryImage(car)" :src="primaryImage(car)" :alt="carTitle(car)" class="w-full h-full object-cover card-image-zoom" />
          <span v-else class="absolute inset-0 flex items-center justify-center text-sm text-gray-400">尚無車輛照片</span>
          <div class="absolute top-3 left-3 flex items-center gap-1.5">
            <span class="bg-brand-black/90 backdrop-blur-sm text-white text-xs font-medium px-3 py-1 rounded-full">{{ car.productionYear }} 年式</span>
            <span class="bg-white/95 text-brand-black text-xs font-semibold px-3 py-1 rounded-full shadow-sm">{{ formatMileageWan(car.mileage) }}</span>
          </div>
          <span class="absolute bottom-3 right-3 bg-brand-accent text-white text-xs font-medium px-3 py-1 rounded-md shadow-sm">{{ FUEL_LABEL[car.fuelType] ?? car.fuelType }}</span>
        </div>
      </div>
      <div class="p-5 sm:p-6">
        <div class="flex items-center justify-between gap-2 mb-1">
          <span class="text-xs font-bold tracking-[0.16em] text-gray-400 uppercase">{{ car.brand }}</span>
          <span class="text-[11px] text-gray-400 flex items-center gap-1"><MapPin class="w-3 h-3" />{{ branch.name }}</span>
        </div>
        <p class="text-lg font-bold text-brand-black group-hover:text-brand-accent transition-colors truncate mb-3.5">{{ car.model }}</p>
        <div class="flex flex-wrap gap-1.5">
          <span v-for="s in specs" :key="s" class="bg-gray-100 text-gray-700 text-xs px-2.5 py-1 rounded font-medium">{{ s }}</span>
        </div>
      </div>
    </RouterLink>
    <button
      type="button"
      :aria-label="favorited ? '取消收藏' : '加入收藏'"
      :class="favorited ? 'bg-brand-accent text-white' : 'bg-white/95 text-brand-black hover:text-brand-accent'"
      class="absolute top-3 right-3 z-10 w-9 h-9 rounded-full shadow-sm flex items-center justify-center transition-colors"
      :disabled="favoriteDisabled"
      :aria-pressed="favorited"
      @click="emit('toggle-favorite', car.id)"
    >
      <Heart :class="favorited && 'fill-current'" class="w-4 h-4" />
    </button>
    <div class="px-5 sm:px-6 pb-5 sm:pb-6 pt-4 border-t border-gray-100">
      <RouterLink
        :to="`/cars/${car.id}`"
        :target="openInNewTab ? '_blank' : null"
        :rel="openInNewTab ? 'noopener noreferrer' : null"
        class="block mb-3"
      >
        <p class="text-[11px] text-gray-400 font-medium mb-0.5">售價</p>
        <p class="text-xl font-bold text-brand-black tracking-tight whitespace-nowrap">{{ formatPrice(car.sellingPrice) }}</p>
      </RouterLink>
      <RouterLink :to="`/cars/${car.id}`" :target="openInNewTab ? '_blank' : null" :rel="openInNewTab ? 'noopener noreferrer' : null" class="w-full bg-brand-black hover:bg-brand-accent text-white text-xs sm:text-sm font-semibold px-4 py-2.5 rounded-xl transition-colors inline-flex items-center justify-center gap-1.5 shadow-sm">
        查看詳情<ChevronRight class="w-4 h-4" />
      </RouterLink>
    </div>
  </article>
</template>
