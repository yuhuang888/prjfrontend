<script setup>
// 文章內文編輯器（CKEditor 5）
// 圖片上傳用 CKEditor 內建的 SimpleUploadAdapter：
//   POST /api/posts/images，表單欄位 upload；成功回 { url }，失敗回 { error: { message } }（和後端約定好的格式）
//   上傳需登入，請求標頭附上 JWT
// 送出的 HTML 會在後端用 HtmlSanitizer 過濾，<img> 只保留本站 /uploads/ 的圖片
import { computed, shallowRef } from 'vue'
import { Ckeditor } from '@ckeditor/ckeditor5-vue'
import {
  ClassicEditor, Essentials, Paragraph, Heading, Bold, Italic, Link, List, BlockQuote,
  Table, TableToolbar, Image, ImageUpload, ImageToolbar, ImageCaption, ImageStyle, SimpleUploadAdapter, PasteFromOffice,
} from 'ckeditor5'
import coreTranslations from 'ckeditor5/translations/zh.js'
import 'ckeditor5/ckeditor5.css'
import { POST_IMAGE_UPLOAD_URL } from '@/api/posts'
import { getAccessToken } from '@/composables/useCurrentUser'
import { CONTENT_MAX_LENGTH } from '@/constants'

const model = defineModel({ type: String, default: '' })
defineProps({ invalid: { type: Boolean, default: false }, disabled: { type: Boolean, default: false } })

const config = {
  licenseKey: 'GPL', // 開源版（GPL 授權）
  language: 'zh',
  translations: [coreTranslations],
  plugins: [
    Essentials, Paragraph, Heading, Bold, Italic, Link, List, BlockQuote,
    Table, TableToolbar, Image, ImageUpload, ImageToolbar, ImageCaption, ImageStyle, SimpleUploadAdapter, PasteFromOffice,
  ],
  toolbar: ['heading', '|', 'bold', 'italic', 'link', '|', 'bulletedList', 'numberedList', 'blockQuote', '|', 'insertTable', 'uploadImage', '|', 'undo', 'redo'],
  heading: {
    options: [
      { model: 'paragraph', title: '內文', class: 'ck-heading_paragraph' },
      { model: 'heading2', view: 'h2', title: '標題', class: 'ck-heading_heading2' },
      { model: 'heading3', view: 'h3', title: '小標題', class: 'ck-heading_heading3' },
    ],
  },
  image: {
    toolbar: ['toggleImageCaption', 'imageTextAlternative'],
    upload: { types: ['jpeg', 'png', 'webp'] },
  },
  table: { contentToolbar: ['tableColumn', 'tableRow', 'mergeTableCells'] },
  simpleUpload: {
    uploadUrl: POST_IMAGE_UPLOAD_URL,
    headers: { Authorization: `Bearer ${getAccessToken() ?? ''}` },
  },
  placeholder: '分享你的經驗：車況、保養紀錄、開車心得……可以插入照片。',
}

const editorInstance = shallowRef(null)

// 編輯區套用和文章頁相同的樣式（.post-body）
function onReady(editor) {
  editorInstance.value = editor
  editor.editing.view.change((writer) => {
    writer.addClass('post-body', editor.editing.view.document.getRoot())
  })
}

const length = computed(() => model.value.length)

// CKEditor 的 v-model 有約 0.3 秒的延遲，打完字立刻送出會少最後幾個字
// → 送出前呼叫 getData() 直接向編輯器取最新內容
defineExpose({
  getData: () => editorInstance.value?.getData() ?? model.value,
})
</script>

<template>
  <div :class="invalid ? 'rich-editor--invalid' : ''" class="rich-editor">
    <Ckeditor v-model="model" :editor="ClassicEditor" :config="config" :disabled="disabled" @ready="onReady" />
    <div class="flex justify-between gap-3 px-4 py-2.5 bg-white border border-t-0 border-gray-200 rounded-b-xl text-xs text-gray-400">
      <span class="hidden sm:inline">可插入 jpg、png、webp 照片，每張最大 5 MB</span>
      <span :class="length > CONTENT_MAX_LENGTH ? 'text-brand-accent font-semibold' : ''" class="ml-auto">{{ length.toLocaleString() }} / {{ CONTENT_MAX_LENGTH.toLocaleString() }}</span>
    </div>
  </div>
</template>

<style scoped>
.rich-editor :deep(.ck.ck-editor__top .ck-toolbar) {
  border-color: #e5e7eb;
  border-top-left-radius: 0.75rem;
  border-top-right-radius: 0.75rem;
  background: rgb(243 244 246 / 0.7);
}
.rich-editor :deep(.ck.ck-editor__editable_inline) {
  min-height: 320px;
  padding: 1rem 1.25rem;
  border-color: #e5e7eb;
}
.rich-editor :deep(.ck.ck-editor__editable.ck-focused:not(.ck-editor__nested-editable)) {
  border-color: #0a0a0a;
  box-shadow: none;
}
.rich-editor--invalid :deep(.ck.ck-editor__editable_inline),
.rich-editor--invalid :deep(.ck.ck-editor__top .ck-toolbar) {
  border-color: #BB0A30;
}
</style>
