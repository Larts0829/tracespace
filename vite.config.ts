import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import basicSsl from '@vitejs/plugin-basic-ssl';

// Camera access requires HTTPS (or localhost). `npm run dev:https` uses the
// "https" mode to serve a self-signed certificate for testing on a phone.
export default defineConfig(({ mode }) => ({
  base: process.env.GITHUB_ACTIONS === 'true' ? '/tracespace/' : '/',
  plugins: [react(), ...(mode === 'https' ? [basicSsl()] : [])],
  server: { host: true, port: 5173 },
}));
