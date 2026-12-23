import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import editor from '@animatorkit/editor/vite';

export default defineConfig({
  plugins: [editor(), react()],
  server: {
    port: 5173,
    proxy: {
      '/api': 'http://localhost:3001',
    },
  },
  build: {
    outDir: 'dist',
    rollupOptions: {
      output: {
        manualChunks: {
          'vendor-three': ['three'],
          'vendor-anime': ['animejs'],
        },
      },
    },
  },
});