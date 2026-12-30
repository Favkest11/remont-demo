import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import multer from 'multer';

export const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 5 * 1024 * 1024, files: 5 },
});

export function imageExtension(buffer) {
  if (buffer.subarray(0, 3).toString('hex') === 'ffd8ff') return 'jpg';
  if (buffer.subarray(0, 8).toString('hex') === '89504e470d0a1a0a') return 'png';
  if (buffer.toString('latin1', 0, 4) === 'RIFF' && buffer.toString('latin1', 8, 12) === 'WEBP') return 'webp';
  return null;
}

export function createStorage(dir) {
  fs.mkdirSync(dir, { recursive: true });
  return {
    dir,
    save(file) {
      const name = `${crypto.randomUUID()}.${imageExtension(file.buffer)}`;
      fs.writeFileSync(path.join(dir, name), file.buffer);
      return name;
    },
    remove(name) {
      fs.rmSync(path.join(dir, path.basename(name)), { force: true });
    },
  };
}
