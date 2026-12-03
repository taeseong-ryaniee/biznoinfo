// 공공 API 호출과 응답 파싱에 쓰는 공통 도구.

export const MAX_PAGES = 10; // 100건 × 10쪽. 이보다 많으면 잘린 채로 보여 주지 않고 오류로 알린다.

export async function getText(url, init = {}) {
  const res = await fetch(url, { ...init, signal: AbortSignal.timeout(15000) });
  const text = await res.text();
  if (!res.ok) throw new Error(`HTTP ${res.status} ${brief(text)}`);
  return text;
}

export function parseJson(text) {
  try {
    return JSON.parse(text);
  } catch {
    throw new Error(tag(text, 'returnAuthMsg') || tag(text, 'errMsg') || brief(text));
  }
}

export const today = () => new Date(Date.now() + 9 * 3600e3).toISOString().slice(0, 10).replaceAll('-', ''); // KST
export const tag = (xml, name) => unxml(xml.match(new RegExp(`<${name}>([\\s\\S]*?)</${name}>`))?.[1] ?? '');
export const unxml = (s) =>
  s.replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, '$1').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&amp;/g, '&').trim();
export const brief = (t) => t.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 300);
