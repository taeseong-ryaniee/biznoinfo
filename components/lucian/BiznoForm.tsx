// Lucian UX/UI Prompt #025 · MIT License (c) 2026 Seokwoooo · https://lucianlabs.dev/uxui-prompt/#025
// 입력칸: 라벨이 테두리 틈으로 올라가고, 10자리면 체크, 아니면 흔들림. 치는 대로 123-45-67890 형태로 하이픈을 넣는다.
import { useEffect, useRef } from 'react';
import { fmtBn, onlyDigits } from '../../lib/format';
import './u025.css';

type LucianIcon = HTMLElement & { setState?: (state: string) => void };

export function BiznoForm({ loading, onSearch, initialBizno }: { loading: boolean; onSearch: (bizno: string) => void; initialBizno?: string }) {
  const form = useRef<HTMLFormElement>(null);
  const icon = useRef<LucianIcon>(null);
  const onSearchRef = useRef(onSearch);
  useEffect(() => {
    onSearchRef.current = onSearch;
  });

  useEffect(() => {
    const ac = new AbortController();
    const on = { signal: ac.signal };
    const root = form.current!;
    const f = root.querySelector<HTMLElement>('.u025-f')!;
    const input = f.querySelector<HTMLInputElement>('.u025-in')!;
    const lab = f.querySelector<HTMLElement>('.u025-lab')!;
    const msg = f.querySelector<HTMLElement>('.u025-msg')!;
    const btn = root.querySelector<HTMLButtonElement>('.u025-btn')!;
    const digits = () => onlyDigits(input.value);

    function lift() {
      const up = document.activeElement === input || input.value.length > 0;
      f.classList.toggle('is-up', up);
      f.querySelector<HTMLElement>('.u025-line')!.style.setProperty('--gap', up ? `${lab.offsetWidth * 0.8 + 2}px` : '0px');
    }
    function check(strict: boolean) {
      const v = input.value.trim();
      const ok = digits().length === 10 && /^[\d\s-]+$/.test(v);
      f.classList.toggle('is-ok', ok);
      if (ok || !v) {
        f.classList.remove('is-bad');
        input.removeAttribute('aria-invalid');
        msg.textContent = '';
      } else if (strict) {
        f.classList.add('is-bad');
        input.setAttribute('aria-invalid', 'true');
        msg.textContent = '사업자등록번호 10자리를 확인해 주세요. 예: 123-45-67890';
        f.classList.remove('is-shake');
        void f.offsetWidth;
        f.classList.add('is-shake');
      }
      btn.setAttribute('aria-disabled', String(!ok));
      return ok;
    }

    input.addEventListener('focus', () => { f.classList.add('is-focus'); lift(); }, on);
    input.addEventListener('blur', () => {
      f.classList.remove('is-focus');
      if (digits().length === 10) input.value = fmtBn(digits());
      lift();
      check(true);
    }, on);
    // 치는 대로 3-2-5자리로 하이픈을 넣고, 커서는 같은 숫자 뒤에 둔다
    input.addEventListener('input', () => {
      const before = input.value.slice(0, input.selectionStart ?? 0).replace(/\D/g, '').length;
      const d = digits().slice(0, 10);
      input.value = d.length > 5 ? fmtBn(d) : d.length > 3 ? `${d.slice(0, 3)}-${d.slice(3)}` : d;
      let pos = 0;
      for (let n = 0; n < before && pos < input.value.length; pos++) if (/\d/.test(input.value[pos])) n++;
      if (document.activeElement === input) input.setSelectionRange(pos, pos);
      lift();
      check(f.classList.contains('is-bad'));
    }, on);
    root.addEventListener('submit', (e) => {
      e.preventDefault();
      if (!check(true)) return input.focus();
      const bn = digits();
      input.value = fmtBn(bn);
      lift();
      onSearchRef.current(bn);
    }, on);
    if (initialBizno && /^\d{10}$/.test(initialBizno)) {
      input.value = fmtBn(initialBizno);
      check(false);
    }
    lift();
    return () => ac.abort();
  }, [initialBizno]);

  useEffect(() => {
    icon.current?.setState?.(loading ? 'searching' : 'idle');
  }, [loading]);

  return (
    <form ref={form} className="u025" noValidate>
      <div className="u025-f">
        <div className="u025-box">
          <input className="u025-in" id="bizno" name="bizno" type="text" inputMode="numeric" autoComplete="off" maxLength={12} aria-describedby="bizno-m" />
          <span className="u025-line" aria-hidden="true">
            <i className="l" />
            <i className="g" />
            <i className="r" />
          </span>
          <label className="u025-lab" htmlFor="bizno">
            사업자등록번호
          </label>
          <span className="u025-ok" aria-hidden="true">
            <svg viewBox="0 0 14 14">
              <path d="M3 7.3l2.7 2.7L11 4.5" />
            </svg>
          </span>
        </div>
        <div className="u025-help">
          <span className="u025-msg" id="bizno-m" aria-live="polite" />
        </div>
      </div>
      <button className="u025-btn" type="submit" aria-disabled="true" aria-busy={loading}>
        <lucian-search ref={icon} size="22" tone="line" />
        <span>{loading ? '조회 중…' : '조회하기'}</span>
      </button>
    </form>
  );
}
