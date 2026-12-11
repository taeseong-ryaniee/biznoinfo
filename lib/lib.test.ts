import { expect, test, vi } from 'vite-plus/test';
import { bizType } from './bizType';
import { daysLeft, fmtCrno, fmtDate, fmtDateTime } from './format';
import { corpRegNo } from './fsc';
import { getText, parseItems } from './http';
import { employSites } from './kcomwel';
import { ksicSection } from './ksic';
import { lookup, withSnapshots, type LookupResult } from './lookup';
import { sqliteStore } from './store';

test('사업자번호 가운데 두 자리로 개인·법인을 가른다', () => {
  expect(bizType('1248100998')).toEqual({ kind: '법인', detail: '영리법인 본점' });
  expect(bizType('1238500001')).toEqual({ kind: '법인', detail: '영리법인 지점' });
  expect(bizType('1230112345')).toEqual({ kind: '개인', detail: '개인사업자' });
  expect(bizType('1239012345')).toEqual({ kind: '개인', detail: '개인사업자' });
  expect(bizType('1238312345').kind).toBe('기타');
  expect(bizType('1230012345')).toEqual({ kind: '기타', detail: '구분 불가' });
});

test('SMPP XML 의 item 목록을 CDATA·엔티티까지 풀어 객체로 만든다', () => {
  const xml = '<items><item><a>1</a><b><![CDATA[x & y]]></b></item><item><a>2</a><b>&lt;z&gt;</b></item></items>';
  expect(parseItems(xml)).toEqual([{ a: '1', b: 'x & y' }, { a: '2', b: '<z>' }]);
});

test('날짜·만료일 계산', () => {
  expect(fmtDate('20261203')).toBe('2026.12.03');
  expect(fmtDate('')).toBe('-');
  expect(fmtCrno('1301110006246')).toBe('130111-0006246');
  expect(fmtDateTime('2026-12-03T05:20:00.000Z')).toBe('2026.12.03 14:20');
  expect(daysLeft('20261210', Date.UTC(2026, 11, 3))).toBe(7);
  expect(daysLeft('')).toBe(null);
});

test('잘못된 번호는 400, 키가 없으면 500', async () => {
  expect((await lookup(new Request('http://x/api/lookup?bizno=123'), 'k')).status).toBe(400);
  const res = await lookup(new Request('http://x/api/lookup?bizno=124-81-00998'), '');
  expect(res.status).toBe(500);
  expect((await res.json()).error).toMatch('DATA_GO_KR_KEY');
});

test('법인등록번호는 사업자번호가 정확히 같은 행 중 최근 자료에서 꺼낸다', async () => {
  const reply = (item: unknown) => vi.stubGlobal('fetch', async () => new Response(JSON.stringify({ response: { header: { resultCode: '00' }, body: { items: item } } })));
  reply({ item: [
    { bzno: '1248100998', crno: '1111110000001', lastOpegDt: '20200101' },
    { bzno: '1248100998', crno: '1301110006246', lastOpegDt: '20261202' },
    { bzno: '9998100998', crno: '9999999999999', lastOpegDt: '20271231' },
  ] });
  expect(await corpRegNo('1248100998', 'k')).toBe('1301110006246');
  reply({ item: { bzno: '1248100998', crno: '1301110006246', lastOpegDt: '' } }); // 한 건이면 배열이 아닐 수 있다
  expect(await corpRegNo('1248100998', 'k')).toBe('1301110006246');
  reply('');
  expect(await corpRegNo('1248100998', 'k')).toBe(null);
  vi.unstubAllGlobals();
});

test('고용보험 사업장은 사업자번호가 같은 행만 받고, 오류 응답은 메시지로 던진다', async () => {
  const reply = (xml: string) => vi.stubGlobal('fetch', async () => new Response(xml));
  reply('<response><header><resultCode>00</resultCode></header><body><items><item><saeopjaDrno>1248100998</saeopjaDrno><gyEopjongNm>일반 통신 공사업</gyEopjongNm></item><item><saeopjaDrno>9999999999</saeopjaDrno></item></items></body></response>');
  expect(await employSites('1248100998', 'k')).toEqual([{ saeopjaDrno: '1248100998', gyEopjongNm: '일반 통신 공사업' }]);
  reply('<OpenAPI_ServiceResponse><cmmMsgHeader><returnAuthMsg>SERVICE_KEY_IS_NOT_REGISTERED_ERROR</returnAuthMsg></cmmMsgHeader></OpenAPI_ServiceResponse>');
  await expect(employSites('1248100998', 'k')).rejects.toThrow('SERVICE_KEY_IS_NOT_REGISTERED_ERROR');
  vi.unstubAllGlobals();
});

