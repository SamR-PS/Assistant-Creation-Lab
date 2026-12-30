CREATE TABLE IF NOT EXISTS push_subscriptions (
 endpoint TEXT PRIMARY KEY,
 owner INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
 p256dh TEXT NOT NULL,
 auth TEXT NOT NULL,
 preferences TEXT NOT NULL,
 timezone TEXT NOT NULL,
 updated INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS push_subscriptions_owner ON push_subscriptions(owner);
CREATE TABLE IF NOT EXISTS push_deliveries (
 endpoint TEXT NOT NULL REFERENCES push_subscriptions(endpoint) ON DELETE CASCADE,
 notification_key TEXT NOT NULL,
 delivered_at INTEGER NOT NULL,
 PRIMARY KEY(endpoint,notification_key)
);
