import { useState } from 'react';
import { ArrowLeft, Check, Minus, X } from 'lucide-react';
import { ReportButton } from '@/components/ReportButton';
import { GlassCard } from '@/components/ui/GlassCard';
import { MathText } from '@/components/ui/MathText';
import { Segmented } from '@/components/ui/Segmented';
import { duration } from '@/lib/quiz';
import { filled, LETTERS6, parts, refKey, type BlockRef, type MockAnswer, type MockBlock, type MockGrade, type MockKind } from '@/lib/mock';
import { preview } from '@/lib/answer';
import { byTopic, rankWeak } from '@/lib/study';
import { TopicLine } from '@/features/study/parts';
import { Picture } from './MockBlockView';

export interface MockReport { title: string; kind: MockKind; refs: BlockRef[]; answers: Record<string, MockAnswer>; seconds: number; grade: MockGrade; blocks: MockBlock[]; saved: boolean }
const KIND = { mcq: 'Test (1–32)', match: 'Moslashtirish (33–35)', open: 'Ochiq savol (36–45)' } as const;

export function MockResults({ report: r, onBack, onAuth, onTopic, back = 'Mock imtihonlarga qaytish' }: { report: MockReport; onBack: () => void; onAuth: () => void; onTopic: (slug: string) => void; back?: string }) {
  const { grade: g } = r;
  const pct = g.total ? Math.round((g.correct / g.total) * 100) : 0;
  const by = new Map(r.blocks.map(b => [`${b.variantId}:${b.slot}`, b]));
  const rows = r.refs.flatMap((ref, i) => { const b = by.get(refKey(ref)); return b ? [{ b, no: r.kind === 'topic' ? i + 1 : null, bad: parts(b.slot).some(p => { const x = g.items[`${b.variantId}:${p}`]; return x && !x.ok && !x.void; }) }] : []; });
  const wrong = rows.filter(x => x.bad).length;
  const [show, setShow] = useState<'wrong' | 'all'>(wrong ? 'wrong' : 'all');
  const weak = r.kind === 'topic' ? [] : rankWeak(byTopic(r.blocks, g));
  const sums = (['mcq', 'match', 'open'] as const).map(k => {
    const list = rows.filter(x => x.b.kind === k).flatMap(x => parts(x.b.slot).map(p => g.items[`${x.b.variantId}:${p}`])).filter(x => x && !x.void);
    return { k, n: list.length, ok: list.filter(x => x!.ok).length };
  }).filter(x => x.n);
  return (
    <main className="mx-auto max-w-3xl px-1 py-2 sm:py-6">
      <GlassCard className="p-6 sm:p-9">
        <p className="text-sm text-dim">{r.title}</p>
        <h1 className="mt-1 text-4xl font-extrabold tabular-nums tracking-tight sm:text-5xl" data-mock-score>{g.correct}<span className="text-2xl text-dim"> / {g.total}</span></h1>
        <p className="mt-2 text-[17px]">To‘g‘ri javoblar {pct}%. Sarflangan vaqt: {duration(r.seconds)}.</p>
        <dl className="mt-5 grid gap-2.5 sm:grid-cols-3">
          {sums.map(x => <div key={x.k} className="rounded-2xl bg-black/25 p-3"><dt className="text-sm text-body">{KIND[x.k]}</dt><dd className="mt-1 font-bold tabular-nums text-ink">{x.ok} / {x.n}</dd><div className="mt-2 h-1.5 overflow-hidden rounded-full bg-white/10"><div className="h-full rounded-full bg-cyan-400" style={{ width: `${(x.ok / x.n) * 100}%` }} /></div></div>)}
        </dl>
        {r.kind !== 'topic' && r.kind !== 'live' && <p className="mt-4 text-sm leading-relaxed text-dim">Rasmiy sertifikat bali Rash modeli bilan, hamma qatnashchilar natijasiga qarab hisoblanadi. Shuning uchun bu yerda to‘g‘ri javoblar soni chiqadi. Rash balini jonli mockda bilib olasiz.</p>}
        {!r.saved && <div className="mt-4 flex flex-wrap items-center gap-3 rounded-2xl bg-black/25 p-4"><p className="min-w-0 flex-1 basis-56">Mehmon natijasi saqlanmaydi. Keyingi natijalaringizni kuzatib borish uchun ro‘yxatdan o‘ting.</p><button type="button" className="btn-glass max-sm:w-full" onClick={onAuth}>Ro‘yxatdan o‘tish</button></div>}
      </GlassCard>
      <button type="button" className="btn-glass mt-4 h-[52px] w-full" onClick={onBack}><ArrowLeft size={17} />{back}</button>

      {weak.length > 0 && (
        <section className="mt-9" aria-labelledby="mock-zaif">
          <h2 id="mock-zaif" className="text-2xl font-extrabold tracking-tight">Takrorlash kerak bo‘lgan mavzular</h2>
          <p className="mt-2">Shu ishda eng ko‘p ball yo‘qotilgan mavzular. Mavzuni bossangiz, testi ochiladi.</p>
          <ul className="glass mt-4 divide-y divide-white/10 rounded-3xl px-2">{weak.slice(0, 6).map(s => <TopicLine key={s.slug ?? s.name} s={s} onTopic={onTopic} />)}</ul>
        </section>
      )}

      <section className="mt-9" aria-labelledby="mock-tahlil">
        <h2 id="mock-tahlil" className="text-2xl font-extrabold tracking-tight">Javoblar tahlili</h2>
        {wrong > 0 && wrong < rows.length && <div className="mt-4 sm:max-w-sm"><Segmented label="Topshiriqlar" hideLabel value={show} onChange={setShow} options={[{ value: 'wrong', label: `Xatolar: ${wrong}` }, { value: 'all', label: `Hammasi: ${rows.length}` }]} /></div>}
        <ul className="mt-4 space-y-3">{rows.filter(x => show === 'all' || x.bad).map(x => <Row key={`${x.b.variantId}:${x.b.slot}`} b={x.b} no={x.no} answers={r.answers} g={g} />)}</ul>
      </section>
    </main>
  );
}

