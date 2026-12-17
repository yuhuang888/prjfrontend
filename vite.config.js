import { defineConfig } from 'vite'
import vue from '@vitejs/plugin-vue'
import { fileURLToPath, URL } from 'node:url'

// 開發時（npm run dev）把這些路徑轉給後端；Docker 版改由 nginx 轉發，不會用到這裡
const backend = {
  target: 'https://localhost:7075',
  changeOrigin: true,
  secure: false, // 本機開發憑證
}

export default defineConfig({
  plugins: [vue()],
  resolve: {
    alias: { '@': fileURLToPath(new URL('./src', import.meta.url)) },
  },
  server: {
    proxy: {
      '/api': backend,      // 後端 API
      '/uploads': backend,  // 論壇上傳的圖片（wwwroot/uploads）
      '/car/': backend,     // 車輛照片（wwwroot/car）
    },
  },
})