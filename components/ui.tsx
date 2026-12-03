// 카드 안에서 쓰는 작은 표시 요소: 배지, 만료 D-day, 항목·값 한 줄.
import type { ReactNode } from 'react';
import { daysLeft } from '../lib/format';

export type Tone = '' | 'ok' | 'warn' | 'bad' | 'acc' | 'blue' | 'pink' | 'teal' | 'amber';

export const Pill = ({ tone = '', sm, children }: { tone?: Tone; sm?: boolean; children: ReactNode }) => <span className={`pill ${tone}${sm ? ' sm' : ''}`}>{children}</span>;

export function Dday({ end }: { end: string | undefined }) {
  const left = daysLeft(end);
  if (left === null || left > 90) return null;
  return (
    <Pill tone={left <= 30 ? 'bad' : 'warn'} sm>
      만료 D-{Math.max(left, 0)}
    </Pill>
  );
}

export const Kv = ({ k, children }: { k: string; children: ReactNode }) => (
  <>
    <dt>{k}</dt>
    <dd>{children || '-'}</dd>
  </>
);
