// Lucian UX/UI Prompt #439 · MIT License (c) 2026 Seokwoooo · https://lucianlabs.dev/uxui-prompt/#439
// 결과 카드: 뼈대를 보이다가 내용이 오면 위에서부터 차례로 겹쳐 나타난다.
import { useLayoutEffect, useRef, type ReactNode } from 'react';
import './u439.css';

export type CardIcon = 'lucian-receipt' | 'lucian-badge' | 'lucian-verified' | 'lucian-building';

export function ResultCard({
  icon: Icon,
  title,
  source,
  long,
  loading,
  children,
}: {
  icon: CardIcon;
  title: string;
  source: string;
  long?: boolean;
  loading: boolean;
  children: ReactNode;
}) {
  const card = useRef<HTMLElement>(null);
  const box = useRef<HTMLDivElement>(null);
  const real = useRef<HTMLDivElement>(null);

  useLayoutEffect(() => {
    box.current!.classList.add('is-loading');
    card.current!.setAttribute('aria-busy', 'true');
    if (loading) return;
    [...(real.current!.children as HTMLCollectionOf<HTMLElement>)].forEach((el, i) => el.style.setProperty('--d', `${(i * 0.1).toFixed(2)}s`));
    let raf = requestAnimationFrame(() => {
      raf = requestAnimationFrame(() => {
        box.current!.classList.remove('is-loading');
        card.current!.setAttribute('aria-busy', 'false');
      });
    });
    return () => cancelAnimationFrame(raf);
  }, [loading]);

  return (
    <article ref={card} className="card">
      <header className="card-h">
        <Icon size="24" />
        <h3>{title}</h3>
        <span className="src">{source}</span>
      </header>
      <div ref={box} className="u439 is-loading">
        <div ref={real} className="u439-real">
          {children}
        </div>
        <div className="u439-sk" aria-hidden="true">
          <div>
            {[...(long ? 'abcbc' : 'abc')].map((c, i) => (
              <i key={i} className={c} />
            ))}
          </div>
        </div>
      </div>
    </article>
  );
}
