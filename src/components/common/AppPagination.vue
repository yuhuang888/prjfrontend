<script setup>
import { computed } from 'vue'
import { ChevronLeft, ChevronRight } from 'lucide-vue-next'

const props = defineProps({ page: { type: Number, required: true }, totalPages: { type: Number, required: true } })
const emit = defineEmits(['update:page'])

// 頁碼：第一頁、最後一頁、目前頁的前後各一頁，中間用 … 省略
const items = computed(() => {
  const { page, totalPages } = props
  const pages = new Set([1, totalPages, page - 1, page, page + 1])
  const sorted = [...pages].filter((p) => p >= 1 && p <= totalPages).sort((a, b) => a - b)
  const result = []
  sorted.forEach((p, i) => {
    if (i > 0 && p - sorted[i - 1] > 1) result.push(`gap-${p}`)
    result.push(p)
  })
  return result
})

function go(p) {
  if (p >= 1 && p <= props.totalPages && p !== props.page) emit('update:page', p)
}
</script>

<template>
  <nav v-if="totalPages > 1" class="flex items-center justify-center gap-1.5 mt-10" aria-label="分頁">
    <button type="button" :disabled="page <= 1" aria-label="上一頁" class="w-10 h-10 rounded-full bg-white border border-gray-200 flex items-center justify-center hover:border-brand-black disabled:opacity-30 disabled:hover:border-gray-200" @click="go(page - 1)"><ChevronLeft class="w-4 h-4" /></button>
    <template v-for="item in items" :key="item">
      <span v-if="typeof item === 'string'" class="w-10 text-center text-gray-400">…</span>
      <button v-else-if="item === page" type="button" aria-current="page" class="w-10 h-10 rounded-full bg-brand-black text-white text-sm font-semibold">{{ item }}</button>
      <button v-else type="button" class="w-10 h-10 rounded-full bg-white border border-gray-200 text-sm font-medium hover:border-brand-black" @click="go(item)">{{ item }}</button>
    </template>
    <button type="button" :disabled="page >= totalPages" aria-label="下一頁" class="w-10 h-10 rounded-full bg-white border border-gray-200 flex items-center justify-center hover:border-brand-black disabled:opacity-30 disabled:hover:border-gray-200" @click="go(page + 1)"><ChevronRight class="w-4 h-4" /></button>
  </nav>
</template>
