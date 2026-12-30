import fs from 'node:fs';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';

export function openDb(dataDir) {
  fs.mkdirSync(dataDir, { recursive: true });
  const db = new DatabaseSync(path.join(dataDir, 'app.db'));

  db.exec(`
    CREATE TABLE IF NOT EXISTS leads (
      id INTEGER PRIMARY KEY,
      work_type TEXT NOT NULL,
      area REAL NOT NULL,
      phone TEXT NOT NULL,
      message TEXT NOT NULL DEFAULT '',
      photos TEXT NOT NULL DEFAULT '[]',
      status TEXT NOT NULL DEFAULT 'new',
      created_at TEXT NOT NULL
    );
    CREATE TABLE IF NOT EXISTS projects (
      id INTEGER PRIMARY KEY,
      title TEXT NOT NULL,
      area REAL NOT NULL,
      days INTEGER NOT NULL,
      before_url TEXT NOT NULL,
      after_url TEXT NOT NULL,
      is_demo INTEGER NOT NULL DEFAULT 0
    );
  `);

  if (db.prepare('PRAGMA user_version').get().user_version === 0) {
    const add = db.prepare(
      'INSERT INTO projects (title, area, days, before_url, after_url, is_demo) VALUES (?, ?, ?, ?, ?, 1)'
    );
    add.run('Kuchnia z wyspą', 14, 21, '/demo/kitchen-before.svg', '/demo/kitchen-after.svg');
    add.run('Pokój dzienny w bloku', 22, 12, '/demo/room-before.svg', '/demo/room-after.svg');
    db.exec('PRAGMA user_version = 1');
  }
  return db;
}
