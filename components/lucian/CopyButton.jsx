// Lucian UX/UI Prompt #008 · MIT License (c) 2026 Seokwoooo · https://lucianlabs.dev/uxui-prompt/#008
// 복사 버튼: 실제로 클립보드에 써지면 체크·'복사됨', 막히면 '복사하지 못했어요'. 효과는 가장 가까운 .u008 행에 건다.
import { useEffect, useRef } from 'react';
import './u008.css';

export function CopyButton({ text, label }) {
  const btn = useRef(null);
  const tip = useRef(null);
  const timer = useRef(0);
  useEffect(() => () => clearTimeout(timer.current), []);

  function done(ok) {
    const root = btn.current.closest('.u008');
    const ic = btn.current.querySelector('lucian-copy');
    clearTimeout(timer.current);
    root.classList.remove('is-copied', 'is-failed');
    void root.offsetWidth;
    root.classList.add(ok ? 'is-copied' : 'is-failed');
    tip.current.textContent = ok ? '복사됨' : '복사하지 못했어요';
    ic?.setState?.(ok ? 'copied' : 'idle');
    timer.current = setTimeout(() => {
      if (!root.isConnected) return;
      root.classList.remove('is-copied', 'is-failed');
      tip.current.textContent = '';
      ic?.setState?.('idle');
    }, 1800);
  }

  function copy() {
    if (!navigator.clipboard || !window.isSecureContext) return done(false);
    navigator.clipboard.writeText(text).then(() => done(true), () => done(false));
  }

  return (
    <span className="u008-at">
      <button ref={btn} className="u008-btn" type="button" aria-label={label} onClick={copy}>
        <lucian-copy size="20" tone="line" />
      </button>
      <span ref={tip} className="u008-tip" role="status" />
    </span>
  );
}
