const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');

const file = path.join(__dirname, '..', 'server', '.env');
if (fs.existsSync(file)) {
  console.log('server/.env уже есть, оставляю как есть.');
} else {
  const password = crypto.randomBytes(9).toString('base64url');
  const secret = crypto.randomBytes(32).toString('hex');
  fs.writeFileSync(file, `PORT=4000\nADMIN_PASSWORD=${password}\nSESSION_SECRET=${secret}\n`);
  console.log(`Готово. Пароль для /admin: ${password}\n(он также записан в server/.env)`);
}
