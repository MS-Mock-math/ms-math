// Huquqlar va ball hisobi sinovi. Alohida SINOV loyihasida ishga tushiring:
// SUPABASE_URL=... SUPABASE_ANON_KEY=... SUPABASE_SERVICE_KEY=... node supabase/tests.mjs
import { createClient } from '@supabase/supabase-js';
const { SUPABASE_URL: U, SUPABASE_ANON_KEY: A, SUPABASE_SERVICE_KEY: S } = process.env;
const mk = k => createClient(U, k, { auth: { persistSession: false, storageKey: Math.random().toString() } });
let bad = 0, seq = 0;
const t = (name, ok, x) => { if (!ok) bad++; console.log(ok ? '✓' : '✗', name, ok ? '' : JSON.stringify(x)); };
const root = mk(S), anon = mk(A), run = Date.now();
const user = async (n, age = '15', extra = {}) => { const c = mk(A), r = await c.auth.signUp({ email: `t${run}${++seq}@sinov.uz`, password: 'parol-12345', options: { data: { full_name: n, age, ...extra } } }); if (r.error) throw r.error; return Object.assign(c, { uid: r.data.user.id }); };
const ali = await user('Ali Valiyev', '15', { role: 'admin' }), vali = await user('Vali Aliyev', 'abc'), ustoz = await user('Ustoz Karimov', '40');
await root.from('profiles').update({ role: 'admin' }).eq('id', ustoz.uid);

let r = await ali.from('profiles').select('*');
t('ro‘yxatdan o‘tganda profil yaratildi, faqat o‘ziniki ko‘rinadi', r.data?.length === 1 && r.data[0].full_name === 'Ali Valiyev' && r.data[0].age === 15, r);
t('metadatadagi role: admin e’tiborga olinmaydi', r.data?.[0].role === 'student', r);
r = await vali.from('profiles').select('age').single(); t('noto‘g‘ri yosh ro‘yxatdan o‘tishni buzmaydi', r.data && r.data.age === null, r);
r = await ali.from('profiles').update({ role: 'admin' }).eq('id', ali.uid); t('o‘zini admin qila olmaydi', !!r.error, r);
r = await ali.from('profiles').update({ total_xp: 99999 }).eq('id', ali.uid); t('ballini o‘zi yoza olmaydi', !!r.error, r);
r = await ali.from('profiles').update({ full_name: 'Ali V. Valiyev', age: 16 }).eq('id', ali.uid).select(); t('ism va yoshini o‘zgartira oladi', r.data?.[0]?.age === 16, r);
r = await ali.from('profiles').update({ full_name: 'X Y' }).eq('id', vali.uid).select(); t('boshqaning profilini o‘zgartira olmaydi', r.data?.length === 0, r);
r = await anon.from('profiles').select('*'); t('mehmon profiles jadvalini o‘qiy olmaydi', !!r.error, r);
r = await anon.from('leaderboard').select('*').limit(1); t('reyting ochiq, yosh va rol yo‘q', r.data?.length === 1 && !('age' in r.data[0]) && !('role' in r.data[0]), r);

const nt = { slug: `sinov-${run}`, chapter_number: 900, title: 'Sinov', is_published: false };
r = await ali.from('topics').insert(nt); t('o‘quvchi mavzu qo‘sha olmaydi', !!r.error, r);
r = await ustoz.from('topics').insert(nt).select().single(); t('admin mavzu qo‘shadi', !!r.data, r);
const T = r.data.id, Q = (d, i, x = {}) => ({ topic_id: T, difficulty: d, question_latex: `$${i}$`, options: ['a', 'b', 'c', 'd'], correct_index: 0, ...x });
r = await ali.from('questions').insert(Q('Oson', 0)); t('o‘quvchi savol qo‘sha olmaydi', !!r.error, r);
r = await ustoz.from('questions').insert(['Oson', 'O‘rta', 'Qiyin'].flatMap(d => Array.from({ length: 8 }, (_, i) => Q(d, d + i)))).select(); t('admin savol qo‘shadi', r.data?.length === 24, r);
const qs = r.data;
for (const [n, x] of [['uchta variant', { options: ['a', 'b', 'c'] }], ['takror variant', { options: ['a', 'a', 'c', 'd'] }], ['bo‘sh variant', { options: ['a', ' ', 'c', 'd'] }], ['correct_index 4', { correct_index: 4 }], ['noma’lum daraja', { difficulty: 'Zor' }]]) { r = await ustoz.from('questions').insert(Q('Oson', 'x', x)); t(`noto‘g‘ri savol qabul qilinmaydi: ${n}`, r.error?.code === '23514', r); }
r = await anon.from('topics_with_counts').select('*').eq('id', T); t('yashirin mavzu mehmonga ko‘rinmaydi', r.data?.length === 0, r);
await ustoz.from('topics').update({ is_published: true }).eq('id', T);
r = await anon.from('topics_with_counts').select('*').eq('id', T).single(); t('e’lon qilingach ko‘rinadi, savollar soni to‘g‘ri', r.data?.question_count === 24 && r.data.easy === 8 && r.data.hard === 8, r);

