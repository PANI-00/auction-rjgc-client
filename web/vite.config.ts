import react from '@vitejs/plugin-react';
import { defineConfig } from 'vitest/config';

// 开发期代理：把 /api 转到后端 http://localhost:8051。
// 安装版由 Electron 主进程代理，web/ 不负责生产代理。
export default defineConfig({
  plugins: [react()],
  server: {
    proxy: {
      '/api': {
        target: 'http://localhost:8051',
        changeOrigin: true,
        cookieDomainRewrite: 'localhost',
      },
      '/uploads': {
        target: 'http://localhost:8051',
        changeOrigin: true,
        cookieDomainRewrite: 'localhost',
      },
    },
  },
  test: {
    environment: 'node',
    include: ['src/**/*.test.ts', 'src/**/*.test.tsx'],
  },
});
