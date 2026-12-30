import path from 'node:path';
import express from 'express';
import multer from 'multer';
import { openDb } from './db.js';
import { createAuth } from './auth.js';
import { createStorage } from './storage.js';
import { leadsRouter } from './routes/leads.js';
import { projectsRouter } from './routes/projects.js';

export function createApp({ dataDir, adminPassword, sessionSecret, secureCookie = false }) {
  const app = express();
  const db = openDb(dataDir);
  const auth = createAuth({ adminPassword, sessionSecret, secureCookie });
  const publicFiles = createStorage(path.join(dataDir, 'public'));
  const privateFiles = createStorage(path.join(dataDir, 'private'));

  app.disable('x-powered-by');
  app.set('trust proxy', 'loopback');
  app.use((req, res, next) => {
    res.set('X-Content-Type-Options', 'nosniff');
    next();
  });
  app.use(express.json({ limit: '20kb' }));

  app.get('/api/health', (req, res) => res.json({ ok: true }));
  app.use('/api/auth', auth.router);
  app.use('/api/leads', leadsRouter({ db, files: privateFiles, requireAdmin: auth.requireAdmin }));
  app.use('/api/projects', projectsRouter({ db, files: publicFiles, requireAdmin: auth.requireAdmin }));
  app.use('/uploads', express.static(publicFiles.dir));

  app.use((req, res) => res.status(404).json({ error: 'not_found' }));

  app.use((err, req, res, next) => {
    if (err instanceof multer.MulterError) {
      const code = err.code === 'LIMIT_FILE_SIZE' ? 'file_too_big' : 'too_many_files';
      return res.status(400).json({ errors: { photos: code } });
    }
    if (err.status >= 400 && err.status < 500) return res.status(err.status).json({ error: 'bad_request' });
    console.error(err);
    res.status(500).json({ error: 'server_error' });
  });

  return app;
}
