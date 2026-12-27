import { useCallback, useEffect, useMemo, useState } from 'react';
import { ChevronRight, Clock, FileText, Play, Shuffle, Target } from 'lucide-react';
import { LoadError } from '@/components/ui/LoadError';
import { Modal } from '@/components/ui/Modal';
import { SectionTitle } from '@/components/ui/SectionTitle';
import { Select } from '@/components/ui/Field';
import { Segmented } from '@/components/ui/Segmented';
import { RowSkeletons } from '@/components/ui/Skeleton';
import { useToast } from '@/components/ui/Toast';
import { draft, hms, mixedRefs, newSession, progress, refKey, spent, topicRefs, type MockAttempt, type MockBlock, type MockGrade, type MockSession, type MockTopic, type MockVariant } from '@/lib/mock';
import { date } from '@/lib/text';
import { backend, message } from '@/services/backend';
import { useApp } from '@/store/AppStore';
import { MockResults, type MockReport } from './MockResults';
import { MockRunner } from './MockRunner';

type Setup = { kind: 'variant'; v: MockVariant; task?: MockTask } | { kind: 'mixed' };
/** o‘qituvchi bergan mock: variant tanlangan, tartib belgilangan */
export interface MockTask { id: string; variantId: number; title: string; timed: boolean }

