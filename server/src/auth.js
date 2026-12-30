import crypto from 'node:crypto';
import express from 'express';
import rateLimit from 'express-rate-limit';

const COOKIE = 'admin_session';
const LIFETIME_MS = 8 * 60 * 60 * 1000;

export function createAuth({ adminPassword, sessionSecret, secureCookie }) {
  const sign = (text) => crypto.createHmac('sha256', sessionSecret).update(text).digest('hex');
  const same = (a, b) => crypto.timingSafeEqual(Buffer.from(sign(a)), Buffer.from(sign(b)));

  const cookieOptions = { httpOnly: true, sameSite: 'strict', secure: secureCookie, path: '/' };

  function isValid(token = '') {
    const [expires, signature = ''] = token.split('.');
    return same(signature, sign(expires)) && Number(expires) > Date.now();
  }

  function readCookie(req) {
    const pair = (req.headers.cookie || '').split('; ').find((c) => c.startsWith(`${COOKIE}=`));
    return pair?.slice(COOKIE.length + 1);
  }

  function requireAdmin(req, res, next) {
    if (isValid(readCookie(req))) return next();
    res.status(401).json({ error: 'unauthorized' });
  }

  const router = express.Router();
  const loginLimit = rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: 10,
    skipSuccessfulRequests: true,
    message: { error: 'too_many_requests' },
  });

  router.post('/login', loginLimit, (req, res) => {
    const password = req.body?.password;
    if (typeof password !== 'string' || !same(password, adminPassword)) {
      return res.status(401).json({ error: 'wrong_password' });
    }
    const expires = String(Date.now() + LIFETIME_MS);
    res.cookie(COOKIE, `${expires}.${sign(expires)}`, { ...cookieOptions, maxAge: LIFETIME_MS });
    res.json({ ok: true });
  });

  router.post('/logout', (req, res) => {
    res.clearCookie(COOKIE, cookieOptions);
    res.json({ ok: true });
  });

  return { router, requireAdmin };
}
