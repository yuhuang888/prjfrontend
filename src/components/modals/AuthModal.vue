<script setup>
import { computed, ref, watch } from 'vue'
import { signIn } from '@/composables/useAuth'
import { X } from 'lucide-vue-next'
import BrandLogo from '@/components/common/BrandLogo.vue'
import AlertBox from '@/components/common/AlertBox.vue'
import GoogleIcon from './GoogleIcon.vue'

const props = defineProps({ tab: { type: [String, null], required: true }, showErrors: Boolean }) // tab: 'login' | 'register' | 'forgot-password' | null
const emit = defineEmits(['changeTab'])
const dialog = ref(null)
const firstField = ref(null)
const email = ref('')
const status = ref('')
const submitting = ref(false)

const title = computed(() => {
  if (props.tab === 'register') return '建立會員帳號'
  if (props.tab === 'forgot-password') return '忘記密碼'
  return '會員登入'
})

watch([() => props.tab, dialog], ([tab, element]) => {
  status.value = ''
  if (!tab) {
    dialog.value?.close()
    email.value = ''
    return
  }

  if (element && !element.open) element.showModal()
  firstField.value?.focus()
}, { flush: 'post' })

// 目前使用前端預覽資料，等會員服務接入後再提交表單。

  
async function submit(event) {
    if (submitting.value) 
    return

  const isLogin = props.tab === 'login'
  const isForgotPassword = props.tab === 'forgot-password'

  let url = '/api/Users'
  if (isLogin) url = '/api/Users/login'
  if (isForgotPassword) url = '/api/UserPwReset/forgot-password'

  const data = isForgotPassword
  ? { email: email.value.trim() }
  : Object.fromEntries(new FormData(event.currentTarget))

  status.value = '送出中…'
  submitting.value = true

  try {
    const response = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data),
    })

    // 後端回傳 404、400 等狀態時，fetch 仍會正常回傳 response。
    if (!response.ok) {
      status.value = isLogin && response.status === 404
        ? '帳號或密碼錯誤'
        : `送出失敗（HTTP ${response.status}）`
      return
    }

    if (isLogin) {
      const member = await response.json()
      signIn(member)
      emit('changeTab', null)
      } else {
        status.value = await response.text() // 會員註冊成功
      }
    } catch {
      status.value = '請求失敗，請確認後端已啟動，並檢查 Network 面板。'
    }finally {
    submitting.value = false
  }
}


function startGoogleLogin() {
  status.value = 'Google 登入服務尚未串接。'
}
</script>

<template>
  <dialog
    ref="dialog"
    aria-labelledby="auth-title"
    :class="tab === 'register' ? 'max-w-lg' : 'max-w-md'"
    class="m-auto w-[calc(100%-2rem)] max-h-[calc(100dvh-2rem)] overflow-hidden rounded-2xl bg-white text-brand-black shadow-2xl backdrop:bg-black/75 backdrop:backdrop-blur-sm"
    @cancel.prevent="emit('changeTab', null)"
    @click.self="emit('changeTab', null)"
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
        <AlertBox v-if="showErrors">Email 或密碼錯誤</AlertBox>
        <div>
          <label for="login-email" class="form-label">會員帳號（Email）</label>
          <input id="login-email" ref="firstField" v-model.trim="email" type="email" name="email" autocomplete="username" required placeholder="you@example.com" class="form-input" />
        </div>
        <div>
          <label for="login-password" class="form-label">密碼</label>
          <input id="login-password" type="password" name="password" required autocomplete="current-password" placeholder="請輸入密碼" class="form-input" />
        </div>
        <div class="text-right">
          <button type="button" class="text-sm font-semibold text-brand-accent underline underline-offset-4" @click="emit('changeTab', 'forgot-password')">忘記密碼？</button>
        </div>
        <button :disabled="submitting" type="submit" class="w-full py-3.5 rounded-xl bg-brand-accent hover:bg-red-700 text-white font-bold text-sm transition-colors shadow-sm">登入</button>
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
          <input name="password" id="reg-password" type="password" required minlength="8" maxlength="64" pattern="(?=.*[A-Za-z])(?=.*[0-9]).{8,64}" autocomplete="new-password" placeholder="8–64 個字，包含英文字母與數字" :class="{ 'is-invalid': showErrors }" class="form-input" />
          <p v-if="showErrors" class="form-error">密碼需包含英文字母與數字</p>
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
        <button :disabled="submitting" type="submit" class="w-full py-3.5 rounded-xl bg-brand-accent hover:bg-red-700 text-white font-bold text-sm transition-colors shadow-sm">建立帳號</button>
      </form>

      <form v-else-if="tab === 'forgot-password'" class="mt-6 space-y-4" @submit.prevent="submit">
        <div>
          <label for="reset-email" class="form-label">註冊 Email</label>
          <input id="reset-email" ref="firstField" v-model.trim="email" type="email" autocomplete="email" required placeholder="you@example.com" class="form-input" />
        </div>
        <button type="submit" class="w-full py-3.5 rounded-xl bg-brand-accent hover:bg-red-700 text-white font-bold text-sm transition-colors">寄送重設連結</button>
        <button type="button" class="w-full py-2 text-sm font-semibold underline underline-offset-4" @click="emit('changeTab', 'login')">返回登入</button>
      </form>

      <template v-if="tab === 'login' || tab === 'register'">
        <div class="flex items-center gap-3 my-5 text-xs text-gray-500">
          <span class="flex-1 h-px bg-gray-200"></span>或<span class="flex-1 h-px bg-gray-200"></span>
        </div>
        <button type="button" class="w-full flex items-center justify-center gap-3 py-3 rounded-xl border border-gray-300 hover:bg-brand-gray text-sm font-semibold transition-colors" @click="startGoogleLogin">
          <GoogleIcon />使用 Google 帳號{{ tab === 'login' ? '登入' : '註冊' }}
        </button>
      </template>
    </div>
  </dialog>
</template>
