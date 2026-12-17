import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile, writeFile, unlink } from 'node:fs/promises';
import path from 'node:path';

const base = process.env.TEST_BASE_URL || 'http://127.0.0.1:3000';
const origin = new URL(base).origin;
let cookie = '';
const json = (body, extra = {}) => ({ method:'POST', headers:{ 'Content-Type':'application/json', origin, ...extra }, body:JSON.stringify(body) });

test('Открытый каталог содержит 11 моделей без персональных данных', async () => {
  const response = await fetch(`${base}/api/content`);
  assert.equal(response.status,200);
  const data = await response.json();
  assert.ok(Array.isArray(data.cars) && data.cars.length >= 11);
  assert.equal(data.leads,undefined);
  assert.equal(new Set(data.cars.map(car => car.slug)).size,data.cars.length);
});
test('Заявки и публикация недоступны без входа', async () => {
  assert.equal((await fetch(`${base}/api/admin/leads`)).status,401);
  assert.equal((await fetch(`${base}/api/content`,{ ...json({}), method:'PUT' })).status,401);
});
test('Вход отклоняет запросы с чужого сайта и неправильный пароль', async () => {
  assert.equal((await fetch(`${base}/api/admin/login`,json({password:'invalid'}, {origin:'https://example.org'}))).status,403);
  assert.equal((await fetch(`${base}/api/admin/login`,json({password:'invalid'}))).status,401);
});
test('Настоящий вход, валидация контента и выход', async () => {
  let credentials;
  try { credentials = await readFile('.data/admin-access.txt','utf8'); }
  catch { throw new Error('Для интеграционного теста выполните node scripts/setup-admin.mjs --generate'); }
  const password = credentials.split(/\r?\n/)[2];
  const login = await fetch(`${base}/api/admin/login`,json({password}));
  assert.equal(login.status,200); cookie = login.headers.get('set-cookie').split(';')[0];
  assert.ok(login.headers.get('set-cookie').includes('HttpOnly'));
  const session = await fetch(`${base}/api/admin/session`,{headers:{cookie}}).then(r=>r.json());
  assert.equal(session.authenticated,true);
  assert.equal((await fetch(`${base}/api/admin/leads`,{headers:{cookie}})).status,200);
  assert.equal((await fetch(`${base}/api/content`,{ ...json({}, {cookie}), method:'PUT' })).status,400);
  assert.equal((await fetch(`${base}/api/admin/upload`,json({}, {cookie}))).status,400);
  const logout = await fetch(`${base}/api/admin/logout`,json({}, {cookie}));
  assert.equal(logout.status,200); assert.ok(logout.headers.get('set-cookie').includes('Max-Age=0'));
});
test('Форма отклоняет отсутствие согласия и неизвестный формат фотографии', async () => {
  const form = new FormData();
  form.set('name','Тест'); form.set('phone','+7 999 000-00-00'); form.set('model','Changan UNI-V'); form.set('startedAt',String(Date.now()-10000));
  const post = () => fetch(`${base}/api/leads`,{method:'POST',headers:{origin},body:form});
  assert.equal((await post()).status,400);
  form.set('consent','on'); form.set('photo',new Blob(['not an image'],{type:'image/png'}),'invalid.png');
  assert.equal((await post()).status,400);
});
test('Локальное сохранение заявки, приватное фото, статус и публикация изображения', async () => {
  assert.ok(['127.0.0.1','localhost'].includes(new URL(base).hostname), 'Запись тестовых данных разрешена только локально');
  const environment = await readFile('.env.local','utf8');
  assert.ok(!process.env.DATABASE_URL && !/^DATABASE_URL\s*=\s*["']?postgres/m.test(environment), 'Этот тест использует только локальное JSON-хранилище');
  const credentials = await readFile('.data/admin-access.txt','utf8');
  const login = await fetch(`${base}/api/admin/login`,json({password:credentials.split(/\r?\n/)[2]}));
  assert.equal(login.status,200); cookie = login.headers.get('set-cookie').split(';')[0];
  const pixel = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+jf8kAAAAASUVORK5CYII=','base64');
  const form = new FormData();
  for (const [k,v] of Object.entries({name:'Автотест RUSDRIVE',phone:'+7 999 000-00-00',model:'Changan UNI-V',year:'2025',city:'Тестовый город',comment:'Автоматический локальный тест. Не реальная заявка.',consent:'on',startedAt:String(Date.now()-10000)})) form.set(k,v);
  form.set('photo',new Blob([pixel],{type:'image/png'}),'pixel.png');
  let id; let photo; let publicFile;
  try {
    const sent = await fetch(`${base}/api/leads`,{method:'POST',headers:{origin},body:form});
    assert.equal(sent.status,201); id = (await sent.json()).id;
    const listed = await fetch(`${base}/api/admin/leads`,{headers:{cookie}}).then(r=>r.json());
    const lead = listed.leads.find(item=>item.id===id);
    assert.equal(lead.payload.name,'Автотест RUSDRIVE'); assert.equal(lead.status,'new'); photo = lead.photo;
    assert.equal((await fetch(`${base}/api/admin/leads/${id}/photo`)).status,401);
    const image = await fetch(`${base}/api/admin/leads/${id}/photo`,{headers:{cookie}});
    assert.equal(image.headers.get('content-type'),'image/png'); assert.deepEqual(Buffer.from(await image.arrayBuffer()),pixel);
    const update = await fetch(`${base}/api/admin/leads`,{...json({id,status:'completed'},{cookie}),method:'PATCH'});
    assert.equal(update.status,200);
    const changed = await fetch(`${base}/api/admin/leads`,{headers:{cookie}}).then(r=>r.json()); assert.equal(changed.leads.find(item=>item.id===id).status,'completed');
    const upload = new FormData(); upload.set('file',new Blob([pixel],{type:'image/png'}),'pixel.png');
    const uploaded = await fetch(`${base}/api/admin/upload`,{method:'POST',headers:{origin,cookie},body:upload});
    assert.equal(uploaded.status,200); const {url} = await uploaded.json(); publicFile = url.split('/').pop();
    const published = await fetch(`${base}${url}`); assert.equal(published.status,200); assert.deepEqual(Buffer.from(await published.arrayBuffer()),pixel);
  } finally {
    // Remove only records/files created by this test, leaving all user content intact.
    const dir = path.resolve(process.env.RUSDRIVE_DATA_DIR || '.data');
    if (id) {
      const location = path.join(dir,'store.json'); const store = JSON.parse(await readFile(location,'utf8'));
      store.leads = store.leads.filter(lead=>lead.id!==id); await writeFile(location,JSON.stringify(store,null,2));
    }
    if (photo && /^[a-f0-9-]{36}\.png$/.test(photo)) await unlink(path.join(dir,'attachments',photo));
    if (publicFile && /^[a-f0-9-]{36}\.png$/.test(publicFile)) await unlink(path.join(dir,'media',publicFile));
  }
});
