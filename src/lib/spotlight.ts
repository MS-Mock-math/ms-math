import type { PointerEvent } from 'react';

/** Kursor ortidan yuradigan yorug‘lik: qiymatlar CSS o‘zgaruvchiga yoziladi, React qayta chizmaydi. */
export function spotlight(e: PointerEvent<HTMLElement>) {
  if (e.pointerType === 'touch') return;
  const el = e.currentTarget, r = el.getBoundingClientRect();
  el.style.setProperty('--mx', `${e.clientX - r.left}px`);
  el.style.setProperty('--my', `${e.clientY - r.top}px`);
}
