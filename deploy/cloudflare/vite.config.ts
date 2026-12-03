// Cloudflare Workers 배포 전용 Vite 설정. `npm run deploy:cloudflare` 가 이 파일로 빌드한다.
import { fileURLToPath } from 'node:url';
import { cloudflare } from '@cloudflare/vite-plugin';
import vinext from 'vinext';
import { defineConfig } from 'vite-plus';

export default defineConfig({
  // Worker 에는 파일이 없으므로 저장소를 SQLite 파일(lib/store.ts) 대신 D1(lib/store.d1.ts)로 바꿔 끼운다.
  resolve: { alias: [{ find: /^(.*\/lib\/store)$/, replacement: fileURLToPath(new URL('../../lib/store.d1.ts', import.meta.url)) }] },
  plugins: [vinext(), cloudflare({ viteEnvironment: { name: 'rsc', childEnvironments: ['ssr'] } })],
});
