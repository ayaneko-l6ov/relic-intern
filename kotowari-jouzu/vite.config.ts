import react from '@vitejs/plugin-react'
import { defineConfig, loadEnv } from 'vite'
import { aiPlugin } from './server/aiPlugin.ts'

// https://vite.dev/config/
export default defineConfig(({ mode }) => {
  // .env.local などから読む。VITE_ で始まらない値はブラウザに渡らない
  const env = loadEnv(mode, process.cwd(), '')
  return {
    plugins: [
      react(),
      aiPlugin({ apiKey: env.GEMINI_API_KEY, model: env.GEMINI_MODEL || 'gemini-2.5-flash' }),
    ],
  }
})
