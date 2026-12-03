// 금융위원회 기업기본정보: 사업자등록번호로 법인등록번호를 찾는다.
import { brief, getText, parseJson, type Row } from './http';

const FSC = 'https://apis.data.go.kr/1160100/service/GetCorpBasicInfoService_V2/getCorpOutline_V2';

export async function corpRegNo(bizno: string, key: string): Promise<string | null> {
  // ponytail: 첫 100건만 본다. 한 사업자번호에 이력 행이 100건을 넘으면 쪽 넘김을 붙인다.
  const text = await getText(`${FSC}?serviceKey=${key}&resultType=json&numOfRows=100&bzno=${bizno}`);
  const res = parseJson(text).response;
  if (res?.header?.resultCode !== '00') throw new Error(res?.header?.resultMsg || brief(text));
  const rows: Row[] = [res.body.items?.item ?? []].flat().filter((r: Row) => r.bzno === bizno && r.crno);
  return rows.sort((a, b) => String(b.lastOpegDt).localeCompare(String(a.lastOpegDt)))[0]?.crno || null;
}
