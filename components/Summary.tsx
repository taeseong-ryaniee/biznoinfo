// 결과 위 요약 줄: 업체명, 개인·법인과 출처별 상태 배지. 번호는 입력칸에 이미 보이므로 다시 쓰지 않는다.
import { BizTypePill, NtsPill } from './cards/NtsCard';
import { buildShareUrl } from '../lib/format';
import type { LookupResult } from '../lib/lookup';
import { toMarkdown } from '../lib/markdown';
import { CopyButton } from './lucian/CopyButton';
import { Pill } from './ui';

export function Summary({ data: d }: { data?: LookupResult }) {
  const basic = d?.g2b.ok ? d.g2b.basic : null;
  const unregistered = d?.nts.ok && !d.nts.data.b_stt_cd; // 국세청에 없는 번호면 개인·법인 구분도 의미가 없다
  const pills = d
    ? [
        !unregistered && <BizTypePill key="type" type={d.bizType} />,
        d.nts.ok && <NtsPill key="nts" n={d.nts.data} />,
        d.g2b.ok && (basic ? <Pill key="g2b" tone="teal">나라장터 등록</Pill> : <Pill key="g2b" tone="warn">나라장터 미등록</Pill>),
        d.dprdct.ok &&
          (d.dprdct.items.length ? <Pill key="dp" tone="amber">직접생산 {d.dprdct.items.length}품목</Pill> : <Pill key="dp">직접생산자격 없음</Pill>),
        d.women.ok && (d.women.items.length ? <Pill key="w" tone="pink">여성기업</Pill> : <Pill key="w">여성기업 아님</Pill>),
      ].filter(Boolean)
    : [];
  return (
    <div className="summary">
      <h2 id="corp-name">{d ? basic?.corpNm || '업체명 확인 불가' : '조회 중'}</h2>
      <span>{pills.flatMap((p, i) => (i ? [' ', p] : [p]))}</span>
      {d && (
        <div className="summary-copy">
          <span className="u008">
            <CopyButton text={() => buildShareUrl(d.bizno, window.location.href)} label="조회 링크 복사">링크 복사</CopyButton>
          </span>
          <span className="u008">
            <CopyButton text={toMarkdown(d)} label="조회 결과를 마크다운으로 복사">MD 복사</CopyButton>
          </span>
        </div>
      )}
    </div>
  );
}
