CREATE TABLE IF NOT EXISTS guide_delivery (recipient TEXT PRIMARY KEY, attempt TEXT NOT NULL, state TEXT NOT NULL, expires_at INTEGER NOT NULL);
CREATE INDEX IF NOT EXISTS guide_expiry ON guide_delivery(expires_at);
