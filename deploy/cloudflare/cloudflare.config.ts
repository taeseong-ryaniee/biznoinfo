// Cloudflare Worker 설정(`vinext init --platform=cloudflare` 로 만든 것에 인증키 비밀값만 추가).
// vinext 는 루트에 이 파일이 있으면 모든 빌드를 Cloudflare 용으로 보므로 여기 두고, 배포할 때만 루트로 복사한다.
import { bindings, defineConfig, defineWorker } from 'cf/config';

export default defineConfig({
  worker: defineWorker({
    name: 'bizno-lookup',
    entrypoint: 'vinext/server/fetch-handler',
    compatibilityDate: '2026-12-03',
    // 기본 실행 위치(홍콩·도쿄)에서 한국 공공 API 연결이 가끔 멈춰, API 서버 가까운 곳에서 실행한다.
    placement: { hostname: 'apis.data.go.kr' },
    assets: {
      htmlHandling: 'none',
      notFoundHandling: 'none',
      runWorkerFirst: ['/*', '!/_next/static/*', '!/*/_next/static/*'],
    },
    env: {
      ASSETS: bindings.assets(),
      DATA_GO_KR_KEY: bindings.secret(),
      // 조회 결과 저장소(lib/store.d1.ts). id 가 없으면 첫 배포 때 같은 이름으로 자동으로 만들어진다.
      DB: bindings.d1({ name: 'bizno-lookup' }),
    },
  }),
});
