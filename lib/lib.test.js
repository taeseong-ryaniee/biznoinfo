import { expect, test, vi } from 'vite-plus/test';
import { bizType } from './bizType.js';
import { daysLeft, fmtCrno, fmtDate } from './format.js';
import { corpRegNo } from './fsc.js';
import { getText, parseItems } from './http.js';
import { employSites } from './kcomwel.js';
import { ksicSection } from './ksic.js';
import { lookup } from './lookup.js';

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
  const reply = (item) => vi.stubGlobal('fetch', async () => new Response(JSON.stringify({ response: { header: { resultCode: '00' }, body: { items: item } } })));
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
  const reply = (xml) => vi.stubGlobal('fetch', async () => new Response(xml));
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
