// 국세청 사업자 상태 카드.
import type { BizType } from '../../lib/bizType';
import { fmtCrno, fmtDate } from '../../lib/format';
import { ksicSection } from '../../lib/ksic';
import { Alert } from '../lucian/Alert';
import type { LookupResult } from '../../lib/lookup';
import type { NtsData } from '../../lib/nts';
import { Kv, Pill, type Tone } from '../ui';

const TONE: Record<string, Tone> = { '01': 'ok', '02': 'warn', '03': 'bad' }; // 계속·휴업·폐업

export const NtsPill = ({ n }: { n: NtsData }) => (TONE[n.b_stt_cd] ? <Pill tone={TONE[n.b_stt_cd]}>{n.b_stt}</Pill> : <Pill tone="bad">국세청 미등록</Pill>);
const TYPE_TONE: Record<BizType['kind'], Tone> = { 법인: 'blue', 개인: 'acc', 기타: 'teal' };
export const BizTypePill = ({ type }: { type: BizType }) => <Pill tone={TYPE_TONE[type.kind]}>{type.kind === '기타' ? type.detail : `${type.kind}사업자`}</Pill>;

// 고용보험 사업장의 업종을 중복 없이, 상시인원이 많은 업종부터 모은다(인원은 정렬에만 쓴다).
function industryList(employ?: LookupResult['employ']) {
  type Group = { name: string; code: string; n: number };
  const byName = new Map<string, Group>();
  for (const s of employ?.ok ? employ.sites : []) {
    if (!s.gyEopjongNm) continue;
    const g = byName.get(s.gyEopjongNm) || { name: s.gyEopjongNm, code: s.gyEopjongCd, n: 0 };
    g.n += Number(s.sangsiInwonCnt || 0);
    byName.set(g.name, g);
  }
  return [...byName.values()].sort((a, b) => b.n - a.n);
}

const lines = (texts: string[]) =>
  texts.map((t) => (
    <span key={t} className="line">
      {t}
    </span>
  ));

export function NtsCard({ n, type, corp, employ }: { n: NtsData; type: BizType; corp: LookupResult['corp']; employ?: LookupResult['employ'] }) {
  if (!n.b_stt_cd)
    return (
      <div>
        <Alert kind="bad" title="국세청에 등록되지 않은 번호예요">
          {n.tax_type || '사업자등록번호를 다시 확인해 주세요.'}
        </Alert>
      </div>
    );
  const inds = industryList(employ); // 업태는 업종코드의 표준산업분류 대분류
  return (
    <>
      <div>
        <NtsPill n={n} /> <BizTypePill type={type} />
      </div>
      <dl className="kv">
        <Kv k="사업자 구분">{type.detail}</Kv>
        {type.kind === '법인' && (
          <Kv k="법인등록번호">{!corp.ok ? '조회 실패' : corp.crno ? <span className="mono">{fmtCrno(corp.crno)}</span> : '금융위 자료에 없음'}</Kv>
        )}
        <Kv k="업태/업종">
          {inds.length ? lines(inds.map((i) => [ksicSection(i.code), i.name].filter(Boolean).join('/'))) : !employ ? '불러오는 중' : employ.ok ? '공개 자료 없음' : '조회 실패'}
        </Kv>
        <Kv k="과세유형">{n.tax_type}</Kv>
        {n.end_dt && <Kv k="폐업일">{fmtDate(n.end_dt)}</Kv>}
        {n.tax_type_change_dt && <Kv k="과세유형 전환일">{fmtDate(n.tax_type_change_dt)}</Kv>}
        {n.invoice_apply_dt && <Kv k="세금계산서 적용일">{fmtDate(n.invoice_apply_dt)}</Kv>}
      </dl>
    </>
  );
}
