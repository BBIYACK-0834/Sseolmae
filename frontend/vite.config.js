import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

const backend = 'http://127.0.0.1:8080'
const proxy = { '/api': backend, '/oauth2': backend, '/login/oauth2': backend }
export default defineConfig({
  plugins: [react()],
  server: { proxy, allowedHosts: process.env.DEV_WEB_HOST ? [process.env.DEV_WEB_HOST] : [] },
  preview: { proxy },
})
