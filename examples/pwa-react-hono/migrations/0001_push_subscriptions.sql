-- Web Push subscriptions of shmotka/pwa/push: one row per browser, owned by one person.
-- Copy into the project's migrations. With a users table, make user_id a foreign key with ON DELETE CASCADE.
CREATE TABLE push_subscriptions (
  endpoint TEXT PRIMARY KEY,
  user_id TEXT NOT NULL,
  p256dh TEXT NOT NULL,
  auth TEXT NOT NULL,
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%SZ', 'now'))
);
CREATE INDEX push_subscriptions_user ON push_subscriptions (user_id);
