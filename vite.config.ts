import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// base './' позволяет собирать один и тот же dist для локального превью
// и для GitHub Pages в подкаталоге /crm/.
export default defineConfig({
  base: './',
  plugins: [react()],
  server: { port: 5173 },
  preview: { port: 4173 },
})
