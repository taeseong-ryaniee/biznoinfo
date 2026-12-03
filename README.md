# bizno-lookup

사업자등록번호 10자리로 계약 업체 정보를 한 번에 조회하는 웹 페이지입니다. Cloudflare Workers 무료 플랜에 그대로 배포할 수 있습니다.

## 조회 항목

| 화면 카드 | 출처 | 공공데이터포털 API |
|---|---|---|
| 사업자 상태 | 국세청 | 사업자등록정보 상태조회 (`api.odcloud.kr/api/nts-businessman/v1/status`) |
| 나라장터 등록 | 조달청 | 나라장터 사용자정보서비스 (`1230000/ao/UsrInfoService02`) — 기본정보·업종·공급물품 |
| 직접생산 확인 품목 | 공공구매종합정보망 | `B550598/smppCertInfo/getDPrductList` |
| 여성기업 확인 | 공공구매종합정보망 | `B550598/smppCertInfo/getFnrssList` |

6개 요청을 동시에 보내고, 한 곳이 실패해도 나머지 결과는 그대로 보여 줍니다.

## 사용법

필요한 것: Node.js 20 이상, Cloudflare 계정, 공공데이터포털 계정.

### 1. 인증키 발급

[공공데이터포털](https://www.data.go.kr)에서 위 표의 서비스 3개를 활용신청하고, 마이페이지의 **일반 인증키(Decoding)** 를 복사합니다. Encoding 키(`%` 포함)를 넣어도 동작합니다.

### 2. 코드 받기

```bash
git clone https://github.com/taeseong-ryaniee/bizno-lookup.git
```

```bash
cd bizno-lookup
```

Worker 이름을 바꾸려면 `wrangler.jsonc`의 `name`을 고칩니다.

### 3. 배포

```bash
npx wrangler deploy
```

처음 실행하면 브라우저가 열리고 Cloudflare 로그인을 요청합니다.

### 4. 인증키 등록

```bash
npx wrangler secret put DATA_GO_KR_KEY
```

프롬프트에 1번에서 복사한 키를 붙여 넣습니다. 키는 Cloudflare에만 저장되고 브라우저로 전달되지 않습니다.

### 5. 접속

`https://<Worker 이름>.<내 서브도메인>.workers.dev` 로 접속합니다. 주소는 3번 배포 결과에 표시됩니다.

## 환경변수

| 이름 | 설명 |
|---|---|
| `DATA_GO_KR_KEY` | 공공데이터포털 일반 인증키. 형식은 `.env.example` 참고 |

## API

화면 없이 JSON만 받을 수도 있습니다.

```
GET /api/lookup?bizno=1234567890
```

하이픈은 넣어도 되고 빼도 됩니다. 응답의 각 항목은 `ok: true`이면 데이터를, `ok: false`이면 `error` 메시지를 담습니다.

```json
{
  "bizno": "1234567890",
  "stdrDate": "20261203",
  "nts":    { "ok": true, "data": { "b_stt": "계속사업자" } },
  "g2b":    { "ok": true, "basic": {}, "industries": [], "products": [] },
  "dprdct": { "ok": true, "items": [] },
  "women":  { "ok": true, "items": [] }
}
```

## 구조

```
src/index.js       Worker. 공공 API 프록시, 인증키는 서버에만 둠
public/index.html  조회 화면 (빌드 없음)
public/icons/      아이콘 웹 컴포넌트
wrangler.jsonc     Worker 설정
```

## 제한

- API별로 100건 × 10쪽(1,000건)까지만 가져옵니다. 넘으면 잘린 결과 대신 오류를 표시합니다.
- 공공구매종합정보망 XML은 정규식으로 파싱합니다. 응답에 중첩 태그가 생기면 XML 파서로 바꿔야 합니다.

## 라이선스 표기

화면 컴포넌트는 [Lucian UX/UI Prompt](https://lucianlabs.dev/uxui-prompt/) (MIT, © 2026 Seokwoooo)를 사용했습니다.
