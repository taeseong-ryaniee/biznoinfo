# bizno-lookup

사업자등록번호 10자리로 계약 업체 정보를 한 번에 조회하는 Cloudflare Worker.

배포 주소: https://bizno-lookup.taeseong-culture.workers.dev/

## 조회 항목

| 화면 카드 | 출처 | 공공데이터포털 API |
|---|---|---|
| 사업자 상태 | 국세청 | 사업자등록정보 상태조회 (`api.odcloud.kr/api/nts-businessman/v1/status`) |
| 나라장터 등록 | 조달청 | 나라장터 사용자정보서비스 (`1230000/ao/UsrInfoService02`) — 기본정보·업종·공급물품 |
| 직접생산 확인 품목 | 공공구매종합정보망 | `B550598/smppCertInfo/getDPrductList` |
| 여성기업 확인 | 공공구매종합정보망 | `B550598/smppCertInfo/getFnrssList` |

6개 요청을 동시에 보내고, 한 곳이 실패해도 나머지 결과는 그대로 보여 줍니다.

## 준비

1. [공공데이터포털](https://www.data.go.kr)에서 위 3개 서비스를 활용신청합니다.
2. 마이페이지의 **일반 인증키(Decoding)** 를 복사합니다. Encoding 키(`%` 포함)를 넣어도 동작합니다.

## 로컬 실행

```bash
cp .env.example .env
```

`.env`의 `DATA_GO_KR_KEY` 값을 인증키로 바꾼 뒤 실행합니다.

```bash
npx wrangler dev
```

`.dev.vars`가 있으면 Wrangler는 `.env`를 읽지 않습니다. 둘 중 하나만 쓰세요. 두 파일 모두 git에 올라가지 않습니다.

## 배포

인증키는 Worker secret으로 한 번만 등록합니다.

```bash
npx wrangler secret put DATA_GO_KR_KEY
```

```bash
npx wrangler deploy
```

## API

```
GET /api/lookup?bizno=1234567890
```

하이픈은 빼도 되고 넣어도 됩니다. 응답의 각 항목은 `ok: true`이면 데이터를, `ok: false`이면 `error` 메시지를 담습니다.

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

`/api/lookup` 외 경로는 `public/`의 정적 파일을 돌려줍니다.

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
