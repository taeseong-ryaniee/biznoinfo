// 공공구매종합정보망(SMPP) 인증정보. 직접생산 확인 품목과 여성기업 확인서를 XML로 받는다.
import { brief, getText, MAX_PAGES, parseItems, tag, today, type Row } from './http';

const SMPP = 'https://apis.data.go.kr/B550598/smppCertInfo';

async function smppAll(op: string, bizno: string, key: string): Promise<Row[]> {
  const items: Row[] = [];
  for (let page = 1; page <= MAX_PAGES; page++) {
    const xml = await getText(`${SMPP}/${op}?ServiceKey=${key}&stdrDate=${today()}&bsnmNo=${bizno}&numOfRows=100&pageNo=${page}`);
    const code = tag(xml, 'resultCode');
    if (code === '90' || code === '03') return items; // 90 "매칭데이터가 존재하지 않습니다" = 유효한 확인서 없음
    if (code !== '00') throw new Error(tag(xml, 'resultMsg') || tag(xml, 'returnAuthMsg') || brief(xml));
    const list = parseItems(xml);
    items.push(...list);
    if (items.length >= (Number(tag(xml, 'totalCount')) || 0) || list.length === 0) return items;
  }
  throw new Error(`${op}: 결과가 ${MAX_PAGES * 100}건을 넘어 모두 가져오지 못했습니다.`);
}

export const directProducts = (bizno: string, key: string) => smppAll('getDPrductList', bizno, key);
export const womenCerts = (bizno: string, key: string) => smppAll('getFnrssList', bizno, key);
