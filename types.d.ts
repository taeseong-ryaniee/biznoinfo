// 타입 정보가 없는 파일들의 선언.
declare module '*.css';

// Cloudflare Worker 의 바인딩(D1 등). Cloudflare 빌드에서만 쓰인다(lib/store.d1.ts).
declare module 'cloudflare:workers' {
  export const env: Record<string, unknown>;
}

// Lucian Icons 웹 컴포넌트(<lucian-receipt size="24"> 등). 아이콘을 추가하면 components/lucian/icons.ts 와 여기에 한 줄씩 넣는다.
type LucianIconProps = React.DetailedHTMLProps<React.HTMLAttributes<HTMLElement>, HTMLElement> & { size?: string; tone?: string };
declare namespace React.JSX {
  interface IntrinsicElements {
    'lucian-search': LucianIconProps;
    'lucian-receipt': LucianIconProps;
    'lucian-building': LucianIconProps;
    'lucian-verified': LucianIconProps;
    'lucian-badge': LucianIconProps;
    'lucian-copy': LucianIconProps;
  }
}
