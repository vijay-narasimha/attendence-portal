
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

export default defineConfig({
  plugins: [react()],
  preview: {
    host: '0.0.0.0',
    port: Number(process.env.PORT) || 4173,
    strictPort: true,
    allowedHosts: [
      'localhost',
      '127.0.0.1',
      'attendence-portal-1-52ho.onrender.com'
    ]
  }
})
