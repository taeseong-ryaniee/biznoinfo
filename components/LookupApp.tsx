'use client';
// 조회 화면 전체: 요약과 카드 4장을 먼저 보여 주고 고용보험 업종은 도착하면 추가한다.
import { useCallback, useEffect, useRef, useState } from 'react';
import { DprdctCard } from './cards/DprdctCard';
import { FailNote } from './cards/FailNote';
import { G2bCard } from './cards/G2bCard';
import { NtsCard } from './cards/NtsCard';
import { WomenCard } from './cards/WomenCard';
import { buildShareUrl, fmtDateTime, parseBiznoParam } from '../lib/format';
import { Alert } from './lucian/Alert';
import { BiznoForm } from './lucian/BiznoForm';
import { loadIcons } from './lucian/icons';
import { ResultCard, type CardIcon } from './lucian/ResultCard';
import type { LookupEmployResult, LookupResult } from '../lib/lookup';
import { Summary } from './Summary';

type CardId = 'nts' | 'women' | 'dprdct' | 'g2b';
const CARDS: { id: CardId; icon: CardIcon; title: string; source: string; long?: boolean }[] = [
  { id: 'nts', icon: 'lucian-receipt', title: '사업자 상태', source: '국세청' },
  { id: 'women', icon: 'lucian-badge', title: '여성기업 확인', source: '공공구매종합정보망' },
  { id: 'dprdct', icon: 'lucian-verified', title: '직접생산 확인 품목', source: '공공구매종합정보망', long: true },
  { id: 'g2b', icon: 'lucian-building', title: '나라장터 등록', source: '조달청', long: true },
];

// 카드마다 쓰는 출처. 그중 저장된 결과로 대신한 것이 있으면 카드 맨 위에 저장 시각을 알린다.
const CARD_SOURCES: Record<CardId, ('nts' | 'corp' | 'employ' | 'women' | 'dprdct' | 'g2b')[]> = {
  nts: ['nts', 'corp', 'employ'],
  women: ['women'],
  dprdct: ['dprdct'],
  g2b: ['g2b'],
};

function SavedNote({ id, d }: { id: CardId; d: LookupResult }) {
  const times = CARD_SOURCES[id].flatMap((s) => {
    const r = d[s];
    return r?.ok && r.savedAt ? [r.savedAt] : [];
  });
  if (!times.length) return null;
  return (
    <div>
      <Alert kind="warn" title="실시간 조회에 실패해 저장된 결과를 보여 줘요">
        {fmtDateTime(times.sort()[0])} 저장 기준이에요.
      </Alert>
    </div>
  );
}

function CardBody({ id, d }: { id: CardId; d: LookupResult }) {
  const fail = (name: string, error: string) => <FailNote title={`${name} 조회에 실패했어요`} log={error} />;
  if (id === 'nts') return d.nts.ok ? <NtsCard n={d.nts.data} type={d.bizType} corp={d.corp} employ={d.employ} /> : fail('국세청', d.nts.error);
  if (id === 'women') return d.women.ok ? <WomenCard items={d.women.items} /> : fail('여성기업 확인', d.women.error);
  if (id === 'dprdct')
    return d.dprdct.ok ? (
      <DprdctCard items={d.dprdct.items} products={d.g2b.ok ? d.g2b.products : []} g2bOk={d.g2b.ok} />
    ) : (
      fail('직접생산 확인', d.dprdct.error)
    );
  return d.g2b.ok ? <G2bCard basic={d.g2b.basic} industries={d.g2b.industries} products={d.g2b.products} /> : fail('나라장터', d.g2b.error);
}

export function LookupApp() {
  type State = { phase: 'idle' | 'loading' } | { phase: 'done'; data: LookupResult } | { phase: 'failed'; error: string };
  const [state, setState] = useState<State>({ phase: 'idle' });
  const [initialBizno, setInitialBizno] = useState<string>();
  const ctrl = useRef<AbortController>(null);

  const search = useCallback(async (bn: string) => {
    if (typeof window !== 'undefined') {
      window.history.replaceState(null, '', buildShareUrl(bn, window.location.href));
    }
    ctrl.current?.abort();
    const mine = (ctrl.current = new AbortController());
    setState({ phase: 'loading' });
    const request = async <T,>(query: string): Promise<T> => {
      const res = await fetch(`/api/lookup?bizno=${bn}&${query}`, { signal: mine.signal });
      const data = await res.json();
      if (!res.ok || data.error) throw new Error(data.error || `HTTP ${res.status}`); // Nitro(Vercel)는 오류도 200 으로 줄 수 있다
      return data;
    };
    const message = (err: unknown) => err instanceof Error ? err.message : String(err);
    const fast = request<Omit<LookupResult, 'employ'>>('skip=employ');
    const employment = request<LookupEmployResult>('only=employ').then(
      ({ employ }) => employ,
      (err): LookupEmployResult['employ'] => ({ ok: false, error: message(err) }),
    );
    try {
      const data = await fast;
      if (mine.signal.aborted) return;
      setState({ phase: 'done', data });
    } catch (err) {
      if (!mine.signal.aborted) {
        mine.abort();
        setState({ phase: 'failed', error: message(err) });
      }
      return;
    }

    const employ = await employment;
    if (mine.signal.aborted) return;
    setState((current) => current.phase === 'done' ? { ...current, data: { ...current.data, employ } } : current);
  }, []);

  useEffect(() => {
    loadIcons();
    const bn = parseBiznoParam(window.location.search);
    if (bn) {
      setInitialBizno(bn);
      void search(bn);
    }
    return () => ctrl.current?.abort();
  }, [search]);

  const { phase } = state;
  const data = state.phase === 'done' ? state.data : undefined;
  const error = state.phase === 'failed' ? state.error : undefined;
  const loading = phase === 'loading';
  return (
    <main className="ux page">
      <header className="hero">
        <h1>계약 업체 조회</h1>
        <p>사업자등록번호 하나로 개인·법인 구분, 업종, 국세청 사업자 상태, 나라장터 등록, 직접생산 확인, 여성기업 확인을 한 번에 봅니다.</p>
      </header>
      <BiznoForm loading={loading} onSearch={search} initialBizno={initialBizno} />
      {phase !== 'idle' && (
        <section aria-labelledby="corp-name">
          <Summary data={data} />
          <div className="grid">
            {CARDS.map(({ id, ...card }) => (
              <ResultCard key={id} {...card} loading={loading}>
                {phase === 'failed' && <FailNote title="조회하지 못했어요" log={error}>잠시 후 다시 시도해 주세요.</FailNote>}
                {data && <SavedNote id={id} d={data} />}
                {data && <CardBody id={id} d={data} />}
              </ResultCard>
            ))}
          </div>
          <p className="u439-live" role="status">
            {loading ? '불러오는 중' : phase === 'failed' ? '조회하지 못했어요' : '조회를 마쳤어요'}
          </p>
        </section>
      )}
    </main>
  );
}
