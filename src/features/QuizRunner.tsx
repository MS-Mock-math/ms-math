import { useCallback, useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { ArrowRight, Clock, X } from 'lucide-react';
import { MathFigure } from '@/components/MathFigure';
import { ReportButton } from '@/components/ReportButton';
import { MathText } from '@/components/ui/MathText';
import { Modal } from '@/components/ui/Modal';
import { Option } from '@/components/ui/Option';
import { useToast } from '@/components/ui/Toast';
import { smooth, spring } from '@/lib/motion';
import { clock, LEVEL_NAME, xpOf } from '@/lib/quiz';
import { backend } from '@/services/backend';
import type { QuizSession } from '@/types';

interface Props {
  session: QuizSession;
  onChange: (s: QuizSession) => void;
  /** natija kelmasa xato qaytaradi */
  onFinish: (s: QuizSession) => Promise<void>;
  onExit: () => void;
}

export function QuizRunner({ session, onChange, onFinish, onExit }: Props) {
  const { questions, index, endsAt } = session;
  const q = questions[index]!;
  const [selected, setSelected] = useState<number | null>(null);
  const [leaving, setLeaving] = useState(false);
  const [busy, setBusy] = useState(false);
  const [over, setOver] = useState(false);
  const toast = useToast();
  const run = useCallback(async (f: () => Promise<void>) => { setBusy(true); try { await f(); } catch (e) { toast.error(e); } finally { setBusy(false); } }, [toast]);
  const finish = useCallback(() => run(() => onFinish(session)), [run, onFinish, session]);
  const answered = q.picked !== null;
  const last = index === questions.length - 1;

  const select = useCallback((i: number) => { if (!answered && !busy && !over) setSelected(i); }, [answered, busy, over]);
  const submit = useCallback(() => {
    if (busy) return;
    if (over) void finish();
    else if (!answered) {
      if (selected === null) return;
      void run(async () => {
        const next = await backend.quiz.answer(session, index, selected);
        onChange({ ...session, questions: questions.map((x, i) => (i === index ? next : x)) });
      });
    } else if (last) void finish();
    else {
      setSelected(null);
      onChange({ ...session, index: index + 1 });
      window.scrollTo({ top: 0 });
    }
  }, [answered, busy, over, selected, session, questions, index, last, onChange, run, finish]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (leaving || document.querySelector('[role=dialog]') || e.ctrlKey || e.metaKey || e.altKey || e.repeat) return;
      const k = e.key.toLowerCase();
      const i = '1234'.includes(k) ? Number(k) - 1 : 'abcd'.indexOf(k);
      if (k.length === 1 && i >= 0 && i < q.options.length) select(i);
      else if (e.key === 'Enter') {
        // fokusdagi boshqa tugma (masalan, «Chiqish») o‘z ishini qilsin
        const at = document.activeElement;
        if (at instanceof HTMLButtonElement && !at.dataset.quiz) return;
        e.preventDefault();
        submit();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [leaving, q, select, submit]);

  const right = q.picked === q.correct;
  const done = index + (answered ? 1 : 0);
  return (
    <div className="mx-auto flex min-h-dvh max-w-3xl flex-col px-3 sm:px-5">
      <header className="sticky top-0 z-20 pt-3">
        <div className="glass-strong rounded-[26px] p-2.5">
          <div className="flex items-center gap-3">
            <button type="button" className="btn-icon" onClick={() => setLeaving(true)} aria-label="Testdan chiqish"><X size={18} /></button>
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm text-body">{session.title}</p>
              <p className="font-bold tabular-nums text-ink">{index + 1}-savol <span className="font-medium text-dim">/ {questions.length}</span></p>
            </div>
            {endsAt ? <Countdown endsAt={endsAt} onEnd={() => { setOver(true); void finish(); }} /> : <span className="px-3 text-sm text-dim">Erkin rejim</span>}
          </div>
          <div className="mx-1 mt-2.5 h-1.5 overflow-hidden rounded-full bg-white/10" role="progressbar" aria-label="Test bajarilishi" aria-valuemin={0} aria-valuemax={questions.length} aria-valuenow={done}>
            <motion.div className="h-full w-full origin-left rounded-full bg-cyan-400" initial={false} animate={{ scaleX: done / questions.length }} transition={spring} />
          </div>
        </div>
      </header>

      <main className="flex-1 py-6">
        <AnimatePresence mode="wait" initial={false}>
          <motion.div key={q.id} initial={{ opacity: 0, x: 28 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -28 }} transition={{ ...smooth, duration: 0.24 }}>
            <div className="mb-1 flex min-h-11 items-center justify-between gap-3"><p className="min-w-0 text-sm text-dim">{LEVEL_NAME[q.level]} savol{xpOf(session, q) > 0 ? `, ${xpOf(session, q)} XP` : session.endsAt !== null ? ', XP olingan' : ''}{q.source && ` · ${q.source}`}</p><ReportButton target={{ question: q.id }} picked={q.picked === null ? undefined : q.options[q.picked]} className="-mr-2" /></div>
            <h1 className="text-pretty text-xl font-semibold leading-relaxed sm:text-2xl sm:leading-relaxed"><MathText>{q.q}</MathText></h1>
            {q.fig && <div className="mt-5"><MathFigure fig={q.fig} /></div>}
            <div className="mt-6 grid gap-3 sm:grid-cols-2" role="radiogroup" aria-label="Javob variantlari">
              {q.options.map((o, i) => (
                <Option key={i} index={i} data-quiz="1" data-option={i} role="radio" aria-checked={i === (answered ? q.picked : selected)} aria-disabled={answered} onClick={() => select(i)}
                  state={answered ? (i === q.correct ? 'right' : i === q.picked ? 'wrong' : 'faded') : i === selected ? 'on' : 'idle'}>{o}</Option>
              ))}
            </div>
          </motion.div>
        </AnimatePresence>
      </main>

      <footer className="sticky bottom-0 z-20 pb-3">
        <div className="glass-strong flex h-[76px] items-center justify-between gap-3 rounded-[26px] px-3">
          <p role="status" className="min-w-0 pl-2 text-[15px] leading-snug">
            {over ? <span className="font-semibold text-ink">{busy ? 'Vaqt tugadi. Natija tekshirilmoqda.' : 'Vaqt tugadi. Belgilagan javoblaringiz saqlangan.'}</span> : answered ? (right ? <span className="font-semibold text-emerald-300">To‘g‘ri{xpOf(session, q) > 0 && `, +${xpOf(session, q)} XP`}</span> : <span className="font-semibold text-rose-300">Noto‘g‘ri. Yechimi test oxirida.</span>) : <><span className="hidden text-dim [@media(hover:hover)]:inline">1–4 tanlaydi, Enter tasdiqlaydi</span><span className="text-dim [@media(hover:hover)]:hidden">Javobni tanlang</span></>}
          </p>
          <button type="button" data-quiz="1" className="btn-cta h-[52px] shrink-0 px-6" disabled={busy || (!over && !answered && selected === null)} onClick={submit}>{over ? 'Natijani ko‘rish' : !answered ? 'Tekshirish' : last ? 'Natijani ko‘rish' : 'Keyingisi'}{(answered || over) && <ArrowRight size={17} />}</button>
        </div>
      </footer>

      <Modal open={leaving} onClose={() => setLeaving(false)} title="Testdan chiqasizmi?" subtitle="Bu testdagi javoblar hisobga olinmaydi.">
        <div className="grid grid-cols-2 gap-3"><button type="button" className="btn-glass" onClick={onExit}>Chiqish</button><button type="button" className="btn-cta" onClick={() => setLeaving(false)}>Davom etish</button></div>
      </Modal>
    </div>
  );
}

function Countdown({ endsAt, onEnd }: { endsAt: number; onEnd: () => void }) {
  const left = () => Math.max(0, Math.ceil((endsAt - Date.now()) / 1000));
  const [s, setS] = useState(left);
  const end = useRef(onEnd);
  end.current = onEnd;
  useEffect(() => {
    let fired = false;
    const tick = () => {
      const v = left();
      setS(v);
      if (!v && !fired) {
        fired = true;
        end.current();
      }
    };
    tick();
    const t = setInterval(tick, 250);
    return () => clearInterval(t);
  }, [endsAt]);
  const low = s <= 30;
  return (
    <div role="timer" aria-label="Qolgan vaqt" className={`flex min-h-11 items-center gap-2 rounded-2xl border px-3 text-lg font-bold tabular-nums transition-colors ${low ? 'border-rose-400/50 bg-rose-500/15 text-rose-200' : 'border-white/10 bg-black/25 text-ink'}`}>
      <Clock size={17} aria-hidden />{clock(s)}
    </div>
  );
}
