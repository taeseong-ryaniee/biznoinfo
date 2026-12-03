// Node 용 저장소: SQLite 파일(기본 data/bizno.db, SQLITE_PATH 로 바꿈). Cloudflare 빌드에서는 lib/store.d1.ts 로 바뀐다.
import { mkdirSync } from 'node:fs';
import { dirname } from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { SCHEMA, SELECT, UPSERT, type SnapshotRow, type Store } from './snapshot';

export function sqliteStore(path: string): Store {
  if (path !== ':memory:') mkdirSync(dirname(path), { recursive: true });
  const db = new DatabaseSync(path);
  db.exec(SCHEMA);
  const get = db.prepare(SELECT);
  const put = db.prepare(UPSERT);
  return {
    async load(bizno, source) {
      const row = get.get(bizno, source) as SnapshotRow | undefined;
      return row ? { data: JSON.parse(row.data), savedAt: row.saved_at } : null;
    },
    async save(bizno, entries) {
      const at = new Date().toISOString();
      for (const [source, data] of entries) put.run(bizno, source, JSON.stringify(data), at);
    },
  };
}

let store: Store | null | undefined;

export function openStore(): Store | null {
  if (store !== undefined) return store;
  try {
    store = sqliteStore(process.env.SQLITE_PATH || 'data/bizno.db');
  } catch (err) {
    console.warn('저장소를 열지 못해 저장 없이 동작합니다(파일을 쓸 수 없는 곳일 수 있음):', err); // 예: Vercel
    store = null;
  }
  return store;
}
