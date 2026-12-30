import express from 'express';
import { imageExtension, upload } from '../storage.js';

export function projectsRouter({ db, files, requireAdmin }) {
  const router = express.Router();

  router.get('/', (req, res) => {
    const rows = db.prepare('SELECT * FROM projects ORDER BY id DESC').all();
    res.json(rows.map((r) => ({
      id: r.id,
      title: r.title,
      area: r.area,
      days: r.days,
      beforeUrl: r.before_url,
      afterUrl: r.after_url,
      isDemo: Boolean(r.is_demo),
    })));
  });

  const photos = upload.fields([{ name: 'before', maxCount: 1 }, { name: 'after', maxCount: 1 }]);

  router.post('/', requireAdmin, photos, (req, res) => {
    const title = String(req.body?.title ?? '').trim();
    const area = Number(String(req.body?.area ?? '').replace(',', '.'));
    const days = Number(req.body?.days);
    const before = req.files?.before?.[0];
    const after = req.files?.after?.[0];

    const errors = {};
    if (!title || title.length > 80) errors.title = 'invalid';
    if (!(area >= 1 && area <= 2000)) errors.area = 'invalid';
    if (!Number.isInteger(days) || days < 1 || days > 730) errors.days = 'invalid';
    if (!before || !after) errors.photos = 'required';
    else if (!imageExtension(before.buffer) || !imageExtension(after.buffer)) errors.photos = 'wrong_type';
    if (Object.keys(errors).length) return res.status(400).json({ errors });

    const { lastInsertRowid } = db
      .prepare('INSERT INTO projects (title, area, days, before_url, after_url) VALUES (?, ?, ?, ?, ?)')
      .run(title, area, days, `/uploads/${files.save(before)}`, `/uploads/${files.save(after)}`);
    res.status(201).json({ id: Number(lastInsertRowid) });
  });

  router.delete('/:id', requireAdmin, (req, res) => {
    const row = db.prepare('SELECT * FROM projects WHERE id = ?').get(Number(req.params.id));
    if (!row) return res.status(404).json({ error: 'not_found' });
    db.prepare('DELETE FROM projects WHERE id = ?').run(row.id);
    [row.before_url, row.after_url].filter((u) => u.startsWith('/uploads/')).forEach((u) => files.remove(u));
    res.json({ ok: true });
  });

  return router;
}
