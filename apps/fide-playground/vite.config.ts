import { defineConfig } from 'vite';
import vue from '@vitejs/plugin-vue';
import { fileURLToPath, URL } from 'node:url';

export default defineConfig({
  plugins: [vue()],
  resolve: {
    alias: {
      '@chess-kernel/core': fileURLToPath(new URL('../../chess-kernel/src/index.ts', import.meta.url)),
      '@chess-kernel/rules-fide': fileURLToPath(new URL('../../packages/rules-fide/src/index.ts', import.meta.url)),
      '@chess-kernel/notation-pgn': fileURLToPath(new URL('../../packages/notation-pgn/src/index.ts', import.meta.url)),
      '@chess/vue-chess-board': fileURLToPath(new URL('../../packages/vue-chess-board/src/index.ts', import.meta.url))
    }
  }
});
