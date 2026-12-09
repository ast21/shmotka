export type PushRecord = {
    userId: string;
    endpoint: string;
    p256dh: string;
    auth: string;
};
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
/** A table made by pwa/migrations/push_subscriptions.sql (SQLite, D1). */
export declare function sqlPushStore(db: SqlRunner): PushStore;
type D1Statement = {
    bind(...values: unknown[]): D1Statement;
    all(): Promise<{
        results: unknown[];
    }>;
    run(): Promise<unknown>;
};
export declare function d1PushStore(db: {
    prepare(sql: string): D1Statement;
}): PushStore;
/** For tests and local experiments: forgotten on restart. */
export declare function memoryPushStore(): PushStore;
export {};
