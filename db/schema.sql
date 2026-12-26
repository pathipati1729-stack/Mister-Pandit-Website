-- Requests from the website. Run once in the D1 database that is bound as DB.
CREATE TABLE IF NOT EXISTS enquiries (
  id         TEXT PRIMARY KEY,                -- MP-7K3QW9, shown to the visitor
  created_at TEXT NOT NULL,                   -- UTC, ISO 8601
  kind       TEXT NOT NULL CHECK (kind IN ('puja', 'message')),
  name       TEXT NOT NULL,
  reach      TEXT NOT NULL,                   -- phone number, or email for messages
  locale     TEXT NOT NULL DEFAULT 'en',
  details    TEXT NOT NULL,                   -- JSON: puja, date, pincode, notes ...
  visitor    TEXT NOT NULL,                   -- short code to stop floods, wiped after an hour
  status     TEXT NOT NULL DEFAULT 'new'      -- new, answered, booked, closed
);
CREATE INDEX IF NOT EXISTS enquiries_by_time ON enquiries (created_at);
CREATE INDEX IF NOT EXISTS enquiries_by_visitor ON enquiries (visitor, created_at);
