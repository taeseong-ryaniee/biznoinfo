// 출처별 조회 결과 저장소. 공공 API 가 재시도까지 실패하면 마지막으로 저장한 결과를 저장 시각과 함께 보여 준다.
// 저장소 구현: Node 는 lib/store.ts(SQLite 파일), Cloudflare 는 lib/store.d1.ts(D1). 저장소가 없으면 저장 없이 동작한다.

export interface Snapshot {
  data: unknown;
  savedAt: string; // ISO 시각
}

export interface Store {
  load(bizno: string, source: string): Promise<Snapshot | null>;
  save(bizno: string, entries: [source: string, data: unknown][]): Promise<void>;
}

export const SCHEMA = `CREATE TABLE IF NOT EXISTS snapshot (
  bizno TEXT NOT NULL,
  source TEXT NOT NULL,
  data TEXT NOT NULL,
  saved_at TEXT NOT NULL,
  PRIMARY KEY (bizno, source)
)`;
export const SELECT = 'SELECT data, saved_at FROM snapshot WHERE bizno = ? AND source = ?';
export const UPSERT =
  'INSERT INTO snapshot (bizno, source, data, saved_at) VALUES (?, ?, ?, ?) ON CONFLICT (bizno, source) DO UPDATE SET data = excluded.data, saved_at = excluded.saved_at';
export type SnapshotRow = { data: string; saved_at: string };
