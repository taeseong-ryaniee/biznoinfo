// 사업자등록번호 하나로 국세청·나라장터·SMPP(직접생산, 여성기업)·금융위(법인등록번호)·근로복지공단(고용보험 업종)을 동시에 조회해 한 JSON으로 돌려준다.
// 인증키는 서버 환경변수 DATA_GO_KR_KEY 에만 두고 브라우저로 내보내지 않는다.
import { bizType } from './bizType.js';
import { corpRegNo } from './fsc.js';
import { g2bBasic, g2bIndustries, g2bProducts } from './g2b.js';
import { today } from './http.js';
import { employSites } from './kcomwel.js';
import { ntsStatus } from './nts.js';
import { directProducts, womenCerts } from './smpp.js';

export async function lookup(request, apiKey) {
  const bizno = (new URL(request.url).searchParams.get('bizno') || '').replace(/\D/g, '');
  if (!/^\d{10}$/.test(bizno)) return json({ error: '사업자등록번호 10자리를 입력해 주세요.' }, 400);
  if (!apiKey) return json({ error: '서버에 DATA_GO_KR_KEY가 설정되지 않았습니다.' }, 500);

  const key = apiKey.includes('%') ? apiKey : encodeURIComponent(apiKey);
  const type = bizType(bizno);
  const [nts, basic, industries, products, dprdct, women, corp, employ] = await Promise.allSettled([
    ntsStatus(bizno, key),
    g2bBasic(bizno, key),
    g2bIndustries(bizno, key),
    g2bProducts(bizno, key),
    directProducts(bizno, key),
    womenCerts(bizno, key),
    type.kind === '법인' ? corpRegNo(bizno, key) : null, // 개인사업자는 법인등록번호가 없다
    employSites(bizno, key),
  ]);

  return json({
    bizno,
    stdrDate: today(),
    bizType: type,
    nts: settle(nts, (data) => ({ data })),
    g2b: settleAll({ basic, industries, products }, ({ basic, industries, products }) => ({
      basic: basic.find((b) => b.bizno === bizno) || null,
      industries: industries.filter((i) => i.indstrytyNm), // 업종명이 빈 행은 현재 코드표에 없는 폐지 코드(예: 0017, 1033)라 뺀다
      products,
    })),
    dprdct: settle(dprdct, (items) => ({ items })),
    women: settle(women, (items) => ({ items })),
    corp: settle(corp, (crno) => ({ crno })),
    employ: settle(employ, (sites) => ({ sites })),
  });
}

function settle(result, ok) {
  return result.status === 'fulfilled' ? { ok: true, ...ok(result.value) } : { ok: false, error: result.reason?.message || String(result.reason) };
}

function settleAll(results, ok) {
  const failed = Object.entries(results).filter(([, r]) => r.status === 'rejected');
  if (failed.length) return { ok: false, error: failed.map(([name, r]) => `${name}: ${r.reason?.message || r.reason}`).join('\n') };
  return { ok: true, ...ok(Object.fromEntries(Object.entries(results).map(([k, r]) => [k, r.value]))) };
}

const json = (body, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' } });
