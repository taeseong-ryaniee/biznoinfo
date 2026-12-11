import { fmtBn, fmtCrno, fmtDate, fmtDateTime, prdName, prdNo } from './format';
import { ksicSection } from './ksic';
import type { LookupResult } from './lookup';

// 외부 조회 값은 한 줄의 일반 텍스트로 붙여 넣는다.
const inline = (value: string) => value.replace(/\s+/g, ' ').trim().replace(/[\\`*_{}\[\]<>|&~]/g, '\\$&');
const field = (label: string, value: string) => `- ${label}: ${inline(value) || '-'}`;
const failed = (error: string) => field('조회 실패', error);
const period = (begin: string, end: string, missingEnd = '-') => `${inline(fmtDate(begin))} ~ ${end ? inline(fmtDate(end)) : missingEnd}`;

function savedNote(...sources: ({ ok: true; savedAt?: string } | { ok: false } | undefined)[]) {
  const times = sources.flatMap((source) => source?.ok && source.savedAt ? [source.savedAt] : []);
  times.sort((a, b) => Date.parse(a) - Date.parse(b));
  return times.length ? [`> 실시간 조회 실패로 저장된 결과 표시 (${fmtDateTime(times[0])} 저장 기준)`, ''] : [];
}

function businessStatus({ nts, corp, employ, bizType }: LookupResult): string[] {
  if (!nts.ok) return [failed(nts.error)];
  const n = nts.data;
  if (!n.b_stt_cd) {
    return [field('상태', '국세청 미등록'), ...(n.tax_type ? [field('과세유형', n.tax_type)] : [])];
  }

  const byName = new Map<string, { code: string; headcount: number }>();
  for (const site of employ?.ok ? employ.sites : []) {
    if (!site.gyEopjongNm) continue;
    const group = byName.get(site.gyEopjongNm) || { code: site.gyEopjongCd, headcount: 0 };
    group.headcount += Number(site.sangsiInwonCnt || 0);
    byName.set(site.gyEopjongNm, group);
  }
  const industries = [...byName].sort(([, a], [, b]) => b.headcount - a.headcount);
  const lines = [field('상태', n.b_stt), field('사업자 구분', bizType.detail)];
  if (bizType.kind === '법인') {
    lines.push(field('법인등록번호', !corp.ok ? '조회 실패' : corp.crno ? fmtCrno(corp.crno) : '금융위 자료에 없음'));
  }
  if (industries.length) {
    lines.push('- 업태/업종:', ...industries.map(([name, { code }]) => `  - ${inline([ksicSection(code), name].filter(Boolean).join('/'))}`));
  } else {
    lines.push(field('업태/업종', !employ ? '불러오는 중' : employ.ok ? '공개 자료 없음' : '조회 실패'));
  }
  lines.push(field('과세유형', n.tax_type));
  if (n.end_dt) lines.push(field('폐업일', fmtDate(n.end_dt)));
  if (n.tax_type_change_dt) lines.push(field('과세유형 전환일', fmtDate(n.tax_type_change_dt)));
  if (n.invoice_apply_dt) lines.push(field('세금계산서 적용일', fmtDate(n.invoice_apply_dt)));
  return lines;
}

function womenCerts(women: LookupResult['women']): string[] {
  if (!women.ok) return [failed(women.error)];
  if (!women.items.length) return ['- 해당 없음'];
  return women.items.flatMap((cert) => [
    `- 유효기간: ${period(cert.validPdBeginDe, cert.validPdEndDe, '기한 없음')}`,
    `  ${field('인증일', fmtDate(cert.certfcDe))}`,
    `  ${field('인증기관', cert.issuInstt || '')}`,
  ]);
}

function directProducts({ dprdct, g2b }: LookupResult): string[] {
  if (!dprdct.ok) return [failed(dprdct.error)];
  if (!dprdct.items.length) return ['- 해당 없음'];
  const products = new Map((g2b.ok ? g2b.products : []).filter((p) => prdNo(p)).map((p) => [prdNo(p), prdName(p)]));
  const items = [...dprdct.items].sort((a, b) => String(a.validPdEndDe).localeCompare(String(b.validPdEndDe)));
  return items.flatMap((item) => {
    const no = item.detailPrdnmNo;
    const name = products.get(no);
    const details = [inline([name, no].filter(Boolean).join(' ')) || '-', period(item.validPdBeginDe, item.validPdEndDe)];
    if (g2b.ok) details.push(products.has(no) ? '나라장터 등록' : '나라장터 미등록');
    return [
      `- ${details.join(' · ')}`,
      ...(item.essntlPartclrMatter ? [`  ${field('특이사항', item.essntlPartclrMatter)}`] : []),
    ];
  });
}

function procurement(g2b: LookupResult['g2b']): string[] {
  if (!g2b.ok) return [failed(g2b.error)];
  const { basic, industries, products } = g2b;
  if (!basic) return ['- 나라장터 미등록'];

  const lines = [field('대표자', basic.ceoNm || ''), field('주소', [basic.adrs, basic.dtlAdrs].filter(Boolean).join(' '))];
  if (basic.mnfctDivNm) lines.push(field('제조구분', basic.mnfctDivNm));
  if (basic.corpBsnsDivNm) lines.push(field('업무구분', basic.corpBsnsDivNm));
  if (basic.opbizDt) lines.push(field('개업일', fmtDate(basic.opbizDt)));
  if (basic.rgstDt) lines.push(field('나라장터 등록일', fmtDate(basic.rgstDt)));

  const representative = (flag: string) => flag === 'Y';
  const sorted = [...industries].sort((a, b) => Number(representative(b.rprsntIndstrytyYn)) - Number(representative(a.rprsntIndstrytyYn)));
  lines.push('', `### 등록 업종 (${industries.length}개)`, '');
  for (const industry of sorted) {
    const details = [`${industry.indstrytyNm} (${industry.indstrytyCd})`];
    if (industry.vldPrdExprtDt && !/^2099/.test(industry.vldPrdExprtDt)) details.push(`만료 ${fmtDate(industry.vldPrdExprtDt)}`);
    if (representative(industry.rprsntIndstrytyYn)) details.push('대표');
    lines.push(`- ${details.map(inline).join(' · ')}`);
  }
  if (!sorted.length) lines.push('- 해당 없음');

  lines.push('', `### 공급물품 (${products.length}개)`, '');
  for (const product of products) {
    const details = [`${prdName(product) || '-'} (${prdNo(product) || '-'})`];
    if (representative(product.rprsntPrdctClsfcNoNmYn)) details.push('대표');
    if (product.mnfctYn === 'Y') details.push('제조');
    lines.push(`- ${details.map(inline).join(' · ')}`);
  }
  if (!products.length) lines.push('- 해당 없음');
  return lines;
}

export function toMarkdown(d: LookupResult): string {
  const { nts, corp, employ, women, dprdct, g2b } = d;
  const corpNm = g2b.ok && g2b.basic?.corpNm;
  return [
    `# ${inline(corpNm || '업체명 확인 불가')} (${fmtBn(d.bizno)})`,
    '', `조회 기준일: ${fmtDate(d.stdrDate)}`,
    '', '## 사업자 상태 (국세청)', '', ...savedNote(nts, corp, employ), ...businessStatus(d),
    '', '## 여성기업 확인 (공공구매종합정보망)', '', ...savedNote(women), ...womenCerts(women),
    '', '## 직접생산 확인 품목 (공공구매종합정보망)', '', ...savedNote(dprdct), ...directProducts(d),
    '', '## 나라장터 등록 (조달청)', '', ...savedNote(g2b), ...procurement(g2b),
  ].join('\n');
}
