import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import { fairseatAliases, fairseatDedupe } from '../../packages/config/vite.shared';

export default defineConfig({
  plugins: [react(), tailwindcss()],
  resolve: { alias: fairseatAliases, dedupe: fairseatDedupe },
  server: { port: 3003, strictPort: true },
  build: { target: 'es2022' },
});
