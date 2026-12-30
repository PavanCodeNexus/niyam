import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// Use 127.0.0.1 (not localhost) so Windows IPv6 resolution can't miss uvicorn.
const apiProxy = {
  '/api': {
    target: 'http://127.0.0.1:8000',
    changeOrigin: false,
  },
};

export default defineConfig({
  plugins: [react()],
  server: {
    port: 5173,
    proxy: apiProxy,
  },
  preview: {
    port: 4173,
    proxy: apiProxy,
  },
  build: {
    outDir: 'dist',
  },
});
