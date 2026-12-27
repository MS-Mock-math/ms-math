import type { CSSProperties } from 'react';

const ORBS = [
  { c: '#6366F1', o: 0.16, s: 'left-[-12%] top-[-14%] size-[620px]', dx: '90px', dy: '60px', t: '46s' },
  { c: '#06B6D4', o: 0.14, s: 'right-[-14%] top-[8%] size-[540px]', dx: '-80px', dy: '70px', t: '54s' },
  { c: '#10B981', o: 0.12, s: 'right-[4%] bottom-[-20%] size-[460px]', dx: '-60px', dy: '-50px', t: '50s' },
];

/** Sokin shafaq foni. Faqat transform harakatlanadi: blur bir marta hisoblanadi va GPU qatlamida qoladi. Test paytida to‘xtaydi. */
export function AuroraBackground({ still }: { still?: boolean }) {
  return (
    <div aria-hidden className="pointer-events-none fixed inset-0 -z-10 overflow-hidden">
      {ORBS.map(o => (
        <span key={o.c} className={`orb absolute animate-drift rounded-full blur-[120px] will-change-transform ${o.s}`} style={{ background: o.c, opacity: `calc(${o.o} * var(--orb))`, '--dx': o.dx, '--dy': o.dy, '--dur': o.t, animationPlayState: still ? 'paused' : 'running' } as CSSProperties} />
      ))}
    </div>
  );
}
