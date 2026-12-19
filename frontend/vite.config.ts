import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react()],
  server: {
    // En local, /api est envoyé au serveur Laravel (php artisan serve).
    // Le navigateur ne voit qu'une seule origine : pas de souci de CORS.
    // Pour viser un autre port : API_URL=http://127.0.0.1:8001 npm run dev
    proxy: { '/api': process.env.API_URL ?? 'http://127.0.0.1:8000' },
  },
})
