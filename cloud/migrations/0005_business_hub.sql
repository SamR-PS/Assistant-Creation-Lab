CREATE TABLE IF NOT EXISTS business_resources (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  owner INTEGER NOT NULL REFERENCES users(id),
  body TEXT NOT NULL,
  created INTEGER NOT NULL,
  updated INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS business_resources_owner_updated
  ON business_resources(owner, updated DESC, id DESC);
