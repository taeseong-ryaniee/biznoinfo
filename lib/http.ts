// 공공 API 호출과 응답 파싱에 쓰는 공통 도구.

export const MAX_PAGES = 10; // 100건 × 10쪽. 이보다 많으면 잘린 채로 보여 주지 않고 오류로 알린다.

// 공공 API 요청이 제한 시간 안에 끝나지 않거나 연결이 끊기면 새 연결로 다시 시도한다.
export async function getText(url: string, init: RequestInit = {}, tries = 2, timeoutMs = 7000): Promise<string> {
  let res: Response, text: string;
  try {
    res = await fetch(url, { ...init, signal: AbortSignal.timeout(timeoutMs) });
    text = await res.text();
  } catch (err) {
    if (tries > 1 && err instanceof Error && (err.name === 'TimeoutError' || err.name === 'TypeError')) return getText(url, init, tries - 1, timeoutMs);
    throw err;
  }
  if (!res.ok) throw new Error(`HTTP ${res.status} ${brief(text)}`);
  return text;
}

// 공공 API 응답 모양은 호출하는 쪽에서 확인하므로 any 로 돌려준다.
export function parseJson(text: string): any {
  try {
    return JSON.parse(text);
  } catch {
    throw new Error(tag(text, 'returnAuthMsg') || tag(text, 'errMsg') || brief(text));
  }
}

export const today = () => new Date(Date.now() + 9 * 3600e3).toISOString().slice(0, 10).replaceAll('-', ''); // KST
export const tag = (xml: string, name: string) => unxml(xml.match(new RegExp(`<${name}>([\\s\\S]*?)</${name}>`))?.[1] ?? '');
export const unxml = (s: string) =>
  s.replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, '$1').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&amp;/g, '&').trim();
export const brief = (t: string) => t.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 300);

// ponytail: 평평한 <item> 목록만 다루는 정규식 파서. 응답에 중첩 태그가 생기면 XML 파서로 바꿀 것.
/** 공공 API 응답의 한 행. 값은 모두 문자열로 온다. */
export type Row = Record<string, string>;

export const parseItems = (xml: string): Row[] =>
  [...xml.matchAll(/<item>([\s\S]*?)<\/item>/g)].map((m) =>
    Object.fromEntries([...m[1].matchAll(/<(\w+)>([\s\S]*?)<\/\1>/g)].map(([, k, v]) => [k, unxml(v)])),
  );
