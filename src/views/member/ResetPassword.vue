<script setup>
import { ref, computed } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { resetPassword as requestPasswordReset } from '../../api/auth.js'

const route = useRoute()
const router = useRouter()

// Vue Router 已解碼查詢參數，重複的參數會是陣列，不能當成單一憑證。
const email = computed(() => typeof route.query.email === 'string' ? route.query.email.trim() : '')
const token = computed(() => typeof route.query.token === 'string' ? route.query.token : '')
const rejected = ref(false)
const invalidLink = computed(() =>
  rejected.value || !email.value || !token.value.trim() || token.value.length > 2048
)
const submitting = ref(false)

const password = ref('')
const confirmation = ref('')
const message = ref('')
const valid = ref(false)

async function submit() {
  if (submitting.value || valid.value || invalidLink.value) return
  if (!password.value || !confirmation.value) message.value = '請輸入完整的密碼'
  else if (!/^(?=.*[A-Za-z])(?=.*[0-9]).{8,64}$/.test(password.value)) message.value = '密碼需為 8–64 個字，包含英文字母與數字'
  else if (new TextEncoder().encode(password.value).length > 72) message.value = '密碼不可超過 72 個 UTF-8 位元組'
  else if (password.value !== confirmation.value) message.value = '兩次輸入的密碼不一致'
  else {
    submitting.value = true
    message.value = ''

    try {
      const result = await requestPasswordReset({
        email: email.value,
        token: token.value,
        newPassword: password.value,
        confirmPassword: confirmation.value,
      })

      valid.value = true
      message.value = result || '密碼重設成功'
      password.value = ''
      confirmation.value = ''
      // 成功後移除網址中的信箱與已使用的重設憑證。
      router.replace({ path: route.path })
    } catch (error) {
      if (error.status === 400 && error.message.includes('重設連結無效或已過期')) {
        rejected.value = true
        password.value = ''
        confirmation.value = ''
      } else {
        message.value = error.message
      }
    } finally {
      submitting.value = false
    }
  }
}
</script>

<template>
  <section aria-labelledby="reset-title" class="grid grid-cols-1 place-items-center bg-brand-gray px-4 py-8 text-brand-black">
    <div class="reset-card rounded-2xl border border-gray-200 bg-white p-5 shadow-sm">
      <header class="text-center">
        <span class="mx-auto grid h-12 w-12 place-items-center rounded-full bg-brand-gray text-brand-accent">
          <svg aria-hidden="true" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8">
            <rect x="4" y="10" width="16" height="11" rx="3"/>
            <path d="M8 10V7a4 4 0 0 1 8 0v3m-4 4v3"/>
          </svg>
        </span>
        <h1 id="reset-title" class="mt-2 text-3xl font-bold">重新設定密碼</h1>
        <p class="mt-2 text-sm text-gray-600">好車行｜會員服務中心</p>
      </header>
      <div v-if="valid" class="mt-5 space-y-4 text-center">
        <p role="status">{{ message }}</p>
        <RouterLink replace :to="{ path: '/', query: { modal: 'login' } }" class="font-bold text-brand-accent">使用新密碼登入</RouterLink>
      </div>
      <div v-else-if="invalidLink" class="mt-5 space-y-4 text-center">
        <p role="alert">重設連結無效或已過期，請重新申請。</p>
        <RouterLink replace :to="{ path: '/', query: { modal: 'forgot-password' } }" class="font-bold text-brand-accent">重新申請重設密碼信</RouterLink>
      </div>
      <form v-else class="mt-5 space-y-4" @submit.prevent="submit" @input="message = ''">
        <div>
          <label for="reset-email" class="form-label">會員信箱</label>
          <input id="reset-email" type="email" :value="email" readonly class="w-full rounded-lg border border-gray-200 bg-brand-gray px-4 py-3 text-sm text-gray-600" />
        </div>
        <div>
          <label for="reset-password" class="form-label">新密碼</label>
          <input id="reset-password" v-model="password" type="password" autocomplete="new-password" placeholder="請輸入新密碼" class="form-input !rounded-full" />
        </div>
        <div>
          <label for="reset-confirm" class="form-label">確認新密碼</label>
          <input id="reset-confirm" v-model="confirmation" type="password" autocomplete="new-password" placeholder="請再次輸入新密碼" class="form-input !rounded-full" />
        </div>
        <button :disabled="submitting" class="w-full rounded-xl bg-brand-accent py-3.5 font-bold text-white hover:bg-red-700">確認修改密碼</button>
        <p v-if="message" role="status" class="text-center text-sm text-brand-accent">{{ message }}</p>
      </form>
    </div>
  </section>
</template>

<style scoped>
.reset-card {
  --side-gap: min(30px, 5vw);
  margin: 70px var(--side-gap) 0;
  width: calc(100% - 2 * var(--side-gap));
  max-width: 450px;
  min-height: 520px;
  padding-block: 19px;
}
</style>