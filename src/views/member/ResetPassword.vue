<script setup>
import { ref, computed } from 'vue'
import { useRoute } from 'vue-router'

const route = useRoute()
const email = computed(() => typeof route.query.email === 'string' ? route.query.email : '')

const password = ref('')
const confirmation = ref('')
const message = ref('')
const valid = ref(false)

async function submit() {
  valid.value = false
  if (!password.value || !confirmation.value) message.value = '請輸入完整的密碼'
  else if (!/^(?=.*[A-Za-z])(?=.*[0-9]).{8,64}$/.test(password.value)) message.value = '密碼需為 8–64 個字，包含英文字母與數字'
  else if (password.value !== confirmation.value) message.value = '兩次輸入的密碼不一致'
  else {
    if (!email.value) {
    message.value = '重設連結缺少 Email，請從信件中的連結開啟'
    return
    }

    message.value = '正在重設密碼…'

    try {
      const response = await fetch('/api/UserPwReset/reset-password', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email: email.value,
          newPassword: password.value,
          confirmPassword: confirmation.value,
        }),
      })

      // Controller 的 Ok("密碼重設成功") 回傳文字
      const text = await response.text()

      if (!response.ok) {
        message.value = text || `重設失敗（HTTP ${response.status}）`
        return
      }

      valid.value = true
      message.value = text || '密碼重設成功'
      password.value = ''
      confirmation.value = ''
    } catch {
      message.value = '無法連線到後端，請確認 API 已啟動'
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
      <form class="mt-5 space-y-4" @submit.prevent="submit" @input="message = ''">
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
        <button class="w-full rounded-xl bg-brand-accent py-3.5 font-bold text-white hover:bg-red-700">確認修改密碼</button>
        <p role="status" class="text-center text-sm" :class="valid ? 'text-gray-700' : 'text-brand-accent'">{{ message }}</p>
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