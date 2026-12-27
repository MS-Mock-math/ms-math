import type { MockBlock, MockGrade } from './mock';
import type { TopicScore } from '@/services/study';

/** Rasmiy darajalar: T-ball bo‘yicha */
export const GRADES: [number, string][] = [[70, 'A+'], [65, 'A'], [60, 'B+'], [55, 'B'], [50, 'C+'], [46, 'C']];
export const grade = (t: number | null) => (t === null ? null : GRADES.find(([min]) => t >= min)?.[1] ?? null);
export const FAIL = 'Yetarli emas';
/** Daraja: T-ball chegaradan o‘tgan va to‘g‘ri javoblar tavakkal topish mumkin bo‘lganidan aniq ko‘p bo‘lsa */
export const level = (t: number | null, correct: number | null, min = 0) => (t === null || (correct ?? 0) < min ? null : grade(t));
export const ball = (t: number) => t.toFixed(1).replace('.', ',');

/** Mavzu natijasining foizi. 60% dan past mavzu takrorlashga tavsiya qilinadi. */
export const PASS = 60;
export const pct = (s: { correct: number; total: number }) => (s.total ? Math.round((s.correct / s.total) * 100) : 0);
/** Avval eng ko‘p ball yo‘qotilgan mavzu; teng bo‘lsa, foizi pastrog‘i */
export const rankWeak = <T extends { correct: number; total: number }>(l: T[]): T[] => l.filter(s => pct(s) < PASS).sort((a, b) => b.total - b.correct - (a.total - a.correct) || pct(a) - pct(b));

/** Bitta mock natijasidan mavzular kesimi */
export function byTopic(blocks: MockBlock[], g: MockGrade): TopicScore[] {
  const of = new Map(blocks.map(b => [`${b.variantId}:${b.slot}`, b]));
  const m = new Map<string, TopicScore>();
  for (const [id, it] of Object.entries(g.items)) {
    if (it.void) continue;
    const [v, p] = id.split(':') as [string, string], n = parseInt(p), b = of.get(`${v}:${n === 34 || n === 35 ? 33 : n}`);
    if (!b) continue;
    const key = b.topicSlug ?? b.topic, s = m.get(key) ?? { slug: b.topicSlug, name: b.topicSlug ? null : b.topic, total: 0, correct: 0 };
    s.total++;
    if (it.ok) s.correct++;
    m.set(key, s);
  }
  return [...m.values()];
}

const pad = (n: number) => String(n).padStart(2, '0');
const OY = ['yanvar', 'fevral', 'mart', 'aprel', 'may', 'iyun', 'iyul', 'avgust', 'sentabr', 'oktabr', 'noyabr', 'dekabr'];
/** «bugun 18:00», «ertaga 09:30», «3-yanvar 10:00» */
export function when(iso: string, now = Date.now()): string {
  const d = new Date(iso), t = `${pad(d.getHours())}:${pad(d.getMinutes())}`;
  const day = (x: number) => { const y = new Date(x); return +new Date(y.getFullYear(), y.getMonth(), y.getDate()); };
  const diff = Math.round((day(+d) - day(now)) / 864e5);
  if (diff === 0) return `bugun ${t}`;
  if (diff === 1) return `ertaga ${t}`;
  if (diff === -1) return `kecha ${t}`;
  return `${d.getDate()}-${OY[d.getMonth()]}${d.getFullYear() === new Date(now).getFullYear() ? '' : ` ${d.getFullYear()}`}, ${t}`;
}
/** «2027-01-03» (kun) -> bugun / ertaga / 3-yanvar */
export const dayName = (on: string, now = Date.now()) => when(`${on}T00:00:00`, now).replace(/,? \d\d:\d\d$/, '');
/** Qolgan vaqt: «2 kun 3 soat», «45 daqiqa», «30 soniya» */
export function left(ms: number): string {
  const s = Math.max(0, Math.ceil(ms / 1000)), d = Math.floor(s / 86400), h = Math.floor(s / 3600) % 24, m = Math.floor(s / 60) % 60;
  if (d) return `${d} kun${h ? ` ${h} soat` : ''}`;
  if (h) return `${h} soat${m ? ` ${m} daqiqa` : ''}`;
  return m ? `${m} daqiqa` : `${s} soniya`;
}
/** datetime-local maydoni uchun mahalliy vaqt */
export const localInput = (t: number) => { const d = new Date(t); return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`; };

/** Excel ochadigan CSV: nuqtali vergul va BOM */
export const csv = (rows: (string | number)[][]) => new Blob(['\ufeff' + rows.map(r => r.map(c => { const s = String(c).replace(/^[=+\-@]/, "'$&"); return /[";\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s; }).join(';')).join('\r\n')], { type: 'text/csv;charset=utf-8' });
