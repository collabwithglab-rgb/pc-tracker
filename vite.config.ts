import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// https://vitejs.dev/config/
export default defineConfig({
  plugins: [react()],
  clearScreen: false,
  server: {
    host: '127.0.0.1',
    port: 3000,
    strictPort: true,
    open: false,
    watch: {
      ignored: ['**/src-tauri/**', '**/target/**', '**/pctracker-target/**'],
    },
  },
  optimizeDeps: {
    entries: ['index.html'],
  },
  build: {
    rollupOptions: {
      output: {
        manualChunks(id) {
          if (id.includes('node_modules/react') || id.includes('node_modules/react-dom')) {
            return 'vendor-react';
          }
          if (id.includes('node_modules/lucide-react')) {
            return 'vendor-icons';
          }
          if (id.includes('/src/locales/') && id.endsWith('.json')) {
            return 'locales-bundle';
          }
          return undefined;
        },
      },
    },
  },
  envPrefix: ['VITE_', 'TAURI_ENV_*'],
});
