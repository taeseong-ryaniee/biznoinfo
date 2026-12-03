// Lucian UX/UI Prompt #436 · MIT License (c) 2026 Seokwoooo · https://lucianlabs.dev/uxui-prompt/#436
// 목록 창: 열면 창이 튀어나오고, 닫기·Esc·바깥 클릭이면 부드럽게 사라진다. 배경 차단과 포커스 가두기는 <dialog> 가 맡는다.
import { useEffect, useId, useRef, type ReactNode } from 'react';
import './u436.css';

export function Modal({
  open,
  onClose,
  title,
  count,
  children,
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  count?: number;
  children: ReactNode;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  const titleId = useId();

  useEffect(() => {
    const dlg = ref.current!;
    if (open && !dlg.open) {
      dlg.classList.add('is-pre');
      dlg.showModal();
      dlg.querySelector('.u436-b')!.scrollTop = 0; // 닫아도 DOM 이 남아 이전 스크롤 위치가 남는다. 열린 뒤에야 바꿀 수 있다
      void dlg.offsetWidth;
      dlg.classList.remove('is-pre');
    } else if (!open && dlg.open) {
      dlg.classList.add('is-gone');
      const t = setTimeout(() => {
        dlg.classList.remove('is-gone');
        dlg.close();
      }, 320);
      return () => clearTimeout(t);
    }
  }, [open]);

  return (
    <dialog
      ref={ref}
      className="u436"
      aria-labelledby={titleId}
      onCancel={(e) => {
        e.preventDefault();
        onClose();
      }}
      onClick={(e) => e.target === ref.current && onClose()}
    >
      <div className="u436-d">
        <header className="u436-h">
          <h3 id={titleId}>{title}</h3>
          {count !== undefined && <small>{count}개</small>}
          <button className="u436-x" type="button" aria-label="닫기" onClick={onClose}>
            <svg viewBox="0 0 16 16" aria-hidden="true">
              <path d="M4 4l8 8M12 4l-8 8" />
            </svg>
          </button>
        </header>
        <div className="u436-b">{children}</div>
      </div>
    </dialog>
  );
}