test('업종코드 앞 두 자리로 표준산업분류 대분류(업태)를 찾는다', () => {
  expect(ksicSection('26519')).toBe('제조업');
  expect(ksicSection('42321')).toBe('건설업');
  expect(ksicSection('58221')).toBe('정보통신업');
  expect(ksicSection('01110')).toBe('농업, 임업 및 어업');
  expect(ksicSection('99001')).toBe('국제 및 외국기관');
  expect(ksicSection('')).toBe(null);
  expect(ksicSection(undefined)).toBe(null);
});

test('시간 초과·연결 오류는 한 번만 다시 시도하고, HTTP 오류는 다시 시도하지 않는다', async () => {
  const timeout = () => Promise.reject(new DOMException('timeout', 'TimeoutError'));
  const fetch = vi.fn().mockImplementationOnce(timeout).mockResolvedValueOnce(new Response('ok'));
  vi.stubGlobal('fetch', fetch);
  expect(await getText('http://x')).toBe('ok');
  expect(fetch).toHaveBeenCalledTimes(2);

  const hung = vi.fn(timeout);
  vi.stubGlobal('fetch', hung);
  await expect(getText('http://x')).rejects.toThrow('timeout');
  expect(hung).toHaveBeenCalledTimes(2);

  const http500 = vi.fn(async () => new Response('down', { status: 500 }));
  vi.stubGlobal('fetch', http500);
  await expect(getText('http://x')).rejects.toThrow('HTTP 500');
  expect(http500).toHaveBeenCalledTimes(1);
  vi.unstubAllGlobals();
});

test('getText는 지정한 제한 시간을 첫 요청과 재시도에 모두 적용한다', async () => {
  const timeout = vi.spyOn(AbortSignal, 'timeout');
  vi.stubGlobal('fetch', vi.fn().mockRejectedValueOnce(new TypeError('connection closed')).mockResolvedValueOnce(new Response('ok')));
  try {
    expect(await getText('http://x', {}, 2, 12000)).toBe('ok');
    expect(timeout.mock.calls).toEqual([[12000], [12000]]);
  } finally {
    timeout.mockRestore();
    vi.unstubAllGlobals();
  }
});

const bizno = '1248100998';
const fastSources = ['nts', 'g2b', 'dprdct', 'women', 'corp'];
const fastOperations = [
  'status', 'getPrcrmntCorpBasicInfo02', 'getPrcrmntCorpIndstrytyInfo02', 'getPrcrmntCorpSplyPrdctInfo02',
  'getDPrductList', 'getFnrssList', 'getCorpOutline_V2',
];
const employOperation = 'getGySjBoheomBsshItem';
const employXml = `<resultCode>00</resultCode><item><saeopjaDrno>${bizno}</saeopjaDrno></item>`;
const lookupRequest = (query: string) => new Request(`http://x/api/lookup?bizno=${bizno}${query}`);

test.each([
  { query: '&skip=employ', sources: fastSources, operations: fastOperations },
  { query: '', sources: [...fastSources, 'employ'], operations: [...fastOperations, employOperation] },
])('lookup $query 호출은 요청한 출처만 조회하고 저장하며 실패 시 복원한다', async ({ query, sources, operations }) => {
  const store = sqliteStore(':memory:');
  const save = vi.spyOn(store, 'save');
  const load = vi.spyOn(store, 'load');
  const calls: string[] = [];
  let outage = false;
  vi.stubGlobal('fetch', async (url: string) => {
    const op = new URL(url).pathname.split('/').at(-1)!;
    calls.push(op);
    if (outage) return new Response('down', { status: 503 });
    if (op === 'status') return Response.json({ status_code: 'OK', data: [{ b_no: bizno }] });
    if (op === employOperation) return new Response(employXml);
    if (op === 'getDPrductList' || op === 'getFnrssList') return new Response('<resultCode>00</resultCode>');
    return Response.json({ response: { header: { resultCode: '00' }, body: { items: [] } } });
  });
  try {
    const fresh = await (await lookup(lookupRequest(query), 'k', store)).json();
    expect(calls).toEqual(operations);
    expect(Object.keys(fresh).sort()).toEqual(['bizno', 'bizType', 'stdrDate', ...sources].sort());
    expect(save.mock.calls).toEqual([[bizno, sources.map((source) => [source, fresh[source]])]]);
    expect(load).not.toHaveBeenCalled();
    for (const source of sources) expect(fresh[source].ok).toBe(true);

    outage = true;
    const restored = await (await lookup(lookupRequest(query), 'k', store)).json();
    expect(calls).toEqual([...operations, ...operations]);
    expect(load.mock.calls).toEqual(sources.map((source) => [bizno, source]));
    expect(Object.keys(restored).sort()).toEqual(Object.keys(fresh).sort());
    for (const source of sources) expect(restored[source]).toEqual({ ...fresh[source], savedAt: expect.any(String) });
  } finally {
    vi.unstubAllGlobals();
  }
});

