// Where subscriptions live. One row per browser (endpoint), owned by one person.
export type PushRecord = { userId: string; endpoint: string; p256dh: string; auth: string };

export interface PushStore {
  find(endpoint: string): Promise<PushRecord | null>;
  /** Insert or replace by endpoint. */
  save(record: PushRecord): Promise<void>;
  remove(endpoint: string): Promise<void>;
}

export type SqlRunner = {
  all(sql: string, params?: unknown[]): Promise<unknown[]>;
  run(sql: string, params?: unknown[]): Promise<unknown>;
};

type Row = { user_id: string | number; endpoint: string; p256dh: string; auth: string };

/** A table made by pwa/migrations/push_subscriptions.sql (SQLite, D1). */
export function sqlPushStore(db: SqlRunner): PushStore {
  return {
    async find(endpoint) {
      const [row] = await db.all('SELECT user_id, endpoint, p256dh, auth FROM push_subscriptions WHERE endpoint = ?', [endpoint]) as Row[];
      return row ? { userId: String(row.user_id), endpoint: row.endpoint, p256dh: row.p256dh, auth: row.auth } : null;
    },
    async save({ userId, endpoint, p256dh, auth }) {
      await db.run('INSERT INTO push_subscriptions (endpoint, user_id, p256dh, auth) VALUES (?, ?, ?, ?) '
        + 'ON CONFLICT(endpoint) DO UPDATE SET user_id = excluded.user_id, p256dh = excluded.p256dh, auth = excluded.auth',
        [endpoint, userId, p256dh, auth]);
    },
    async remove(endpoint) {
      await db.run('DELETE FROM push_subscriptions WHERE endpoint = ?', [endpoint]);
    },
  };
}

type D1Statement = { bind(...values: unknown[]): D1Statement; all(): Promise<{ results: unknown[] }>; run(): Promise<unknown> };

export function d1PushStore(db: { prepare(sql: string): D1Statement }): PushStore {
  return sqlPushStore({
    async all(sql, params = []) { return (await db.prepare(sql).bind(...params).all()).results; },
    async run(sql, params = []) { return db.prepare(sql).bind(...params).run(); },
  });
}

/** For tests and local experiments: forgotten on restart. */
export function memoryPushStore(): PushStore {
  const records = new Map<string, PushRecord>();
  return {
    async find(endpoint) { return records.get(endpoint) ?? null; },
    async save(record) { records.set(record.endpoint, { ...record }); },
    async remove(endpoint) { records.delete(endpoint); },
  };
}
