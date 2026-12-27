import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ChevronRight, Radio, Users } from 'lucide-react';
import { LoadError } from '@/components/ui/LoadError';
import { SectionTitle } from '@/components/ui/SectionTitle';
import { RowSkeletons } from '@/components/ui/Skeleton';
import { useToast } from '@/components/ui/Toast';
import { MockRunner } from '@/features/mock/MockRunner';
import { Back, Empty, NeedAuth } from '@/features/study/parts';
import { hms, type MockAnswer, type MockBlock, type MockSession } from '@/lib/mock';
import { ball, left, when } from '@/lib/study';
import { backend, message } from '@/services/backend';
import { read, write } from '@/services/guest';
import { useApp } from '@/store/AppStore';
import type { LiveRow } from '@/services/study';
import type { Tab } from '@/types';
import { LiveResults } from './LiveResults';

interface Props { onFocus: (on: boolean) => void; onAuth: () => void; onTab: (t: Tab) => void; onTopic: (slug: string) => void }
const KEY = (id: string) => `msmath.live.${id}`;
type Saved = Pick<MockSession, 'answers' | 'flags' | 'index'>;

export function LiveSection({ onFocus, onAuth, onTab, onTopic }: Props) {
  const { profile, ready } = useApp();
  const toast = useToast();
  const [rows, setRows] = useState<LiveRow[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [skew, setSkew] = useState(0);
  const [now, setNow] = useState(Date.now());
  const [run, setRun] = useState<{ id: string; session: MockSession; blocks: MockBlock[] } | null>(null);
  const [report, setReport] = useState<string | null>(null);
  const [busy, setBusy] = useState<string | null>(null);

  const load = useCallback(async () => {
    setError(null);
    try { const r = await backend.study!.live.list(); setRows(r.rows); setSkew(r.skew); } catch (e) { setError(message(e)); }
  }, []);
  useEffect(() => { if (ready && backend.study) void load(); }, [ready, profile?.id, load]);
  useEffect(() => { const i = setInterval(() => setNow(Date.now()), 1000); return () => clearInterval(i); }, []);
  useEffect(() => { if (run || report || !backend.study) return; const i = setInterval(() => void backend.study!.live.list().then(r => { setRows(r.rows); setSkew(r.skew); }, () => {}), 60_000); return () => clearInterval(i); }, [run, report]);
  const focus = !!run;
  useEffect(() => { onFocus(focus); return () => onFocus(false); }, [focus, onFocus]);
  useEffect(() => { window.scrollTo({ top: 0 }); }, [focus, report]);

  const enter = useCallback(async (id: string, quiet = false) => {
    setBusy(id);
    try {
      const p = await backend.study!.live.open(id);
      if (p.submitted) { await load(); return; }
      const own = read<Saved | null>(KEY(id), null);
      setRun({ id, blocks: p.blocks, session: { id: `live-${id}`, kind: 'live', title: p.title, variantId: null, refs: p.refs, answers: { ...p.answers, ...own?.answers }, flags: own?.flags ?? [], index: Math.min(own?.index ?? 0, p.refs.length - 1), startedAt: +new Date(p.starts) - p.skew, endsAt: +new Date(p.ends) - p.skew } });
    } catch (e) { if (!quiet) toast.error(e); throw e; } finally { setBusy(null); }
  }, [load, toast]);
  const join = async (r: LiveRow) => {
    setBusy(r.id);
    try {
      if (!r.me) await backend.study!.live.join(r.id);
      if (+new Date(r.starts) <= Date.now() + skew) await enter(r.id, true);
      else { toast.ok('Yozildingiz. Boshlanganda shu sahifa o‘zi ochadi.'); await load(); }
    } catch (e) { toast.error(e); } finally { setBusy(null); }
  };

  // vaqt kelganda o‘zi ochiladi; hamma bir lahzada so‘ramasligi uchun 2 soniyagacha tasodifiy kechikish
  const t = now + skew;
  const due = !run && !report ? rows?.find(r => r.me && !r.submitted && +new Date(r.starts) <= t && +new Date(r.ends) > t && t - +new Date(r.starts) < 15_000) : undefined;
  const tried = useRef<string | null>(null);
  useEffect(() => {
    if (!due || tried.current === due.id) return;
    tried.current = due.id;
    setTimeout(() => { enter(due.id, true).catch(() => {}); }, 400 + Math.random() * 2000);
  }, [due, enter]);

  if (!backend.study) return <section><SectionTitle title="Jonli mock">Jonli mock asosiy saytda ishlaydi.</SectionTitle></section>;
  if (run) return <LiveRun key={run.id} {...run} seed={profile?.id ?? run.id} onChange={f => setRun(r => r && { ...r, session: f(r.session) })} onDone={() => { write(KEY(run.id), null); setRun(null); toast.ok('Ishingiz qabul qilindi'); void load(); }} onPause={() => { setRun(null); void load(); }} />;
  if (report) return <LiveResults id={report} onBack={() => { setReport(null); void load(); }} onTopic={onTopic} onAuth={onAuth} />;

  const active = rows?.filter(r => +new Date(r.ends) > t).reverse() ?? [], past = rows?.filter(r => +new Date(r.ends) <= t) ?? [];
  return (
    <section className="mx-auto max-w-3xl">
      <Back onClick={() => onTab('bosh')} />
      <SectionTitle title="Jonli mock">Hamma bir vaqtda boshlaydi va bir vaqtda tugatadi. Oxirida Milliy sertifikatdagidek Rash bali, daraja va umumiy reyting chiqadi. Imtihon paytida sahifadan chiqmang: chiqishlar o‘qituvchingizga ko‘rinadi.</SectionTitle>
      {ready && !profile ? <NeedAuth text="Jonli mockda qatnashish uchun hisobingizga kiring." onAuth={onAuth} /> : error ? <LoadError text={error} onRetry={load} /> : !rows ? <RowSkeletons n={3} h="h-28" /> : (
        <>
          {!active.length && <Empty title="Hozircha jonli mock e’lon qilinmagan"><p>Vaqti belgilansa, shu yerda va bosh sahifada chiqadi.</p></Empty>}
          <ul className="space-y-4">{active.map(r => {
            const wait = +new Date(r.starts) - t, on = wait <= 0;
            return (
              <li key={r.id} data-live={r.id} className={`rounded-3xl border p-5 sm:p-7 ${on ? 'border-rose-300/50 bg-rose-500/10' : 'border-white/15 bg-white/[0.07]'}`}>
                <p className={`flex items-center gap-2 text-sm font-semibold ${on ? 'text-rose-200' : 'text-cyan-300'}`}><Radio size={16} aria-hidden />{on ? 'Hozir ketmoqda' : when(r.starts, t)}{r.group && ` · ${r.group}`}</p>
                <h2 className="mt-2 text-2xl font-extrabold tracking-tight">{r.title}</h2>
                <p className="mt-1 flex flex-wrap gap-x-4 text-[15px]"><span>{left(+new Date(r.ends) - +new Date(r.starts))}</span><span className="flex items-center gap-1.5"><Users size={15} aria-hidden />{r.joined} kishi yozilgan</span></p>
                <p className="mt-4 text-sm">{on ? 'Tugashiga qoldi' : 'Boshlanishiga qoldi'}</p>
                <p role="timer" className="text-4xl font-extrabold tabular-nums tracking-tight text-ink">{(on ? +new Date(r.ends) - t : wait) > 864e5 ? left(wait) : hms(Math.max(0, Math.ceil((on ? +new Date(r.ends) - t : wait) / 1000)))}</p>
                {r.submitted ? <p className="mt-4 rounded-2xl bg-emerald-500/15 px-4 py-3 text-emerald-200">Ishingiz qabul qilindi. Natija va reyting vaqt tugagach chiqadi.</p>
                  : on ? <button type="button" className="btn-cta mt-5 h-[52px] w-full sm:w-auto sm:px-8" disabled={busy === r.id} onClick={() => join(r)}>{r.me ? 'Davom ettirish' : 'Kirish'}</button>
                  : r.me ? <p className="mt-4 rounded-2xl bg-cyan-400/15 px-4 py-3 text-cyan-100">Yozilgansiz. Boshlanganda shu sahifa imtihonni o‘zi ochadi.</p>
                  : <button type="button" className="btn-cta mt-5 h-[52px] w-full sm:w-auto sm:px-8" disabled={busy === r.id} onClick={() => join(r)}>Qatnashaman</button>}
              </li>
            );
          })}</ul>
          {past.length > 0 && (
            <div className="mt-9"><h2 className="mb-4 text-2xl font-extrabold tracking-tight">O‘tgan jonli mocklar</h2>
              <ul className="glass divide-y divide-white/10 rounded-3xl px-2">{past.map(r => (
                <li key={r.id}><button type="button" data-past={r.id} onClick={() => setReport(r.id)} className="flex min-h-16 w-full items-center gap-3 rounded-2xl px-3 py-2 text-left hover:bg-white/[0.05]">
                  <span className="min-w-0 flex-1"><b className="block truncate text-ink">{r.title}</b><span className="text-sm">{when(r.starts, t)}, {r.joined} kishi</span></span>
                  {r.score !== null ? <span className="text-right"><b className="block tabular-nums text-ink">{ball(r.score)}</b><span className="text-sm">{r.rank}-o‘rin</span></span> : <span className="text-sm font-semibold text-cyan-300">Natijalar</span>}<ChevronRight size={17} className="text-dim" aria-hidden />
                </button></li>
              ))}</ul>
            </div>
          )}
        </>
      )}
    </section>
  );
}

function LiveRun({ id, seed, session: s, blocks, onChange, onDone, onPause }: { id: string; seed: string; session: MockSession; blocks: MockBlock[]; onChange: (f: (s: MockSession) => MockSession) => void; onDone: () => void; onPause: () => void }) {
  const toast = useToast();
  const cur = useRef(s), sent = useRef<Record<string, MockAnswer>>(s.answers), at = useRef(Date.now()), end = useRef(onDone);
  cur.current = s;
  end.current = onDone;
  const change = useRef(onChange);
  change.current = onChange;
  useEffect(() => { write(KEY(id), { answers: s.answers, flags: s.flags, index: s.index } satisfies Saved); }, [id, s.answers, s.flags, s.index]);
  // javoblar serverga yozib turiladi: telefon o‘chsa ham belgilangan javoblar tekshiriladi
  useEffect(() => {
    let off = false;
    const push = async () => {
      const a = cur.current.answers;
      at.current = Date.now();
      try {
        const r = await backend.study!.live.save(id, a, false);
        if (off) return;
        sent.current = a;
        if (r.closed) return end.current();
        if (Math.abs(r.endsAt - (cur.current.endsAt ?? 0)) > 3000) change.current(x => ({ ...x, endsAt: r.endsAt }));
      } catch { /* aloqa yo‘q: keyingi safar */ }
    };
    const i = setInterval(() => { const quiet = Date.now() - at.current; if (cur.current.answers !== sent.current ? quiet > 12_000 : quiet > 45_000) void push(); }, 3000);
    const hide = () => { if (document.visibilityState === 'hidden' && cur.current.answers !== sent.current) void push(); };
    document.addEventListener('visibilitychange', hide);
    return () => { off = true; clearInterval(i); document.removeEventListener('visibilitychange', hide); };
  }, [id]);
  // boshqa ilova yoki oynaga o‘tish o‘qituvchiga ko‘rinadi
  useEffect(() => {
    let gone = 0;
    const see = () => {
      if (document.visibilityState === 'hidden') { gone = Date.now(); void backend.study!.live.away(id, 0).catch(() => {}); }
      else if (gone) { const sec = Math.max(1, (Date.now() - gone) / 1000); gone = 0; void backend.study!.live.away(id, sec).catch(() => {}); toast.error('Sahifadan chiqdingiz. Bu o‘qituvchingizga ko‘rinadi.'); }
    };
    document.addEventListener('visibilitychange', see);
    return () => document.removeEventListener('visibilitychange', see);
  }, [id, toast]);
  const live = useMemo(() => ({ blocks, seed, submit: async (x: MockSession) => { await backend.study!.live.save(id, x.answers, true); } }), [blocks, seed, id]);
  const leave = () => { void backend.study!.live.save(id, cur.current.answers, false).catch(() => {}); onPause(); };
  return <MockRunner session={s} live={live} onChange={onChange} onDone={onDone} onPause={leave} />;
}
