# bizno-lookup

사업자등록번호 10자리로 계약 업체 정보를 한 번에 조회하는 웹 앱입니다. 내 서버(Node), Vercel, Cloudflare Workers 중 원하는 곳에 배포할 수 있습니다.

TypeScript로 작성한 Next.js App Router 코드를 [vinext](https://vinext.dev/)로 Vite 위에서 빌드하고, 도구는 [Vite+](https://viteplus.dev/)(`vp`)를 씁니다.

## 조회 항목

| 항목 | 출처 | 공공데이터포털 API |
|---|---|---|
| 개인·법인 구분 | 사업자등록번호 체계 | 없음 (번호 가운데 두 자리로 판별) |
| 사업자 상태 | 국세청 | 사업자등록정보 상태조회 (`api.odcloud.kr/api/nts-businessman/v1/status`) |
| 법인등록번호 | 금융위원회 | 기업기본정보 (`1160100/service/GetCorpBasicInfoService_V2`) — 법인만 조회 |
| 업태·업종 | 근로복지공단 | 고용/산재보험 현황정보 (`B490001/gySjbPstateInfoService`) |
| 나라장터 등록 | 조달청 | 나라장터 사용자정보서비스 (`1230000/ao/UsrInfoService02`) — 기본정보·업종·공급물품 |
| 직접생산 확인 품목 | 공공구매종합정보망 | `B550598/smppCertInfo/getDPrductList` |
| 여성기업 확인 | 공공구매종합정보망 | `B550598/smppCertInfo/getFnrssList` |

최대 8개 요청을 동시에 보내고, 한 곳이 실패해도 나머지 결과는 그대로 보여 줍니다.

### 조회 결과 저장

공공 API는 가끔 응답 없이 멈춥니다. 요청마다 7초 안에 응답이 없으면 한 번 더 시도하고, 그래도 실패하면 그 출처의 마지막 성공 결과를 "○○ 저장 기준" 표시와 함께 보여 줍니다. 저장된 결과가 없으면 조회 실패로 표시합니다.

| 배포처 | 저장소 |
|---|---|
| 내 서버 (Node) | SQLite 파일 `data/bizno.db` (`SQLITE_PATH`로 위치 변경). git에는 올라가지 않습니다. |
| Cloudflare Workers | D1 데이터베이스 `bizno-lookup`. 첫 배포 때 자동으로 만들어집니다. |
| Vercel | 파일을 남길 수 없어 저장 없이 동작합니다. |

## 시작하기

필요한 것: Node.js 22.18 이상, 공공데이터포털 계정.

### 1. 인증키 발급

[공공데이터포털](https://www.data.go.kr)에서 위 표의 서비스 5개(국세청 상태조회, 금융위원회 기업기본정보, 근로복지공단 고용/산재보험 현황정보, 조달청 나라장터 사용자정보, 공공구매종합정보망 인증정보)를 활용신청하고, 마이페이지의 **일반 인증키(Decoding)** 를 복사합니다. Encoding 키(`%` 포함)를 넣어도 동작합니다.

### 2. 설치

```bash
git clone https://github.com/taeseong-ryaniee/bizno-lookup.git
```

```bash
cd bizno-lookup
```

```bash
npm install
```

### 3. 인증키 넣기

```bash
cp .env.example .env
```

`.env`의 `DATA_GO_KR_KEY` 값을 1번에서 복사한 키로 바꿉니다. `.env`는 git에 올라가지 않습니다.

### 4. 실행

```bash
npm run dev
```

## 배포

키는 어느 곳이든 서버 환경변수 `DATA_GO_KR_KEY`로만 읽고 브라우저로 보내지 않습니다.

### 내 서버 (Node)

```bash
npm run build
```

```bash
npm start
```

`.env`를 자동으로 읽고 3000번 포트로 열립니다. 포트는 `PORT` 환경변수로 바꿉니다.

### Vercel

1. Vercel에서 이 레포를 가져옵니다. Build Command는 `npm run build`로 둡니다.
2. Environment Variables에 `DATA_GO_KR_KEY`를 추가합니다.
3. Deploy를 누릅니다.

Vercel 빌드에서는 `VERCEL=1`이 자동으로 설정되고, 이때만 Nitro가 Vercel용 출력(`.vercel/output`)을 만듭니다. Nitro는 아직 rc 버전입니다.

### Cloudflare Workers

Worker가 아직 없을 때(첫 배포)는 `.env`에 키를 넣은 뒤 실행합니다. 키가 비밀값으로 함께 올라갑니다.

```bash
npm run deploy:cloudflare -- --first
```

그다음부터는 이것만 실행합니다. 등록한 키는 배포해도 유지됩니다.

```bash
npm run deploy:cloudflare
```

Worker 이름은 [deploy/cloudflare/cloudflare.config.ts](deploy/cloudflare/cloudflare.config.ts)의 `name`에서 바꿉니다. vinext는 루트에 `cloudflare.config.ts`가 있으면 모든 빌드를 Cloudflare용으로 보기 때문에, 이 파일은 `deploy/cloudflare/`에 두고 배포할 때만 잠깐 루트로 복사합니다.

키를 바꿀 때:

```bash
npx cf workers secrets update DATA_GO_KR_KEY --worker bizno-lookup --type secret_text
```

## API

화면 없이 JSON만 받을 수도 있습니다.

```
GET /api/lookup?bizno=1234567890
```

하이픈은 넣어도 되고 빼도 됩니다. `bizType`을 뺀 각 항목은 `ok: true`이면 데이터를, `ok: false`이면 `error` 메시지를 담습니다. `ok: true`인데 `savedAt`(ISO 시각)이 있으면 실시간 조회에 실패해 저장된 결과를 돌려준 것입니다.

```json
{
  "bizno": "1234567890",
  "stdrDate": "20261203",
  "bizType": { "kind": "법인", "detail": "영리법인 본점" },
  "nts":    { "ok": true, "data": { "b_stt": "계속사업자", "tax_type": "부가가치세 일반과세자" } },
  "g2b":    { "ok": true, "basic": {}, "industries": [], "products": [] },
  "dprdct": { "ok": true, "items": [] },
  "women":  { "ok": true, "items": [] },
  "corp":   { "ok": true, "crno": "1101111234567" },
  "employ": { "ok": true, "sites": [] }
}
```

`bizType.kind`는 `개인`, `법인`, `기타`(국가기관·종교단체 등) 중 하나입니다. `corp.crno`(법인등록번호)는 법인일 때만 조회하고, 금융위원회 자료에 없으면 `null`입니다. `employ.sites`는 고용보험 가입 사업장 목록(업종 `gyEopjongNm`, 상시인원 `sangsiInwonCnt`)입니다.

## 명령

| 명령 | 하는 일 |
|---|---|
| `npm run dev` | 개발 서버 |
| `npm run build` | Node용 빌드 (`vp build`) |
| `npm start` | 빌드 결과 실행 (`vinext start`) |
| `npm test` | 단위 테스트 (`vp test`) |
| `npm run typecheck` | 타입 검사 (`tsc`) |
| `npm run deploy:cloudflare` | Cloudflare Workers 배포 |

## 구조

```
app/                  페이지·레이아웃·전역 CSS, API 라우트(app/api/lookup/route.ts)
components/           화면 컴포넌트
  cards/              출처별 결과 카드
  lucian/             Lucian UX/UI 요소 (#025 입력, #439 카드, #072 알림, #008 복사, #436 창)
lib/                  서버 조회 로직(출처별 파일), 저장소(store.ts: SQLite, store.d1.ts: D1), 표시용 포맷, 테스트
vendor/lucian-icons/  Lucian Icons (배포본 JS 그대로 둔다)
types.d.ts            CSS import·Lucian 아이콘 태그 타입 선언
deploy/cloudflare/    Cloudflare 배포 설정과 스크립트
```

## 제한

- 저장된 결과로 대신하는 조건은 시간 초과뿐 아니라 모든 조회 실패(인증키 오류 포함)입니다. 화면에는 저장 시각이 함께 나옵니다.
- API별로 100건 × 10쪽(1,000건)까지만 가져옵니다. 넘으면 잘린 결과 대신 오류를 표시합니다.
- 나라장터 업종 중 업종명이 비어 있는 폐지 코드는 응답에서 뺍니다.
- 법인등록번호는 금융위원회 기업기본정보에 있는 법인만 나옵니다. 사업자번호별 이력은 최근 100건까지만 봅니다.
- 업종은 표준산업분류 이름이고, 업태는 고용보험 업종코드 앞 두 자리로 찾은 표준산업분류 대분류입니다. 둘 다 국세청 사업자등록증의 업태·종목과 다를 수 있습니다.
- 업태·업종은 고용보험에 가입한 사업장(최대 100곳)만 나옵니다.
- 개인·법인 구분은 번호 체계로만 판별합니다. 개인사업자의 과세·면세는 국세청 응답의 과세유형을 봅니다.
- 공공구매종합정보망 XML은 정규식으로 파싱합니다. 응답에 중첩 태그가 생기면 XML 파서로 바꿔야 합니다.

## 라이선스 표기

- 화면 요소: [Lucian UX/UI Prompt](https://lucianlabs.dev/uxui-prompt/) (MIT, © 2026 Seokwoooo)
- 아이콘: [Lucian Icons](https://lucianlabs.dev/icons/) (MIT)
- 폰트: [Wanted Sans](https://github.com/wanteddev/wanted-sans), 페이퍼로지 — 각 배포처의 라이선스를 따릅니다.
