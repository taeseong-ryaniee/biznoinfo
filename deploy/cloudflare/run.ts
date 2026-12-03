// `npm run deploy:cloudflare [-- 옵션]` : cloudflare.config.ts 를 잠깐 루트에 두고 배포한 뒤 지운다.
// Node 빌드(`npm run build`)는 루트에 이 파일이 없어야 동작한다.
//   기본: vinext-cloudflare deploy (옵션은 그대로 넘김, 예: -- --dry-run)
//   --first: Worker 가 아직 없을 때. 빌드 후 .env 의 DATA_GO_KR_KEY 를 비밀값으로 함께 올린다.
import { spawnSync } from 'node:child_process';
import { copyFileSync, rmSync } from 'node:fs';

const VITE_CONFIG = 'deploy/cloudflare/vite.config.ts';
const run = (...args: string[]) => spawnSync('npx', args, { stdio: 'inherit', shell: process.platform === 'win32' }).status ?? 1;
const args = process.argv.slice(2);

copyFileSync('deploy/cloudflare/cloudflare.config.ts', 'cloudflare.config.ts');
try {
  process.exitCode = args.includes('--first')
    ? run('vp', 'build', '--config', VITE_CONFIG) || run('cf', 'deploy', '--prebuilt', '--mode', 'production', '--secrets-file', '.env')
    : run('vinext-cloudflare', 'deploy', '--vite-config', VITE_CONFIG, ...args);
} finally {
  rmSync('cloudflare.config.ts', { force: true });
}
