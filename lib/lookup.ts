// 사업자등록번호 하나로 국세청·나라장터·SMPP(직접생산, 여성기업)·금융위(법인등록번호)·근로복지공단(고용보험 업종)을 동시에 조회해 한 JSON으로 돌려준다.
// 인증키는 서버 환경변수 DATA_GO_KR_KEY 에만 두고 브라우저로 내보내지 않는다.
import { bizType, type BizType } from './bizType';
import { corpRegNo } from './fsc';
import { g2bBasic, g2bIndustries, g2bProducts } from './g2b';
import { today, type Row } from './http';
import { employSites } from './kcomwel';
import { ntsStatus, type NtsData } from './nts';
import { directProducts, womenCerts } from './smpp';

/** 출처별 결과: 성공하면 데이터, 실패하면 오류 메시지. 한 곳이 실패해도 나머지는 그대로 보여 준다. */
export type Settled<T> = ({ ok: true } & T) | { ok: false; error: string };

/** /api/lookup 응답(성공). */
export interface LookupResult {
  bizno: string;
  stdrDate: string;
  bizType: BizType;
  nts: Settled<{ data: NtsData }>;
  g2b: Settled<{ basic: Row | null; industries: Row[]; products: Row[] }>;
  dprdct: Settled<{ items: Row[] }>;
  women: Settled<{ items: Row[] }>;
  corp: Settled<{ crno: string | null }>;
  employ: Settled<{ sites: Row[] }>;
}

export async function lookup(request: Request, apiKey: string | undefined): Promise<Response> {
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

  const result: LookupResult = {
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
  };
  return json(result);
}

const reason = (r: PromiseRejectedResult) => (r.reason instanceof Error ? r.reason.message : String(r.reason));

function settle<V, T>(result: PromiseSettledResult<V>, ok: (value: V) => T): Settled<T> {
  return result.status === 'fulfilled' ? { ok: true, ...ok(result.value) } : { ok: false, error: reason(result) };
}

function settleAll<K extends string, V, T>(results: Record<K, PromiseSettledResult<V>>, ok: (values: Record<K, V>) => T): Settled<T> {
  const entries = Object.entries(results) as [K, PromiseSettledResult<V>][];
  const failed = entries.filter((e): e is [K, PromiseRejectedResult] => e[1].status === 'rejected');
  if (failed.length) return { ok: false, error: failed.map(([name, r]) => `${name}: ${reason(r)}`).join('\n') };
  return { ok: true, ...ok(Object.fromEntries(entries.map(([k, r]) => [k, (r as PromiseFulfilledResult<V>).value])) as Record<K, V>) };
}

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' } });
