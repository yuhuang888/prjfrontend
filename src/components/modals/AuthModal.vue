<script setup>
import { computed, ref, watch } from 'vue'
import { loginExpired, signIn } from '@/composables/useAuth'
import { X } from 'lucide-vue-next'
import { login, register, forgotPassword, verifyGoogleCredential } from '../../api/auth.js'
import { ApiError } from '../../api/http.js'
import RecaptchaCheckbox from '@/components/common/RecaptchaCheckbox.vue'
import BrandLogo from '@/components/common/BrandLogo.vue'
import AlertBox from '@/components/common/AlertBox.vue'



const props = defineProps({ tab: { type: [String, null], required: true }, showErrors: Boolean }) // tab: 'login' | 'register' | 'forgot-password' | null
const emit = defineEmits(['changeTab'])
const dialog = ref(null)
const firstField = ref(null)
const googleButton = ref(null)
const googleConfigured = Boolean(import.meta.env.VITE_GOOGLE_CLIENT_ID)
let googleInitialized = false
const email = ref('')
const status = ref('')
const submitting = ref(false)

const title = computed(() => {
  if (props.tab === 'register') return '建立會員帳號'
  if (props.tab === 'forgot-password') return '忘記密碼'
  return '會員登入'
})

watch([() => props.tab, dialog], ([tab, element], [previousTab]) => {
  status.value = ''
  if (!tab) {
    if (previousTab) loginExpired.value = false
    dialog.value?.close()
    email.value = ''
    return
  }

  // 用 show() 而不是 showModal()：showModal() 會把視窗外的東西全部鎖住，
  // Google reCAPTCHA 的圖片挑戰是加在 body 最外層的，會被鎖住而無法點選。
  if (element && !element.open) element.show()
  firstField.value?.focus()
}, { flush: 'post' })

const captcha = ref(null)
const loginPassword = ref(null)
// 專題展示用，所有取得前端的人都可以使用這組帳密。
const demoEmail = 'test2@example.com'
const demoPassword = 'test-password'

function fillDemoLogin() {
  email.value = demoEmail
  const input = loginPassword.value
  input.value = demoPassword
  status.value = ''
}

async function submit(event) {
  if (submitting.value) return

  const isLogin = props.tab === 'login'
  const isForgotPassword = props.tab === 'forgot-password'

  const currentCaptcha = captcha.value
  if (isLogin && !currentCaptcha?.token) {
    status.value = '請先完成「我不是機器人」驗證。'
    return
  }

  status.value = ''
  submitting.value = true

  try {
    if (isForgotPassword) {
      status.value = await forgotPassword(email.value.trim())
      return
    }

    const data = Object.fromEntries(new FormData(event.currentTarget))

    const member = isLogin
      ? await login({
          email: data.email,
          password: data.password,
          captchaToken: currentCaptcha.token,
        })
      : await register(data)

    if (!isLogin && !member?.accessToken) {
      status.value = '註冊成功，請使用新帳號登入。'
      return
    }

    signIn(member)
    emit('changeTab', null)
  } catch (error) {
    status.value = isLogin && error instanceof ApiError && error.status === 404
      ? '帳號或密碼錯誤'
      : error.message
  } finally {
    submitting.value = false
    if (isLogin && captcha.value === currentCaptcha) currentCaptcha.reset()
  }
}



  watch(googleButton, (element, _, onCleanup) => {
  if (!element) return

  function renderGoogleButton() {
    const googleId = window.google?.accounts?.id
    const clientId = import.meta.env.VITE_GOOGLE_CLIENT_ID

    if (!clientId) return
    if (!googleId) {
      status.value = '暫時無法使用 Google 登入，請稍後再試。'
      return
    }

    if (!googleInitialized) {
      googleId.initialize({
        client_id: clientId,
        callback: async (response) => {
        if (!response.credential) {
          status.value = 'Google 登入未完成，請再試一次。'
          return
        }

    status.value = ''

    try {
      const member = await verifyGoogleCredential(response.credential)
      signIn(member)
      emit('changeTab', member.needsProfile ? 'complete' : null)
      } catch (error) {
      status.value = error instanceof ApiError && error.status === 401
        ? 'Google 身分憑證無效或已過期，請重新選擇帳號。'
        : error.message
    }
  },
})
      googleInitialized = true
    }

    googleId.renderButton(element, {
      theme: 'outline',
      size: 'large',
      text: 'continue_with',
    })
  }

  if (window.google?.accounts?.id || document.readyState === 'complete') {
    renderGoogleButton()
  } else {
    window.addEventListener('load', renderGoogleButton, { once: true })
    onCleanup(() => window.removeEventListener('load', renderGoogleButton))
  }
}, { flush: 'post' })

