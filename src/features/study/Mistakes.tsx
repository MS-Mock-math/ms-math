import { useCallback, useEffect, useMemo, useState } from 'react';
import { ArrowRight, CalendarClock, Check, Play, X } from 'lucide-react';
import { MathFigure } from '@/components/MathFigure';
import { ReportButton } from '@/components/ReportButton';
import { LoadError } from '@/components/ui/LoadError';
import { MathText } from '@/components/ui/MathText';
import { Option, Steps } from '@/components/ui/Option';
import { SectionTitle } from '@/components/ui/SectionTitle';
import { RowSkeletons } from '@/components/ui/Skeleton';
import { useToast } from '@/components/ui/Toast';
import { MockBlockView } from '@/features/mock/MockBlockView';
import { Row } from '@/features/mock/MockResults';
import { ids, state, type MockAnswer } from '@/lib/mock';
import { LEVEL_NAME, shuffle } from '@/lib/quiz';
import { dayName } from '@/lib/study';
import { backend, message } from '@/services/backend';
import { useApp } from '@/store/AppStore';
import type { Mistake, MistakeInfo, MistakeReply } from '@/services/study';
import type { Tab } from '@/types';
import { Back, Empty, NeedAuth } from './parts';

const PORTION = 15;

export function Mistakes({ onTab, onAuth, onFocus }: { onTab: (t: Tab) => void; onAuth: () => void; onFocus: (on: boolean) => void }) {
  const { profile, ready, topicBySlug } = useApp();
  const toast = useToast();
  const [info, setInfo] = useState<MistakeInfo | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [queue, setQueue] = useState<Mistake[] | null>(null);
  const [busy, setBusy] = useState(false);
  const id = profile?.id;
  const load = useCallback(() => { setError(null); if (id) backend.study?.mistakes.info().then(setInfo, e => setError(message(e))); }, [id]);
  useEffect(load, [load]);
  const focus = !!queue;
  useEffect(() => { onFocus(focus); return () => onFocus(false); }, [focus, onFocus]);

  const start = async (early: boolean) => {
    setBusy(true);
    try {
      const q = await backend.study!.mistakes.due(PORTION, early);
      if (q.length) setQueue(q); else toast.error('Bu savollar hozir jonli mockda qatnashyapti. Keyinroq urining.');
    } catch (e) { toast.error(e); } finally { setBusy(false); }
  };
  if (queue) return <Review queue={queue} onEnd={() => { setQueue(null); window.scrollTo({ top: 0 }); load(); }} />;
  return (
    <section>
      <Back onClick={() => onTab('bosh')} />
      <SectionTitle title="Xatolar daftari">Test va mockda xato qilgan savollaringiz shu yerga yig‘iladi. Har biri 2, keyin 5 va 14 kundan so‘ng qayta so‘raladi. Uch marta to‘g‘ri yechilgan savol daftardan chiqadi.</SectionTitle>
      {ready && !profile ? <NeedAuth text="Daftar hisobingizda saqlanadi. Kiring, shundan keyin xato savollaringiz o‘zi yig‘ila boshlaydi." onAuth={onAuth} /> : error ? <LoadError text={error} onRetry={load} /> : !info ? <RowSkeletons n={4} /> : !info.active && !info.learned ? (
        <Empty title="Daftar bo‘sh"><p>Test yoki mock yeching. Xato javob bergan savollaringiz shu yerda paydo bo‘ladi.</p><button type="button" className="btn-cta mt-5" onClick={() => onTab('mavzular')}>Mavzu tanlash</button></Empty>
      ) : (
        <>
          <div className="glass rounded-3xl p-5 sm:p-7">
            <p className={`font-extrabold tabular-nums tracking-tight text-ink ${info.due ? 'text-4xl' : 'text-2xl'}`} data-due>{info.due || 'Bugun takrorlash yo‘q'}</p>
            <p className="mt-1 text-[17px]">{info.due ? 'ta savolni bugun takrorlash kerak' : info.next[0] ? `Keyingisi ${dayName(info.next[0].on)}, ${info.next[0].n} ta savol.` : 'Daftardagi hamma savolni o‘zlashtirdingiz.'}</p>
            {info.due > 0 ? <button type="button" className="btn-cta mt-5 h-[52px] w-full sm:w-auto" disabled={busy} onClick={() => start(false)}><Play size={17} fill="currentColor" />Takrorlash{info.due > PORTION ? `, ${PORTION} tadan` : ''}</button>
              : info.active > 0 && <button type="button" className="btn-glass mt-5 h-[52px] w-full sm:w-auto" disabled={busy} onClick={() => start(true)}><Play size={17} />Kutmasdan yechib ko‘rish</button>}
          </div>
          <dl className="mt-3 grid grid-cols-2 gap-3">
            <div className="glass rounded-3xl p-4"><dt className="text-sm">Daftarda</dt><dd className="mt-1 text-2xl font-extrabold tabular-nums text-ink">{info.active}</dd></div>
            <div className="glass rounded-3xl p-4"><dt className="text-sm">O‘zlashtirilgan</dt><dd className="mt-1 text-2xl font-extrabold tabular-nums text-emerald-300">{info.learned}</dd></div>
          </dl>
          {info.next.length > 0 && <div className="glass mt-3 rounded-3xl p-4 sm:p-5"><h2 className="flex items-center gap-2 font-bold"><CalendarClock size={18} className="text-cyan-300" aria-hidden />Jadval</h2><ul className="mt-2">{info.next.map(n => <li key={n.on} className="flex min-h-10 items-center justify-between"><span>{dayName(n.on)}</span><b className="tabular-nums text-ink">{n.n} ta</b></li>)}</ul></div>}
          {info.topics.length > 0 && <div className="glass mt-3 rounded-3xl p-4 sm:p-5"><h2 className="font-bold">Qaysi mavzulardan</h2><ul className="mt-2">{info.topics.map(t => <li key={t.slug ?? '-'} className="flex min-h-10 items-center justify-between gap-4"><span className="min-w-0"><MathText>{(t.slug && topicBySlug(t.slug)?.title) || 'Geometriya'}</MathText></span><b className="tabular-nums text-ink">{t.n}</b></li>)}</ul></div>}
        </>
      )}
    </section>
  );
}

