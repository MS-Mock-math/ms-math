import type { QuizResult } from '@/types';

export function read<T>(key: string, fallback: T): T {
  try {
    const v = localStorage.getItem(key);
    return v ? (JSON.parse(v) as T) : fallback;
  } catch {
    return fallback;
  }
}
export function write(key: string, value: unknown) {
  try {
    if (value === null) localStorage.removeItem(key);
    else localStorage.setItem(key, JSON.stringify(value));
  } catch {
    /* maxfiy rejim yoki joy tugagan: ilova xotirada ishlayveradi */
  }
}

/** Mehmonning natijalari shu qurilmada turadi, ro‘yxatdan o‘tganda hisobiga ko‘chadi. */
const KEY = 'msmath.guest.v2';
let memory: QuizResult[] | null = null;
export const guest = {
  all: () => (memory ??= read<QuizResult[]>(KEY, [])),
  add(r: QuizResult) {
    if (!this.all().some(x => x.id === r.id)) write(KEY, (memory = [...this.all(), r]));
  },
  clear() {
    memory = [];
    write(KEY, null);
  },
};

/** Hisob o‘chirilganda qurilmadagi yozuvlar ham ketadi; rang rejimi qoladi */
export function forget() {
  guest.clear();
  try {
    for (const s of [localStorage, sessionStorage]) for (const k of Object.keys(s)) if (k.startsWith('msmath.') && k !== 'msmath.theme') s.removeItem(k);
  } catch { /* saqlash imkoni yo‘q */ }
}
