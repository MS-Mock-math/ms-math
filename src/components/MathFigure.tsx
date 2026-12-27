import type { ReactNode } from 'react';
import type { Figure } from '@/types';
import { BookFigure } from './BookFigure';

const LINE = 'var(--fig-line)', SOFT = 'var(--fig-soft)', TXT = 'rgb(var(--ink))';

const T = ({ x, y, children, anchor = 'middle' }: { x: number; y: number; children: ReactNode; anchor?: 'start' | 'middle' | 'end' }) => (
  <text x={x} y={y} fill={TXT} fontSize="15" fontWeight="600" textAnchor={anchor} dominantBaseline="middle">{children}</text>
);

/* eslint-disable @typescript-eslint/no-explicit-any -- chizma bazadan jsonb bo‘lib keladi */
const OWN: Record<string, (f: any) => ReactNode> = { graph: Graph, right: RightTriangle, circle: Circle };

export function MathFigure({ fig }: { fig: Figure }) {
  const Own = OWN[fig.kind];
  return Own ? <div className="mx-auto w-full max-w-[210px] sm:max-w-[260px]"><Own {...fig} /></div> : <BookFigure fig={fig} />;
}

/** y = ax² + bx + c; a = 0 bo‘lsa to‘g‘ri chiziq. Katak bir birlik. */
function Graph({ a, b, c }: { a: number; b: number; c: number }) {
  const R = 6, S = 240, u = S / (2 * R);
  const X = (x: number) => (x + R) * u, Y = (y: number) => (R - y) * u;
  let d = '', pen = false;
  for (let i = 0; i <= 240; i++) {
    const x = -R + (2 * R * i) / 240, y = a * x * x + b * x + c;
    if (Math.abs(y) > R + 0.4) { pen = false; continue; }
    d += `${pen ? 'L' : 'M'}${X(x).toFixed(1)} ${Y(y).toFixed(1)}`;
    pen = true;
  }
  const ticks = [-4, -2, 2, 4];
  return (
    <svg viewBox={`-4 -4 ${S + 8} ${S + 8}`} role="img" aria-label="Funksiya grafigi">
      {Array.from({ length: 2 * R + 1 }, (_, i) => <path key={i} d={`M${i * u} 0V${S}M0 ${i * u}H${S}`} stroke="var(--fig-grid)" />)}
      <path d={`M0 ${S / 2}H${S}M${S / 2} ${S}V0`} stroke={SOFT} strokeWidth="1.5" />
      <path d={`M${S - 7} ${S / 2 - 4}L${S} ${S / 2}L${S - 7} ${S / 2 + 4}M${S / 2 - 4} 7L${S / 2} 0L${S / 2 + 4} 7`} fill="none" stroke={SOFT} strokeWidth="1.5" />
      <g fontSize="11" fill="rgb(var(--dim))">
        {ticks.map(t => <text key={t} x={X(t)} y={S / 2 + 14} textAnchor="middle">{t < 0 ? `−${-t}` : t}</text>)}
        {ticks.map(t => <text key={t} x={S / 2 - 6} y={Y(t) + 4} textAnchor="end">{t < 0 ? `−${-t}` : t}</text>)}
        <text x={S - 5} y={S / 2 - 9} textAnchor="end" fontStyle="italic" fontSize="13">x</text>
        <text x={S / 2 + 9} y={10} fontStyle="italic" fontSize="13">y</text>
      </g>
      <path d={d} fill="none" stroke={LINE} strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

function RightTriangle({ a, b, c }: { a: string; b: string; c: string }) {
  return (
    <svg viewBox="0 0 260 170" role="img" aria-label="To‘g‘ri burchakli uchburchak">
      <path d="M44 138H222L44 26Z" fill="rgba(6,182,212,0.08)" stroke={LINE} strokeWidth="2.4" strokeLinejoin="round" />
      <path d="M44 122h16v16" fill="none" stroke={SOFT} strokeWidth="1.8" />
      {a && <T x={34} y={82} anchor="end">{a}</T>}
      {b && <T x={133} y={156}>{b}</T>}
      {c && <T x={146} y={70} anchor="start">{c}</T>}
    </svg>
  );
}

function Circle({ mode, r, d, a, b, c }: { mode: 'inscribed' | 'chord' | 'tangent' | 'chords'; r?: string; d?: string; a?: string; b?: string; c?: string }) {
  const C = 100, R = 78, at = (deg: number) => [C + R * Math.cos((deg * Math.PI) / 180), C - R * Math.sin((deg * Math.PI) / 180)] as const;
  const P = (...p: (readonly [number, number])[]) => 'M' + p.map(q => q.map(v => v.toFixed(1)).join(' ')).join('L');
  const dot = (p: readonly [number, number], k?: string) => <circle key={k} cx={p[0]} cy={p[1]} r="3.2" fill={TXT} />;
  const O: readonly [number, number] = [C, C];
  const ring = <circle cx={C} cy={C} r={R} fill="rgba(6,182,212,0.07)" stroke={LINE} strokeWidth="2.2" />;

  if (mode === 'inscribed') {
    const A = at(215), B = at(325), K = at(100);
    return (
      <svg viewBox="0 0 200 200" role="img" aria-label="Markaziy va ichki chizilgan burchak">
        {ring}<path d={P(A, O, B)} fill="none" stroke={SOFT} strokeWidth="2" /><path d={P(A, K, B)} fill="none" stroke="var(--fig-ind)" strokeWidth="2.2" />
        {[A, B, K, O].map((p, i) => dot(p, String(i)))}
        <T x={A[0] - 11} y={A[1] + 8}>A</T><T x={B[0] + 11} y={B[1] + 8}>B</T><T x={K[0]} y={K[1] - 12}>C</T><T x={C + 1} y={C - 13}>O</T>
      </svg>
    );
  }
  if (mode === 'chord') {
    const A = at(215), B = at(325), M: readonly [number, number] = [C, A[1]];
    return (
      <svg viewBox="0 0 200 200" role="img" aria-label="Aylana vatari va markazdan vatargacha masofa">
        {ring}<path d={P(A, B)} stroke="var(--fig-ind)" strokeWidth="2.4" /><path d={P(O, B)} stroke={SOFT} strokeWidth="2" /><path d={P(O, M)} stroke={SOFT} strokeWidth="2" strokeDasharray="5 4" />
        <path d={`M${C} ${M[1] - 9}h9v9`} fill="none" stroke={SOFT} strokeWidth="1.6" />
        {dot(O)}{r && <T x={C + 42} y={C + 12}>{r}</T>}{d && <T x={C - 9} y={C + 24} anchor="end">{d}</T>}<T x={C - 11} y={C - 10}>O</T>
      </svg>
    );
  }
  if (mode === 'tangent') {
    const o: readonly [number, number] = [84, 108], rr = 60, t: readonly [number, number] = [84, 48], m: readonly [number, number] = [236, 48];
    return (
      <svg viewBox="0 0 260 180" role="img" aria-label="Aylanaga o‘tkazilgan urinma">
        <circle cx={o[0]} cy={o[1]} r={rr} fill="rgba(6,182,212,0.07)" stroke={LINE} strokeWidth="2.2" />
        <path d={P([40, 48], [248, 48])} stroke="var(--fig-ind)" strokeWidth="2.2" /><path d={P(o, t)} stroke={SOFT} strokeWidth="2" /><path d={P(o, m)} stroke={SOFT} strokeWidth="2" strokeDasharray="5 4" />
        <path d="M84 58h10v-10" fill="none" stroke={SOFT} strokeWidth="1.6" />
        {dot(o)}{dot(t)}{dot(m)}<T x={76} y={33}>T</T><T x={236} y={33}>M</T><T x={74} y={118}>O</T>
        {r && <T x={76} y={78} anchor="end">{r}</T>}{d && <T x={172} y={90} anchor="start">{d}</T>}
      </svg>
    );
  }
  const A = at(160), B = at(-10), K = at(65), D = at(235);
  const den = (A[0] - B[0]) * (K[1] - D[1]) - (A[1] - B[1]) * (K[0] - D[0]);
  const p = A[0] * B[1] - A[1] * B[0], q = K[0] * D[1] - K[1] * D[0];
  const M: readonly [number, number] = [(p * (K[0] - D[0]) - (A[0] - B[0]) * q) / den, (p * (K[1] - D[1]) - (A[1] - B[1]) * q) / den];
  const mid = (x: readonly [number, number], dx: number, dy: number, s?: string) => s && <T x={(x[0] + M[0]) / 2 + dx} y={(x[1] + M[1]) / 2 + dy}>{s}</T>;
  return (
    <svg viewBox="0 0 200 200" role="img" aria-label="Aylananing kesishuvchi vatarlari">
      {ring}<path d={P(A, B)} stroke="var(--fig-ind)" strokeWidth="2.2" /><path d={P(K, D)} stroke="var(--fig-ind)" strokeWidth="2.2" />
      {[A, B, K, D, M].map((x, i) => dot(x, String(i)))}
      <T x={A[0] - 12} y={A[1] - 6}>A</T><T x={B[0] + 12} y={B[1] + 4}>B</T><T x={K[0] + 7} y={K[1] - 11}>C</T><T x={D[0] - 7} y={D[1] + 12}>D</T><T x={M[0] + 15} y={M[1] + 15}>M</T>
      {mid(A, 0, -11, a)}{mid(B, 4, -12, b)}{mid(K, -13, -3, c)}
    </svg>
  );
}
