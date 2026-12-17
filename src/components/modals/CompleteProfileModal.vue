<script setup>
import { onMounted, ref } from 'vue'
import { useRouter } from 'vue-router'
import BaseModal from '@/components/common/BaseModal.vue'
import ModalHeader from '@/components/common/ModalHeader.vue'
import { getProfile, completeProfile } from '@/api/auth'
import { updateMemberName } from '@/composables/useAuth'

const emit = defineEmits(['close'])
const router = useRouter()
const profile = ref(null)
const error = ref('')
const submitting = ref(false)

async function load() {
  error.value = ''
  try {
    const member = await getProfile()
    if (!member.needsProfile) {
      emit('close')
      return
    }
    profile.value = member
  } catch (e) {
    error.value = e.message || '無法取得會員資料'
  }
}
onMounted(load)

async function submit(event) {
  if (submitting.value) return
  const data = new FormData(event.currentTarget)
  const name = data.get('name').trim()
  const address = data.get('address').trim()
  if (!name || !address) {
    error.value = '姓名和地址不可只有空白。'
    return
  }
  submitting.value = true
  error.value = ''
  try {
    await completeProfile({
      name, address, phone: data.get('phone').trim(),
      identityNumber: data.get('identityNumber')?.toUpperCase(),
    })
    updateMemberName(name)
    await router.replace('/member/profile')
  } catch (e) {
    error.value = e.message || '儲存失敗，請再試一次。'
  } finally {
    submitting.value = false
  }
}
</script>

<template>
  <BaseModal open width="max-w-lg" @close="!submitting && emit('close')">
    <ModalHeader kicker="GOOGLE 會員" title="完成會員註冊" description="請補齊聯絡資料，日後可直接使用 Google 登入。" />
    <p v-if="error" role="alert" class="mb-4 text-sm text-red-700">{{ error }}</p>
    <button v-if="!profile && error" class="underline" @click="load">重新載入</button>
    <p v-else-if="!profile" role="status"><span class="mx-auto block h-5 w-5 rounded-full border-2 border-current border-t-transparent motion-safe:animate-spin" aria-hidden="true"></span><span class="sr-only">正在載入會員資料…</span></p>
    <form v-else class="space-y-4" @submit.prevent="submit">
      <div class="rounded-xl bg-brand-gray p-4 text-sm break-all">
        <p class="form-label">Google 已驗證的 Email</p>{{ profile.email }}
      </div>
      <div>
        <label for="cp-name" class="form-label">姓名</label>
        <input id="cp-name" name="name" v-model="profile.name" required maxlength="50" autocomplete="name" class="form-input" />
      </div>
      <div>
        <label for="cp-phone" class="form-label">手機</label>
        <input id="cp-phone" name="phone" v-model="profile.phone" type="tel" required pattern="09[0-9]{8}" maxlength="10" placeholder="09 開頭的 10 碼數字" class="form-input" />
      </div>
      <div v-if="profile.identityNumber">
        <p class="form-label">身分證字號（已填寫，無法修改）</p>{{ profile.identityNumber }}
      </div>
      <div v-else>
        <label for="cp-id" class="form-label">身分證字號（送出後無法修改）</label>
        <input id="cp-id" name="identityNumber" required maxlength="10" autocomplete="off" pattern="[A-Za-z][0-9]{9}" placeholder="1 個英文字母及 9 位數字" class="form-input uppercase" />
      </div>
      <div>
        <label for="cp-address" class="form-label">地址</label>
        <input id="cp-address" name="address" required maxlength="100" v-model="profile.address" autocomplete="street-address" class="form-input" />
      </div>
      <label class="flex items-start gap-3 text-sm text-gray-600">
        <input type="checkbox" required class="brand-checkbox w-5 h-5 rounded mt-0.5" />
        我已閱讀並同意服務條款與個人資料蒐集聲明
      </label>
      <button type="submit" :disabled="submitting" class="w-full py-3.5 rounded-xl bg-brand-accent hover:bg-red-700 text-white font-bold text-sm disabled:opacity-50">
        完成註冊
      </button>
    </form>
  </BaseModal>
</template>
