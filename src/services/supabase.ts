import { createClient, type PostgrestError } from '@supabase/supabase-js';
import type { Level, LevelChoice, Profile, Question, QuestionInput, QuizResult, Role, Student, StudentSort, Subject, Topic, TopicInput } from '@/types';
import { siteUrl } from '@/lib/links';
import { gradeSession, prepare, shown } from '@/lib/quiz';
import { createCare } from './care';
import { createMock } from './mock';
import { createStudy } from './study';
import { AppError, PAGE, type Backend } from './core';

const NAME: Record<Level, string> = { 1: 'Oson', 2: 'O‘rta', 3: 'Qiyin' };
const LEVEL: Record<string, Level> = { Oson: 1, 'O‘rta': 2, Qiyin: 3 };

type TopicRow = { id: string; slug: string; chapter_number: number; title: string; subject: Subject; description: string | null; section: string | null; formula_latex: string | null; is_published: boolean; question_count: number; easy: number; medium: number; hard: number };
type QuestionRow = { id: string; topic_id: string; difficulty: string; question_latex: string; options: string[]; correct_index: number; explanation_latex: string | null; figure: Question['fig']; source: string | null };
type ProfileRow = { id: string; full_name: string; age: number | null; role: Role; total_xp: number; tests_completed: number; avg_accuracy: number; streak_days: number; last_active_at: string | null };

const toTopic = (r: TopicRow): Topic => ({ id: r.id, slug: r.slug, no: r.chapter_number, title: r.title, subject: r.subject, section: r.section, description: r.description ?? '', formula: r.formula_latex ?? '', published: r.is_published, count: r.question_count, levels: [r.easy, r.medium, r.hard] });
const fromTopic = (t: TopicInput) => ({ slug: t.slug, chapter_number: t.no, title: t.title, subject: t.subject, section: t.section || null, description: t.description || null, formula_latex: t.formula || null, is_published: t.published });
const toQuestion = (r: QuestionRow): Question => ({ id: r.id, topicId: r.topic_id, level: LEVEL[r.difficulty] ?? 1, q: r.question_latex, options: r.options, correct: r.correct_index, explanation: r.explanation_latex ?? '', fig: r.figure, source: r.source });
const fromQuestion = (q: QuestionInput) => ({ topic_id: q.topicId, difficulty: NAME[q.level], question_latex: q.q, options: q.options, correct_index: q.correct, explanation_latex: q.explanation || null, figure: q.fig ?? null, source: q.source || null });

/** Supabase xatolarini tushunarli o‘zbekchaga o‘giradi */
function fail(e: { message: string; code?: string; status?: number } | PostgrestError): never {
  const m = e.message, c = e.code ?? '';
  if (c === 'invalid_credentials' || /invalid login/i.test(m)) throw new AppError('Email yoki parol noto‘g‘ri.');
  if (/validate email|email_address_invalid/i.test(m + c)) throw new AppError('Email manzil noto‘g‘ri yozilgan.');
  if (c === 'user_already_exists' || /already registered/i.test(m)) throw new AppError('Bu email ro‘yxatdan o‘tgan. «Kirish» orqali kiring.');
  if (c === 'email_address_not_authorized') throw new AppError('Sayt pochtasi hali sozlanmagan, xat yuborib bo‘lmadi. O‘qituvchingizga ayting.');
  if (c === 'email_not_confirmed') throw new AppError('Emailingizga yuborilgan havolani bosib, manzilni tasdiqlang.');
  if (c === 'weak_password' || /password should/i.test(m)) throw new AppError('Parol juda oddiy. Kamida 8 ta belgi yozing.');
  if (c === 'same_password') throw new AppError('Yangi parol eskisidan farq qilsin.');
  if (/rate_limit/.test(c) || /rate limit|after \d+ seconds/i.test(m)) throw new AppError('Juda ko‘p urinish. Bir daqiqadan keyin qayta urining.');
  if (c.startsWith('MS')) throw new AppError(m);   // baza funksiyasining o‘z xabari
  if (c === '23505') throw new AppError('Bu manzil (slug) band. Boshqasini yozing.');
  if (c === '23514') throw new AppError('Maydonlardan biri noto‘g‘ri to‘ldirilgan.');
  if (c === '42501') throw new AppError('Bu amal uchun admin huquqi kerak.');
  if (c === 'PGRST301' || /jwt expired/i.test(m)) throw new AppError('Kirish muddati tugadi. Qayta kiring.');
  if (/fetch|network|load failed/i.test(m)) throw new AppError('Internet bilan aloqa yo‘q. Ulanishni tekshirib, qayta urining.');
  console.error(e);
  throw new AppError('Xatolik yuz berdi. Birozdan keyin qayta urining.');
}
const like = (s: string) => `%${s.replace(/[\\%_]/g, x => `\\${x}`)}%`;

