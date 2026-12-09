import { defineConfig } from 'vite';

export default defineConfig({
  publicDir: false,
  esbuild: { jsx: 'automatic' },
  build: {
    target: 'safari16.4',
    outDir: 'public/assets',
    emptyOutDir: true,
    rollupOptions: { input: 'src/client.tsx', output: { entryFileNames: 'client.js' } },
  },
});
