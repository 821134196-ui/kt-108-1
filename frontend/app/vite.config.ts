import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import path from 'path';

export default defineConfig({
  plugins: [react()],
  resolve: {
    alias: {
      '@gym/ui-common': path.resolve(__dirname, '../packages/ui-common/src'),
      '@gym/ui-member': path.resolve(__dirname, '../packages/ui-member/src'),
      '@gym/ui-course': path.resolve(__dirname, '../packages/ui-course/src'),
      '@gym/ui-pt': path.resolve(__dirname, '../packages/ui-pt/src'),
      '@gym/ui-store': path.resolve(__dirname, '../packages/ui-store/src'),
      '@gym/ui-marketing': path.resolve(__dirname, '../packages/ui-marketing/src'),
      '@gym/ui-report': path.resolve(__dirname, '../packages/ui-report/src'),
    },
  },
  server: {
    port: 5173,
    proxy: {
      '/api': 'http://localhost:3001',
    },
  },
});
