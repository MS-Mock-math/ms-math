// Zaxira nusxadan tiklash. Admin panelda olingan faylni bazaga qaytaradi.
// Ishga tushirish: SUPABASE_URL=... SUPABASE_SERVICE_KEY=... node supabase/tiklash.mjs ms-math-nusxa-2026-12-27.json.gz
// Yangi bazada avval supabase/migrations fayllari tartib bilan o‘rnatilgan bo‘lsin.
// Parollar nusxada yo‘q: o‘quvchilar «Parolni unutdingizmi?» orqali yangi parol qo‘yadi. Mavjud hisoblarning paroli o‘zgarmaydi.
import { readFileSync } from 'node:fs';
import { randomBytes } from 'node:crypto';
import { gunzipSync } from 'node:zlib';
import { createClient } from '@supabase/supabase-js';

const { SUPABASE_URL: url, SUPABASE_SERVICE_KEY: key } = process.env, path = process.argv[2];
if (!url || !key || !path) { console.error('SUPABASE_URL, SUPABASE_SERVICE_KEY va fayl nomi kerak.'); process.exit(1); }
const raw = readFileSync(path), file = JSON.parse((raw[0] === 0x1f && raw[1] === 0x8b ? gunzipSync(raw) : raw).toString('utf8'));
if (file.app !== 'ms-math' || file.version !== 1) { console.error('Bu MS Math zaxira nusxasi emas.'); process.exit(1); }
const db = createClient(url, key, { auth: { persistSession: false } });
const stop = (what, e) => { console.error(`${what}: ${e.message}`); process.exit(1); };

let made = 0;
for (const u of file.tables.users) {
  const have = await db.auth.admin.getUserById(u.id);
  if (have.data?.user) continue;
  const { error } = await db.auth.admin.createUser({ id: u.id, email: u.email, email_confirm: true, password: randomBytes(24).toString('base64url') });
  if (error) stop(`Hisob ${u.id}`, error);
  made++;
}
console.log(`users: ${file.tables.users.length} ta, shundan ${made} tasi qayta ochildi`);
for (const [name, rows] of Object.entries(file.tables)) {
  if (name === 'users') continue;
  let n = 0;
  for (let i = 0; i < rows.length; i += 500) {
    const { data, error } = await db.rpc('backup_restore', { p_table: name, p_rows: rows.slice(i, i + 500) });
    if (error) stop(name, error);
    n += data;
  }
  console.log(`${name}: ${n} / ${rows.length}`);
}
