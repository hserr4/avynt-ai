import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import path from 'path'

export default defineConfig({
  plugins: [react()],
  build: {
    outDir: 'dist',
    sourcemap: false,
    rollupOptions: {
      output: {
        manualChunks: {
          'react-vendor': ['react', 'react-dom', 'react-router-dom'],
          'markdown-vendor': ['marked', 'highlight.js/lib/core'],
          'ui-vendor': ['lucide-react', 'sonner'],
        },
      },
    },
  },
  resolve: {
    alias: {
      '@': path.resolve(__dirname, './src'),
    },
  },
  server: {
    port: 3000,
    proxy: {
      '/api': {
        target: 'http://avynt-orchestrator:3000',
        changeOrigin: true,
      },
      '/health': {
        target: 'http://avynt-orchestrator:3000',
        changeOrigin: true,
      },
    },
  },
  test: {
    environment: 'node',
  },
})