function Review({ queue, onEnd }: { queue: Mistake[]; onEnd: () => void }) {
  const toast = useToast();
  const [i, setI] = useState(0);
  const [good, setGood] = useState(0);
  const [sel, setSel] = useState<number | null>(null);
  const [answers, setAnswers] = useState<Record<string, MockAnswer>>({});
  const [reply, setReply] = useState<MistakeReply | null>(null);
  const [busy, setBusy] = useState(false);
  const m = queue[i];
  // variantlar har safar boshqa tartibda chiqadi: harf yodda qolmasin
  const order = useMemo(() => shuffle([0, 1, 2, 3]), [m?.id]); // eslint-disable-line react-hooks/exhaustive-deps
  if (!m) return (
    <div className="mx-auto grid min-h-dvh max-w-xl place-content-center px-4 text-center">
      <p className="text-5xl font-extrabold tabular-nums text-ink" data-review-score>{good}<span className="text-2xl text-dim"> / {queue.length}</span></p>
      <h1 className="mt-3 text-2xl font-extrabold">{good === queue.length ? 'Hammasini to‘g‘ri yechdingiz' : 'Takrorlash tugadi'}</h1>
      <p className="mt-2 leading-relaxed">{good < queue.length ? 'Xato javob berganlaringiz 2 kundan keyin yana so‘raladi.' : 'Keyingi takrorlash jadval bo‘yicha.'}</p>
      <button type="button" className="btn-cta mt-6 h-[52px]" onClick={onEnd}>Daftarga qaytish</button>
    </div>
  );
  const ref: [number, number] | null = m.mock && [m.mock.variantId, m.mock.slot];
  const can = m.book ? sel !== null : !!ref && ids(ref).every(k => { const a = answers[k]; return typeof a === 'string' ? a !== '' : !!a?.s.trim(); });
  const check = async () => {
    setBusy(true);
    try {
      const r = await backend.study!.mistakes.answer(m.id, m.book ? order[sel!]! : answers);
      setReply(r);
      if (r.ok) setGood(g => g + 1);
    } catch (e) { toast.error(e); } finally { setBusy(false); }
  };
  const next = () => { setI(i + 1); setSel(null); setAnswers({}); setReply(null); window.scrollTo({ top: 0 }); };
  return (
    <div className="mx-auto flex min-h-dvh max-w-3xl flex-col px-3 sm:px-5">
      <header className="sticky top-0 z-20 pt-3"><div className="glass-strong flex items-center gap-3 rounded-[26px] p-2.5"><button type="button" className="btn-icon" onClick={onEnd} aria-label="Takrorlashni to‘xtatish"><X size={18} /></button><div className="min-w-0 flex-1"><p className="text-sm text-body">Xatolar daftari</p><p className="font-bold tabular-nums text-ink">{i + 1}-savol <span className="font-medium text-dim">/ {queue.length}</span></p></div><span className="px-3 text-sm text-body" title="Ketma-ket to‘g‘ri takrorlar">{m.step} / 3</span></div></header>
      <main className="flex-1 py-6" key={m.id}>
        {m.book && (
          <>
            <div className="mb-1 flex min-h-11 items-center justify-between gap-3"><p className="min-w-0 text-sm text-dim">{LEVEL_NAME[m.book.level]} savol{m.book.source && ` · ${m.book.source}`}</p><ReportButton target={{ question: m.book.id }} picked={sel === null ? undefined : m.book.o[order[sel]!]} className="-mr-2" /></div>
            <h1 className="text-pretty text-xl font-semibold leading-relaxed"><MathText>{m.book.q}</MathText></h1>
            {m.book.fig && <div className="mt-5"><MathFigure fig={m.book.fig} /></div>}
            <div className="mt-6 grid gap-3 sm:grid-cols-2" role="radiogroup" aria-label="Javob variantlari">
              {order.map((k, n) => <Option key={k} index={n} role="radio" data-option={k} aria-checked={sel === n} aria-disabled={!!reply} onClick={() => !reply && setSel(n)} state={!reply ? (sel === n ? 'on' : 'idle') : k === reply.correct ? 'right' : sel === n ? 'wrong' : 'faded'}>{m.book!.o[k]!}</Option>)}
            </div>
            {reply?.explanation && <div className="glass mt-5 rounded-3xl p-4 sm:p-5"><h2 className="mb-2 font-bold">Yechim</h2><Steps text={reply.explanation} /></div>}
          </>
        )}
        {m.mock && (reply?.grade ? <ul><Row b={m.mock} no={null} answers={answers} g={reply.grade} /></ul> : <><div className="mb-1 flex min-h-11 items-center justify-between gap-3"><p className="min-w-0 text-sm text-dim">Mock, {m.mock.slot === 33 ? '33–35' : m.mock.slot}-topshiriq · {m.mock.topic}</p><ReportButton target={{ variant: m.mock.variantId, slot: m.mock.slot }} className="-mr-2" /></div><MockBlockView block={m.mock} answers={answers} onAnswer={(k, a) => setAnswers(x => ({ ...x, [k]: a }))} /></>)}
      </main>
      <footer className="sticky bottom-0 z-20 pb-3"><div className="glass-strong flex min-h-[76px] items-center justify-between gap-3 rounded-[26px] px-3">
        <p role="status" className="min-w-0 pl-2 text-[15px] leading-snug">{!reply ? <span className="text-dim">{ref && state({ answers } as never, ref) === 1 ? 'Hamma bandga javob bering' : 'Javobni belgilang'}</span> : reply.ok ? <span className="flex items-center gap-1.5 font-semibold text-emerald-300"><Check size={18} aria-hidden />{reply.learned ? 'O‘zlashtirildi, daftardan chiqdi' : `To‘g‘ri. Yana ${dayName(reply.due)}`}</span> : <span className="font-semibold text-rose-300">Xato. Yana {dayName(reply.due)}</span>}</p>
        {reply ? <button type="button" className="btn-cta h-[52px] shrink-0 px-6" onClick={next}>{i === queue.length - 1 ? 'Yakunlash' : 'Keyingisi'}<ArrowRight size={17} /></button> : <button type="button" className="btn-cta h-[52px] shrink-0 px-6" disabled={!can || busy} onClick={check}>Tekshirish</button>}
      </div></footer>
    </div>
  );
}
