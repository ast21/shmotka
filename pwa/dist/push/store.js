/** A table made by pwa/migrations/push_subscriptions.sql (SQLite, D1). */
export function sqlPushStore(db) {
    return {
        async find(endpoint) {
            const [row] = await db.all('SELECT user_id, endpoint, p256dh, auth FROM push_subscriptions WHERE endpoint = ?', [endpoint]);
            return row ? { userId: String(row.user_id), endpoint: row.endpoint, p256dh: row.p256dh, auth: row.auth } : null;
        },
        async save({ userId, endpoint, p256dh, auth }) {
            await db.run('INSERT INTO push_subscriptions (endpoint, user_id, p256dh, auth) VALUES (?, ?, ?, ?) '
                + 'ON CONFLICT(endpoint) DO UPDATE SET user_id = excluded.user_id, p256dh = excluded.p256dh, auth = excluded.auth', [endpoint, userId, p256dh, auth]);
        },
        async remove(endpoint) {
            await db.run('DELETE FROM push_subscriptions WHERE endpoint = ?', [endpoint]);
        },
    };
}
export function d1PushStore(db) {
    return sqlPushStore({
        async all(sql, params = []) { return (await db.prepare(sql).bind(...params).all()).results; },
        async run(sql, params = []) { return db.prepare(sql).bind(...params).run(); },
    });
}
/** For tests and local experiments: forgotten on restart. */
export function memoryPushStore() {
    const records = new Map();
    return {
        async find(endpoint) { return records.get(endpoint) ?? null; },
        async save(record) { records.set(record.endpoint, { ...record }); },
        async remove(endpoint) { records.delete(endpoint); },
    };
}
