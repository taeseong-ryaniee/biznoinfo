// 화면 표시용 포맷 도구.

export const onlyDigits = (s) => String(s ?? '').replace(/\D/g, '');
export const fmtBn = (d) => `${d.slice(0, 3)}-${d.slice(3, 5)}-${d.slice(5)}`;
export const fmtCrno = (d) => `${d.slice(0, 6)}-${d.slice(6)}`;

export function fmtDate(s) {
  const d = onlyDigits(s).slice(0, 8);
  return d.length === 8 ? `${d.slice(0, 4)}.${d.slice(4, 6)}.${d.slice(6)}` : s || '-';
}

export function daysLeft(end, now = Date.now()) {
  const s = onlyDigits(end).slice(0, 8);
  if (s.length !== 8) return null;
  return Math.ceil((Date.UTC(+s.slice(0, 4), +s.slice(4, 6) - 1, +s.slice(6, 8)) - now) / 864e5);
}

// 공급물품 API 명세의 응답 필드 표는 업종 것이 잘못 올라와 있어, 실제 응답에서 확인한 이름을 쓴다.
export const prdNo = (p) => p.dtilPrdctClsfcNo || '';
export const prdName = (p) => p.dtilPrdctClsfcNoNm || '';
