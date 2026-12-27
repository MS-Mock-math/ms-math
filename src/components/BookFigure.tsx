import type { ReactNode } from 'react';
import type { Figure } from '@/types';
import { MathText } from './ui/MathText';

/* eslint-disable @typescript-eslint/no-explicit-any -- chizma bazadan jsonb bo‘lib keladi */
type P2 = [number, number];
const C = { line: 'var(--fig-line)', soft: 'var(--fig-soft)', grid: 'var(--fig-grid)', txt: 'rgb(var(--ink))', cor: 'var(--fig-cor)', bg: 'var(--fig-bg)', lem: 'var(--fig-lem)' };

/** Kitobdagi chizmalar: grafik, birlik aylana, uchburchak, jadval, diagramma, Eyler–Venn. */
export function BookFigure({ fig }: { fig: Figure }) {
  switch (fig.kind) {
    case 'plane': return <Plane f={fig} />;
    case 'draw': return <Draw f={fig} />;
    case 'krug': return <UnitCircle f={fig} />;
    case 'tri': return <Tri f={fig} />;
    case 'table': return <Table f={fig} />;
    case 'bars': case 'path': return <Bars f={fig} />;
    default: return null; // yangi tur hali chizilmaydi, savol matni baribir ko‘rinadi
  }
}

const Svg = ({ w, h, label, max, children }: { w: number; h: number; label: string; max?: number; children: ReactNode }) => (
  <div className="mx-auto w-full" style={{ maxWidth: max ?? w }}><svg viewBox={`0 0 ${w} ${h}`} role="img" aria-label={label} fontSize="14" fontWeight="600" fill={C.txt}>{children}</svg></div>
);
const path = (q: P2[], X: (v: number) => number, Y: (v: number) => number) => 'M' + q.map(p => `${X(p[0])} ${Y(p[1])}`).join('L');
const range = (a: number, b: number, s = 1) => Array.from({ length: Math.max(0, Math.floor((b - a) / s) + 1) }, (_, i) => a + i * s);
const pi = (v: number) => {
  const n = Math.abs(v), even = n % 2 === 0, k = even ? n / 2 : n;
  return `${v < 0 ? '−' : ''}${k === 1 ? '' : k}π${even ? '' : '/2'}`;
};
const num = (v: number) => (v < 0 ? `−${-v}` : String(v));

function Plane({ f }: { f: any }) {
  const [x0, x1] = f.x as P2, [y0, y1] = f.y as P2, st: number = f.st ?? 1;
  const k = Math.min(400 / (x1 - x0), 340 / (y1 - y0), 44), P = 22;
  const W = (x1 - x0) * k + 2 * P, H = (y1 - y0) * k + 2 * P, X = (v: number) => +(P + (v - x0) * k).toFixed(1), Y = (v: number) => +(P + (y1 - v) * k).toFixed(1);
  const every = st * (k * st < 24 ? 2 : 1);
  return (
    <Svg w={W} h={H} label="Funksiya grafigi">
      {range(x0, x1, st).map(v => <path key={v} d={`M${X(v)} ${Y(y0)}V${Y(y1)}`} stroke={C.grid} />)}
      {range(y0, y1, st).map(v => <path key={v} d={`M${X(x0)} ${Y(v)}H${X(x1)}`} stroke={C.grid} />)}
      {(f.sh ?? []).map((c: P2[], i: number) => <path key={i} d={path(c, X, Y) + 'Z'} fill={C.cor} opacity=".3" />)}
      <path d={`M${X(x0) - 8} ${Y(0)}H${X(x1) + 10}m-7 -4l7 4l-7 4M${X(0)} ${Y(y0) + 8}V${Y(y1) - 10}m-4 7l4 -7l4 7`} fill="none" stroke={C.soft} strokeWidth="1.6" />
      <g fontSize="12" fill="rgb(var(--body))" fontWeight="500">
        {range(x0, x1, st).filter(v => v && v % every === 0).map(v => <text key={v} x={X(v)} y={Y(0) + 15} textAnchor="middle">{f.pi ? pi(v) : num(v)}</text>)}
        {range(y0, y1, st).filter(v => v && v % every === 0).map(v => <text key={v} x={X(0) - 5} y={Y(v) + 4} textAnchor="end">{num(v)}</text>)}
      </g>
      <text x={W - 9} y={Y(0) - 7} textAnchor="middle" fontStyle="italic">x</text><text x={X(0) + 12} y="13" fontStyle="italic">y</text>
      {(f.a ?? []).map(([t, v]: ['x' | 'y', number], i: number) => <path key={i} d={t === 'x' ? `M${X(v)} ${Y(y0)}V${Y(y1)}` : `M${X(x0)} ${Y(v)}H${X(x1)}`} stroke={C.cor} strokeWidth="2" strokeDasharray="6 5" />)}
      {(f.c ?? []).map((c: P2[], i: number) => <path key={i} d={path(c, X, Y)} fill="none" stroke={C.line} strokeWidth="3" strokeLinejoin="round" strokeLinecap="round" />)}
      {(f.d ?? []).map(([a, b, z]: [number, number, number], i: number) => <circle key={i} cx={X(a)} cy={Y(b)} r="5" fill={z ? C.line : C.bg} stroke={C.line} strokeWidth="2.4" />)}
      {(f.lb ?? []).map(([a, b, t]: [number, number, string], i: number) => <text key={i} x={X(a)} y={Y(b) + 5} textAnchor="middle" fontSize="16" fontWeight="700">{t}</text>)}
    </Svg>
  );
}

