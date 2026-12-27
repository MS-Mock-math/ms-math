import { useEffect, useRef } from 'react';
import { animate, useReducedMotion } from 'framer-motion';
import { fmt } from '@/lib/quiz';

/** Son eski qiymatidan yangisiga sanab boradi. */
export function AnimatedNumber({ value, suffix = '', delay = 0 }: { value: number; suffix?: string; delay?: number }) {
  const ref = useRef<HTMLSpanElement>(null);
  const last = useRef(value);
  const still = useReducedMotion();
  useEffect(() => {
    const from = last.current;
    last.current = value;
    const put = (v: number) => {
      if (ref.current) ref.current.textContent = fmt(v) + suffix;
    };
    if (still || from === value) return put(value);
    const a = animate(from, value, { duration: 1, delay, ease: [0.22, 1, 0.36, 1], onUpdate: put });
    return () => {
      a.stop();
      put(value);
    };
  }, [value, suffix, delay, still]);
  return <span ref={ref} className="tabular-nums">{fmt(value) + suffix}</span>;
}
