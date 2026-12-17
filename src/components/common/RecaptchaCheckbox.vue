<script>
let loading

// 登入彈窗可能重複開啟，所有元件共用同一次載入。
function loadCaptcha() {
  if (window.grecaptcha?.render) return Promise.resolve(window.grecaptcha)
  if (loading) return loading
  loading = new Promise((resolve, reject) => {
    const script = document.createElement('script')
    function fail() {
      clearTimeout(timer)
      script.remove()
      loading = null
      reject(new Error('無法載入人機驗證，請確認網路後重試。'))
    }
    const timer = setTimeout(fail, 15000)
    window.onHaocheCaptchaReady = () => {
      clearTimeout(timer)
      resolve(window.grecaptcha)
    }
    script.onerror = fail
    script.src = 'https://www.google.com/recaptcha/api.js?onload=onHaocheCaptchaReady&render=explicit&hl=zh-TW'
    document.head.appendChild(script)
  })
  return loading
}
</script>

<script setup>
import { onMounted, onBeforeUnmount, ref } from 'vue'

const siteKey = import.meta.env.VITE_RECAPTCHA_SITE_KEY?.trim()
const container = ref(null)
const error = ref('')
const pending = ref(false)
const token = ref('')
let widgetId
let active = true

function reset() {
  token.value = ''
  if (widgetId !== undefined) window.grecaptcha.reset(widgetId)
}

async function render() {
  if (!siteKey || pending.value) return
  error.value = ''
  pending.value = true
  try {
    const api = await loadCaptcha()
    if (!active) return
    widgetId = api.render(container.value, {
      sitekey: siteKey,
      size: container.value.clientWidth < 304 ? 'compact' : 'normal',
      callback(value) {
        token.value = value
        error.value = ''
      },
      'expired-callback'() {
        token.value = ''
        error.value = '驗證已過期，請重新勾選。'
      },
      'error-callback'() {
        token.value = ''
        error.value = '人機驗證失敗，請確認網路並重試。'
      },
    })
  } catch {
    error.value = '無法載入人機驗證，請確認網路及網站金鑰。'
  } finally {
    pending.value = false
  }
}

function retry() {
  if (widgetId === undefined) return render()
  error.value = ''
  reset()
}

onMounted(render)
onBeforeUnmount(() => {
  active = false
  reset()
})
defineExpose({ token, reset })
</script>

<template>
  <div class="text-sm">
    <div ref="container" class="flex justify-center"></div>
    <p v-if="!siteKey" role="alert" class="form-error">暫時無法使用密碼登入，請稍後再試。</p>
    <p v-else-if="pending" role="status"><span class="mx-auto block h-5 w-5 rounded-full border-2 border-current border-t-transparent motion-safe:animate-spin" aria-hidden="true"></span><span class="sr-only">正在載入人機驗證…</span></p>
    <p v-else-if="error" role="alert" class="form-error">
      {{ error }}
      <button type="button" class="underline" @click="retry">重試</button>
    </p>
  </div>
</template>
