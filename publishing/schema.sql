CREATE TABLE IF NOT EXISTS posts (
 id TEXT PRIMARY KEY, section TEXT NOT NULL CHECK(section IN ('events','bonds')), title TEXT NOT NULL, body TEXT NOT NULL,
 event_date TEXT, status TEXT NOT NULL CHECK(status IN ('draft','published','withdrawn')), author_id TEXT NOT NULL, author_name TEXT NOT NULL,
 created_at TEXT NOT NULL, updated_at TEXT NOT NULL, published_at TEXT, bond_mask INTEGER CHECK (bond_mask IS NULL OR (section='bonds' AND bond_mask IN (3,5,9,6,10,12,7,11,13,14,15)))
);
CREATE INDEX IF NOT EXISTS posts_section_status ON posts(section,status,published_at DESC,id DESC);
CREATE INDEX IF NOT EXISTS posts_author_updated ON posts(author_id,updated_at DESC);
CREATE TABLE IF NOT EXISTS photos (
 id TEXT PRIMARY KEY, owner_id TEXT NOT NULL, mime TEXT NOT NULL, ext TEXT NOT NULL, bytes INTEGER NOT NULL, created_at TEXT NOT NULL,
 pending_delete INTEGER NOT NULL DEFAULT 0 CHECK(pending_delete IN (0,1))
);
CREATE TABLE IF NOT EXISTS post_photos (
 post_id TEXT NOT NULL REFERENCES posts(id) ON DELETE CASCADE, photo_id TEXT NOT NULL UNIQUE REFERENCES photos(id), position INTEGER NOT NULL, alt TEXT NOT NULL DEFAULT '',
 PRIMARY KEY(post_id,position)
);
CREATE TRIGGER IF NOT EXISTS no_pending_photo_attachment BEFORE INSERT ON post_photos
 WHEN EXISTS (SELECT 1 FROM photos WHERE id=NEW.photo_id AND pending_delete=1)
 BEGIN SELECT RAISE(ABORT,'photo no longer available'); END;
CREATE TABLE IF NOT EXISTS storage_quota(id INTEGER PRIMARY KEY CHECK(id=1), bytes INTEGER NOT NULL CHECK(bytes BETWEEN 0 AND 3000000000));
INSERT OR IGNORE INTO storage_quota(id,bytes) VALUES(1,(SELECT COALESCE(SUM(bytes),0) FROM photos));
CREATE TRIGGER IF NOT EXISTS account_photo_insert AFTER INSERT ON photos
 BEGIN UPDATE storage_quota SET bytes=bytes+NEW.bytes WHERE id=1; END;
CREATE TRIGGER IF NOT EXISTS account_photo_remove AFTER DELETE ON photos
 BEGIN UPDATE storage_quota SET bytes=bytes-OLD.bytes WHERE id=1; END;