/** Umumiy chizma: ko‘pburchak, aylana, yoy va matnlar ro‘yxati */
function Draw({ f }: { f: any }) {
  const [x0, y0, x1, y1] = f.b as [number, number, number, number], k = 58, P = 6;
  const X = (v: number) => +((v - x0) * k + P).toFixed(1), Y = (v: number) => +((y1 - v) * k + P).toFixed(1), W = (x1 - x0) * k + 2 * P, H = (y1 - y0) * k + 2 * P;
  const K: Record<string, string> = { c: C.line, r: C.cor, k: 'rgb(var(--body))', g: C.grid, w: C.bg, y: C.lem, q: C.soft };
  return (
    <Svg w={W} h={H} max={W * 1.05} label={f.alt ?? 'Chizma'}>
      {(f.o as any[][]).map((z, i) => {
        switch (z[0]) {
          case 'p': return <path key={i} d={path(z[1], X, Y) + (z[6] ? 'Z' : '')} fill={z[5] ? K[z[5]] : 'none'} fillOpacity={z[5] === 'c' ? 0.45 : 1} stroke={z[2] ? K[z[2]] : 'none'} strokeWidth={z[3] * 1.7} strokeLinejoin="round" strokeLinecap="round" strokeDasharray={z[4] ? '6 5' : undefined} />;
          case 'f': return <path key={i} d={(z[1] as P2[][]).map(q => path(q, X, Y) + 'Z').join('')} fill={K[z[2]]} fillRule="evenodd" opacity=".38" />;
          case 'c': return <circle key={i} cx={X(z[1])} cy={Y(z[2])} r={z[3] * k} fill={z[6] ? K[z[6]] : 'none'} stroke={z[4] ? K[z[4]] : 'none'} strokeWidth={z[5] * 1.7} />;
          case 'a': {
            const R = z[3] * k, at = (deg: number) => `${X(z[1] + z[3] * Math.cos((deg * Math.PI) / 180))} ${Y(z[2] + z[3] * Math.sin((deg * Math.PI) / 180))}`;
            return <path key={i} d={`M${at(z[4])}A${R} ${R} 0 ${Math.abs(z[5] - z[4]) > 180 ? 1 : 0} ${z[5] > z[4] ? 0 : 1} ${at(z[5])}`} fill="none" stroke={K[z[6]]} strokeWidth={z[7] * 1.7} />;
          }
          case 't': return <text key={i} x={X(z[1])} y={Y(z[2]) + 5} textAnchor={({ m: 'middle', s: 'start', e: 'end' } as const)[z[4] as 'm']} fontSize="15" fontWeight={z[5] ? 700 : 600} fill={z[6] === 'k' ? C.txt : K[z[6]]}>{z[3]}</text>;
          default: return null;
        }
      })}
    </Svg>
  );
}

function UnitCircle({ f }: { f: any }) {
  const R = 105, O = 150, a = (f.d * Math.PI) / 180, x = O + R * Math.cos(a), y = O - R * Math.sin(a), e = Math.abs(f.d) <= 360 ? f.d : f.d % 360, r = 34, n = Math.max(2, Math.ceil(Math.abs(e) / 6));
  const arc = Array.from({ length: n + 1 }, (_, i): P2 => { const t = (e * i * Math.PI) / 180 / n; return [+(O + r * Math.cos(t)).toFixed(1), +(O - r * Math.sin(t)).toFixed(1)]; });
  const lx = O + (Math.abs(Math.cos(a)) > 0.2 ? 1.2 * R * Math.cos(a) : R * Math.cos(a) + 22), ly = O + 5 - (Math.abs(Math.sin(a)) > 0.2 ? 1.2 * R * Math.sin(a) : R * Math.sin(a) + 18);
  return (
    <Svg w={300} h={300} label="Birlik aylana">
      <path d={`M22 ${O}H282m-7 -4l7 4l-7 4M${O} 280V18m-4 7l4 -7l4 7`} fill="none" stroke={C.soft} strokeWidth="1.6" /><circle cx={O} cy={O} r={R} fill="none" stroke={C.soft} strokeWidth="2" />
      <path d={path(arc, v => v, v => v)} fill="none" stroke={C.cor} strokeWidth="3" /><path d={`M${O} ${O}L${x} ${y}`} stroke={C.line} strokeWidth="3.4" strokeLinecap="round" />
      {!!f.pt && <><path d={`M${x} ${O}V${y}H${O}`} fill="none" stroke={C.txt} strokeDasharray="4 4" opacity=".6" /><circle cx={x} cy={y} r="5.5" fill={C.line} /></>}
      <text x={O + R + 5} y={O + 16}>1</text><text x={O + 6} y={O - R - 5}>1</text><text x={O - R - 20} y={O + 16}>−1</text><text x={O + 6} y={O + R + 16}>−1</text><text x="288" y={O - 8}>x</text><text x={O + 8} y="16">y</text>
      {f.l && <text x={lx} y={ly} textAnchor="middle" fontWeight="700">{f.l}</text>}
    </Svg>
  );
}

