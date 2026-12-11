// 화면 표시용 포맷 도구.
import type { Row } from './http';

export const onlyDigits = (s: string | undefined) => String(s ?? '').replace(/\D/g, '');
export const fmtBn = (d: string) => `${d.slice(0, 3)}-${d.slice(3, 5)}-${d.slice(5)}`;
export const fmtCrno = (d: string) => `${d.slice(0, 6)}-${d.slice(6)}`;

export function parseBiznoParam(search: string): string | null {
  const bizno = onlyDigits(new URLSearchParams(search).get('bizno') ?? undefined);
  return /^\d{10}$/.test(bizno) ? bizno : null;
}

export function buildShareUrl(bizno: string, baseUrl: string): string {
  const { origin, pathname } = new URL(baseUrl);
  const query = new URLSearchParams({ bizno: onlyDigits(bizno) });
  return `${origin}${pathname}?${query}`;
}

export function fmtDate(s: string | undefined) {
  const d = onlyDigits(s).slice(0, 8);
  return d.length === 8 ? `${d.slice(0, 4)}.${d.slice(4, 6)}.${d.slice(6)}` : s || '-';
}

/** ISO 시각을 한국 시간 '2026.12.03 14:20' 으로. */
export const fmtDateTime = (iso: string) => new Date(Date.parse(iso) + 9 * 3600e3).toISOString().slice(0, 16).replace('T', ' ').replaceAll('-', '.');

export function daysLeft(end: string | undefined, now = Date.now()) {
  const s = onlyDigits(end).slice(0, 8);
  if (s.length !== 8) return null;
  return Math.ceil((Date.UTC(+s.slice(0, 4), +s.slice(4, 6) - 1, +s.slice(6, 8)) - now) / 864e5);
}

// 공급물품 API 명세의 응답 필드 표는 업종 것이 잘못 올라와 있어, 실제 응답에서 확인한 이름을 쓴다.
export const prdNo = (p: Row) => p.dtilPrdctClsfcNo || '';
export const prdName = (p: Row) => p.dtilPrdctClsfcNoNm || '';
