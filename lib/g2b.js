// 조달청 나라장터 사용자정보서비스. 기본정보·업종·공급물품을 쪽마다 끝까지 가져온다.
import { brief, getText, MAX_PAGES, parseJson } from './http.js';

const G2B = 'https://apis.data.go.kr/1230000/ao/UsrInfoService02';

export async function g2bAll(op, inqryDiv, bizno, key) {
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

export const g2bBasic = (bizno, key) => g2bAll('getPrcrmntCorpBasicInfo02', '3', bizno, key);
export const g2bIndustries = (bizno, key) => g2bAll('getPrcrmntCorpIndstrytyInfo02', '1', bizno, key);
export const g2bProducts = (bizno, key) => g2bAll('getPrcrmntCorpSplyPrdctInfo02', '1', bizno, key);
