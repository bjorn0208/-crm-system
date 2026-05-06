import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

export default defineConfig({
  plugins: [react()],
  build: {
    outDir: 'dist'
  },
  plugins: [
    {
      name: 'vercel-static',
      configureServer(server) {
        server.middlewares.use(async (req, res, next) => {
          if (req.url === '/api/health') {
            res.end('OK')
            return
          }
          next()
        })
      }
    }
  ]
})