test('lookup only=employ는 근로복지공단만 조회하고 저장하며 실패 시 복원한다', async () => {
  const store = sqliteStore(':memory:');
  const save = vi.spyOn(store, 'save');
  const load = vi.spyOn(store, 'load');
  const fetch = vi.fn().mockResolvedValueOnce(new Response(employXml)).mockResolvedValueOnce(new Response('down', { status: 503 }));
  const timeout = vi.spyOn(AbortSignal, 'timeout');
  vi.stubGlobal('fetch', fetch);
  try {
    const request = lookupRequest('&only=employ');
    const fresh = { bizno, employ: { ok: true, sites: [{ saeopjaDrno: bizno }] } };
    const res = await lookup(request, 'k', store);
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual(fresh);
    expect(save.mock.calls).toEqual([[bizno, [['employ', fresh.employ]]]]);
    expect(load).not.toHaveBeenCalled();

    const restored = await (await lookup(request, 'k', store)).json();
    expect(restored).toEqual({ bizno, employ: { ...fresh.employ, savedAt: expect.any(String) } });
    expect(load.mock.calls).toEqual([[bizno, 'employ']]);
    const url = expect.stringContaining(`/${employOperation}?`);
    expect(fetch.mock.calls.map(([calledUrl]) => calledUrl)).toEqual([url, url]);
    expect(timeout.mock.calls).toEqual([[12000], [12000]]);
  } finally {
    timeout.mockRestore();
    vi.unstubAllGlobals();
  }
});

test('성공한 출처는 저장하고, 실패한 출처는 저장된 결과와 저장 시각으로 바꾼다', async () => {
  const store = sqliteStore(':memory:');
  const fail = { ok: false as const, error: 'The operation was aborted due to timeout' };
  const base = {
    bizno: '1248100998',
    stdrDate: '20261203',
    bizType: { kind: '법인' as const, detail: '영리법인 본점' },
    nts: { ok: true as const, data: { b_no: '1248100998', b_stt: '계속사업자', b_stt_cd: '01', tax_type: '', end_dt: '', tax_type_change_dt: '', invoice_apply_dt: '' } },
    g2b: { ok: true as const, basic: null, industries: [], products: [] },
    dprdct: { ok: true as const, items: [{ detailPrdnmNo: '4321' }] },
    women: { ok: true as const, items: [] },
    corp: { ok: true as const, crno: '1301110006246' },
    employ: fail,
  };
  await withSnapshots(structuredClone(base) as LookupResult, store); // 첫 조회: 근로복지공단만 실패, 저장된 것 없음

  const second = (await withSnapshots({ ...structuredClone(base), dprdct: fail } as LookupResult, store)) as LookupResult;
  expect(second.dprdct).toMatchObject({ ok: true, items: [{ detailPrdnmNo: '4321' }] });
  expect(second.dprdct.ok && second.dprdct.savedAt).toMatch(/^\d{4}-\d{2}-\d{2}T/);
  expect(second.employ).toEqual(fail); // 한 번도 성공한 적 없으면 실패 그대로
  expect(second.nts.ok && second.nts.savedAt).toBe(undefined); // 이번에 성공한 것은 저장 시각 없이 그대로

  const broken = { load: () => Promise.reject(new Error('db down')), save: () => Promise.reject(new Error('db down')) };
  const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
  const third = await withSnapshots({ ...structuredClone(base), dprdct: fail } as LookupResult, broken);
  expect(third.dprdct).toEqual(fail); // 저장소가 고장 나도 조회 결과는 그대로
  warn.mockRestore();
});
