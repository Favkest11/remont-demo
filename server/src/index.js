import path from 'node:path';
import { createApp } from './app.js';

const { PORT = 4000, ADMIN_PASSWORD = '', SESSION_SECRET = '', DATA_DIR } = process.env;

if (ADMIN_PASSWORD.length < 10 || SESSION_SECRET.length < 32) {
  console.error('Задай ADMIN_PASSWORD (от 10 символов) и SESSION_SECRET (от 32) в server/.env');
  process.exit(1);
}

const app = createApp({
  dataDir: DATA_DIR || path.join(import.meta.dirname, '..', 'data'),
  adminPassword: ADMIN_PASSWORD,
  sessionSecret: SESSION_SECRET,
  secureCookie: process.env.NODE_ENV === 'production',
});

app.listen(PORT, () => console.log(`API: http://localhost:${PORT}`));
