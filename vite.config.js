import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { portaDev } from './scripts/porta-dev.js';

export default defineConfig({
  plugins: [react()],
  // './' faz o app empacotado achar os arquivos ao abrir o index direto do disco.
  base: './',
  // 127.0.0.1 fixo: em algumas máquinas "localhost" vira só IPv6
  // e o Electron nunca encontra o servidor do Vite.
  server: { host: '127.0.0.1', port: portaDev(), strictPort: true },
});