/** Milliy sertifikat bo‘limi: variant tanlash, imtihon, natija */
export function MockSection({ onFocus, onAuth, onTopic, task, onTaskOpen }: { onFocus: (on: boolean) => void; onAuth: () => void; onTopic: (slug: string) => void; task: MockTask | null; onTaskOpen: () => void }) {
  const { profile, ready } = useApp();
  const toast = useToast();
  const [data, setData] = useState<{ variants: MockVariant[]; topics: MockTopic[] } | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [history, setHistory] = useState<MockAttempt[]>([]);
  const [session, setSession] = useState<MockSession | null>(() => draft.get());
  const [running, setRunning] = useState(false);
  const [report, setReport] = useState<MockReport | null>(null);
  const [setup, setSetup] = useState<Setup | null>(null);
  const [year, setYear] = useState(0);
  const [topic, setTopic] = useState('');
  const [count, setCount] = useState<5 | 10 | 20 | 40>(10);
  const [opening, setOpening] = useState<string | null>(null);

  const load = useCallback(async () => {
    setError(null);
    try {
      const variants = (await backend.mock!.variants()).filter(v => v.published);
      setData({ variants, topics: variants[0] ? await backend.mock!.topics(variants[0].id) : [] });
    } catch (e) { setError(message(e)); }
  }, []);
  useEffect(() => { if (backend.mock) void load(); }, [load]);
  const refresh = useCallback(() => backend.mock?.history().then(setHistory, () => {}), []);
  useEffect(() => { if (ready) void refresh(); }, [ready, profile?.id, refresh]);
  useEffect(() => { draft.set(session); }, [session]);
  const focus = running && !!session;
  useEffect(() => { onFocus(focus); return () => onFocus(false); }, [focus, onFocus]);
  useEffect(() => { window.scrollTo({ top: 0 }); }, [focus, report]); // qavs shart: scrollTo Promise qaytarishi mumkin

  useEffect(() => {
    if (!task || !data) return;
    const v = data.variants.find(x => x.id === task.variantId);
    if (v) { setReport(null); setSetup({ kind: 'variant', v, task }); } else toast.error('Bu variant hozir yopiq. O‘qituvchingizga ayting.');
    onTaskOpen();
  }, [task, data, onTaskOpen, toast]);

  const best = useMemo(() => {
    const m = new Map<number, MockAttempt>();
    for (const a of history) if (a.variantId && (m.get(a.variantId)?.correct ?? -1) < a.correct) m.set(a.variantId, a);
    return m;
  }, [history]);
  const change = useCallback((f: (s: MockSession) => MockSession) => setSession(s => s && f(s)), []);
  const begin = (s: MockSession) => { setSetup(null); setReport(null); setSession(s); setRunning(true); };
  const finish = useCallback((s: MockSession, blocks: MockBlock[], grade: MockGrade | null) => {
    if (!grade) return;
    setReport({ title: s.title, kind: s.kind, refs: s.refs, answers: s.answers, seconds: spent(s), grade, blocks, saved: !!profile });
    setSession(null);
    setRunning(false);
    void refresh();
  }, [profile, refresh]);

  if (!backend.mock) return <section><SectionTitle title="Mock imtihon">Milliy sertifikat variantlari asosiy saytda ishlaydi.</SectionTitle><a className="btn-cta" href="https://ms-mock-math.github.io/ms-math/#mock">Asosiy saytni ochish</a></section>;
  if (focus) return <MockRunner key={session.id} session={session} onChange={change} onDone={finish} onPause={() => setRunning(false)} onDrop={() => { setSession(null); setRunning(false); }} />;
  if (report) return <MockResults report={report} onBack={() => setReport(null)} onAuth={onAuth} onTopic={onTopic} />;

  const start = (timed: boolean) => {
    if (!data || !setup) return;
    const slots = data.topics.map(t => t.slot);
    begin(newSession(setup.kind === 'variant'
      ? { kind: 'variant', title: setup.v.title, taskId: setup.task?.id, variantId: setup.v.id, refs: slots.map(s => [setup.v.id, s]) }
      : { kind: 'mixed', title: 'Aralash mock', variantId: null, refs: mixedRefs(data.variants.map(v => v.id), slots) }, timed));
  };
  const practice = () => {
    const t = data?.topics.find(x => String(x.slot) === (topic || String(data.topics[0]?.slot)));
    if (t && data) begin(newSession({ kind: 'topic', title: `${t.slot === 33 ? '33–35' : t.slot}-topshiriq: ${t.topic}`, variantId: null, refs: topicRefs(data.variants.map(v => v.id), t.slot, count) }, false));
  };
  const open = async (a: MockAttempt) => {
    setOpening(a.id);
    try {
      const r = await backend.mock!.review(a.id);
      setReport({ title: a.title, kind: a.kind, refs: r.refs, answers: r.answers, grade: r.grade, seconds: a.seconds, blocks: r.content, saved: true });
    } catch (e) { toast.error(e); } finally { setOpening(null); }
  };
  const years = [...new Set(data?.variants.map(v => Number(v.heldOn?.slice(0, 4) ?? 0)))].filter(Boolean);
  const list = data?.variants.filter(v => !year || v.heldOn?.startsWith(String(year))) ?? [];

  return (
    <section>
      <SectionTitle title="Milliy sertifikat: mock imtihon">45 topshiriq, 150 daqiqa. Oldingi yillarda tushgan variantlarni yeching, javoblarni shu yerda belgilang, natija darhol tekshiriladi.</SectionTitle>
      {session && <Resume s={session} onGo={() => { setReport(null); setRunning(true); }} />}
      {error ? <LoadError text={error} onRetry={load} /> : !data ? <RowSkeletons /> : !data.variants.length ? <p className="glass rounded-3xl p-8 text-center">Variantlar tez orada qo‘shiladi.</p> : (
        <>
          <div className="grid gap-4 lg:grid-cols-2">
            <div className="glass flex flex-col rounded-3xl p-5 sm:p-6">
              <Shuffle size={24} className="text-cyan-300" aria-hidden /><h2 className="mt-3 text-xl font-bold">Aralash mock</h2>
              <p className="mt-1.5 flex-1 leading-relaxed">Har bir topshiriq {data.variants.length} ta variantdan tasodifiy olinadi. Har safar yangi imtihon chiqadi.</p>
              <button type="button" className="btn-cta mt-5" onClick={() => setSetup({ kind: 'mixed' })}><Play size={16} fill="currentColor" />Boshlash</button>
            </div>
            <div className="glass rounded-3xl p-5 sm:p-6">
              <Target size={24} className="text-cyan-300" aria-hidden /><h2 className="mt-3 text-xl font-bold">Bitta topshiriq turi bo‘yicha mashq</h2>
              <Select label="Topshiriq" hideLabel value={topic || String(data.topics[0]?.slot ?? '')} onChange={setTopic} className="mt-3">{data.topics.map(t => <option key={t.slot} value={t.slot}>{t.slot === 33 ? '33–35' : t.slot}. {t.topic}</option>)}</Select>
              <div className="mt-3 grid gap-3 sm:grid-cols-[1fr_auto]"><Segmented label="Savollar soni" hideLabel value={count} onChange={setCount} options={([5, 10, 20, 40] as const).map(v => ({ value: v, label: String(v), disabled: v > 5 && v > data.variants.length }))} /><button type="button" className="btn-glass min-h-[54px]" onClick={practice}>Mashq qilish</button></div>
            </div>
          </div>

          <div className="mb-4 mt-9 flex flex-wrap items-center justify-between gap-3">
            <h2 className="text-2xl font-extrabold tracking-tight">Tushgan variantlar</h2>
            {years.length > 1 && <Segmented label="Yil" hideLabel value={year} onChange={setYear} options={[{ value: 0, label: 'Barcha' }, ...years.map(y => ({ value: y, label: String(y) }))]} />}
          </div>
          <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {list.map(v => {
              const b = best.get(v.id);
              return (
                <li key={v.id}><button type="button" data-variant={v.id} onClick={() => setSetup({ kind: 'variant', v })} className="glass lift flex min-h-[76px] w-full items-center gap-3.5 rounded-3xl p-4 text-left">
                  <span className="grid size-11 shrink-0 place-items-center rounded-2xl bg-white/[0.08] text-cyan-300"><FileText size={20} aria-hidden /></span>
                  <span className="min-w-0 flex-1"><b className="block leading-snug text-ink">{v.title}</b><span className={`text-sm ${b ? 'text-emerald-300' : 'text-dim'}`}>{b ? `Eng yaxshi: ${b.correct} / ${b.total}` : '45 topshiriq'}</span></span>
                  <ChevronRight size={18} className="shrink-0 text-dim" aria-hidden />
                </button></li>
              );
            })}
          </ul>

          {history.length > 0 && (
            <div className="mt-9">
              <h2 className="mb-4 text-2xl font-extrabold tracking-tight">Natijalarim</h2>
              <ul className="glass divide-y divide-white/10 rounded-3xl px-2">
                {history.slice(0, 20).map(a => (
                  <li key={a.id}><button type="button" disabled={opening === a.id} onClick={() => open(a)} className="flex min-h-14 w-full items-center gap-3 rounded-2xl px-3 py-2 text-left hover:bg-white/[0.05]">
                    <span className="min-w-0 flex-1"><span className="block truncate font-semibold text-ink">{a.title}</span><span className="text-sm text-dim">{date(a.at)}, {hms(a.seconds)}</span></span>
                    <b className="tabular-nums text-ink">{a.correct}<span className="font-medium text-dim"> / {a.total}</span></b><ChevronRight size={17} className="text-dim" aria-hidden />
                  </button></li>
                ))}
              </ul>
            </div>
          )}
        </>
      )}
      <Modal open={!!setup} onClose={() => setSetup(null)} title={setup?.kind === 'variant' ? setup.v.title : 'Aralash mock'} subtitle="32 ta test, 3 ta moslashtirish, 10 ta ochiq savol">
        <StartForm key={setup?.kind === 'variant' ? setup.task?.id : ''} fixed={setup?.kind === 'variant' ? setup.task : undefined} onStart={start} guest={!profile} replace={!!session} />
      </Modal>
    </section>
  );
}

