import { useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Check, ChevronDown, Clock, Home, RotateCcw, Sparkles, Target, Trophy, X } from 'lucide-react';
import { MathFigure } from '@/components/MathFigure';
import { ReportButton } from '@/components/ReportButton';
import { AnimatedNumber } from '@/components/ui/AnimatedNumber';
import { GlassCard } from '@/components/ui/GlassCard';
import { MathText } from '@/components/ui/MathText';
import { Segmented } from '@/components/ui/Segmented';
import { Steps } from '@/components/ui/Option';
import { useApp } from '@/store/AppStore';
import { smooth } from '@/lib/motion';
import { duration } from '@/lib/quiz';
import type { QuizQuestion, QuizResult, QuizSession } from '@/types';

interface Props {
  session: QuizSession;
  result: QuizResult;
  onRetry: () => void;
  onHome: () => void;
  onAuth: () => void;
}

export function ResultsReview({ session, result, onRetry, onHome, onAuth }: Props) {
  const { profile } = useApp();
  const pct = Math.round((result.correct / result.total) * 100);
  const wrong = result.total - result.correct;
  const [show, setShow] = useState<'wrong' | 'all'>(wrong ? 'wrong' : 'all');
  const list = session.questions.map((q, i) => ({ q, n: i + 1 })).filter(({ q }) => show === 'all' || q.picked !== q.correct);
  const timeUp = session.endsAt !== null && result.at >= session.endsAt;
  const head = pct === 100 ? 'Hamma javob to‘g‘ri!' : pct >= 80 ? 'Mavzuni yaxshi bilasiz' : pct >= 50 ? 'Yarmidan ko‘pi to‘g‘ri' : 'Yechimlarni ko‘rib chiqing';
  const line = `${result.total} ta savoldan ${result.correct} tasi to‘g‘ri.`;

  return (
    <main className="mx-auto max-w-3xl px-3 py-6 sm:px-5 sm:py-10">
      <GlassCard className="grid items-center gap-6 p-6 sm:grid-cols-[auto_1fr] sm:gap-9 sm:p-9">
        <Ring pct={pct} correct={result.correct} total={result.total} />
        <div>
          <p className="text-sm text-dim">{session.title}</p>
          <h1 className="mt-1 text-2xl font-extrabold tracking-tight sm:text-3xl">{pct === 50 ? 'Yarmi to‘g‘ri' : head}</h1>
          <p className="mt-2 text-[17px]">{timeUp && 'Vaqt tugadi. '}{line}</p>
          <dl className="mt-5 grid grid-cols-3 gap-2.5">
            <Fact icon={<Sparkles size={16} className="text-indigo-300" />} label="Ball">{session.endsAt === null ? <span data-xp>Erkin rejim</span> : <span data-xp>+<Count to={result.xp} /> XP</span>}</Fact>
            <Fact icon={<Target size={16} className="text-emerald-300" />} label="Aniqlik"><Count to={pct} suffix="%" /></Fact>
            <Fact icon={<Clock size={16} className="text-cyan-300" />} label="Vaqt">{duration(result.seconds).replace(' daqiqa', ' daq').replace(' soniya', ' son')}</Fact>
          </dl>
          {session.endsAt === null ? <p className="mt-3 text-sm text-dim">Erkin rejimda XP berilmaydi. Reytingda ko‘tarilish uchun taymerli test yeching.</p> : session.questions.some(q => q.done && q.picked === q.correct) && <p className="mt-3 text-sm text-dim">Bir savol uchun XP bir marta beriladi. Ba’zi savollar uchun uni oldin olgansiz.</p>}
        </div>
      </GlassCard>
      <div className="mt-4 grid grid-cols-2 gap-3">
        <button type="button" className="btn-glass h-[52px]" onClick={onHome}><Home size={17} />Mavzularga</button>
        <button type="button" className="btn-cta h-[52px]" onClick={onRetry}><RotateCcw size={17} />Yangi test</button>
      </div>

      {!profile && result.xp > 0 && (
        <div className="glass mt-4 flex flex-wrap items-center gap-x-4 gap-y-3 rounded-3xl p-4 sm:p-5">
          <Trophy size={22} className="shrink-0 text-amber-300" aria-hidden />
          <p className="min-w-0 flex-1 basis-56 leading-snug"><b className="text-ink">{result.xp} XP reytingga tushsinmi?</b><br />Ro‘yxatdan o‘ting, mehmon paytida yig‘gan ballaringiz ham qo‘shiladi.</p>
          <button type="button" className="btn-glass max-sm:w-full" onClick={onAuth}>Ro‘yxatdan o‘tish</button>
        </div>
      )}

      <section className="mt-10" aria-labelledby="tahlil">
        <h2 id="tahlil" className="text-2xl font-extrabold tracking-tight">Xatolar tahlili va yechimlar</h2>
        {wrong > 0 && wrong < result.total && (
          <div className="mt-4 sm:max-w-sm"><Segmented label="Savollar" hideLabel value={show} onChange={setShow} options={[{ value: 'wrong', label: `Xatolar: ${wrong}` }, { value: 'all', label: `Hammasi: ${result.total}` }]} /></div>
        )}
        <ul className="mt-4 space-y-3">{list.map(({ q, n }, i) => <Review key={q.id} q={q} n={n} startOpen={i === 0 && wrong > 0} />)}</ul>
      </section>
    </main>
  );
}

