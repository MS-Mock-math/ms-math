import { useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { ArrowRight, Check, RotateCcw, X } from 'lucide-react';
import { MathText } from '@/components/ui/MathText';
import { LETTERS } from '@/components/ui/Option';
import quick from '@/data/quick.json';
import { smooth } from '@/lib/motion';
import { shuffle } from '@/lib/quiz';
import { useApp } from '@/store/AppStore';

type Q = { slug: string; q: string; o: string[]; c: number; e: string };
/** Kitobning besh bo‘limidan bittadan savol; variantlar aralashtiriladi */
const draw = (): Q[] => (quick as { slug: string; qs: Omit<Q, 'slug'>[] }[]).map(s => {
  const q = s.qs[Math.floor(Math.random() * s.qs.length)]!, order = shuffle([0, 1, 2, 3]);
  return { slug: s.slug, q: q.q, e: q.e, o: order.map(i => q.o[i]!), c: order.indexOf(q.c) };
});

/** Ro‘yxatdan o‘tmasdan yechiladigan 5 savol. Oxirida qaysi mavzudan boshlash kerakligi aytiladi. */
export function QuickCheck({ onTopic, className = '' }: { onTopic: (slug: string) => void; className?: string }) {
  const { profile, topicBySlug } = useApp();
  const [qs, setQs] = useState(draw);
  const [i, setI] = useState(0);
  const [picks, setPicks] = useState<(number | null)[]>([null, null, null, null, null]);
  const q = qs[i], picked = picks[i] ?? null, right = picks.filter((p, n) => p !== null && p === qs[n]!.c).length;
  const bad = qs.find((x, n) => picks[n] !== null && picks[n] !== x.c);
  const next = bad?.slug ?? 'ekstremumlar', title = topicBySlug(next)?.title;
  return (
    <div className={`glass flex flex-col rounded-3xl p-5 sm:p-6 ${className}`} data-quick>
      <div className="flex items-center justify-between gap-3">
        <p className="font-bold text-ink">{q ? 'Bilimingizni sinang' : 'Natija'}</p>
        <div className="flex gap-1.5" role="img" aria-label={`${Math.min(i + 1, 5)}-savol, jami 5`}>{qs.map((x, n) => <span key={n} className={`h-1.5 w-5 rounded-full ${picks[n] === null ? (n === i ? 'bg-white/50' : 'bg-white/15') : picks[n] === x.c ? 'bg-emerald-300' : 'bg-rose-300'}`} />)}</div>
      </div>
      <AnimatePresence mode="wait" initial={false}>
        <motion.div key={i} initial={{ opacity: 0, x: 16 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -16 }} transition={{ ...smooth, duration: 0.2 }} className="flex flex-1 flex-col">
          {q ? (
            <>
              <p className="mt-4 min-h-[3.5rem] text-lg font-semibold leading-relaxed text-ink"><MathText>{q.q}</MathText></p>
              <div className="mt-3 grid grid-cols-1 gap-2 min-[360px]:grid-cols-2" role="group" aria-label="Javob variantlari">
                {q.o.map((o, n) => {
                  const st = picked === null ? 'idle' : n === q.c ? 'right' : n === picked ? 'wrong' : 'faded';
                  return (
                    <button key={n} type="button" data-quick-option={n === q.c ? 'right' : 'wrong'} disabled={picked !== null} onClick={() => setPicks(p => p.map((x, k) => (k === i ? n : x)))} className={`flex min-h-[52px] items-center gap-2.5 rounded-2xl border px-3 py-2 text-left text-ink transition-colors ${st === 'right' ? 'border-emerald-400/70 bg-emerald-500/20' : st === 'wrong' ? 'border-rose-400/70 bg-rose-500/20' : `option-idle ${st === 'faded' ? 'opacity-50' : 'hover:border-white/35'}`}`}>
                      <span aria-hidden className="grid size-7 shrink-0 place-items-center rounded-lg bg-white/10 text-xs font-bold">{st === 'right' ? <Check size={15} strokeWidth={3} /> : st === 'wrong' ? <X size={15} strokeWidth={3} /> : LETTERS[n]}</span>
                      <span className="math-block min-w-0"><MathText>{o}</MathText></span>
                    </button>
                  );
                })}
              </div>
              <div className="mt-auto flex min-h-[64px] items-end justify-between gap-3 pt-3" aria-live="polite">
                <p className="math-block min-w-0 self-center text-[15px]">{picked === null ? <span className="text-dim">{profile ? '5 ta savol, ballga ta’sir qilmaydi' : 'Ro‘yxatdan o‘tish shart emas'}</span> : <><b className={picked === q.c ? 'text-emerald-300' : 'text-rose-300'}>{picked === q.c ? 'To‘g‘ri. ' : 'Xato. '}</b><MathText>{q.e}</MathText></>}</p>
                {picked !== null && <button type="button" className="btn-cta shrink-0 px-4" onClick={() => setI(i + 1)}>{i === 4 ? 'Natija' : 'Keyingi'}<ArrowRight size={16} /></button>}
              </div>
            </>
          ) : (
            <div className="flex flex-1 flex-col justify-center py-3" data-quick-result>
              <p className="text-5xl font-extrabold tabular-nums text-ink">{right}<span className="text-2xl text-dim"> / 5</span></p>
              <p className="mt-3 text-[17px] leading-relaxed">{bad ? 'Shu mavzudan boshlashni tavsiya qilamiz:' : 'Asosiy mavzularni yaxshi bilasiz. Murakkabrog‘idan boshlang:'} <b className="text-ink"><MathText>{title ?? ''}</MathText></b></p>
              <div className="mt-5 flex flex-wrap gap-2.5"><button type="button" className="btn-cta" onClick={() => onTopic(next)}>Shu mavzuni ochish<ArrowRight size={16} /></button><button type="button" className="btn-glass" onClick={() => { setQs(draw()); setPicks([null, null, null, null, null]); setI(0); }}><RotateCcw size={16} />Boshqa savollar</button></div>
            </div>
          )}
        </motion.div>
      </AnimatePresence>
    </div>
  );
}
