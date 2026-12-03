// Lucian UX/UI Prompt #090 · MIT License (c) 2026 Seokwoooo · https://lucianlabs.dev/uxui-prompt/#090
// 카드에 보여 줄 데이터가 없을 때: 빠진 플러그 그림과 '데이터가 없어요', 그 아래 구체적인 이유.
import type { ReactNode } from 'react';
import './u090.css';

export function NoData({ children }: { children: ReactNode }) {
  return (
    <div className="u090-err">
      <svg className="u090-plug" viewBox="0 0 220 70" aria-hidden="true">
        <g className="u090-L">
          <path className="u090-cord" d="M-14 54C24 54 40 35 72 35" />
          <path className="u090-pr" d="M100 28h14M100 42h14" />
          <rect className="u090-bd" x="68" y="19" width="34" height="32" rx="8" />
        </g>
        <g className="u090-R">
          <rect className="u090-bd" x="124" y="17" width="38" height="36" rx="9" />
          <path className="u090-hole" d="M124 28h6M124 42h6" />
          <circle className="u090-led" cx="153" cy="25" r="3" />
          <path className="u090-cord" d="M162 35C188 35 194 16 236 16" />
        </g>
      </svg>
      <p className="u090-t">데이터가 없어요</p>
      <p className="u090-s">{children}</p>
    </div>
  );
}