export function createSupabase(): Backend {
  const db = createClient(import.meta.env.VITE_SUPABASE_URL as string, import.meta.env.VITE_SUPABASE_ANON_KEY as string);
  let uid: string | null = null;
  let email = '';

  const profile = async (): Promise<Profile | null> => {
    if (!uid) return null;
    const { data, error } = await db.from('profiles').select('*').eq('id', uid).maybeSingle<ProfileRow>();
    if (error) fail(error);
    if (!data) return null;
    // seriya uzilgan bo‘lsa, reyting ko‘rinishi 0 qaytaradi; bu yerda ham shu qoida
    const day = (t: number) => new Date(t).toLocaleDateString('en-CA', { timeZone: 'Asia/Tashkent' });
    const alive = data.last_active_at && day(+new Date(data.last_active_at)) >= day(Date.now() - 864e5);
    return { id: data.id, name: data.full_name, email, age: data.age, role: data.role, stats: { xp: data.total_xp, tests: data.tests_completed, accuracy: Math.round(data.avg_accuracy), streak: alive ? data.streak_days : 0 } };
  };

  return {
    live: true,
    mock: createMock(db, fail, () => uid),
    study: createStudy(db, fail, () => uid),
    care: createCare(db, fail, toQuestion, async password => {
      const { error } = await db.auth.signInWithPassword({ email, password });
      if (error?.code === 'invalid_credentials') throw new AppError('Parol noto‘g‘ri.');
      if (error) fail(error);
    }),
    profile,
    watch(cb) {
      const { data } = db.auth.onAuthStateChange((event, session) => {
        if (event === 'TOKEN_REFRESHED' || event === 'USER_UPDATED') return;
        const before = uid;
        uid = session?.user.id ?? null;
        email = session?.user.email ?? '';
        if (event === 'SIGNED_IN' && before === uid) return; // oynaga qaytganda takrorlanadi
        const kind = event === 'INITIAL_SESSION' ? 'init' : event === 'PASSWORD_RECOVERY' ? 'recovery' : uid ? 'in' : 'out';
        // Supabase bu funksiya ichida o‘z so‘rovlarini kutishni taqiqlaydi
        setTimeout(() => profile().then(p => cb(p, kind), () => cb(null, kind)), 0);
      });
      return () => data.subscription.unsubscribe();
    },
    async signUp({ email, password, name, age }) {
      const { data, error } = await db.auth.signUp({ email, password, options: { data: { full_name: name, age: String(age) }, emailRedirectTo: siteUrl() + '/' } });
      if (error) fail(error);
      // email tasdiqlash yoqilganda band manzil uchun xato emas, bo‘sh ro‘yxat keladi
      if (data.user && !data.session && data.user.identities?.length === 0) throw new AppError('Bu email ro‘yxatdan o‘tgan. «Kirish» orqali kiring.');
      return data.session ? 'in' : 'confirm';
    },
    async signIn(email, password) {
      const { error } = await db.auth.signInWithPassword({ email, password });
      if (error) fail(error);
    },
    async signOut() {
      await db.auth.signOut({ scope: 'local' });
    },
    async resetPassword(email) {
      const { error } = await db.auth.resetPasswordForEmail(email, { redirectTo: siteUrl() + '/' });
      if (error) fail(error);
    },
    async setPassword(password) {
      const { error } = await db.auth.updateUser({ password });
      if (error) fail(error);
    },
    async updateProfile({ name, age }) {
      const { error } = await db.from('profiles').update({ full_name: name, age }).eq('id', uid ?? '');
      if (error) fail(error);
    },

    async topics() {
      const { data, error } = await db.from('topics_with_counts').select('*').order('subject').order('chapter_number').order('title').returns<TopicRow[]>();
      if (error) fail(error);
      return data.map(toTopic);
    },
    quiz: {
      async start(t, c, solved) {
        const { data, error } = await db.rpc('quiz_start', { p_topic: t.id, p_count: c.count, p_difficulty: c.level ? NAME[c.level] : null, p_timed: c.timed, p_solved: uid ? [] : [...solved], p_task: c.taskId ?? null });
        if (error) fail(error);
        const r = data as { id: string; now: string; ends: string | null; questions: (QuestionRow & { done: boolean })[] }, now = Date.now();
        // tugash vaqti qurilma soatiga moslanadi: soat noto‘g‘ri bo‘lsa ham taymer to‘g‘ri yuradi
        return { id: r.id, config: c, title: t.title, questions: r.questions.map(q => prepare(toQuestion(q), q.done)), index: 0, startedAt: now, endsAt: r.ends ? now + (+new Date(r.ends) - +new Date(r.now)) : null };
      },
      async answer(s, i, picked) {
        const q = s.questions[i]!, { data, error } = await db.rpc('quiz_answer', { p_id: s.id, p_index: i + 1, p_pick: q.order[picked]! });
        if (error) fail(error);
        const r = data as { picked: number; correct: number };
        return { ...q, picked: shown(q, r.picked), correct: shown(q, r.correct)! };
      },
      async finish(s) {
        const { data, error } = await db.rpc('quiz_finish', { p_id: s.id });
        if (error) fail(error);
        const r = data as { at: string; xp: number; seconds: number; keys: { id: string; picked: number | null; correct: number; explanation: string }[] };
        const session = { ...s, questions: s.questions.map(q => { const k = r.keys.find(x => x.id === q.id); return k ? { ...q, picked: shown(q, k.picked), correct: shown(q, k.correct)!, explanation: k.explanation } : q; }) };
        return { session, result: gradeSession(session, { at: +new Date(r.at), seconds: r.seconds, xp: r.xp }) };
      },
    },
    async results() {
      if (!uid) return [];
      type Row = { client_id: string; topic_id: string | null; total_questions: number; score: number; earned_xp: number; time_spent_sec: number; correct_ids: string[]; created_at: string; timed: boolean };
      const { data, error } = await db.from('quiz_attempts').select('client_id, topic_id, total_questions, score, earned_xp, time_spent_sec, correct_ids, created_at, timed').eq('user_id', uid).order('created_at', { ascending: false }).limit(1000).returns<Row[]>();
      if (error) fail(error);
      return data.map((r): QuizResult => ({ id: r.client_id, topicId: r.topic_id ?? '', total: r.total_questions, correct: r.score, xp: r.earned_xp, seconds: r.time_spent_sec, at: +new Date(r.created_at), solved: r.correct_ids, timed: r.timed }));
    },
    async claim(ids) {
      const real = ids.filter(x => /^[0-9a-f-]{36}$/.test(x)); // eski ko‘rinishdagi yozuvlar serverda yo‘q
      if (!real.length) return 0;
      const { data, error } = await db.rpc('quiz_claim', { p_ids: real });
      if (error) fail(error);
      return data as number;
    },
    async leaderboard() {
      const cols = 'id, full_name, total_xp, avg_accuracy, tests_completed, rank';
      type Row = { id: string; full_name: string; total_xp: number; avg_accuracy: number; tests_completed: number; rank: number };
      const [top, own] = await Promise.all([
        db.from('leaderboard').select(cols).gt('total_xp', 0).order('rank').limit(50).returns<Row[]>(),
        uid ? db.from('leaderboard').select(cols).eq('id', uid).returns<Row[]>() : null,
      ]);
      if (top.error) fail(top.error);
      const rows = [...top.data];
      for (const r of own?.data ?? []) if (!rows.some(x => x.id === r.id)) rows.push(r); // 50 talikdan pastda bo‘lsa ham o‘zini ko‘rsin
      return rows.map(r => ({ id: r.id, name: r.full_name, xp: r.total_xp, accuracy: Math.round(r.avg_accuracy), tests: r.tests_completed, rank: r.rank, me: r.id === uid }));
    },

    admin: {
      async saveTopic(t, id) {
        const { error } = id ? await db.from('topics').update(fromTopic(t)).eq('id', id) : await db.from('topics').insert(fromTopic(t));
        if (error) fail(error);
      },
      async deleteTopic(id) {
        const { error } = await db.from('topics').delete().eq('id', id);
        if (error) fail(error);
      },
      async questions({ topicId, level, search, page }) {
        let q = db.from('questions').select('*', { count: 'exact' });
        if (topicId) q = q.eq('topic_id', topicId);
        if (level) q = q.eq('difficulty', NAME[level as Exclude<LevelChoice, 0>]);
        if (search?.trim()) q = q.ilike('question_latex', like(search.trim()));
        const { data, error, count } = await q.order('created_at', { ascending: false }).order('id').range(page * PAGE, (page + 1) * PAGE - 1).returns<QuestionRow[]>();
        if (error) fail(error);
        return { rows: data.map(toQuestion), total: count ?? data.length };
      },
      async saveQuestion(q, id) {
        const { error } = id ? await db.from('questions').update(fromQuestion(q)).eq('id', id) : await db.from('questions').insert(fromQuestion(q));
        if (error) fail(error);
      },
      async deleteQuestion(id) {
        const { error } = await db.from('questions').delete().eq('id', id);
        if (error) fail(error);
      },
      async importQuestions(qs, onProgress) {
        let done = 0;
        for (let i = 0; i < qs.length; i += 200) {
          const part = qs.slice(i, i + 200);
          const { error } = await db.from('questions').insert(part.map(fromQuestion));
          if (error) {
            if (!done) fail(error);
            throw new AppError(`${done} ta savol qo‘shildi, keyin aloqa uzildi. Qolganini qayta yuklang.`);
          }
          onProgress((done += part.length));
        }
        return done;
      },
      async students({ search, sort, desc, page }) {
        const col: Record<StudentSort, string> = { name: 'full_name', age: 'age', xp: 'total_xp', tests: 'tests_completed', accuracy: 'avg_accuracy', lastActive: 'last_active_at' };
        let q = db.from('profiles').select('id, full_name, age, role, total_xp, tests_completed, avg_accuracy, last_active_at', { count: 'exact' });
        if (search?.trim()) q = q.ilike('full_name', like(search.trim()));
        const { data, error, count } = await q.order(col[sort], { ascending: !desc, nullsFirst: false }).order('id').range(page * PAGE, (page + 1) * PAGE - 1).returns<ProfileRow[]>();
        if (error) fail(error);
        return { total: count ?? data.length, rows: data.map((r): Student => ({ id: r.id, name: r.full_name, age: r.age, role: r.role, xp: r.total_xp, tests: r.tests_completed, accuracy: Math.round(r.avg_accuracy), lastActive: r.last_active_at })) };
      },
    },
  };
}
