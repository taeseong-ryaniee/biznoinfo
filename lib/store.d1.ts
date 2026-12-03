// Cloudflare 용 저장소: D1(SQLite) 바인딩 DB. deploy/cloudflare/vite.config.ts 가 lib/store 를 이 파일로 바꿔 끼운다.
import { env } from 'cloudflare:workers';
import { SCHEMA, SELECT, UPSERT, type SnapshotRow, type Store } from './snapshot';

// 쓰는 메서드만 적은 D1 타입.
interface D1Statement {
  bind(...values: unknown[]): D1Statement;
  first<T>(): Promise<T | null>;
  run(): Promise<unknown>;
}
interface D1 {
  prepare(sql: string): D1Statement;
  batch(statements: D1Statement[]): Promise<unknown>;
}

let ready: Promise<unknown> | undefined;

export function openStore(): Store | null {
  const db = (env as { DB?: D1 }).DB;
  if (!db) return null;
  ready ??= db.prepare(SCHEMA).run();
  return {
    async load(bizno, source) {
      await ready;
      const row = await db.prepare(SELECT).bind(bizno, source).first<SnapshotRow>();
      return row ? { data: JSON.parse(row.data), savedAt: row.saved_at } : null;
    },
    async save(bizno, entries) {
      if (!entries.length) return;
      await ready;
      const at = new Date().toISOString();
      await db.batch(entries.map(([source, data]) => db.prepare(UPSERT).bind(bizno, source, JSON.stringify(data), at)));
    },
  };
}
