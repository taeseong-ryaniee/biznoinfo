// 사업자등록번호 하나로 국세청·나라장터·SMPP(직접생산, 여성기업)를 동시에 조회해 한 JSON으로 돌려준다.
// 인증키는 Worker secret DATA_GO_KR_KEY 에만 두고 브라우저로 내보내지 않는다.

const NTS = 'https://api.odcloud.kr/api/nts-businessman/v1/status';
const G2B = 'https://apis.data.go.kr/1230000/ao/UsrInfoService02';
const SMPP = 'https://apis.data.go.kr/B550598/smppCertInfo';
const MAX_PAGES = 10; // 100건 × 10쪽. 이보다 많으면 잘린 채로 보여 주지 않고 오류로 알린다.

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (url.pathname !== '/api/lookup') return env.ASSETS.fetch(request);

    const bizno = (url.searchParams.get('bizno') || '').replace(/\D/g, '');
    if (!/^\d{10}$/.test(bizno)) return json({ error: '사업자등록번호 10자리를 입력해 주세요.' }, 400);
    if (!env.DATA_GO_KR_KEY) return json({ error: '서버에 DATA_GO_KR_KEY가 설정되지 않았습니다.' }, 500);

    const key = env.DATA_GO_KR_KEY.includes('%') ? env.DATA_GO_KR_KEY : encodeURIComponent(env.DATA_GO_KR_KEY);
    const [nts, basic, industries, products, dprdct, women] = await Promise.allSettled([
      ntsStatus(bizno, key),
      g2bAll('getPrcrmntCorpBasicInfo02', '3', bizno, key),
      g2bAll('getPrcrmntCorpIndstrytyInfo02', '1', bizno, key),
      g2bAll('getPrcrmntCorpSplyPrdctInfo02', '1', bizno, key),
      smppAll('getDPrductList', bizno, key),
      smppAll('getFnrssList', bizno, key),
    ]);

    return json({
      bizno,
      stdrDate: today(),
      nts: settle(nts, (data) => ({ data })),
      g2b: settleAll({ basic, industries, products }, ({ basic, industries, products }) => ({
        basic: basic.find((b) => b.bizno === bizno) || null,
        industries,
        products,
      })),
      dprdct: settle(dprdct, (items) => ({ items })),
      women: settle(women, (items) => ({ items })),
    });
  },
};

async function ntsStatus(bizno, key) {
  const text = await getText(`${NTS}?serviceKey=${key}&returnType=JSON`, {
    method: 'POST',
    headers: { 'content-type': 'application/json', accept: 'application/json' },
    body: JSON.stringify({ b_no: [bizno] }),
  });
  const body = parseJson(text);
  if (body.status_code !== 'OK' || !body.data?.[0]) throw new Error(body.msg || brief(text));
  return body.data[0];
}

async function g2bAll(op, inqryDiv, bizno, key) {
  const items = [];
  for (let page = 1; page <= MAX_PAGES; page++) {
    const text = await getText(
      `${G2B}/${op}?serviceKey=${key}&type=json&numOfRows=100&pageNo=${page}&inqryDiv=${inqryDiv}&bizno=${bizno}`,
    );
    const { header, body } = parseJson(text).response || {};
    if (header?.resultCode !== '00') throw new Error(`${header?.resultCode ?? ''} ${header?.resultMsg ?? brief(text)}`.trim());
    const raw = body?.items;
    const list = Array.isArray(raw) ? raw : raw?.item ? [raw.item].flat() : [];
    items.push(...list);
    const total = Number(body?.totalCount) || 0;
    if (items.length >= total || list.length === 0) return items;
  }
  throw new Error(`${op}: 결과가 ${MAX_PAGES * 100}건을 넘어 모두 가져오지 못했습니다.`);
}

async function smppAll(op, bizno, key) {
  const items = [];
  for (let page = 1; page <= MAX_PAGES; page++) {
    const xml = await getText(
      `${SMPP}/${op}?ServiceKey=${key}&stdrDate=${today()}&bsnmNo=${bizno}&numOfRows=100&pageNo=${page}`,
    );
    const code = tag(xml, 'resultCode');
    if (code === '90' || code === '03') return items; // 90 "매칭데이터가 존재하지 않습니다" = 유효한 확인서 없음
    if (code !== '00') throw new Error(tag(xml, 'resultMsg') || tag(xml, 'returnAuthMsg') || brief(xml));
    // ponytail: 평평한 <item> 목록만 다루는 정규식 파서. 응답에 중첩 태그가 생기면 XML 파서로 바꿀 것.
    const list = [...xml.matchAll(/<item>([\s\S]*?)<\/item>/g)].map((m) =>
      Object.fromEntries([...m[1].matchAll(/<(\w+)>([\s\S]*?)<\/\1>/g)].map(([, k, v]) => [k, unxml(v)])),
    );
    items.push(...list);
    if (items.length >= (Number(tag(xml, 'totalCount')) || 0) || list.length === 0) return items;
  }
  throw new Error(`${op}: 결과가 ${MAX_PAGES * 100}건을 넘어 모두 가져오지 못했습니다.`);
}

async function getText(url, init = {}) {
  const res = await fetch(url, { ...init, signal: AbortSignal.timeout(15000) });
  const text = await res.text();
  if (!res.ok) throw new Error(`HTTP ${res.status} ${brief(text)}`);
  return text;
}

function parseJson(text) {
  try {
    return JSON.parse(text);
  } catch {
    throw new Error(tag(text, 'returnAuthMsg') || tag(text, 'errMsg') || brief(text));
  }
}

function settle(result, ok) {
  return result.status === 'fulfilled' ? { ok: true, ...ok(result.value) } : { ok: false, error: result.reason?.message || String(result.reason) };
}

function settleAll(results, ok) {
  const failed = Object.entries(results).filter(([, r]) => r.status === 'rejected');
  if (failed.length) return { ok: false, error: failed.map(([name, r]) => `${name}: ${r.reason?.message || r.reason}`).join('\n') };
  return { ok: true, ...ok(Object.fromEntries(Object.entries(results).map(([k, r]) => [k, r.value]))) };
}

const today = () => new Date(Date.now() + 9 * 3600e3).toISOString().slice(0, 10).replaceAll('-', ''); // KST
const tag = (xml, name) => unxml(xml.match(new RegExp(`<${name}>([\\s\\S]*?)</${name}>`))?.[1] ?? '');
const unxml = (s) => s.replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, '$1').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&amp;/g, '&').trim();
const brief = (t) => t.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 300);
const json = (body, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' } });
