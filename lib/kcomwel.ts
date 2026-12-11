// 근로복지공단 고용보험 가입 사업장: 사업장별 업종(표준산업분류 이름)과 상시인원.
import { brief, getText, parseItems, tag } from './http';

const KCOMWEL = 'https://apis.data.go.kr/B490001/gySjbPstateInfoService/getGySjBoheomBsshItem';

export async function employSites(bizno: string, key: string) {
  // ponytail: 첫 100곳만 본다. 고용보험 사업장이 100곳을 넘는 업체가 나오면 쪽 넘김을 붙인다.
  const xml = await getText(`${KCOMWEL}?serviceKey=${key}&v_saeopjaDrno=${bizno}&opaBoheomFg=2&numOfRows=100&pageNo=1`, {}, 2, 12000);
  if (tag(xml, 'resultCode') !== '00') throw new Error(tag(xml, 'resultMsg') || tag(xml, 'returnAuthMsg') || brief(xml));
  return parseItems(xml).filter((s) => s.saeopjaDrno === bizno);
}
