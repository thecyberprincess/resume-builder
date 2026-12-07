import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { fileURLToPath, URL } from 'node:url';

// https://vite.dev/config/
export default defineConfig(({ command }) => ({
  // GitHub Pages 的项目站点部署在 /<repo>/ 子路径下，构建时必须带上前缀；
  // 本地 dev 仍然从根路径启动，保持原来的使用习惯。
  base: command === 'build' ? '/resume-builder/' : '/',
  plugins: [react()],
  resolve: {
    alias: {
      '@': fileURLToPath(new URL('./src', import.meta.url)),
    },
  },
  optimizeDeps: {
    exclude: ['lucide-react'],
  },
  server: {
    proxy: {
      '/api': 'http://127.0.0.1:3001',
    },
  },
}));
