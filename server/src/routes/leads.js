import express from 'express';
import rateLimit from 'express-rate-limit';
import { imageExtension, upload } from '../storage.js';

const STATUSES = ['new', 'contacted', 'closed'];

function validate(body, files) {
  const errors = {};
  const workType = String(body.workType ?? '').trim();
  const area = Number(String(body.area ?? '').replace(',', '.'));
  const phone = String(body.phone ?? '').trim();
  const message = String(body.message ?? '').trim();
  const digits = phone.replace(/\D/g, '');

  if (!/^[a-z-]{1,40}$/.test(workType)) errors.workType = 'required';
  if (!(area >= 1 && area <= 2000)) errors.area = 'invalid';
  if (!/^[+\d\s()-]+$/.test(phone) || digits.length < 9 || digits.length > 15) errors.phone = 'invalid';
  if (message.length > 1000) errors.message = 'too_long';
  if (files.some((f) => !imageExtension(f.buffer))) errors.photos = 'wrong_type';

  return { errors, data: { workType, area, phone, message } };
}

export function leadsRouter({ db, files, requireAdmin }) {
  const router = express.Router();
  const find = (id) => db.prepare('SELECT * FROM leads WHERE id = ?').get(Number(id));

  const formLimit = rateLimit({
    windowMs: 60 * 60 * 1000,
    limit: 20,
    message: { error: 'too_many_requests' },
  });

  router.post('/', formLimit, upload.array('photos', 5), (req, res) => {
    const body = req.body ?? {};
    if (body.website) return res.status(201).json({ ok: true });

    const { errors, data } = validate(body, req.files ?? []);
    if (Object.keys(errors).length) return res.status(400).json({ errors });

    const photos = (req.files ?? []).map((f) => files.save(f));
    db.prepare(
      'INSERT INTO leads (work_type, area, phone, message, photos, created_at) VALUES (?, ?, ?, ?, ?, ?)'
    ).run(data.workType, data.area, data.phone, data.message, JSON.stringify(photos), new Date().toISOString());
    res.status(201).json({ ok: true });
  });

  router.use(requireAdmin);

  router.get('/', (req, res) => {
    const rows = db.prepare('SELECT * FROM leads ORDER BY id DESC').all();
    res.json(rows.map((r) => ({
      id: r.id,
      workType: r.work_type,
      area: r.area,
      phone: r.phone,
      message: r.message,
      status: r.status,
      createdAt: r.created_at,
      photos: JSON.parse(r.photos).map((name) => `/api/leads/${r.id}/photos/${name}`),
    })));
  });

  router.get('/:id/photos/:name', (req, res) => {
    const lead = find(req.params.id);
    if (!lead || !JSON.parse(lead.photos).includes(req.params.name)) {
      return res.status(404).json({ error: 'not_found' });
    }
    res.sendFile(req.params.name, { root: files.dir });
  });

  router.patch('/:id', (req, res) => {
    if (!STATUSES.includes(req.body?.status)) return res.status(400).json({ error: 'bad_status' });
    const result = db.prepare('UPDATE leads SET status = ? WHERE id = ?').run(req.body.status, Number(req.params.id));
    if (!result.changes) return res.status(404).json({ error: 'not_found' });
    res.json({ ok: true });
  });

  router.delete('/:id', (req, res) => {
    const lead = find(req.params.id);
    if (!lead) return res.status(404).json({ error: 'not_found' });
    db.prepare('DELETE FROM leads WHERE id = ?').run(lead.id);
    JSON.parse(lead.photos).forEach((name) => files.remove(name));
    res.json({ ok: true });
  });

  return router;
}
