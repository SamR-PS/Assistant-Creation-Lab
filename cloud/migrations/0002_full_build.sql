CREATE TABLE IF NOT EXISTS content_posts (
 id INTEGER PRIMARY KEY AUTOINCREMENT, owner INTEGER REFERENCES users, body TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS content_owner ON content_posts(owner);
CREATE TABLE IF NOT EXISTS assistant_usage (
 owner INTEGER REFERENCES users, day TEXT, used INTEGER NOT NULL, PRIMARY KEY(owner,day)
);
CREATE TABLE IF NOT EXISTS assistant_feedback (
 id INTEGER PRIMARY KEY AUTOINCREMENT, owner INTEGER REFERENCES users,
 choice TEXT NOT NULL, details TEXT NOT NULL, created INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS assistant_feedback_owner ON assistant_feedback(owner,created);
