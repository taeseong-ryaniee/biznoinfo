// Lucian UX/UI Prompt #072 · MIT License (c) 2026 Seokwoooo · https://lucianlabs.dev/uxui-prompt/#072
// 알림 한 줄. log 가 있으면 '자세히'로 원문 오류를 펼친다.
import { useState, type CSSProperties, type ReactNode } from 'react';
import './u072.css';

const COLOR = { bad: 'var(--ux-danger)', warn: 'var(--ux-warn)' };

export function Alert({ kind, title, log, children }: { kind: 'bad' | 'warn'; title: string; log?: string; children: ReactNode }) {
  const [open, setOpen] = useState(false);
  return (
    <div className="u072-a" role={kind === 'bad' ? 'alert' : 'status'} style={{ '--c': COLOR[kind] } as CSSProperties}>
      <span className="u072-ic" aria-hidden="true">
        <svg viewBox="0 0 16 16">{kind === 'warn' ? <path d="M8 2.5l6 10.5H2zM8 7v2.5M8 11.3h.01" /> : <path d="M8 4.5v4M8 11.2h.01" />}</svg>
      </span>
      <div className="u072-tx">
        <b>{title}</b>
        <p>{children}</p>
        {log && (
          <>
            <button className="u072-more" type="button" aria-expanded={open} onClick={() => setOpen(!open)}>
              {open ? '접기 ' : '자세히 '}
              <svg viewBox="0 0 12 12" aria-hidden="true">
                <path d="M3 4.5l3 3 3-3" />
              </svg>
            </button>
            <div className={open ? 'u072-log on' : 'u072-log'}>
              <div>
                <code>{log}</code>
              </div>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