r = await anon.from('questions').select('id'); t('mehmon savollar jadvalini o‘qiy olmaydi', !!r.error, r);
r = await ali.from('questions').select('id, correct_index'); t('o‘quvchi ham: javoblar yopiq', r.data?.length === 0, r);
const key = new Map(qs.map(q => [q.id, q.correct_index]));
for (const n of [5, 10, 15, 20]) { r = await anon.rpc('quiz_start', { p_topic: T, p_count: n }); const q = r.data?.questions ?? [], c = d => q.filter(x => x.difficulty === d).length; t(`aralash ${n}: ${c('Oson')}/${c('O‘rta')}/${c('Qiyin')}, javobsiz`, q.length === n && new Set(q.map(x => x.id)).size === n && Math.max(c('Oson'), c('O‘rta'), c('Qiyin')) - Math.min(c('Oson'), c('O‘rta'), c('Qiyin')) <= 1 && !JSON.stringify(q).includes('correct'), r); }
const hard = qs.filter(q => q.difficulty === 'Qiyin').map(q => q.id);
r = await anon.rpc('quiz_start', { p_topic: T, p_count: 5, p_difficulty: 'Qiyin', p_solved: hard.slice(0, 3) }); t('avval yechilmagan savollar beriladi', r.data?.questions.length === 5 && r.data.questions.every(q => hard.slice(3).includes(q.id)), r);

const play = async (c, right, x = {}) => {
  const s = (await c.rpc('quiz_start', { p_topic: T, p_count: 5, p_difficulty: 'Qiyin', ...x })).data;
  for (let i = 0; i < s.questions.length; i++) { const k = key.get(s.questions[i].id); await c.rpc('quiz_answer', { p_id: s.id, p_index: i + 1, p_pick: i < right ? k : (k + 1) % 4 }); }
  return { id: s.id, ...(await c.rpc('quiz_finish', { p_id: s.id })).data };
};
r = await ali.from('quiz_attempts').insert({ topic_id: T, total_questions: 5, time_spent_sec: 60, correct_ids: hard.slice(0, 5), client_id: 'x' }); t('natijani brauzer yoza olmaydi', !!r.error, r);
const g = await play(ali, 2); t('ball serverda hisoblandi: 2 ta qiyin = 30 XP', g.xp === 30, g);
r = await ali.rpc('quiz_finish', { p_id: g.id }); r = await ali.from('quiz_attempts').select('*'); t('bir test ikki marta yozilmaydi', r.data?.length === 1 && r.data[0].score === 2, r);
const f = await play(ali, 5, { p_timed: false }); t('erkin rejimda XP yo‘q', f.xp === 0, f);
r = await ali.from('profiles').select('*').single(); t('profil yangilandi: 30 XP, 2 test, 70%, 1 kun', r.data?.total_xp === 30 && r.data.tests_completed === 2 && Number(r.data.avg_accuracy) === 70 && r.data.streak_days === 1, r);
for (let i = 0; i < 4; i++) await play(ali, 5); r = await ali.from('profiles').select('total_xp').single(); t('har savol XP ni bir marta beradi: 8 ta qiyin = 120', r.data?.total_xp === 120, r);
r = await vali.rpc('quiz_finish', { p_id: g.id }); t('boshqaning testi yopiq', !!r.error, r);
r = await vali.from('quiz_attempts').select('*'); t('boshqaning natijasi ko‘rinmaydi', r.data?.length === 0, r);
r = await ustoz.from('quiz_attempts').select('*').eq('user_id', ali.uid); t('admin hamma natijani ko‘radi', r.data?.length === 6, r);
r = await ustoz.from('profiles').select('*'); t('admin hamma o‘quvchini ko‘radi', r.data?.length >= 3, r);
r = await ali.from('quiz_attempts').delete().eq('user_id', ali.uid); t('o‘quvchi natijasini o‘chira olmaydi', !!r.error, r);
r = await anon.from('leaderboard').select('*').eq('id', ali.uid).single(); t('reytingda o‘rni bor', r.data?.total_xp === 120 && r.data.rank >= 1, r);
r = await anon.from('leaderboard').select('*').eq('id', ustoz.uid); t('admin reytingda chiqmaydi', r.data?.length === 0, r);
r = await ali.from('topics').delete().eq('id', T).select(); t('o‘quvchi mavzuni o‘chira olmaydi', r.data?.length === 0, r);
await ustoz.from('topics').delete().eq('id', T);
r = await root.from('questions').select('id').eq('topic_id', T); t('mavzu o‘chsa, savollari ham o‘chadi', r.data?.length === 0, r);
r = await ali.from('profiles').select('total_xp').single(); t('lekin o‘quvchining bali saqlanadi', r.data?.total_xp === 120, r);
for (const u of [ali, vali, ustoz]) await root.auth.admin.deleteUser(u.uid);
r = await root.from('profiles').select('id').in('id', [ali.uid, vali.uid, ustoz.uid]); t('hisob o‘chsa, profil ham o‘chadi', r.data?.length === 0, r);
console.log(bad ? `${bad} ta xato` : 'Hammasi joyida'); process.exit(bad ? 1 : 0);
