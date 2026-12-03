// 나라장터 등록 카드: 기본정보, 등록 업종(코드 복사), 공급물품(버튼을 누르면 창으로 연다).
import { useState } from 'react';
import { fmtDate, prdName, prdNo } from '../../lib/format';
import type { Row } from '../../lib/http';
import { Alert } from '../lucian/Alert';
import { CopyButton } from '../lucian/CopyButton';
import { Modal } from '../lucian/Modal';
import { Kv, Pill } from '../ui';

export function G2bCard({ basic: b, industries, products }: { basic: Row | null; industries: Row[]; products: Row[] }) {
  const [showProducts, setShowProducts] = useState(false);
  if (!b)
    return (
      <div>
        <Alert kind="warn" title="나라장터에 등록되지 않은 업체예요">
          조달업체로 등록돼 있지 않거나 등록 정보가 아직 반영되지 않았어요.
        </Alert>
      </div>
    );
  const ind = [...industries].sort((a, c) => Number(c.rprsntIndstrytyYn === 'Y') - Number(a.rprsntIndstrytyYn === 'Y'));
  return (
    <>
      <dl className="kv">
        <Kv k="대표자">{b.ceoNm}</Kv>
        <Kv k="주소">{[b.adrs, b.dtlAdrs].filter(Boolean).join(' ')}</Kv>
        {b.mnfctDivNm && <Kv k="제조구분">{b.mnfctDivNm}</Kv>}
        {b.corpBsnsDivNm && <Kv k="업무구분">{b.corpBsnsDivNm}</Kv>}
        {b.opbizDt && <Kv k="개업일">{fmtDate(b.opbizDt)}</Kv>}
        {b.rgstDt && <Kv k="나라장터 등록일">{fmtDate(b.rgstDt)}</Kv>}
      </dl>
      <div>
        <p className="sub u008">
          등록 업종 <small>{ind.length}개</small>
          {ind.length > 1 && <CopyButton text={ind.map((i) => i.indstrytyCd).join(', ')} label={`업종코드 ${ind.length}개 모두 복사`} />}
        </p>
        {ind.length ? (
          <div className="scroll">
            <ul className="rows">
              {ind.map((i, k) => (
                <li key={k} className="u008">
                  <span className="main">
                    <b>{i.indstrytyNm}</b>
                    <span className="meta">
                      <code className="u008-code mono">{i.indstrytyCd}</code>
                      {i.vldPrdExprtDt && !/^2099/.test(i.vldPrdExprtDt) && ` · 만료 ${fmtDate(i.vldPrdExprtDt)}`}
                    </span>
                  </span>
                  {i.rprsntIndstrytyYn === 'Y' && (
                    <Pill tone="acc" sm>
                      대표
                    </Pill>
                  )}
                  <CopyButton text={i.indstrytyCd} label={`업종코드 ${i.indstrytyCd} 복사`} />
                </li>
              ))}
            </ul>
          </div>
        ) : (
          <p className="none">등록된 업종이 없어요.</p>
        )}
      </div>
      <div>
        <p className="sub">
          공급물품 <small>{products.length}개</small>
          {products.length > 0 && (
            <button className="open-btn" type="button" aria-haspopup="dialog" onClick={() => setShowProducts(true)}>
              목록 보기
            </button>
          )}
        </p>
        {products.length ? (
          <Modal open={showProducts} onClose={() => setShowProducts(false)} title="공급물품" count={products.length}>
            <ul className="rows">
              {products.map((p, k) => (
                <li key={k}>
                  <span className="main">
                    <b>{prdName(p) || '-'}</b>
                    <span className="meta mono">{prdNo(p)}</span>
                  </span>
                  {p.rprsntPrdctClsfcNoNmYn === 'Y' && (
                    <Pill tone="acc" sm>
                      대표
                    </Pill>
                  )}
                  {p.mnfctYn === 'Y' && (
                    <Pill tone="teal" sm>
                      제조
                    </Pill>
                  )}
                </li>
              ))}
            </ul>
          </Modal>
        ) : (
          <p className="none">등록된 공급물품이 없어요.</p>
        )}
      </div>
    </>
  );
}
