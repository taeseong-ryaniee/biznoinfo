// 국세청 사업자등록 상태조회.
import { brief, getText, parseJson } from './http.js';

const NTS = 'https://api.odcloud.kr/api/nts-businessman/v1/status';

export async function ntsStatus(bizno, key) {
  const text = await getText(`${NTS}?serviceKey=${key}&returnType=JSON`, {
    method: 'POST',
    headers: { 'content-type': 'application/json', accept: 'application/json' },
    body: JSON.stringify({ b_no: [bizno] }),
  });
  const body = parseJson(text);
  if (body.status_code !== 'OK' || !body.data?.[0]) throw new Error(body.msg || brief(text));
  return body.data[0];
}
