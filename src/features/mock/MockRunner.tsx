import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ArrowLeft, ArrowRight, Bookmark, Clock, LayoutGrid, X } from 'lucide-react';
import { ReportButton } from '@/components/ReportButton';
import { LoadError } from '@/components/ui/LoadError';
import { Modal } from '@/components/ui/Modal';
import { Bone } from '@/components/ui/Skeleton';
import { useToast } from '@/components/ui/Toast';
import { hms, label, progress, refKey, spent, state, type MockAnswer, type MockBlock, type MockGrade, type MockSession } from '@/lib/mock';
import { backend, message } from '@/services/backend';
import { MockBlockView } from './MockBlockView';

interface Props {
  session: MockSession;
  onChange: (f: (s: MockSession) => MockSession) => void;
  /** jonli mockda natija darhol chiqmaydi: g = null */
  onDone: (s: MockSession, blocks: MockBlock[], g: MockGrade | null) => void;
  onPause: () => void;
  onDrop?: () => void;
  /** jonli mock: savollar tayyor, javoblar jonli mock jadvaliga yoziladi */
  live?: { blocks: MockBlock[]; seed: string; submit: (s: MockSession) => Promise<void> };
}

export function MockRunner({ session: s, onChange, onDone, onPause, onDrop, live }: Props) {
  const toast = useToast();
  const [blocks, setBlocks] = useState<MockBlock[] | null>(live?.blocks ?? null);
  const [error, setError] = useState<string | null>(null);
  const [sheet, setSheet] = useState(false);
  const [ask, setAsk] = useState<'finish' | 'leave' | null>(null);
  const [sending, setSending] = useState(false);
  const [over, setOver] = useState(() => s.endsAt !== null && Date.now() >= s.endsAt);
  const now = useRef(s);
  now.current = s;

  const load = useCallback(() => {
    if (live) return;
    setError(null);
    backend.mock!.blocks(s.refs).then(b => (b.length ? setBlocks(b) : setError('Bu variant topilmadi. U o‘chirilgan bo‘lishi mumkin.')), e => setError(message(e)));
  }, [s.refs, live]);
  useEffect(load, [load]);

  const busy = useRef(false);
  const submit = useCallback(async () => {
    if (busy.current || !blocks) return;
    busy.current = true;
    setSending(true);
    setAsk(null);
    try {
      if (live) { await live.submit(now.current); onDone(now.current, blocks, null); } else onDone(now.current, blocks, await backend.mock!.submit(now.current));
    } catch (e) {
      toast.error(`${message(e)} Javoblaringiz saqlangan, qayta yuboring.`);
    } finally {
      busy.current = false;
      setSending(false);
    }
  }, [blocks, onDone, toast, live]);
  // vaqt tugaganda o‘zi topshiriladi
  useEffect(() => { if (over && blocks) void submit(); }, [over, blocks]); // eslint-disable-line react-hooks/exhaustive-deps

  const byRef = useMemo(() => new Map(blocks?.map(b => [`${b.variantId}:${b.slot}`, b])), [blocks]);
  const r = s.refs[s.index]!, block = byRef.get(refKey(r));
  const { done, total } = progress(s), left = total - done;
  const go = (i: number) => { onChange(x => ({ ...x, index: i })); setSheet(false); window.scrollTo({ top: 0 }); };
  const answer = (id: string, a: MockAnswer) => !over && onChange(x => ({ ...x, answers: { ...x.answers, [id]: a } }));
  const flagged = s.flags.includes(refKey(r));
  const flag = () => onChange(x => ({ ...x, flags: flagged ? x.flags.filter(k => k !== refKey(r)) : [...x.flags, refKey(r)] }));
  const last = s.index === s.refs.length - 1;

  const grid = (
    <>
      <div className="grid grid-cols-7 gap-1.5 sm:grid-cols-9 lg:grid-cols-5">
        {s.refs.map((x, i) => {
          const st = state(s, x), on = i === s.index, mark = s.flags.includes(refKey(x)), l = label(s, x, i);
          return (
            <button key={refKey(x)} type="button" onClick={() => go(i)} aria-current={on || undefined} aria-label={`${l}-topshiriq${st === 2 ? ', javob berilgan' : st ? ', qisman' : ''}${mark ? ', belgilangan' : ''}`} className={`relative min-h-11 rounded-xl border text-sm font-bold tabular-nums transition-colors ${l.length > 2 ? 'col-span-2' : ''} ${st === 2 ? 'border-cyan-400/60 bg-cyan-500/30 text-ink' : st ? 'border-cyan-400/60 bg-white/[0.06] text-ink' : 'border-white/15 bg-white/[0.05] text-body hover:border-white/35'} ${on ? 'ring-2 ring-white/80' : ''}`}>
              {l}{mark && <span aria-hidden className="absolute -right-1 -top-1 size-3 rounded-full bg-amber-300" />}
            </button>
          );
        })}
      </div>
      <p className="mt-3 flex flex-wrap gap-x-4 gap-y-1 text-sm text-dim"><span><i className="mr-1.5 inline-block size-2.5 rounded bg-cyan-400" />javob bor: {done}</span><span><i className="mr-1.5 inline-block size-2.5 rounded border border-white/40" />qoldi: {left}</span>{s.flags.length > 0 && <span><i className="mr-1.5 inline-block size-2.5 rounded-full bg-amber-300" />belgilangan: {s.flags.length}</span>}</p>
      <button type="button" className="btn-cta mt-4 w-full" disabled={sending || !blocks} onClick={() => { setSheet(false); setAsk('finish'); }}>{live ? 'Ishni topshirish' : 'Yakunlash va tekshirish'}</button>
    </>
  );

  return (
    <div className="mx-auto flex min-h-dvh max-w-6xl flex-col px-3 sm:px-5">
      <header className="sticky top-0 z-20 pt-3">
        <div className="glass-strong flex items-center gap-3 rounded-[26px] p-2.5">
          <button type="button" className="btn-icon" onClick={() => setAsk('leave')} aria-label="Imtihondan chiqish"><X size={18} /></button>
          <div className="min-w-0 flex-1"><p className="truncate text-sm text-body">{s.title}</p><p className="font-bold tabular-nums text-ink">{done} <span className="font-medium text-dim">/ {total} javob</span></p></div>
          <Timer session={s} onEnd={() => setOver(true)} />
        </div>
      </header>
      <div className="grid flex-1 gap-6 py-6 lg:grid-cols-[1fr_300px]">
        <main className="min-w-0">
          {error ? <LoadError text={error} onRetry={load} /> : over ? (
            <div role="alert" className="glass rounded-3xl p-8 text-center"><h1 className="text-xl font-bold">Vaqt tugadi</h1><p className="mt-2">{sending ? 'Javoblaringiz tekshirilmoqda.' : 'Javoblaringiz saqlangan. Natijani ko‘rish uchun yuboring.'}</p><button type="button" className="btn-cta mt-5" disabled={sending || !blocks} onClick={submit}>Yuborish</button></div>
          ) : !blocks ? <div role="status" aria-label="Yuklanmoqda" className="space-y-4"><Bone className="h-7 w-28" /><Bone className="h-8 w-full" /><Bone className="h-8 w-2/3" /><div className="grid gap-3 pt-3 sm:grid-cols-2">{[0, 1, 2, 3].map(i => <Bone key={i} className="h-16 rounded-[20px]" />)}</div></div> : (
            <>
              <div className="mb-3 flex items-center justify-between gap-3">
                <p className="min-w-0 text-sm text-dim"><b className="text-base text-ink">{label(s, r, s.index)}-topshiriq</b>{block && ` · ${block.topic}`}</p>
                <button type="button" onClick={flag} aria-pressed={flagged} className={`flex min-h-11 shrink-0 items-center gap-1.5 rounded-2xl px-3 text-sm font-semibold ${flagged ? 'bg-amber-300/20 text-amber-200' : 'text-body hover:text-ink'}`}><Bookmark size={16} fill={flagged ? 'currentColor' : 'none'} />{flagged ? 'Belgilangan' : 'Belgilash'}</button>
              </div>
              {block ? <><MockBlockView key={refKey(r)} block={block} answers={s.answers} onAnswer={answer} seed={live?.seed} /><ReportButton key={`x${refKey(r)}`} target={{ variant: block.variantId, slot: block.slot }} className="-ml-2 mt-4" /></> : <p className="glass rounded-3xl p-6">Bu topshiriq o‘chirilgan. Keyingisiga o‘ting.</p>}
            </>
          )}
        </main>
        <aside className="hidden lg:block"><div className="glass sticky top-28 rounded-3xl p-4"><h2 className="mb-3 font-bold">Javoblar varag‘i</h2>{grid}</div></aside>
      </div>
      {!over && (
        <footer className="sticky bottom-0 z-20 pb-3">
          <div className="glass-strong flex items-center gap-2 rounded-[26px] p-2.5">
            <button type="button" className="btn-glass h-[52px] px-4" disabled={!s.index} onClick={() => go(s.index - 1)} aria-label="Oldingi"><ArrowLeft size={18} /></button>
            <button type="button" className="btn-glass h-[52px] flex-1 lg:hidden" onClick={() => setSheet(true)}><LayoutGrid size={17} />Varaq</button>
            <span className="hidden flex-1 lg:block" />
            {last ? <button type="button" className="btn-cta h-[52px] flex-1 lg:flex-none" disabled={sending || !blocks} onClick={() => setAsk('finish')}>Yakunlash</button> : <button type="button" className="btn-cta h-[52px] flex-1 lg:flex-none" onClick={() => go(s.index + 1)}>Keyingi<ArrowRight size={17} /></button>}
          </div>
        </footer>
      )}
      <Modal open={sheet} onClose={() => setSheet(false)} title="Javoblar varag‘i">{grid}</Modal>
      <Modal open={ask === 'finish'} onClose={() => setAsk(null)} title="Ishni topshirasizmi?" subtitle={left ? `${left} ta topshiriq to‘liq bajarilmagan. Topshirgandan keyin javobni o‘zgartirib bo‘lmaydi.` : 'Hamma topshiriqqa javob berdingiz.'}>
        <div className="grid grid-cols-2 gap-3"><button type="button" className="btn-glass" onClick={() => setAsk(null)}>Davom etish</button><button type="button" className="btn-cta" onClick={submit}>Topshirish</button></div>
      </Modal>
      <Modal open={ask === 'leave'} onClose={() => setAsk(null)} title="Imtihondan chiqasizmi?" subtitle={live ? 'Vaqt to‘xtamaydi. Qaytib kirmasangiz, belgilagan javoblaringiz vaqt tugaganda tekshiriladi.' : s.endsAt ? 'Javoblaringiz saqlanadi, lekin vaqt to‘xtamaydi.' : 'Javoblaringiz saqlanadi, istagan payt davom etasiz.'}>
        <div className="grid gap-3"><button type="button" className="btn-cta" onClick={() => setAsk(null)}>Davom etish</button><button type="button" className="btn-glass" onClick={onPause}>Saqlab chiqish</button>{onDrop && <button type="button" className="btn text-rose-300 hover:text-rose-200" onClick={onDrop}>Javoblarni o‘chirib chiqish</button>}</div>
      </Modal>
    </div>
  );
}

function Timer({ session: s, onEnd }: { session: MockSession; onEnd: () => void }) {
  const calc = () => (s.endsAt === null ? spent(s) : Math.max(0, Math.ceil((s.endsAt - Date.now()) / 1000)));
  const [t, setT] = useState(calc);
  const end = useRef(onEnd);
  end.current = onEnd;
  useEffect(() => {
    let fired = false;
    const tick = () => { const v = calc(); setT(v); if (s.endsAt !== null && !v && !fired) { fired = true; end.current(); } };
    tick();
    const i = setInterval(tick, 500);
    return () => clearInterval(i);
  }, [s.id, s.endsAt]); // eslint-disable-line react-hooks/exhaustive-deps
  const low = s.endsAt !== null && t <= 600;
  return <div role="timer" aria-label={s.endsAt === null ? 'O‘tgan vaqt' : 'Qolgan vaqt'} className={`flex min-h-11 items-center gap-2 rounded-2xl border px-3 text-lg font-bold tabular-nums ${low ? 'border-rose-400/50 bg-rose-500/15 text-rose-200' : 'border-white/10 bg-black/25 text-ink'}`}><Clock size={17} aria-hidden />{hms(t)}</div>;
}