const Tri = ({ f }: { f: any }) => (
  <Svg w={340} h={210} label="To‘g‘ri burchakli uchburchak">
    <path d="M40 170H280V20Z" fill="rgba(6,182,212,0.08)" stroke={C.line} strokeWidth="3" strokeLinejoin="round" /><path d="M264 170V154H280" fill="none" stroke={C.soft} strokeWidth="1.6" />
    {f.A && <path d="M92 170A52 52 0 0 0 84 142" fill="none" stroke={C.cor} strokeWidth="3" />}{f.B && <path d="M280 62A42 42 0 0 1 244 42" fill="none" stroke={C.cor} strokeWidth="3" />}
    <g fontSize="17"><text x="160" y="194" textAnchor="middle">{f.b}</text><text x="290" y="101">{f.a}</text><text x="150" y="86" textAnchor="end">{f.c}</text><text x="100" y="162">{f.A}</text><text x="262" y="84" textAnchor="end">{f.B}</text></g>
  </Svg>
);

const Table = ({ f }: { f: any }) => (
  <div className="overflow-x-auto rounded-2xl border border-white/15">
    <table className="w-full border-collapse text-[15px] text-ink">
      <thead className="bg-white/10"><tr>{(f.head as string[]).map((h, i) => <th key={i} scope="col" className="border-white/10 px-3 py-2.5 text-center font-bold [&:not(:first-child)]:border-l"><MathText>{h}</MathText></th>)}</tr></thead>
      <tbody>{(f.rows as string[][]).map((r, i) => <tr key={i} className="border-t border-white/10">{r.map((c, j) => <td key={j} className={`border-white/10 px-3 py-2.5 text-center [&:not(:first-child)]:border-l ${j ? '' : 'bg-white/[0.06] font-semibold'}`}><MathText>{c}</MathText></td>)}</tr>)}</tbody>
    </table>
  </div>
);

function Bars({ f }: { f: any }) {
  const W = 460, H = 250, L = 44, B = 40, top = 30, y = (v: number) => H - B - (v / f.ymax) * (H - B - top), w = f.vals ? (W - L - 8) / f.vals.length : 0, X = (v: number) => L + (v / f.xmax) * (W - L - 20);
  return (
    <Svg w={W} h={H} label={f.ylabel ?? 'Diagramma'}>
      {range(0, f.ymax, f.step ?? f.ystep).map(v => <g key={v}><path d={`M${L} ${y(v)}H${W - 8}`} stroke={C.grid} /><text x={L - 8} y={y(v) + 4} textAnchor="end">{v}</text></g>)}
      {f.kind === 'bars' ? (f.vals as number[]).map((v, i) => {
        const x = L + w * i + w * 0.22;
        return <g key={i}><rect x={x} y={y(v)} width={w * 0.56} height={y(0) - y(v)} rx="4" fill={C.line} fillOpacity=".75" /><text x={x + w * 0.28} y={y(v) - 6} textAnchor="middle">{v}</text><text x={x + w * 0.28} y={H - 20} textAnchor="middle">{f.labels[i]}</text></g>;
      }) : <>
        {range(0, f.xmax).map(v => <g key={v}><path d={`M${X(v)} ${top}V${y(0)}`} stroke={C.grid} /><text x={X(v)} y={H - 20} textAnchor="middle">{v}</text></g>)}
        <path d={path(f.pts, X, y)} fill="none" stroke={C.line} strokeWidth="3.4" strokeLinejoin="round" />{(f.pts as P2[]).map(([a, b], i) => <circle key={i} cx={X(a)} cy={y(b)} r="5" fill={C.line} />)}
      </>}
      {f.ylabel && <text x="2" y="16">{f.ylabel}</text>}{f.xlabel && <text x={W / 2} y={H - 3} textAnchor="middle">{f.xlabel}</text>}
    </Svg>
  );
}
