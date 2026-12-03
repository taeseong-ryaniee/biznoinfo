// 직접생산 확인 품목 카드. 나라장터 공급물품과 맞춰 미등록 품목을 표시한다.
import { fmtDate, prdName, prdNo } from '../../lib/format';
import type { Row } from '../../lib/http';
import { Alert } from '../lucian/Alert';
import { NoData } from '../lucian/NoData';
import { Dday, Pill } from '../ui';

export function DprdctCard({ items, products, g2bOk }: { items: Row[]; products: Row[]; g2bOk: boolean }) {
  if (!items.length) return <NoData>오늘 기준으로 유효한 직접생산확인증명서가 없어요.</NoData>;
  const reg = new Map(products.map((p): [string, string] => [prdNo(p), prdName(p)]).filter(([no]) => no));
  const missing = g2bOk ? items.filter((it) => !reg.has(it.detailPrdnmNo)).length : 0;
  const sorted = [...items].sort((a, b) => String(a.validPdEndDe).localeCompare(String(b.validPdEndDe)));
  return (
    <>
      {missing > 0 && (
        <div>
          <Alert kind="warn" title={`나라장터에 등록하지 않은 품목 ${missing}개`}>
            직접생산 확인은 있지만 나라장터 공급물품에 없는 품목이에요.
          </Alert>
        </div>
      )}
      <div className="scroll">
        <ul className="rows">
          {sorted.map((it, i) => {
            const no = it.detailPrdnmNo;
            const name = reg.get(no);
            return (
              <li key={i}>
                <span className="main">
                  <b>{name || <span className="mono">{no}</span>}</b>
                  <span className="meta">
                    {name && (
                      <>
                        <span className="mono">{no}</span> ·{' '}
                      </>
                    )}
                    {fmtDate(it.validPdBeginDe)} ~ {fmtDate(it.validPdEndDe)}
                  </span>
                  {it.essntlPartclrMatter && <span className="note">특이사항: {it.essntlPartclrMatter}</span>}
                </span>
                <Dday end={it.validPdEndDe} />
                {g2bOk &&
                  (reg.has(no) ? (
                    <Pill tone="teal" sm>
                      나라장터 등록
                    </Pill>
                  ) : (
                    <Pill tone="warn" sm>
                      나라장터 미등록
                    </Pill>
                  ))}
              </li>
            );
          })}
        </ul>
      </div>
    </>
  );
}
