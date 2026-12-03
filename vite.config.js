import vinext from 'vinext';
import { defineConfig } from 'vite-plus';

// Vercel 빌드(VERCEL=1)에서만 Nitro 로 Vercel 출력(.vercel/output)을 만든다. 그 밖에는 Node 용(`npm start`).
// Cloudflare 는 deploy/cloudflare/vite.config.js 를 쓴다.
const nitro = process.env.VERCEL ? [(await import('nitro/vite')).nitro()] : [];

export default defineConfig({
  plugins: [vinext(), ...nitro],
});
