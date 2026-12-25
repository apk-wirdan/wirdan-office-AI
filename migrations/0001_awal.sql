CREATE TABLE users (
  id TEXT PRIMARY KEY,
  email TEXT NOT NULL,
  name TEXT,
  created_at INTEGER NOT NULL,
  last_seen INTEGER NOT NULL
);

CREATE TABLE brains (
  user_id TEXT PRIMARY KEY REFERENCES users(id),
  data TEXT NOT NULL,
  updated_at INTEGER NOT NULL
);

CREATE TABLE projects (
  user_id TEXT NOT NULL REFERENCES users(id),
  id TEXT NOT NULL,
  title TEXT NOT NULL,
  status TEXT NOT NULL,
  data TEXT NOT NULL,
  created_at INTEGER NOT NULL,
  updated_at INTEGER NOT NULL,
  PRIMARY KEY (user_id, id)
);
CREATE INDEX projects_terbaru ON projects (user_id, created_at DESC);

-- Isi berkas ada di R2; tabel ini menyimpan daftar dan alamatnya.
CREATE TABLE files (
  user_id TEXT NOT NULL,
  project_id TEXT NOT NULL,
  name TEXT NOT NULL,
  author TEXT NOT NULL,
  position INTEGER NOT NULL,
  r2_key TEXT NOT NULL,
  PRIMARY KEY (user_id, project_id, name),
  FOREIGN KEY (user_id, project_id) REFERENCES projects (user_id, id) ON DELETE CASCADE
);

CREATE TABLE usage (
  user_id TEXT NOT NULL REFERENCES users(id),
  day TEXT NOT NULL,
  calls INTEGER NOT NULL DEFAULT 0,
  tokens INTEGER NOT NULL DEFAULT 0,
  PRIMARY KEY (user_id, day)
);
