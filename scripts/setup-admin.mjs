import { randomBytes, scryptSync } from 'node:crypto';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { createInterface } from 'node:readline/promises';
import path from 'node:path';

const target = path.resolve('.env.local');
let previous = '';
try { previous = await readFile(target,'utf8'); } catch (error) { if (error.code !== 'ENOENT') throw error; }
const generate = process.argv.includes('--generate');
if (generate && /ADMIN_PASSWORD_HASH=/.test(previous)) {
  console.log('Доступ администратора уже настроен. Для смены пароля запустите pnpm admin:setup без --generate.');
  process.exit(0);
}
let password;
if (generate) password = randomBytes(18).toString('base64url');
else {
  const rl = createInterface({input:process.stdin, output:process.stdout});
  password = await rl.question('Новый пароль администратора (не менее 12 символов; ввод виден только в этом терминале): ');
  const repeat = await rl.question('Повторите пароль: '); rl.close();
  if (password.length < 12 || password.length > 256 || password !== repeat) { console.error('Пароли должны совпадать и содержать от 12 до 256 символов.'); process.exit(1); }
}
const salt = randomBytes(16).toString('hex');
const hash = `${salt}:${scryptSync(password,salt,64).toString('hex')}`;
await mkdir('.data',{recursive:true});
if (previous) await writeFile(path.join('.data',`env-backup-${Date.now()}.txt`),previous,{mode:0o600});
const lines = previous.split(/\r?\n/).filter(line => !/^ADMIN_(PASSWORD_HASH|SESSION_SECRET)=/.test(line));
lines.push(`ADMIN_PASSWORD_HASH=${hash}`,`ADMIN_SESSION_SECRET=${randomBytes(48).toString('hex')}`);
await writeFile(target,lines.filter(Boolean).join('\n')+'\n',{mode:0o600});
if (generate) {
  await writeFile('.data/admin-access.txt',`RUSDRIVE: локальный пароль администратора\n\n${password}\n\nВход: /admin\nХраните этот файл только на своём компьютере. Сменить пароль: pnpm admin:setup\n`,{mode:0o600});
  console.log('Доступ настроен. Пароль сохранён в .data/admin-access.txt (не публикуйте файл).');
} else console.log('Пароль сохранён в виде scrypt-хеша. Перезапустите сервер.');
