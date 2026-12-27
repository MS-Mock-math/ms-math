import type { QuizResult } from '@/types';
import { PASS, pct } from './study';

export type TopicState = 'new' | 'weak' | 'good';
/** Shu foizdan boshlab mavzu o‘zlashtirilgan hisoblanadi */
export const GOOD = 70;

/** Oxirgi ikki test natijasi bo‘yicha; mockda yiqilgan mavzu ham zaif. Qayta yechilsa, holati yangilanadi. */
export function topicStates(results: QuizResult[], weakSlugs: ReadonlySet<string>, slugOf: (id: string) => string | undefined): Map<string, TopicState> {
  const by = new Map<string, QuizResult[]>();
  for (const r of results) {
    const s = slugOf(r.topicId);
    if (s) by.set(s, [...(by.get(s) ?? []), r]);
  }
  const m = new Map<string, TopicState>([...weakSlugs].map(s => [s, 'weak' as const]));
  for (const [s, rs] of by) {
    const last = rs.sort((a, b) => b.at - a.at).slice(0, 2);
    const p = pct({ total: last.reduce((n, r) => n + r.total, 0), correct: last.reduce((n, r) => n + r.correct, 0) });
    m.set(s, p >= GOOD ? 'good' : 'weak');
  }
  return m;
}
export { PASS };

/** «Ochilov Azimjon» ham, «Azimjon Ochilov» ham -> «Azimjon» */
export function firstName(full: string): string {
  const w = full.trim().split(/\s+/);
  return w.find(x => x.length > 1 && !/(ov|ev|yev|ova|eva|yeva|skiy|skaya)$/i.test(x) && !/^(o.?g.?li|qizi)$/i.test(x)) ?? w[0] ?? '';
}
