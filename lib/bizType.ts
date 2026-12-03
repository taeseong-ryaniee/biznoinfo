// 사업자등록번호 가운데 두 자리(4~5번째)로 개인·법인을 가른다. 국세청 사업자등록번호 부여 체계를 따른다.
// 개인의 과세·면세는 등록 뒤 바뀔 수 있어 여기서 가르지 않는다. 현재 과세유형은 국세청 응답(tax_type)을 본다.
export interface BizType {
  kind: '개인' | '법인' | '기타';
  detail: string;
}

const CODES: [number[], BizType['kind'], string][] = [
  [[81, 86, 87, 88], '법인', '영리법인 본점'],
  [[85], '법인', '영리법인 지점'],
  [[82], '법인', '비영리법인'],
  [[84], '법인', '외국법인'],
  [[83], '기타', '국가·지방자치단체'],
  [[89], '기타', '법인이 아닌 종교단체'],
  [[80], '기타', '아파트관리사무소·다단계판매원 등'],
];

export function bizType(bizno: string): BizType {
  const mid = Number(String(bizno).slice(3, 5));
  if ((mid >= 1 && mid <= 79) || (mid >= 90 && mid <= 99)) return { kind: '개인', detail: '개인사업자' };
  const hit = CODES.find(([codes]) => codes.includes(mid));
  return hit ? { kind: hit[1], detail: hit[2] } : { kind: '기타', detail: '구분 불가' };
}
