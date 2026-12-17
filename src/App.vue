<script setup>
import { onMounted, onUnmounted, watch } from 'vue'
import { useRouter } from 'vue-router'
import { currentMember, getAccessToken, loginExpired } from '@/composables/useAuth'
import AppHeader from '@/components/layout/AppHeader.vue'
import AppFooter from '@/components/layout/AppFooter.vue'
import PreviewBar from '@/components/layout/PreviewBar.vue'
import ModalHost from '@/components/modals/ModalHost.vue'
import AssistantWidget from '@/components/assistant/AssistantWidget.vue'

const isStandalone = import.meta.env.MODE === 'standalone'
const router = useRouter()

// 在會員頁停留超過期限時，下一次操作才攔截，不用計時器打斷使用者。
function checkMemberAction(event) {
  const route = router.currentRoute.value
  if (!route.meta.requiresAuth && !['deposit', 'complete', 'booking', 'booking-pick', 'offer'].includes(route.query.modal)) return
  if (currentMember.value && !getAccessToken()) {
    event.preventDefault()
    event.stopImmediatePropagation()
  }
}

onMounted(() => {
  document.addEventListener('click', checkMemberAction, true)
  document.addEventListener('submit', checkMemberAction, true)
})
onUnmounted(() => {
  document.removeEventListener('click', checkMemberAction, true)
  document.removeEventListener('submit', checkMemberAction, true)
})

watch(loginExpired, (expired) => {
  if (expired) router.replace({ path: '/', query: { modal: 'login' } })
})
</script>

<template>
  <PreviewBar v-if="isStandalone" />
  <AppHeader />
  <RouterView />
  <AppFooter />
  <ModalHost />
  <AssistantWidget />
</template>
