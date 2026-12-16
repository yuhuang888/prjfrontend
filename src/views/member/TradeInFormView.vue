<script setup>
import { computed, onMounted, ref } from 'vue'
import { useRouter } from 'vue-router'
import { ChevronDown, ImagePlus, X } from 'lucide-vue-next'
import SectionCard from '@/components/common/SectionCard.vue'
import AlertBox from '@/components/common/AlertBox.vue'
import { createTradeIn, getMyTradeIns, updateTradeIn } from '@/api/tradeIns'

const props = defineProps({ id: String })
const router = useRouter()
const isEdit = computed(() => Boolean(props.id))
const years = Array.from({ length: 22 }, (_, i) => 2026 - i)
const brand = ref('')
const model = ref('')
const productionYear = ref('')
const mileage = ref('')
const expectedPrice = ref('')
const files = ref([])
const previews = ref([])
const existingImageUrls = ref([])
const submitting = ref(false)
const loading = ref(false)
const error = ref('')

function imageUrl(url) {
  if (!url) return ''
  if (/^https?:\/\//i.test(url)) return url
  return url.startsWith('/') ? url : `/${url}`
}

onMounted(async () => {
  if (!isEdit.value) return
  loading.value = true
  try {
    const result = await getMyTradeIns()
    const items = Array.isArray(result) ? result : result?.data ?? []
    const item = items.find((tradeIn) => String(tradeIn.id) === String(props.id))
    if (!item) throw new Error('找不到這筆賣車申請。')
    if (item.status) {
      const normalizedStatus = String(item.status).trim().toLowerCase()
      const pending = ['pending', '審核中', '待審核', '申請中', '待處理'].includes(normalizedStatus)
      if (!pending) {
        throw new Error('此申請已進入後續流程，目前無法修改。')
      }
    }
    brand.value = item.brand ?? ''
    model.value = item.model ?? ''
    productionYear.value = item.productionYear ?? ''
    mileage.value = item.mileage ?? ''
    expectedPrice.value = item.expectedPrice ?? ''
    existingImageUrls.value = Array.isArray(item.imageUrls) ? [...item.imageUrls] : []
  } catch (cause) {
    error.value = cause.message || '載入賣車申請失敗，請稍後再試。'
  } finally {
    loading.value = false
  }
})

function onFilesChange(event) {
  const selected = Array.from(event.target.files ?? [])
  const allowedTypes = ['image/jpeg', 'image/png', 'image/webp']
  const valid = selected.filter((file) => allowedTypes.includes(file.type) && file.size <= 5 * 1024 * 1024)
  const rejected = selected.length - valid.length
  error.value = rejected ? '照片僅支援 JPG、PNG、WEBP，且每張不可超過 5 MB。' : ''
  const remaining = Math.max(0, 10 - existingImageUrls.value.length)
  files.value = [...files.value, ...valid].slice(0, remaining)
  previews.value.forEach((url) => URL.revokeObjectURL(url))
  previews.value = files.value.map((file) => URL.createObjectURL(file))
  event.target.value = ''
}

function removeFile(index) {
  URL.revokeObjectURL(previews.value[index])
  files.value.splice(index, 1)
  previews.value.splice(index, 1)
}

function removeExistingImage(index) {
  existingImageUrls.value.splice(index, 1)
}

async function submitTradeIn() {
  error.value = ''
  const year = Number(productionYear.value)
  const mileageValue = Number(mileage.value)
  const priceValue = Number(expectedPrice.value)

  if (!brand.value.trim() || !model.value.trim() || !year || mileage.value === '' || !priceValue) {
    error.value = '請完整填寫品牌、型號、出廠年份、里程與期望價格。'
    return
  }
  if (mileageValue < 0 || priceValue <= 0) {
    error.value = '里程不可為負數，期望價格必須大於 0。'
    return
  }
  if (!existingImageUrls.value.length && !files.value.length) {
    error.value = '請至少保留或加入一張車輛照片。'
    return
  }

  submitting.value = true
  try {
    const data = {
      brand: brand.value.trim(),
      model: model.value.trim(),
      productionYear: year,
      mileage: mileageValue,
      expectedPrice: priceValue,
    }
    if (isEdit.value) {
      await updateTradeIn(Number(props.id), { ...data, imageUrls: existingImageUrls.value }, files.value)
    } else {
      await createTradeIn(data, files.value)
    }
    await router.replace('/member/trade-ins')
  } catch (cause) {
    error.value = cause.message || (isEdit.value ? '修改賣車申請失敗，請稍後再試。' : '送出賣車申請失敗，請稍後再試。')
  } finally {
    submitting.value = false
  }
}
</script>

<template>
  <SectionCard :title="isEdit ? '修改賣車申請' : '新增賣車申請'" description="照片可上傳 jpg、png、webp，每張最大 5 MB。">
    <div v-if="loading" class="py-8 text-sm text-gray-500">正在載入賣車申請…</div>
    <AlertBox v-else-if="isEdit && error">{{ error }}</AlertBox>
    <form v-else class="space-y-5" novalidate @submit.prevent="submitTradeIn">
      <div class="grid grid-cols-1 sm:grid-cols-2 gap-5">
        <div><label for="ti-brand" class="form-label">品牌 <span class="text-brand-accent">*</span></label><input id="ti-brand" v-model.trim="brand" type="text" maxlength="50" required placeholder="例如：Toyota" class="form-input" /></div>
        <div><label for="ti-model" class="form-label">型號 <span class="text-brand-accent">*</span></label><input id="ti-model" v-model.trim="model" type="text" maxlength="50" required placeholder="例如：Yaris 1.5" class="form-input" /></div>
        <div>
          <label for="ti-year" class="form-label">出廠年份 <span class="text-brand-accent">*</span></label>
          <div class="relative"><select id="ti-year" v-model="productionYear" required class="form-input appearance-none pr-10 cursor-pointer"><option value="">請選擇</option><option v-for="y in years" :key="y" :value="y">{{ y }}</option></select><ChevronDown class="w-4 h-4 text-gray-500 absolute right-4 top-1/2 -translate-y-1/2 pointer-events-none" /></div>
        </div>
        <div><label for="ti-mileage" class="form-label">行駛里程（公里） <span class="text-brand-accent">*</span></label><input id="ti-mileage" v-model="mileage" type="number" min="0" required placeholder="例如：88000" class="form-input" /></div>
      </div>
      <div><label for="ti-price" class="form-label">期望價格（元） <span class="text-brand-accent">*</span></label><input id="ti-price" v-model="expectedPrice" type="number" min="1" step="1000" required placeholder="例如：280000" class="form-input" /></div>
      <div>
        <p class="form-label">車輛照片 <span class="text-brand-accent">*</span></p>
        <div class="grid grid-cols-3 sm:grid-cols-5 gap-3">
          <div v-for="(url, index) in existingImageUrls" :key="url" class="relative aspect-square rounded-xl overflow-hidden bg-gray-100 border border-gray-200">
            <img :src="imageUrl(url)" alt="" class="w-full h-full object-cover" />
            <button type="button" aria-label="移除照片" @click="removeExistingImage(index)" class="absolute top-1.5 right-1.5 w-6 h-6 rounded-full bg-black/70 text-white flex items-center justify-center"><X class="w-3.5 h-3.5" /></button>
          </div>
          <div v-for="(u, index) in previews" :key="u" class="relative aspect-square rounded-xl overflow-hidden bg-gray-100 border border-gray-200">
            <img :src="u" alt="" class="w-full h-full object-cover" />
            <button type="button" aria-label="移除照片" @click="removeFile(index)" class="absolute top-1.5 right-1.5 w-6 h-6 rounded-full bg-black/70 text-white flex items-center justify-center"><X class="w-3.5 h-3.5" /></button>
          </div>
          <label v-if="existingImageUrls.length + files.length < 10" class="aspect-square rounded-xl border-2 border-dashed border-gray-300 hover:border-brand-black flex flex-col items-center justify-center gap-1.5 text-gray-500 hover:text-brand-black cursor-pointer transition-colors">
            <ImagePlus class="w-6 h-6" /><span class="text-xs font-semibold">加入照片</span>
            <input type="file" accept=".jpg,.jpeg,.png,.webp" multiple class="sr-only" @change="onFilesChange" />
          </label>
        </div>
        <p class="form-hint">建議拍外觀四個角度、內裝與儀表板（里程）。</p>
      </div>
      <AlertBox v-if="error">{{ error }}</AlertBox>
      <div class="grid grid-cols-2 sm:flex sm:justify-end gap-3 pt-5 border-t border-gray-100">
        <RouterLink to="/member/trade-ins" class="px-6 py-3 rounded-xl border border-gray-300 hover:bg-brand-gray text-sm font-semibold text-center">取消</RouterLink>
        <button type="submit" :disabled="submitting || loading" class="px-7 py-3 rounded-xl bg-brand-accent hover:bg-red-700 disabled:opacity-50 text-white text-sm font-bold shadow-sm">{{ submitting ? '儲存中…' : (isEdit ? '儲存修改' : '送出申請') }}</button>
      </div>
    </form>
  </SectionCard>
</template>
