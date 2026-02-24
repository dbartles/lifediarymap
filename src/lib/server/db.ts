import Database from 'better-sqlite3';
import { env } from '$env/dynamic/private';
import { existsSync, mkdirSync } from 'fs';
import { dirname } from 'path';

const DB_PATH = env.DB_PATH ?? './data/diary.db';

// Ensure directory exists
const dir = dirname(DB_PATH);
if (!existsSync(dir)) {
  mkdirSync(dir, { recursive: true });
}

const db = new Database(DB_PATH);

// WAL mode for better concurrent read performance
db.pragma('journal_mode = WAL');
db.pragma('synchronous = NORMAL');
db.pragma('foreign_keys = ON');
db.pragma('busy_timeout = 5000');

// Schema init
db.exec(`
  CREATE TABLE IF NOT EXISTS entries (
    id            TEXT PRIMARY KEY,
    type          TEXT NOT NULL CHECK(type IN ('point','trip')),
    title         TEXT NOT NULL,
    description   TEXT,
    category      TEXT NOT NULL CHECK(category IN (
                    'vacation','dwelling','graduation','citizenship',
                    'new_job','work_trip','camping','hiking','road_trip',
                    'boat','life_event','medical','family','other')),

    date_start    TEXT NOT NULL,
    date_end      TEXT,
    date_precision TEXT DEFAULT 'day'
                  CHECK(date_precision IN ('day','month','year')),

    location_name TEXT,
    lat           REAL,
    lon           REAL,

    dest_name     TEXT,
    dest_lat      REAL,
    dest_lon      REAL,

    travel_mode   TEXT DEFAULT 'none' CHECK(travel_mode IN (
                    'none','flight','drive','walk','hike',
                    'camping','boat','work_trip','road_trip')),
    route_geometry TEXT,
    route_status  TEXT DEFAULT 'pending'
                  CHECK(route_status IN ('pending','generated','manual')),

    companions    TEXT DEFAULT '',
    image_paths   TEXT NOT NULL DEFAULT '[]',
    display_order INTEGER NOT NULL DEFAULT 0,

    created_at    TEXT NOT NULL DEFAULT (datetime('now')),
    updated_at    TEXT NOT NULL DEFAULT (datetime('now'))
  );

  CREATE INDEX IF NOT EXISTS idx_entries_date         ON entries (date_start ASC, display_order ASC);
  CREATE INDEX IF NOT EXISTS idx_entries_route_status ON entries (route_status);
  CREATE INDEX IF NOT EXISTS idx_entries_travel_mode  ON entries (travel_mode);

  CREATE TRIGGER IF NOT EXISTS entries_updated_at
    AFTER UPDATE ON entries
    BEGIN UPDATE entries SET updated_at = datetime('now') WHERE id = NEW.id; END;
`);

export default db;
