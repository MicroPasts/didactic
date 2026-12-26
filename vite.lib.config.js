import { defineConfig } from 'vite';
import tailwindcss from '@tailwindcss/vite';
import { resolve } from 'node:path';

export default defineConfig({
  plugins: [tailwindcss()],
  build: {
    outDir: 'dist',
    emptyOutDir: true,
    sourcemap: true,
    lib: {
      entry: resolve(__dirname, 'src/index.js'),
      name: 'MuseumLabelWorkbench',
      fileName: (format) => (format === 'umd' ? 'didactic.umd.cjs' : 'didactic.js'),
      formats: ['es', 'umd'],
    },
    rollupOptions: {
      output: {
        exports: 'named',
        assetFileNames: (assetInfo) => {
          if (assetInfo.name && assetInfo.name.endsWith('.css')) {
            return 'didactic.css';
          }
          return 'assets/[name]-[hash][extname]';
        },
      },
    },
  },
});
