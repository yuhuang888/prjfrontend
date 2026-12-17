<script setup>
import { computed, onMounted, ref, watch } from 'vue'
import { Pencil } from 'lucide-vue-next'
import SectionCard from '@/components/common/SectionCard.vue'
import { formatDate, formatPhone } from '@/utils/format'
import { usePreview } from '@/composables/usePreview'
import { getProfile, updateProfile } from '../../api/auth.js'
import { useRouter } from 'vue-router'

const router = useRouter()

// 之後：GET /api/me、PUT /api/me（只能改姓名、手機、地址）。版面預覽：?state=edit 編輯中
const { state, modal } = usePreview()
const editing = computed(() => state.value === 'edit')
const me = ref(null)
const loading = ref(true)
const loadError = ref('')

async function loadProfile() {
  loading.value = true
  loadError.value = ''

  try {
    me.value = await getProfile()
  } catch (error) {
    loadError.value = error.message || '無法載入會員資料'
  } finally {
    loading.value = false
  }
}

onMounted(loadProfile)
watch(modal, (next, previous) => {
  if (previous === 'complete' && !next) loadProfile()
})
const loginLabels = { Google: 'Google 登入', Password: 'Email 與密碼' }
const rows = computed(() => {
  const member = me.value
  if (!member) return []

  return [
    ['Email', member.email, ''],
    ['登入方式', loginLabels[member.loginMethod] ?? '請重新登入以確認', ''],
    ['姓名', member.name, ''],
    ['手機', member.phone ? formatPhone(member.phone) : '—', ''],
    ['身分證字號', member.identityNumber?.replace(/.(?=.{3})/g, '＊') || '—', '僅顯示末三碼'],
    ['地址', member.address ?? '—', ''],
    ['加入日期', member.createdAt ? formatDate(member.createdAt) : '—', ''],
  ]
})

async function saveProfile(event) {
  const form = new FormData(event.currentTarget)

  try {
    await updateProfile({
      name: form.get('name').trim(),
      phone: form.get('phone').trim(),
      address: form.get('address').trim(),
    })
    window.alert('會員資料修改成功')
    await loadProfile()
    await router.replace('/member/profile')
  } catch (error) {
    window.alert(error.message || '會員資料修改失敗')
  }
}

</script>

<template>
  <SectionCard title="個人資料" description="姓名、手機與地址可以修改；Email 與身分證字號無法修改。">
    <template #action>
      <RouterLink v-if="me?.needsProfile" to="/member/profile?modal=complete" class="font-semibold text-brand-accent">完成會員註冊</RouterLink>
      <RouterLink v-else-if="!editing" to="/member/profile?state=edit" class="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl border border-gray-300 hover:border-brand-black text-sm font-semibold self-start"><Pencil class="w-4 h-4" />編輯資料</RouterLink>
    </template>
    <p v-if="loading" role="status"><span class="mx-auto block h-5 w-5 rounded-full border-2 border-current border-t-transparent motion-safe:animate-spin" aria-hidden="true"></span><span class="sr-only">正在載入會員資料…</span></p>
    <p v-else-if="loadError || !me" role="alert">{{ loadError || '無法載入會員資料' }}</p>
    <form v-else-if="editing" class="space-y-5 max-w-xl" novalidate @submit.prevent="saveProfile">
      <div><label for="pf-name" class="form-label">姓名 <span class="text-brand-accent">*</span></label><input name="name" id="pf-name" type="text" maxlength="50" :value="me.name" class="form-input" /></div>
      <div><label for="pf-phone" class="form-label">手機 <span class="text-brand-accent">*</span></label><input name="phone" id="pf-phone" type="tel" :value="me.phone" class="form-input" /><p class="form-hint">09 開頭的 10 碼數字</p></div>
      <div><label for="pf-address" class="form-label">地址 <span class="text-brand-accent">*</span></label><input name="address" id="pf-address" type="text" maxlength="100" :value="me.address" class="form-input" /></div>
      <div class="grid grid-cols-2 sm:flex gap-3 pt-2">
        <RouterLink to="/member/profile" class="px-6 py-3 rounded-xl border border-gray-300 hover:bg-brand-gray text-sm font-semibold text-center">取消</RouterLink>
        <button type="submit" class="px-7 py-3 rounded-xl bg-brand-accent hover:bg-red-700 text-white text-sm font-bold shadow-sm">儲存變更</button>
      </div>
    </form>
    <dl v-else>
      <div v-for="[label, value, note] in rows" :key="label" class="grid grid-cols-1 sm:grid-cols-4 gap-1 sm:gap-4 py-4 border-b border-gray-100 last:border-0">
        <dt class="text-sm text-gray-500">{{ label }}</dt>
        <dd class="sm:col-span-3 text-sm font-semibold" :class="{ 'font-mono': label === '身分證字號' }">{{ value }}<span v-if="note" class="block text-xs font-normal font-sans text-gray-400 mt-1">{{ note }}</span></dd>
      </div>
    </dl>
  </SectionCard>
</template>
