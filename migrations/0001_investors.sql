CREATE TABLE investors (
  id TEXT PRIMARY KEY,
  revision INTEGER NOT NULL,
  preferences TEXT NOT NULL CHECK(json_valid(preferences)),
  updated_at INTEGER DEFAULT (unixepoch())
);
