import type { Profile, Question, QuestionInput, Topic } from '@/types';
import { BOOK, loadBank } from '@/data/book';
import { gradeSession, pickQuestions, prepare, quizSeconds, shown, summary, xpOf } from '@/lib/quiz';
import { fold } from '@/lib/text';
import { AppError, PAGE, type Backend } from './core';
import { guest, read, write } from './guest';

/**
 * Supabase ulanmagan rejim: savollar sayt ichidagi bazadan, profil va o‘zgarishlar shu brauzerda.
 * Admin panel ham ochiladi, lekin undagi o‘zgarishlarni boshqa qurilma ko‘rmaydi.
 */
interface Edits { topics: Topic[] | null; changed: Record<string, Question | null>; added: Question[] }
const K = { profile: 'msmath.profile.v2', edits: 'msmath.edits' };

export function createLocal(): Backend {
  let me = read<Profile | null>(K.profile, null);
  const edits = read<Edits>(K.edits, { topics: null, changed: {}, added: [] });
  const save = () => write(K.edits, edits);
  const listeners = new Set<Parameters<Backend['watch']>[0]>();
  const mine = (): Profile | null => me && { ...me, stats: summary(guest.all()) };
  const tell = (e: 'in' | 'out') => listeners.forEach(f => f(mine(), e));
  const keep = (p: Profile | null) => { me = p; write(K.profile, p); };

  const patch = (qs: Question[]) => qs.flatMap(q => (q.id in edits.changed ? (edits.changed[q.id] ? [edits.changed[q.id]!] : []) : [q]));
  /** mavzusi almashtirilgan savollar ham o‘z joyida chiqsin */
  const bank = async (t: Topic) => {
    const own = patch(await loadBank(t)).filter(q => q.topicId === t.id);
    const moved = Object.values(edits.changed).filter((q): q is Question => !!q && q.topicId === t.id && !own.some(x => x.id === q.id));
    return [...own, ...moved, ...edits.added.filter(q => q.topicId === t.id)];
  };
  const base = () => edits.topics ?? BOOK;
  /** savol soni o‘zgargan mavzularnigina qayta sanaymiz */
  const recount = async (ids: string[]) => {
    const list = [...base()];
    for (const id of new Set(ids)) {
      const i = list.findIndex(t => t.id === id);
      if (i < 0) continue;
      const b = await bank(list[i]!);
      list[i] = { ...list[i]!, count: b.length, levels: [1, 2, 3].map(l => b.filter(q => q.level === l).length) as Topic['levels'] };
    }
    edits.topics = list;
    save();
  };
  const find = async (id: string) => {
    const a = edits.added.find(q => q.id === id) ?? edits.changed[id];
    if (a) return a;
    for (const t of base()) {
      const q = (await loadBank(t)).find(x => x.id === id);
      if (q) return q;
    }
    return null;
  };

  return {
    live: false,
    mock: null,
    study: null,
    care: null,
    watch(cb) {
      listeners.add(cb);
      queueMicrotask(() => cb(mine(), 'init'));
      return () => listeners.delete(cb);
    },
    async signUp({ name, age }) {
      keep({ id: 'me', name, email: '', age, role: 'student', stats: null });
      tell('in');
      return 'in';
    },
    signIn: () => Promise.reject(new AppError('Kirish uchun Supabase ulanishi kerak.')),
    async signOut() { keep(null); tell('out'); },
    resetPassword: () => Promise.reject(new AppError('Supabase ulanmagan.')),
    setPassword: () => Promise.reject(new AppError('Supabase ulanmagan.')),
    async updateProfile({ name, age }) { if (me) keep({ ...me, name, age }); },
    async profile() { return mine(); },
    async tryAdmin(on) { if (me) keep({ ...me, role: on ? 'admin' : 'student' }); },

    async topics() { return base().filter(t => t.published || me?.role === 'admin'); },
    // bu rejimda server yo‘q: javoblar sayt ichidagi bazadan tekshiriladi
    quiz: {
      async start(t, c, solved) {
        const list = pickQuestions(await bank(t), c.count, c.level, solved), now = Date.now(), paid = new Set(guest.all().filter(r => r.timed !== false).flatMap(r => r.solved));
        return { id: crypto.randomUUID(), config: c, title: t.title, questions: list.map(q => prepare(q, paid.has(q.id))), index: 0, startedAt: now, endsAt: c.timed ? now + quizSeconds(list.length, c.level) * 1000 : null };
      },
      async answer(s, i, picked) {
        const q = s.questions[i]!;
        return { ...q, picked, correct: shown(q, (await find(q.id))?.correct ?? 0)! };
      },
      async finish(s) {
        const own = await bank(base().find(t => t.id === s.config.topicId)!), now = Date.now(), end = s.endsAt ? Math.min(now, s.endsAt) : now;
        const session = { ...s, questions: s.questions.map(q => { const k = own.find(x => x.id === q.id); return k ? { ...q, correct: shown(q, k.correct)!, explanation: k.explanation } : q; }) };
        const xp = session.questions.reduce((n, q) => n + (q.picked === q.correct ? xpOf(s, q) : 0), 0);
        return { session, result: gradeSession(session, { at: now, seconds: Math.max(1, Math.round((end - s.startedAt) / 1000)), xp }) };
      },
    },
    async results() { return guest.all(); },
    async claim() { return 0; },
    async leaderboard() {
      const s = summary(guest.all());
      return s.xp ? [{ id: 'me', name: me?.name ?? 'Mehmon', xp: s.xp, accuracy: s.accuracy, tests: s.tests, rank: 1, me: true }] : [];
    },

    admin: {
      async saveTopic(t, id) {
        if (base().some(x => x.slug === t.slug && x.id !== id)) throw new AppError('Bu manzil (slug) band. Boshqasini yozing.');
        edits.topics = id ? base().map(x => (x.id === id ? { ...x, ...t } : x)) : [...base(), { ...t, id: crypto.randomUUID(), count: 0, levels: [0, 0, 0] }];
        save();
      },
      async deleteTopic(id) {
        edits.topics = base().filter(t => t.id !== id);
        edits.added = edits.added.filter(q => q.topicId !== id);
        save();
      },
      async questions({ topicId, level, search, page }) {
        const s = fold(search?.trim() ?? '');
        const all: Question[] = [];
        for (const t of base()) if (!topicId || t.id === topicId) all.push(...(await bank(t)));
        const hit = all.filter(q => (!level || q.level === level) && (!s || fold(q.q).includes(s)));
        return { rows: hit.slice(page * PAGE, (page + 1) * PAGE), total: hit.length };
      },
      async saveQuestion(q: QuestionInput, id) {
        const before = id ? await find(id) : null;
        const next = { ...q, id: id ?? crypto.randomUUID() };
        if (!id) edits.added.push(next);
        else if (edits.added.some(x => x.id === id)) edits.added = edits.added.map(x => (x.id === id ? next : x));
        else edits.changed[id] = next;
        await recount([q.topicId, ...(before ? [before.topicId] : [])]);
      },
      async deleteQuestion(id) {
        const q = await find(id);
        if (edits.added.some(x => x.id === id)) edits.added = edits.added.filter(x => x.id !== id);
        else edits.changed[id] = null;
        if (q) await recount([q.topicId]);
      },
      async importQuestions(qs, onProgress) {
        edits.added.push(...qs.map(q => ({ ...q, id: crypto.randomUUID() })));
        await recount(qs.map(q => q.topicId));
        onProgress(qs.length);
        return qs.length;
      },
      async students() {
        const s = summary(guest.all()), last = guest.all().at(-1);
        return { total: me ? 1 : 0, rows: me ? [{ id: me.id, name: me.name, age: me.age, role: me.role, xp: s.xp, tests: s.tests, accuracy: s.accuracy, lastActive: last ? new Date(last.at).toISOString() : null }] : [] };
      },
    },
  };
}
