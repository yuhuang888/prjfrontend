<script setup>
import { nextTick, onMounted, ref } from 'vue'
import { COMMENT_MAX_LENGTH } from '@/constants'

const props = defineProps({
  mode: { type: String, default: 'new' }, // 'new' | 'reply' | 'edit'
  replyTo: { type: String, default: undefined },
  initialContent: { type: String, default: '' },
  busy: { type: Boolean, default: false }, // 送出中
  error: { type: String, default: '' },
})
const emit = defineEmits(['submit', 'cancel'])

const text = ref(props.initialContent)
const textarea = ref(null)

// 回覆、編輯時自動把游標放進輸入框
onMounted(async () => {
  if (props.mode === 'new') return
  await nextTick()
  textarea.value?.focus()
  const end = text.value.length
  textarea.value?.setSelectionRange(end, end)
})

function submit() {
  const content = text.value.trim()
  if (!content || props.busy) return
  emit('submit', content)
}

// 新留言送出成功後，由父層呼叫 reset() 清空
defineExpose({ reset: () => { text.value = '' } })
</script>

<template>
  <form class="space-y-2" @submit.prevent="submit">
    <p v-if="replyTo" class="text-xs text-gray-500">回覆 <span class="font-semibold text-brand-accent">@{{ replyTo }}</span></p>
    <!-- 留言是純文字：顯示時一律用 {{ }}，不可以用 v-html -->
    <textarea ref="textarea" v-model="text" :rows="mode === 'new' ? 3 : 2" :maxlength="COMMENT_MAX_LENGTH" :disabled="busy"
      :aria-label="mode === 'edit' ? '編輯留言' : mode === 'reply' ? '回覆內容' : '留言內容'"
      :placeholder="mode === 'reply' ? '寫下你的回覆…' : '分享你的看法…'"
      class="w-full px-4 py-3 rounded-xl bg-brand-gray/60 border border-gray-200 text-sm leading-relaxed focus:bg-white focus:outline-none focus:border-brand-black resize-y disabled:opacity-60"
      @keydown.ctrl.enter="submit" @keydown.meta.enter="submit" @keydown.esc="mode !== 'new' && emit('cancel')"></textarea>
    <p v-if="error" class="form-error" role="alert">{{ error }}</p>
    <div class="flex items-center justify-between gap-2">
      <span class="text-xs text-gray-400">{{ text.length }} / {{ COMMENT_MAX_LENGTH }}</span>
      <div class="flex items-center gap-2">
        <button v-if="mode !== 'new'" type="button" :disabled="busy" class="px-4 py-2 rounded-xl text-xs font-semibold text-gray-600 hover:bg-gray-100" @click="emit('cancel')">取消</button>
        <button type="submit" :disabled="!text.trim() || busy" class="px-5 py-2 rounded-xl bg-brand-black hover:bg-brand-accent disabled:bg-gray-300 disabled:cursor-not-allowed text-white text-xs font-semibold transition-colors">
          {{ busy ? '送出中…' : mode === 'edit' ? '儲存' : mode === 'reply' ? '送出回覆' : '送出留言' }}
        </button>
      </div>
    </div>
  </form>
</template>
