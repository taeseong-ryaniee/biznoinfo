// Cloudflare Workers 배포 전용 Vite 설정. `npm run deploy:cloudflare` 가 이 파일로 빌드한다.
import { cloudflare } from '@cloudflare/vite-plugin';
import vinext from 'vinext';
import { defineConfig } from 'vite-plus';

export default defineConfig({
  plugins: [vinext(), cloudflare({ viteEnvironment: { name: 'rsc', childEnvironments: ['ssr'] } })],
});
