import type { Level, LevelChoice, Question, QuizQuestion, QuizResult, QuizSession, Stats } from '@/types';

export const XP: Record<Level, number> = { 1: 5, 2: 10, 3: 15 };
export const LEVEL_NAME: Record<LevelChoice, string> = { 0: 'Aralash', 1: 'Oson', 2: 'O‘rta', 3: 'Qiyin' };
/** bir savolga ajratilgan vaqt, soniya */
const SECONDS: Record<LevelChoice, number> = { 0: 90, 1: 60, 2: 90, 3: 120 };

export const quizSeconds = (count: number, level: LevelChoice) => count * SECONDS[level];

export function shuffle<T>(list: readonly T[], random: () => number = Math.random): T[] {
  const a = [...list];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [a[i], a[j]] = [a[j]!, a[i]!];
  }
  return a;
}

/** Savol tanlash (Supabase dagi pick_questions bilan bir xil qoida): avval yechilmaganlari, aralash rejimda osondan qiyinga. */
export function pickQuestions(bank: Question[], count: number, level: LevelChoice, solved: ReadonlySet<string>, random?: () => number): Question[] {
  const order = (pool: Question[]) => {
    const mixed = shuffle(pool, random);
    return [...mixed.filter(q => !solved.has(q.id)), ...mixed.filter(q => solved.has(q.id))];
  };
  if (level) return order(bank.filter(q => q.level === level)).slice(0, count);
  const base = Math.floor(count / 3), extra = count % 3;
  const share: Record<Level, number> = { 1: base + (extra > 1 ? 1 : 0), 2: base + (extra > 0 ? 1 : 0), 3: base };
  const byLevel = ([1, 2, 3] as const).map(l => ({ l, list: order(bank.filter(q => q.level === l)) }));
  const chosen = byLevel.flatMap(({ l, list }) => list.slice(0, share[l]));
  // biror darajada savol yetmasa, o‘rni boshqalaridan to‘ladi
  const rest = byLevel.flatMap(({ l, list }) => list.slice(share[l]));
  return [...chosen, ...rest.slice(0, count - chosen.length)].sort((a, b) => a.level - b.level);
}

/** Variantlarni aralashtiradi: bir savol qayta chiqsa, javob harfi boshqa bo‘ladi. Javob hali noma’lum. */
export const prepare = (q: Omit<Question, 'correct' | 'explanation'>, done = false, random?: () => number): QuizQuestion => {
  const order = shuffle([0, 1, 2, 3], random);
  return { ...q, options: order.map(i => q.options[i]!), order, correct: -1, explanation: '', picked: null, done };
};
/** Bazadagi variant raqami -> ekrandagi o‘rni; null – javob berilmagan */
export const shown = (q: QuizQuestion, original: number | null) => (original === null ? null : q.order.indexOf(original));

/** Savol uchun beriladigan XP: faqat taymerli testda va bir marta */
export const xpOf = (s: Pick<QuizSession, 'endsAt'>, q: QuizQuestion) => (s.endsAt === null || q.done ? 0 : XP[q.level]);

/** Tekshirilgan testning natijasi */
export function gradeSession(s: QuizSession, v: { at: number; seconds: number; xp: number }): QuizResult {
  const right = s.questions.filter(q => q.picked !== null && q.picked === q.correct);
  return { id: s.id, topicId: s.config.topicId, total: s.questions.length, correct: right.length, xp: v.xp, seconds: v.seconds, at: v.at, solved: right.map(q => q.id), timed: s.endsAt !== null };
}

const dayKey = (t: number) => {
  const d = new Date(t);
  return `${d.getFullYear()}-${d.getMonth()}-${d.getDate()}`;
};

/** Ketma-ket kunlar soni. Bugun hali test yechilmagan bo‘lsa, kechagi seriya saqlanib turadi. */
export function streak(times: number[], now = Date.now()): number {
  const days = new Set(times.map(dayKey));
  const d = new Date(now);
  d.setHours(12, 0, 0, 0);
  if (!days.has(dayKey(+d))) d.setDate(d.getDate() - 1);
  let n = 0;
  while (days.has(dayKey(+d))) {
    n++;
    d.setDate(d.getDate() - 1);
  }
  return n;
}

export function summary(results: QuizResult[], now = Date.now()): Stats {
  const total = results.reduce((s, r) => s + r.total, 0);
  const correct = results.reduce((s, r) => s + r.correct, 0);
  return { xp: results.reduce((s, r) => s + r.xp, 0), tests: results.length, accuracy: total ? Math.round((correct / total) * 100) : 0, streak: streak(results.map(r => r.at), now) };
}

/** mavzu -> to‘g‘ri yechilgan savollar */
export function solvedByTopic(results: QuizResult[]): Map<string, Set<string>> {
  const m = new Map<string, Set<string>>();
  for (const r of results) {
    const s = m.get(r.topicId) ?? new Set<string>();
    r.solved.forEach(id => s.add(id));
    m.set(r.topicId, s);
  }
  return m;
}

export const clock = (s: number) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
export const duration = (s: number) => (s < 60 ? `${s} soniya` : `${Math.floor(s / 60)} daqiqa${s % 60 ? ` ${s % 60} soniya` : ''}`);
export const fmt = (x: number) => String(Math.round(x)).replace(/\B(?=(\d{3})+$)/g, '\u00A0');