/** 0 dan sanab chiqadi */
function Count({ to, suffix }: { to: number; suffix?: string }) {
  const [v, setV] = useState(0);
  return <motion.span onViewportEnter={() => setV(to)} viewport={{ once: true }}><AnimatedNumber value={v} suffix={suffix} /></motion.span>;
}

const Fact = ({ icon, label, children }: { icon: React.ReactNode; label: string; children: React.ReactNode }) => (
  <div className="rounded-2xl bg-black/25 p-3"><dt className="flex items-center gap-1.5 text-sm text-body">{icon}{label}</dt><dd className="mt-1 font-bold text-ink">{children}</dd></div>
);

function Ring({ pct, correct, total }: { pct: number; correct: number; total: number }) {
  const color = pct >= 80 ? 'rgb(var(--emerald-300))' : pct >= 50 ? 'rgb(var(--cyan-300))' : 'rgb(var(--rose-300))';
  return (
    <div className="relative mx-auto size-44" role="img" aria-label={`Natija: ${total} tadan ${correct} ta, ${pct} foiz`}>
      <svg viewBox="0 0 120 120" className="size-full -rotate-90">
        <circle cx="60" cy="60" r="51" fill="none" stroke="rgb(var(--fg) / 0.12)" strokeWidth="9" />
        {pct > 0 && <motion.circle cx="60" cy="60" r="51" fill="none" stroke={color} strokeWidth="9" strokeLinecap="round" initial={{ pathLength: 0 }} animate={{ pathLength: pct / 100 }} transition={{ type: 'spring', stiffness: 60, damping: 18, delay: 0.15 }} />}
      </svg>
      <div aria-hidden className="absolute inset-0 grid place-content-center text-center"><span className="text-4xl font-extrabold tabular-nums text-ink">{correct}<span className="text-2xl text-dim">/{total}</span></span></div>
    </div>
  );
}

function Review({ q, n, startOpen }: { q: QuizQuestion; n: number; startOpen: boolean }) {
  const [open, setOpen] = useState(startOpen);
  const ok = q.picked === q.correct;
  return (
    <li className="glass overflow-hidden rounded-3xl">
      <button type="button" aria-expanded={open} onClick={() => setOpen(!open)} className="flex min-h-16 w-full items-center gap-3.5 p-4 text-left focus-visible:outline-offset-[-3px]">
        <span className={`grid size-9 shrink-0 place-items-center rounded-xl ${ok ? 'bg-emerald-500/20 text-emerald-300' : 'bg-rose-500/20 text-rose-300'}`}>{ok ? <Check size={18} strokeWidth={3} aria-label="To‘g‘ri" /> : <X size={18} strokeWidth={3} aria-label="Xato" />}</span>
        <span className="min-w-0 flex-1 leading-relaxed text-ink"><span className="text-dim">{n}. </span><MathText>{q.q}</MathText></span>
        <ChevronDown size={20} className={`shrink-0 text-dim transition-transform duration-300 ease-out ${open ? 'rotate-180' : ''}`} aria-hidden />
      </button>
      <AnimatePresence initial={false}>
        {open && (
          <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: 'auto', opacity: 1 }} exit={{ height: 0, opacity: 0 }} transition={smooth} className="overflow-hidden">
            <div className="space-y-4 px-4 pb-5 sm:pl-[66px]">
              {q.fig && <MathFigure fig={q.fig} />}
              <div className="grid gap-2 sm:grid-cols-2">
                {!ok && <Answer label="Sizning javobingiz" tone="border-rose-400/40 bg-rose-500/10">{q.picked === null ? 'Javob berilmagan' : q.options[q.picked]!}</Answer>}
                <Answer label="To‘g‘ri javob" tone="border-emerald-400/40 bg-emerald-500/10">{q.options[q.correct]!}</Answer>
              </div>
              {q.explanation && <div><h3 className="mb-2 font-bold">Yechim</h3><Steps text={q.explanation} /></div>}
              <ReportButton target={{ question: q.id }} picked={q.picked === null ? undefined : q.options[q.picked]} className="-ml-2" />
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </li>
  );
}

const Answer = ({ label, tone, children }: { label: string; tone: string; children: string }) => (
  <div className={`rounded-2xl border p-3 ${tone}`}><p className="text-sm text-body">{label}</p><MathText className="mt-1 block text-ink">{children}</MathText></div>
);