export function Row({ b, no, answers, g }: { b: MockBlock; no: number | null; answers: Record<string, MockAnswer>; g: MockGrade }) {
  const text = (a: MockAnswer | undefined) => {
    if (!filled(a)) return 'Javob berilmagan';
    if (typeof a === 'string') return option(a);
    const t = preview(a!.s);
    return t ? `$${t}$` : a!.s;
  };
  const option = (l: string) => `${l}) ${b.o[LETTERS6.indexOf(l)] ?? ''}`;
  return (
    <li className="glass rounded-3xl p-4 sm:p-5">
      <p className="leading-relaxed text-ink"><span className="text-dim">{no ?? (b.slot === 33 ? '33–35' : b.slot)}. </span><MathText>{b.q}</MathText></p>
      {b.img && <Picture src={b.img} />}
      <div className="mt-3 space-y-2">
        {parts(b.slot).map((p, k) => {
          const id = `${b.variantId}:${p}`, it = g.items[id], a = answers[id];
          if (!it) return null;
          const Icon = it.void ? Minus : it.ok ? Check : X;
          return (
            <div key={p} className={`rounded-2xl border p-3 ${it.void ? 'border-white/15 bg-white/[0.05]' : it.ok ? 'border-emerald-400/40 bg-emerald-500/10' : 'border-rose-400/40 bg-rose-500/10'}`}>
              {b.items[k] && <p className="mb-1.5 leading-relaxed text-body"><b>{b.kind === 'open' ? `${'ab'[k]}) ` : `${p}. `}</b><MathText>{b.items[k]!}</MathText></p>}
              <p className="flex items-start gap-2 text-ink"><Icon size={18} strokeWidth={3} aria-hidden className={`mt-0.5 shrink-0 ${it.void ? 'text-dim' : it.ok ? 'text-emerald-300' : 'text-rose-300'}`} /><span className="math-block min-w-0"><span className="text-dim">Sizniki: </span><MathText>{text(a)}</MathText></span></p>
              {it.void ? <p className="mt-1 pl-7 text-sm text-dim">Savol manbada buzilgan, hisobga olinmadi.</p> : !it.ok && <p className="math-block mt-1 pl-7 text-emerald-200"><span className="text-dim">To‘g‘risi: </span><MathText>{b.kind === 'open' ? it.key : option(it.key)}</MathText></p>}
            </div>
          );
        })}
      </div>
      <ReportButton target={{ variant: b.variantId, slot: b.slot }} className="-mb-2 -ml-2 mt-1" />
    </li>
  );
}
