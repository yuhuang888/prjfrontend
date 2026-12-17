<script setup>
// 右下角的小助手：按鈕打開對話框，問題送到後端 RAG，回答附上引用來源
import { computed, nextTick, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { askAssistant } from '@/api/assistant'

const MAX_LENGTH = 200

const open = ref(false)
const input = ref('')
const loading = ref(false)
const listEl = ref(null)

// 每則訊息：{ role: 'user' | 'assistant', text: string, sources?: [] }
const messages = ref([
  { role: 'assistant', text: '你好，我是好車行小助手！可以問我預約、議價、付訂、分店資訊、車主分享，也可以請我幫你找車。', sources: [] },
])

// 建議問題：點了直接送出，都是知識庫確定答得出來的
const SUGGESTIONS = [
  '怎麼預約看車？',        // FAQ
  '預算 80 萬有推薦的車嗎？', // search_cars 查車
  '臺北總店的營業時間？',  // 分店資料
]

// 還沒開始對話（只有歡迎訊息）時才顯示建議問題
const showSuggestions = computed(() => messages.value.length === 1 && !loading.value)

// 右下角按鈕的三個點：進頁面 3 秒後先跳一次，之後每 7 秒跳一次，每次跳 2 秒
// 使用者點開過一次就不再跳
const FIRST_BOUNCE_DELAY = 3000
const BOUNCE_INTERVAL = 7000
const BOUNCE_DURATION = 2000

const bouncing = ref(false)
const hasOpened = ref(false)
let firstTimer
let intervalTimer
let stopTimer

function bounceOnce() {
  if (open.value || hasOpened.value) return
  bouncing.value = true
  stopTimer = setTimeout(() => {
    bouncing.value = false
  }, BOUNCE_DURATION)
}

onMounted(() => {
  firstTimer = setTimeout(() => {
    bounceOnce()
    intervalTimer = setInterval(bounceOnce, BOUNCE_INTERVAL)
  }, FIRST_BOUNCE_DELAY)
})

// 點開過一次：記下來，並停止所有計時器
watch(open, (isOpen) => {
  if (!isOpen) return
  hasOpened.value = true
  bouncing.value = false
  clearTimeout(firstTimer)
  clearInterval(intervalTimer)
  clearTimeout(stopTimer)
})

onBeforeUnmount(() => {
  clearTimeout(firstTimer)
  clearInterval(intervalTimer)
  clearTimeout(stopTimer)
})

async function scrollToBottom() {
  await nextTick()
  if (listEl.value) listEl.value.scrollTop = listEl.value.scrollHeight
}

// 送出問題：沒有傳入文字時用輸入框的內容；點建議問題時傳入那一題
async function send(text) {
  const question = (text ?? input.value).trim()
  if (!question || loading.value) return

  messages.value.push({ role: 'user', text: question })
  input.value = ''
  loading.value = true
  scrollToBottom()

  try {
    const result = await askAssistant(question)
    messages.value.push({ role: 'assistant', text: result.answer, sources: result.sources })
  } catch (e) {
    const text = e.status === 429 ? '問得有點快，請一分鐘後再試。' : e.message
    messages.value.push({ role: 'assistant', text, sources: [] })
  } finally {
    loading.value = false
    scrollToBottom()
  }
}

// 論壇是站內網址（/forum/3），用 RouterLink；地圖是外部網址，另開分頁
const isInternal = (url) => url.startsWith('/')
</script>

<template>
  <div class="fixed bottom-6 right-6 z-[100] flex flex-col items-end gap-3">
    <!-- 對話框 -->
    <section
      v-if="open"
      class="w-[22rem] max-w-[calc(100vw-3rem)] h-[32rem] max-h-[70vh] flex flex-col rounded-2xl bg-white shadow-2xl border border-gray-200 overflow-hidden"
    >
      <header class="flex items-center justify-between px-4 py-3 bg-brand-black text-white">
        <h2 class="text-sm font-bold">好車行小助手</h2>
        <button type="button" class="text-white/70 hover:text-white" aria-label="關閉" @click="open = false">✕</button>
      </header>

      <div ref="listEl" class="flex-1 overflow-y-auto px-4 py-3 space-y-3 bg-brand-gray/60">
        <div v-for="(m, i) in messages" :key="i" :class="m.role === 'user' ? 'flex justify-end' : 'flex justify-start'">
          <div
            :class="[
              'max-w-[85%] rounded-2xl px-3.5 py-2.5 text-sm leading-relaxed whitespace-pre-line',
              m.role === 'user' ? 'bg-brand-black text-white' : 'bg-white text-gray-800 border border-gray-200',
            ]"
          >
            <!-- 回答一律用 {{ }} 顯示純文字，不用 v-html -->
            <p>{{ m.text }}</p>

            <ul v-if="m.sources && m.sources.length" class="mt-2 pt-2 border-t border-gray-100 space-y-1 text-xs text-gray-500">
              <li v-for="s in m.sources" :key="s.number">
                [{{ s.number }}]
                <RouterLink v-if="s.url && isInternal(s.url)" :to="s.url" class="text-brand-accent hover:underline">{{ s.title }}</RouterLink>
                <a v-else-if="s.url" :href="s.url" target="_blank" rel="noopener noreferrer" class="text-brand-accent hover:underline">{{ s.title }}</a>
                <span v-else>{{ s.title }}</span>
              </li>
            </ul>
          </div>
        </div>

        <!-- 建議問題 -->
        <div v-if="showSuggestions" class="flex flex-col items-start gap-2 pt-1">
          <button
            v-for="q in SUGGESTIONS"
            :key="q"
            type="button"
            class="px-3 py-1.5 rounded-full border border-brand-accent/40 bg-white text-xs font-medium text-brand-accent hover:bg-brand-accent hover:text-white transition-colors"
            @click="send(q)"
          >
            {{ q }}
          </button>
        </div>

        <div v-if="loading" class="flex justify-start">
          <!-- 等待回答：三個點依序跳動（animation-delay 錯開） -->
          <div class="flex items-center gap-1 rounded-2xl px-4 py-3.5 bg-white border border-gray-200" role="status" aria-label="小助手思考中">
            <span v-for="d in [0, 150, 300]" :key="d" class="w-2 h-2 rounded-full bg-gray-400 animate-bounce" :style="{ animationDelay: d + 'ms' }"></span>
          </div>
        </div>
      </div>

      <form class="flex items-center gap-2 p-3 border-t border-gray-200 bg-white" @submit.prevent="send()">
        <input
          v-model="input"
          :maxlength="MAX_LENGTH"
          :disabled="loading"
          class="form-input !py-2"
          placeholder="有什麼問題需要小助手嗎？"
        />
        <button
          type="submit"
          :disabled="loading || !input.trim()"
          class="shrink-0 px-4 py-2 rounded-xl bg-brand-black text-white text-sm font-semibold disabled:opacity-40"
        >
          送出
        </button>
      </form>
    </section>

    <!-- 右下角按鈕 -->
    <button
      type="button"
      class="w-14 h-14 rounded-full bg-brand-accent text-white text-2xl shadow-xl hover:scale-105 transition-transform"
      :aria-label="open ? '關閉小助手' : '打開小助手'"
      @click="open = !open"
    >
      <span v-if="open">✕</span>
      <!-- 還沒打開時：三個白點，每隔一段時間依序跳動，吸引使用者點開 -->
      <span v-else class="flex items-center justify-center gap-1">
        <span
          v-for="d in [0, 150, 300]"
          :key="d"
          :class="['w-2 h-2 rounded-full bg-white', bouncing ? 'motion-safe:animate-bounce' : '']"
          :style="{ animationDelay: d + 'ms' }"
        ></span>
      </span>
    </button>
  </div>
</template>