</script>

<template>
  <!-- 背景遮罩：點擊關閉視窗 -->
  <div v-if="tab" class="fixed inset-0 z-[300] bg-black/75 backdrop-blur-sm" aria-hidden="true" @click="emit('changeTab', null)"></div>
  <dialog
    ref="dialog"
    aria-modal="true"
    aria-labelledby="auth-title"
    :class="tab === 'register' ? 'max-w-lg' : 'max-w-md'"
    class="fixed inset-0 z-[300] m-auto h-fit w-[calc(100%-2rem)] max-h-[calc(100dvh-2rem)] overflow-hidden rounded-2xl bg-white p-0 text-brand-black shadow-2xl"
    @keydown.esc.prevent="emit('changeTab', null)"
  >
    <div class="relative max-h-[inherit] overflow-y-auto p-6 sm:p-10">
      <button type="button" aria-label="關閉視窗" class="absolute right-4 top-4 grid h-10 w-10 place-items-center rounded-full bg-brand-gray text-brand-black hover:bg-gray-200" @click="emit('changeTab', null)">
        <X class="h-5 w-5" aria-hidden="true" />
      </button>
      <BrandLogo small class="mb-6" />
      <!-- 忘記密碼 -->
      <h2 id="auth-title" class="text-2xl font-bold text-brand-black">{{ title }}</h2>
      <p v-if="tab === 'forgot-password'" class="mt-2 text-sm text-gray-600">輸入註冊時使用的 Email，以取得重設密碼連結。</p>

      <div v-if="tab !== 'forgot-password'" class="grid grid-cols-2 p-1 rounded-full bg-brand-gray border border-gray-200 mt-5 mb-6">
        <button type="button" :aria-pressed="tab === 'login'" :class="tab === 'login' ? 'bg-brand-black text-white shadow-sm' : 'text-gray-600'" class="py-2.5 rounded-full text-sm font-semibold" @click="emit('changeTab', 'login')">登入</button>
        <button type="button" :aria-pressed="tab === 'register'" :class="tab === 'register' ? 'bg-brand-black text-white shadow-sm' : 'text-gray-600'" class="py-2.5 rounded-full text-sm font-semibold" @click="emit('changeTab', 'register')">註冊會員</button>
      </div>

      <p v-if="status" role="status" class="my-4 rounded-xl bg-brand-gray p-3 text-sm text-gray-700">{{ status }}</p>

      <!-- 登入 -->
      <form v-if="tab === 'login'" class="space-y-4" @submit.prevent="submit">
        <!-- 登入失敗不透露帳號是否存在 -->
        <AlertBox v-if="loginExpired">登入已逾期，請重新登入。</AlertBox>
        <AlertBox v-else-if="showErrors">Email 或密碼錯誤</AlertBox>
        <div>
          <label for="login-email" class="form-label">會員帳號（Email）</label>
          <input id="login-email" ref="firstField" v-model.trim="email" type="email" name="email" autocomplete="username" required placeholder="you@example.com" class="form-input" />
        </div>
        <div>
          <label for="login-password" class="form-label">密碼</label>
          <input id="login-password" ref="loginPassword" type="password" name="password" required autocomplete="current-password" placeholder="請輸入密碼" class="form-input" />
        </div>
        <div class="flex flex-wrap items-center justify-end gap-2">
          <button type="button" :disabled="submitting"
            class="mr-auto rounded-lg bg-brand-gray px-3 py-2 text-sm font-semibold hover:bg-gray-200 disabled:opacity-50"
            @click="fillDemoLogin">一鍵填入展示帳號</button>
          <button type="button" class="text-sm font-semibold text-brand-accent underline underline-offset-4" @click="emit('changeTab', 'forgot-password')">忘記密碼？</button>
        </div>
        <RecaptchaCheckbox ref="captcha" />
        <button :disabled="submitting" type="submit" class="w-full py-3.5 rounded-xl bg-brand-accent disabled:opacity-60 hover:bg-red-700 text-white font-bold text-sm transition-colors shadow-sm">登入</button>
      </form>

      <!-- 註冊：欄位與規則對應後端 RegisterRequest -->
      <form v-else-if="tab === 'register'" class="space-y-4" @submit.prevent="submit">
        <div>
          <label for="reg-email" class="form-label">Email <span class="text-brand-accent">*</span></label>
          <input name="email" id="reg-email" ref="firstField" v-model.trim="email" type="email" required autocomplete="email" placeholder="you@example.com" :class="{ 'is-invalid': showErrors }" class="form-input" />
          <p v-if="showErrors" class="form-error">Email 格式不正確</p>
        </div>
        <div>
          <label for="reg-password" class="form-label">密碼 <span class="text-brand-accent">*</span></label>
          <input name="password" id="reg-password" type="password" required minlength="8" maxlength="64" pattern="(?=.*[A-Za-z])(?=.*[0-9]).{8,64}" autocomplete="new-password" placeholder="8–64 個字，包含大小寫英文字母、數字與標點符號" :class="{ 'is-invalid': showErrors }" class="form-input" />
          <p v-if="showErrors" class="form-error">密碼需包含大小寫英文字母、數字與標點符號</p>
        </div>
        <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label for="reg-name" class="form-label">姓名 <span class="text-brand-accent">*</span></label>
            <input name="name" id="reg-name" type="text" autocomplete="name" required maxlength="50" placeholder="王小明" class="form-input" />
          </div>
          <div>
            <label for="reg-phone" class="form-label">手機 <span class="text-brand-accent">*</span></label>
            <input name="phone" id="reg-phone" type="tel" autocomplete="tel-national" required pattern="09[0-9]{8}" inputmode="numeric" placeholder="0912345678" :class="{ 'is-invalid': showErrors }" class="form-input" />
            <p v-if="showErrors" class="form-error">手機需為 09 開頭的 10 碼數字</p>
            <p v-else class="form-hint">09 開頭的 10 碼數字</p>
          </div>
        </div>
        <div>
          <label for="reg-id" class="form-label">身分證字號 <span class="text-brand-accent">*</span></label>
          <input name="identityNumber" id="reg-id" type="text" required pattern="[A-Za-z][0-9]{9}" maxlength="10" placeholder="A123456789" :class="{ 'is-invalid': showErrors }" class="form-input uppercase" />
          <p v-if="showErrors" class="form-error">身分證格式錯誤</p>
        </div>
        <div>
          <label for="reg-address" class="form-label">地址 <span class="text-brand-accent">*</span></label>
          <input name="address" id="reg-address" type="text" autocomplete="street-address" required maxlength="100" placeholder="台北市內湖區瑞光路 100 號" class="form-input" />
        </div>
        <div>
          <label class="flex items-start gap-3 text-sm text-gray-600">
            <input type="checkbox" required class="brand-checkbox w-5 h-5 rounded mt-0.5" />
            <span>我已閱讀並同意 <a href="#" class="font-semibold text-brand-black underline underline-offset-2">服務條款</a> 與 <a href="#" class="font-semibold text-brand-black underline underline-offset-2">個人資料蒐集聲明</a></span>
          </label>
          <p v-if="showErrors" class="form-error">您必須同意服務條款才能註冊</p>
        </div>
        <button :disabled="submitting" type="submit" class="w-full py-3.5 rounded-xl bg-brand-accent disabled:opacity-60 hover:bg-red-700 text-white font-bold text-sm transition-colors shadow-sm">建立帳號</button>
      </form>

      <form v-else-if="tab === 'forgot-password'" class="mt-6 space-y-4" @submit.prevent="submit">
        <div>
          <label for="reset-email" class="form-label">註冊 Email</label>
          <input id="reset-email" ref="firstField" v-model.trim="email" type="email" autocomplete="email" required placeholder="you@example.com" class="form-input" />
        </div>
        <button :disabled="submitting" type="submit" class="w-full py-3.5 rounded-xl bg-brand-accent disabled:opacity-60 hover:bg-red-700 text-white font-bold text-sm transition-colors">寄送重設連結</button>
        <button type="button" class="w-full py-2 text-sm font-semibold underline underline-offset-4" @click="emit('changeTab', 'login')">返回登入</button>
      </form>

      <template v-if="googleConfigured && (tab === 'login' || tab === 'register')">
        <div class="flex items-center gap-3 my-5 text-xs text-gray-500">
          <span class="flex-1 h-px bg-gray-200"></span>或<span class="flex-1 h-px bg-gray-200"></span>
        </div>
        <div ref="googleButton" class="flex justify-center"></div>
      </template>
    </div>
  </dialog>
</template>
