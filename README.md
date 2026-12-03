# biznoinfo

사업자등록번호 10자리로 계약 업체 정보를 한 번에 조회하는 웹 앱입니다. 개인·법인 구분, 국세청 사업자 상태, 법인등록번호, 업태/업종, 나라장터 등록, 직접생산 확인, 여성기업 확인을 한 화면에 보여 줍니다.

## 작동 방식

![사업자등록번호를 넣으면 서버가 공공 API 5곳에 한 번에 조회하고, 응답이 없는 곳은 한 번 더 시도한 뒤 저장된 결과를 저장 시각과 함께 보여 준다](docs/how-it-works.gif)

## 설치

필요한 것: Node.js 22.18 이상, [공공데이터포털](https://www.data.go.kr) 계정

### 1. 공공데이터포털 API 활용신청

아래 API 5개를 모두 활용신청합니다. 다섯 개 모두 자동승인입니다.

| API | 쓰는 곳 | 하루 호출 한도 |
|---|---|---|
| [국세청_사업자등록정보 진위확인 및 상태조회 서비스](https://www.data.go.kr/data/15081808/openapi.do) | 사업자 상태 | 1,000,000 |
| [금융위원회_기업기본정보](https://www.data.go.kr/data/15043184/openapi.do) | 법인등록번호 | 10,000 |
| [근로복지공단_고용/산재보험 현황정보](https://www.data.go.kr/data/15059256/openapi.do) | 업태/업종 | 10,000 |
| [조달청_나라장터 사용자정보 서비스](https://www.data.go.kr/data/15129466/openapi.do) | 나라장터 등록 | 10,000 |
| [한국중소벤처기업유통원_공공구매종합정보망 인증서 정보 제공 서비스](https://www.data.go.kr/data/15062581/openapi.do) | 직접생산·여성기업 확인 | 100 |

1. 공공데이터포털에 로그인합니다.
2. 표의 링크를 하나씩 열고 **활용신청**을 누른 뒤, 활용목적을 적고 신청합니다.
3. 다섯 개를 다 신청했으면 마이페이지에서 **일반 인증키(Decoding)** 를 복사합니다. 인증키는 계정마다 하나라서 다섯 API에 같은 키를 씁니다.

승인은 신청하자마자 나지만, 키가 실제로 동작하기까지 시간이 조금 걸릴 수 있습니다.

공공구매종합정보망은 한 번 조회할 때 2번 호출하므로, 개발계정으로는 하루 50번 정도 조회할 수 있습니다. 더 필요하면 공공데이터포털에 활용사례를 등록하고 운영계정 트래픽 증가를 신청합니다.

### 2. 내려받기

```bash
git clone https://github.com/taeseong-ryaniee/biznoinfo.git
```

```bash
cd biznoinfo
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

터미널에 나오는 주소를 브라우저로 엽니다.

## 배포

인증키는 서버 환경변수 `DATA_GO_KR_KEY`로만 읽고 브라우저로 보내지 않습니다. 공공 API가 응답하지 않으면 한 번 더 시도하고, 그래도 실패하면 마지막으로 저장한 결과를 저장 시각과 함께 보여 줍니다.

| 배포처 | 방법 | 조회 결과 저장 |
|---|---|---|
| 내 서버 (Node) | 아래 명령 | `data/bizno.db` (SQLite) |
| Vercel | 레포를 가져와 환경변수 `DATA_GO_KR_KEY`를 넣고 Deploy | 저장하지 않음 |
| Cloudflare Workers | 아래 명령 | D1 `bizno-lookup` (첫 배포 때 자동 생성) |

### 내 서버 (Node)

```bash
npm run build
```

```bash
npm start
```

`.env`를 자동으로 읽고 3000번 포트로 열립니다. 포트는 `PORT` 환경변수로 바꿉니다.

### Cloudflare Workers

첫 배포 때는 `.env`의 키가 Worker 비밀값으로 함께 올라갑니다.

```bash
npm run deploy:cloudflare -- --first
```

그다음부터는 이것만 실행합니다.

```bash
npm run deploy:cloudflare
```

## 라이선스

[MIT](LICENSE)

함께 쓰는 외부 자료는 각자의 라이선스를 따릅니다.

- 화면 요소: [Lucian UX/UI Prompt](https://lucianlabs.dev/uxui-prompt/) (MIT, © 2026 Seokwoooo)
- 아이콘: [Lucian Icons](https://lucianlabs.dev/icons/) (MIT)
- 폰트: [Wanted Sans](https://github.com/wanteddev/wanted-sans), 페이퍼로지, Noto Sans KR(작동 방식 영상)