function StartForm({ onStart, guest, replace, fixed }: { onStart: (timed: boolean) => void; guest: boolean; replace: boolean; fixed: MockTask | undefined }) {
  const [timed, setTimed] = useState(fixed && !fixed.timed ? 0 : 1);
  return (
    <div className="space-y-5">
      {fixed ? <p className="leading-relaxed">Vazifa: {fixed.title}. {fixed.timed ? 'Ishlash vaqti 2 soat 30 daqiqa, boshlangach to‘xtamaydi.' : 'Vaqt cheklanmagan.'}</p> : <Segmented label="Tartib" value={timed} onChange={setTimed} options={[{ value: 1, label: 'Imtihon, 2:30 soat' }, { value: 0, label: 'Vaqtsiz' }]} hint={timed ? 'Vaqt tugaganda ish o‘zi topshiriladi. Sahifani yopsangiz ham vaqt ketaveradi.' : 'Shoshilmay yeching, istagan payt davom ettirasiz.'} />}
      {replace && <p className="rounded-2xl border border-amber-300/30 bg-amber-300/10 px-4 py-3 text-[15px] text-amber-100">Tugallanmagan imtihoningiz bor. Yangisini boshlasangiz, uning javoblari o‘chadi.</p>}
      {guest && <p className="text-[15px]">Natijangiz saqlanishi uchun avval hisobingizga kiring. Mehmon ham yecha oladi, lekin natija saqlanmaydi.</p>}
      <button type="button" className="btn-cta h-[52px] w-full text-base" onClick={() => onStart(timed === 1)}><Play size={17} fill="currentColor" />Boshlash</button>
    </div>
  );
}

function Resume({ s, onGo }: { s: MockSession; onGo: () => void }) {
  const [now, setNow] = useState(Date.now());
  useEffect(() => { const i = setInterval(() => setNow(Date.now()), 1000); return () => clearInterval(i); }, []);
  const left = s.endsAt === null ? null : Math.max(0, Math.ceil((s.endsAt - now) / 1000));
  return (
    <div className="mb-5 flex flex-wrap items-center gap-4 rounded-3xl border border-cyan-300/40 bg-cyan-400/10 p-5" key={refKey(s.refs[0]!)}>
      <Clock size={24} className="shrink-0 text-cyan-300" aria-hidden />
      <p className="min-w-0 flex-1 basis-56"><b className="text-ink">{s.title}: tugallanmagan</b><br /><span className="tabular-nums">{progress(s).done} / {progress(s).total} javob. {left === null ? 'Vaqtsiz.' : left ? `Qolgan vaqt ${hms(left)}` : 'Vaqt tugadi.'}</span></p>
      <button type="button" className="btn-cta max-sm:w-full" onClick={onGo}>{left === 0 ? 'Natijani ko‘rish' : 'Davom ettirish'}</button>
    </div>
  );
}
