// 국세청 사업자등록 상태조회.
import { brief, getText, parseJson } from './http';

const NTS = 'https://api.odcloud.kr/api/nts-businessman/v1/status';

/** 국세청 상태조회 응답 중 화면에서 쓰는 값. b_stt_cd 가 비면 국세청에 없는 번호다. */
export interface NtsData {
  b_no: string;
  b_stt: string;
  b_stt_cd: string;
  tax_type: string;
  end_dt: string;
  tax_type_change_dt: string;
  invoice_apply_dt: string;
}

export async function ntsStatus(bizno: string, key: string): Promise<NtsData> {
  const text = await getText(`${NTS}?serviceKey=${key}&returnType=JSON`, {
    method: 'POST',
    headers: { 'content-type': 'application/json', accept: 'application/json' },
    body: JSON.stringify({ b_no: [bizno] }),
  });
  const body = parseJson(text);
  if (body.status_code !== 'OK' || !body.data?.[0]) throw new Error(body.msg || brief(text));
  return body.data[0];
}
