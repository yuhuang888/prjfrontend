import { defineConfig } from 'vite'
import vue from '@vitejs/plugin-vue'
import { fileURLToPath, URL } from 'node:url'

export default defineConfig({
  plugins: [vue()],
  resolve: {
    alias: { '@': fileURLToPath(new URL('./src', import.meta.url)) },
  },
  server: {
    // 之後串接 API 時使用：/api、/uploads、/images 轉給後端（CarShop 的 http 位址）
    proxy: {
      '/api': {
        target: 'https://localhost:7075',
        changeOrigin: true,
        secure: false, // 本機開發憑證
      },
      '/uploads': {
        target: 'https://localhost:7075',
        changeOrigin: true,
        secure: false,
      },
      '/car/': {
        target: 'https://localhost:7075',
        changeOrigin: true,
        secure: false,
      },
      '/images': 'http://localhost:5054',
    },
  },
})
