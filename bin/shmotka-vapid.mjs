#!/usr/bin/env node
// A new VAPID key pair for Web Push (shmotka/pwa/push).
//   npx shmotka-vapid                      print the keys
//   npx shmotka-vapid .dev.vars            append them to a local env file that has none yet
import { appendFileSync, existsSync, readFileSync } from 'node:fs';
import { generateVapidKeys } from '../pwa/dist/push/keys.js';

const dest = process.argv[2];
const { publicKey, privateKey } = await generateVapidKeys();
const lines = `VAPID_PUBLIC_KEY=${publicKey}\nVAPID_PRIVATE_KEY=${privateKey}\n`;

if (!dest) {
  process.stdout.write(lines);
  console.error('Приватный ключ — секрет сервера: не коммитьте и не пересылайте. Для каждого окружения — своя пара.');
} else {
  const current = existsSync(dest) ? readFileSync(dest, 'utf8') : '';
  if (/^VAPID_(PUBLIC|PRIVATE)_KEY=./m.test(current)) {
    console.error(`${dest}: ключи уже есть — не меняю (смена ключей отключает все подписки).`);
    process.exit(1);
  }
  appendFileSync(dest, (current && !current.endsWith('\n') ? '\n' : '') + lines, { mode: 0o600 });
  console.log(`${dest}: добавлены VAPID_PUBLIC_KEY и VAPID_PRIVATE_KEY`);
}
