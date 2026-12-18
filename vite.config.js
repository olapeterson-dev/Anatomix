import { cpSync } from 'node:fs';
import { resolve } from 'node:path';
import { defineConfig } from 'vite';

export default defineConfig({
  plugins: [
    {
      name: 'copy-data-dir',
      closeBundle() {
        cpSync(resolve(import.meta.dirname, 'data'), resolve(import.meta.dirname, 'dist/data'), {
          recursive: true,
        });
      },
    },
  ],
});
