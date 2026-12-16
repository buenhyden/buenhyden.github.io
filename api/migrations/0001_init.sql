-- 블로그 반응 데이터. 글은 정적 사이트의 경로(pathname)로 구분합니다.
CREATE TABLE IF NOT EXISTS page_views (
  slug TEXT PRIMARY KEY,
  views INTEGER NOT NULL DEFAULT 0,
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS reactions (
  slug TEXT NOT NULL,
  kind TEXT NOT NULL CHECK (kind IN ('like')),
  count INTEGER NOT NULL DEFAULT 0,
  updated_at TEXT NOT NULL DEFAULT (datetime('now')),
  PRIMARY KEY (slug, kind)
);

CREATE TABLE IF NOT EXISTS contact_messages (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  name TEXT,
  email TEXT,
  body TEXT NOT NULL,
  page TEXT,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE INDEX IF NOT EXISTS idx_contact_created ON contact_messages (created_at);

-- 하루 한 번만 세기 위한 방문 표시. visitor는 날짜·salt·IP 대역의 해시이며 IP는 저장하지 않습니다.
-- 매일 cron이 이틀 지난 행을 지웁니다.
CREATE TABLE IF NOT EXISTS visits (
  day TEXT NOT NULL,
  kind TEXT NOT NULL CHECK (kind IN ('views', 'likes')),
  slug TEXT NOT NULL,
  visitor TEXT NOT NULL,
  PRIMARY KEY (day, kind, slug, visitor)
) WITHOUT ROWID; -- 별도 rowid 색인이 없어 쓰기·삭제가 행 하나로 끝납니다.
