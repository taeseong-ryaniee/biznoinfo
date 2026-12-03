// 여성기업 확인서 카드.
import { fmtDate } from '../../lib/format';
import type { Row } from '../../lib/http';
import { NoData } from '../lucian/NoData';
import { Dday, Kv } from '../ui';

export function WomenCard({ items }: { items: Row[] }) {
  if (!items.length) return <NoData>오늘 기준으로 유효한 여성기업 확인서가 없어요.</NoData>;
  return items.map((w, i) => (
    <dl key={i} className="kv">
      <Kv k="유효기간">
        {fmtDate(w.validPdBeginDe)} ~ {w.validPdEndDe ? fmtDate(w.validPdEndDe) : '기한 없음'} <Dday end={w.validPdEndDe} />
      </Kv>
      <Kv k="인증일">{fmtDate(w.certfcDe)}</Kv>
      <Kv k="인증기관">{w.issuInstt}</Kv>
    </dl>
  ));
}
