import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { after, before, test } from 'node:test';
import { createApp } from '../src/app.js';

const PASSWORD = 'test-password-123';
const PNG = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==', 'base64');
let base, server, dir, cookie;

before(async () => {
  dir = fs.mkdtempSync(path.join(os.tmpdir(), 'remont-'));
  const app = createApp({ dataDir: dir, adminPassword: PASSWORD, sessionSecret: 'x'.repeat(32) });
  await new Promise((resolve) => { server = app.listen(0, resolve); });
  base = `http://localhost:${server.address().port}/api`;
});
after(() => { server.close(); fs.rmSync(dir, { recursive: true, force: true }); });

function leadForm(overrides = {}, photo) {
  const form = new FormData();
  Object.entries({ workType: 'bathroom', area: '6,5', phone: '+48 000 000 000', ...overrides })
    .forEach(([key, value]) => form.append(key, value));
  if (photo) form.append('photos', new Blob([photo]), 'photo.png');
  return form;
}
const post = (url, body, headers = {}) => fetch(base + url, { method: 'POST', body, headers });
const asAdmin = (url, options = {}) => fetch(base + url, { ...options, headers: { ...options.headers, cookie } });

test('без входа заявки не видны', async () => {
  assert.equal((await fetch(`${base}/leads`)).status, 401);
  const forged = `admin_session=${Date.now() + 99999}.${'0'.repeat(64)}`;
  assert.equal((await fetch(`${base}/leads`, { headers: { cookie: forged } })).status, 401);
});

test('пустая форма возвращает ошибки по полям', async () => {
  const res = await post('/leads', leadForm({ workType: '', area: '', phone: 'abc' }));
  assert.equal(res.status, 400);
  assert.deepEqual((await res.json()).errors, { workType: 'required', area: 'invalid', phone: 'invalid' });
});

test('файл, который только притворяется картинкой, отклоняется', async () => {
  const res = await post('/leads', leadForm({}, Buffer.from('<script>alert(1)</script>')));
  assert.deepEqual((await res.json()).errors, { photos: 'wrong_type' });
});

test('слишком большой файл отклоняется', async () => {
  const res = await post('/leads', leadForm({}, Buffer.alloc(6 * 1024 * 1024)));
  assert.deepEqual((await res.json()).errors, { photos: 'file_too_big' });
});

test('вход: неверный пароль 401, верный даёт cookie', async () => {
  const login = (password) => post('/auth/login', JSON.stringify({ password }), { 'content-type': 'application/json' });
  assert.equal((await login('wrong')).status, 401);
  const res = await login(PASSWORD);
  assert.equal(res.status, 200);
  assert.match(res.headers.get('set-cookie'), /HttpOnly.*SameSite=Strict/);
  cookie = res.headers.get('set-cookie').split(';')[0];
});

test('заявка: создать, увидеть, сменить статус, удалить вместе с фото', async () => {
  assert.equal((await post('/leads', leadForm({ website: 'bot' }))).status, 201);
  assert.equal((await post('/leads', leadForm({}, PNG))).status, 201);
  const leads = await (await asAdmin('/leads')).json();
  assert.equal(leads.length, 1, 'заявка бота не сохранилась');
  const [lead] = leads;
  assert.equal(lead.area, 6.5);

  const photo = lead.photos[0].replace('/api', '');
  assert.equal((await fetch(base + photo)).status, 401);
  assert.equal((await asAdmin(photo)).status, 200);

  const json = { 'content-type': 'application/json' };
  const patch = (status) => asAdmin(`/leads/${lead.id}`, { method: 'PATCH', headers: json, body: JSON.stringify({ status }) });
  assert.equal((await patch('hacked')).status, 400);
  assert.equal((await patch('contacted')).status, 200);

  assert.equal((await asAdmin(`/leads/${lead.id}`, { method: 'DELETE' })).status, 200);
  assert.equal(fs.readdirSync(path.join(dir, 'private')).length, 0);
});

test('работы: читают все, добавляет только владелец', async () => {
  const form = () => {
    const f = new FormData();
    Object.entries({ title: 'Łazienka', area: '5', days: '10' }).forEach(([k, v]) => f.append(k, v));
    f.append('before', new Blob([PNG]), 'a.png');
    f.append('after', new Blob([PNG]), 'b.png');
    return f;
  };
  assert.equal((await post('/projects', form())).status, 401);
  assert.equal((await post('/projects', form(), { cookie })).status, 201);
  const list = await (await fetch(`${base}/projects`)).json();
  assert.equal(list[0].title, 'Łazienka');
  assert.equal((await fetch(base.replace('/api', '') + list[0].beforeUrl)).status, 200);
  assert.equal((await asAdmin(`/projects/${list[0].id}`, { method: 'DELETE' })).status, 200);
});
