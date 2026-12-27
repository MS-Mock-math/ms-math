import { useSyncExternalStore, type MouseEvent } from 'react';
import { flushSync } from 'react-dom';

/** Yorug‘ yoki tungi ko‘rinish. Tanlov shu qurilmada saqlanadi; index.html dagi kichik skript uni sahifa chizilguncha qo‘yadi. */
export type Theme = 'dark' | 'light';
const KEY = 'msmath.theme';
const subs = new Set<() => void>();
const get = (): Theme => (document.documentElement.dataset.theme === 'light' ? 'light' : 'dark');

export function setTheme(t: Theme) {
  document.documentElement.dataset.theme = t;
  document.querySelector('meta[name=theme-color]')?.setAttribute('content', t === 'light' ? '#F4F6FA' : '#080C17');
  try { localStorage.setItem(KEY, t); } catch { /* maxfiy rejim: faqat shu safar */ }
  subs.forEach(f => f());
}
export const useTheme = () => useSyncExternalStore(cb => { subs.add(cb); return () => subs.delete(cb); }, get);

/** Yorug‘lik bosilgan tugmadan aylana bo‘lib yoyiladi, qorong‘iga o‘tganda shu tugmaga yig‘iladi. */
export function flipTheme(e: MouseEvent<HTMLElement>) {
  const next: Theme = get() === 'light' ? 'dark' : 'light', root = document.documentElement;
  if (!document.startViewTransition || matchMedia('(prefers-reduced-motion: reduce)').matches) return setTheme(next);
  const b = (e.currentTarget.querySelector('svg') ?? e.currentTarget).getBoundingClientRect(); // belgi markazi: klaviatura bilan bosilganda ham to‘g‘ri
  const x = b.left + b.width / 2, y = b.top + b.height / 2;
  const r = Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y));
  const small = `circle(0px at ${x}px ${y}px)`, full = `circle(${r}px at ${x}px ${y}px)`, open = next === 'light';
  root.dataset.flip = open ? 'open' : 'close'; // o‘tish paytida tugma va kartalarning o‘z animatsiyasi to‘xtaydi
  // oyna ochiqligida sahifa qulflangan (overflow: hidden); Chrome shu holatda eski ko‘rinishni suratga ololmaydi
  root.style.overflow = '';
  // tugagan animatsiya (fill) keyingi o‘tishga ham ta’sir qiladi: eski ko‘rinishni 0 px aylanaga qirqib, ekranni oppoq qilib qo‘yadi
  shape?.cancel();
  const t = document.startViewTransition(() => flushSync(() => setTheme(next)));
  t.ready.then(() => { shape = root.animate({ clipPath: open ? [small, full] : [full, small] }, { duration: 620, easing: 'cubic-bezier(0.65, 0, 0.35, 1)', fill: 'both', pseudoElement: open ? '::view-transition-new(root)' : '::view-transition-old(root)' }); }, () => {});
  // tez-tez bosilsa, eski o‘tish tugagani yangisining belgisini o‘chirmasin
  const mine = (last = t);
  t.finished.finally(() => {
    if (last !== mine) return;
    shape?.cancel();
    delete root.dataset.flip;
    if (document.querySelector('[role=dialog]')) root.style.overflow = 'hidden';
  });
}
let last: ViewTransition | null = null;
let shape: Animation | undefined;
