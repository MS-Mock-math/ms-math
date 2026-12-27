import { useCallback, useEffect, useMemo, useState } from 'react';
import { ArrowLeft, Check, ChevronRight, Copy, Download, Plus, Trash2, UserMinus } from 'lucide-react';
import { Confirm } from '@/components/ui/Confirm';
import { Field, Select } from '@/components/ui/Field';
import { LoadError } from '@/components/ui/LoadError';
import { MathText } from '@/components/ui/MathText';
import { Segmented } from '@/components/ui/Segmented';
import { RowSkeletons } from '@/components/ui/Skeleton';
import { useToast } from '@/components/ui/Toast';
import { download } from '@/lib/download';
import { groupUrl } from '@/lib/links';
import type { MockVariant } from '@/lib/mock';
import { csv, localInput, when } from '@/lib/study';
import { backend, message } from '@/services/backend';
import { useApp } from '@/store/AppStore';
import type { Group, Member, Task, TaskResult } from '@/services/study';
import type { LevelChoice } from '@/types';
import { TopicOptions } from './TopicOptions';

export function Groups() {
  const toast = useToast();
  const [list, setList] = useState<Group[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [name, setName] = useState('');
  const [open, setOpen] = useState<string | null>(null);
  const load = useCallback(() => { setError(null); return backend.study!.groups.list().then(setList, e => setError(message(e))); }, []);
  useEffect(() => { if (backend.study) void load(); }, [load]);
  if (!backend.study) return <p className="glass rounded-3xl p-8 text-center">Guruhlar Supabase ulangan saytda ishlaydi.</p>;
  if (error) return <LoadError text={error} onRetry={load} />;
  if (!list) return <RowSkeletons n={4} />;
  const g = list.find(x => x.id === open);
  if (g) return <GroupView g={g} onBack={() => setOpen(null)} onRemoved={() => { setOpen(null); void load(); }} />;
  const add = async () => { try { await backend.study!.groups.create(name.trim()); setName(''); toast.ok('Guruh ochildi'); await load(); } catch (e) { toast.error(e); } };
  return (
    <div className="space-y-4">
      <form className="glass flex flex-wrap items-end gap-3 rounded-3xl p-5" onSubmit={e => { e.preventDefault(); void add(); }}><Field label="Yangi guruh" className="flex-1 basis-56" value={name} maxLength={60} placeholder="Masalan: 11-A, dushanba 15:00" onChange={e => setName(e.target.value)} /><button type="submit" className="btn-cta max-sm:w-full" disabled={!name.trim()}><Plus size={18} />Guruh ochish</button></form>
      {list.length ? <ul className="glass divide-y divide-white/10 rounded-3xl px-2">{list.map(x => <li key={x.id}><button type="button" onClick={() => setOpen(x.id)} className="flex min-h-16 w-full items-center gap-3 rounded-2xl px-3 text-left hover:bg-white/[0.05]"><b className="min-w-0 flex-1 truncate text-ink">{x.name}</b><span className="font-bold tracking-[0.15em] text-cyan-300">{x.code}</span><ChevronRight size={17} className="text-dim" aria-hidden /></button></li>)}</ul>
        : <p className="glass rounded-3xl p-6 text-center">Guruh oching va kodini o‘quvchilarga bering. Ular saytda «Vazifalar» bo‘limiga shu kodni yozib qo‘shiladi.</p>}
    </div>
  );
}

function GroupView({ g, onBack, onRemoved }: { g: Group; onBack: () => void; onRemoved: () => void }) {
  const toast = useToast();
  const [data, setData] = useState<{ members: Member[]; tasks: Task[]; results: Map<string, TaskResult> } | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [form, setForm] = useState(false);
  const [ask, setAsk] = useState<{ title: string; text: string; action: string; run: () => Promise<void> } | null>(null);
  const load = useCallback(async () => {
    setError(null);
    const api = backend.study!.groups;
    try {
      const [members, all] = await Promise.all([api.members(g.id), api.tasks()]);
      const tasks = all.filter(t => t.groupId === g.id), results = await api.results(tasks.slice(0, 30).map(t => t.id));
      setData({ members, tasks, results: new Map(results.map(r => [`${r.taskId}:${r.userId}`, r])) });
    } catch (e) { setError(message(e)); }
  }, [g.id]);
  useEffect(() => { void load(); }, [load]);
  const copy = async (text: string, note: string) => { try { await navigator.clipboard.writeText(text); toast.ok(note); } catch { toast.error('Nusxalab bo‘lmadi, qo‘lda belgilab oling.'); } };
  return (
    <div className="space-y-4">
      <button type="button" onClick={onBack} className="inline-flex min-h-11 items-center gap-2 rounded-2xl pr-3 font-semibold text-body hover:text-ink"><ArrowLeft size={18} aria-hidden />Guruhlar</button>
      <div className="glass flex flex-wrap items-center gap-x-5 gap-y-3 rounded-3xl p-5">
        <div className="min-w-0 flex-1 basis-52"><h2 className="text-2xl font-extrabold tracking-tight">{g.name}</h2><p className="mt-1">Guruh kodi: <b className="tracking-[0.15em] text-cyan-300" data-code>{g.code}</b></p></div>
        <button type="button" className="btn-glass max-sm:w-full" onClick={() => copy(groupUrl(g.code), 'Taklif havolasi nusxalandi')}><Copy size={17} />Taklif havolasi</button>
        <button type="button" className="btn-icon" aria-label="Guruhni o‘chirish" onClick={() => setAsk({ title: 'Guruh o‘chirilsinmi?', text: 'Guruhning vazifalari va ularning natijalari ham o‘chadi. O‘quvchilar hisobi qoladi.', action: 'O‘chirish', run: async () => { await backend.study!.groups.remove(g.id); onRemoved(); } })}><Trash2 size={18} /></button>
      </div>
      {error ? <LoadError text={error} onRetry={load} /> : !data ? <RowSkeletons n={4} /> : (
        <>
          {form ? <TaskForm groupId={g.id} onClose={() => setForm(false)} onDone={() => { setForm(false); void load(); }} /> : <button type="button" className="btn-cta h-[52px] w-full" onClick={() => setForm(true)}><Plus size={18} />Vazifa berish</button>}
          {data.tasks.slice(0, 30).map((t, i) => <TaskCard key={t.id} t={t} startOpen={i === 0} members={data.members} results={data.results} onRemove={() => setAsk({ title: 'Vazifa o‘chirilsinmi?', text: 'Vazifa o‘quvchilardan ham yo‘qoladi. Ularning test natijalari saqlanib qoladi.', action: 'O‘chirish', run: async () => { await backend.study!.groups.removeTask(t.id); await load(); } })} />)}
          <details className="glass rounded-3xl p-4 sm:p-5" open={!data.tasks.length}><summary className="flex min-h-11 cursor-pointer items-center text-lg font-bold text-ink">O‘quvchilar: {data.members.length}</summary>
            {data.members.length ? <ul className="mt-1 divide-y divide-white/10">{data.members.map(m => <li key={m.userId} className="flex min-h-12 items-center justify-between gap-3"><span className="min-w-0 truncate text-ink">{m.name}</span><button type="button" className="grid size-11 place-items-center rounded-xl text-dim hover:text-rose-200" aria-label={`${m.name}: guruhdan chiqarish`} onClick={() => setAsk({ title: 'Guruhdan chiqarilsinmi?', text: `${m.name} bu guruh vazifalarini ko‘rmay qoladi.`, action: 'Chiqarish', run: async () => { await backend.study!.groups.kick(m); await load(); } })}><UserMinus size={17} /></button></li>)}</ul> : <p className="mt-1 leading-relaxed">Hali hech kim qo‘shilmagan. Taklif havolasini Telegram guruhingizga yuboring.</p>}
          </details>
        </>
      )}
      <Confirm open={!!ask} title={ask?.title ?? ''} text={ask?.text ?? ''} action={ask?.action ?? ''} onClose={() => setAsk(null)} onYes={async () => { const a = ask!; setAsk(null); try { await a.run(); } catch (e) { toast.error(e); } }} />
    </div>
  );
}

function TaskCard({ t, members, results, startOpen, onRemove }: { t: Task; members: Member[]; results: Map<string, TaskResult>; startOpen: boolean; onRemove: () => void }) {
  const toast = useToast();
  const due = +new Date(t.dueAt), over = due < Date.now();
  const rows = useMemo(() => members.map(m => ({ m, r: results.get(`${t.id}:${m.userId}`) })).sort((a, b) => (b.r ? b.r.score / b.r.total : -1) - (a.r ? a.r.score / a.r.total : -1)), [members, results, t.id]);
  const done = rows.filter(x => x.r).length;
  const status = (r: TaskResult | undefined) => (r ? (+new Date(r.at) > due ? 'Kechikdi' : 'Vaqtida') : over ? 'Bajarmadi' : 'Kutilmoqda');
  const save = () => download(`${t.title.replace(/\$[^$]*\$/g, ' ').replace(/[^\p{L}\d ._-]+/gu, ' ').trim()}.csv`, csv([['O‘quvchi', 'Holat', 'Birinchi natija', 'Jami', 'Eng yaxshi natija', 'Urinishlar', 'Variantni oldin yechgan', 'Topshirgan vaqti'], ...rows.map(({ m, r }) => [m.name, status(r), r?.score ?? '', r?.total ?? '', r?.best.score ?? '', r?.attempts ?? 0, r?.seen ? 'ha' : '', r ? new Date(r.at).toLocaleString('ru-RU') : ''])])).catch(toast.error);
  return (
    <details className="glass rounded-3xl p-4 sm:p-5" open={startOpen} data-report={t.id}>
      <summary className="cursor-pointer list-none"><div className="flex items-start justify-between gap-4"><div className="min-w-0"><b className="block leading-snug text-ink"><MathText>{t.title}</MathText></b><span className="text-sm">{t.kind === 'mock' ? 'Mock' : `${t.count} ta savol`}, muddati: <span className={over ? 'text-dim' : 'text-amber-200'}>{when(t.dueAt)}</span></span></div><p className="shrink-0 text-right text-xl font-extrabold tabular-nums text-ink">{done}<span className="text-base font-medium text-dim"> / {members.length}</span><span className="block text-xs font-medium text-dim">bajardi</span></p></div></summary>
      {rows.length > 0 && <p className="mt-3 text-sm text-dim">Birinchi topshirgan natija hisoblanadi.</p>}{rows.length > 0 && <ul className="mt-1 divide-y divide-white/10">{rows.map(({ m, r }) => <li key={m.userId} className="flex min-h-12 items-center gap-3"><span className="min-w-0 flex-1"><span className="block truncate text-ink">{m.name}</span>{r && (r.seen || r.attempts > 1) && <span className="block text-sm text-dim">{[r.seen && 'variantni oldin yechgan', r.attempts > 1 && `${r.attempts} urinish, eng yaxshisi ${r.best.score}/${r.best.total}`].filter(Boolean).join(', ')}</span>}</span><span className={`shrink-0 text-sm ${r ? (+new Date(r.at) > due ? 'text-amber-200' : 'text-emerald-300') : over ? 'text-rose-300' : 'text-dim'}`}>{r && <Check size={14} className="mr-1 inline" aria-hidden />}{status(r)}</span><b className="w-14 shrink-0 text-right tabular-nums text-ink">{r ? `${r.score}/${r.total}` : '–'}</b></li>)}</ul>}
      <div className="mt-3 flex gap-2"><button type="button" className="btn-glass flex-1" disabled={!rows.length} onClick={save}><Download size={17} />Jadvalni olish</button><button type="button" className="btn-icon" aria-label="Vazifani o‘chirish" onClick={onRemove}><Trash2 size={18} /></button></div>
    </details>
  );
}

function TaskForm({ groupId, onDone, onClose }: { groupId: string; onDone: () => void; onClose: () => void }) {
  const toast = useToast();
  const { topics } = useApp();
  const [kind, setKind] = useState<'quiz' | 'mock'>('quiz');
  const [topic, setTopic] = useState('');
  const [level, setLevel] = useState<LevelChoice>(0);
  const [count, setCount] = useState<5 | 10 | 15 | 20>(10);
  const [variants, setVariants] = useState<MockVariant[]>([]);
  const [variant, setVariant] = useState('');
  const [timed, setTimed] = useState(1);
  const [due, setDue] = useState(() => { const d = new Date(Date.now() + 2 * 864e5); d.setHours(22, 0, 0, 0); return localInput(+d); });
  const [busy, setBusy] = useState(false);
  useEffect(() => { backend.mock?.variants().then(v => setVariants(v.filter(x => x.published)), () => {}); }, []);
  const usable = topics?.filter(t => t.published && t.count) ?? [];
  const tp = usable.find(t => t.id === topic) ?? usable[0], vr = variants.find(v => String(v.id) === variant) ?? variants[0];
  const at = +new Date(due), bad = Number.isNaN(at) ? 'Muddatni tanlang' : at < Date.now() ? 'Muddat o‘tib ketgan' : undefined;
  const save = async () => {
    setBusy(true);
    try {
      await backend.study!.groups.addTask({ groupId, kind, topicId: kind === 'quiz' ? tp!.id : null, level, count, variantId: kind === 'mock' ? vr!.id : null, timed: timed === 1, title: kind === 'quiz' ? tp!.title : `Mock: ${vr!.title}`, dueAt: new Date(at).toISOString() });
      toast.ok('Vazifa berildi');
      onDone();
    } catch (e) { toast.error(e); } finally { setBusy(false); }
  };
  return (
    <form className="glass space-y-4 rounded-3xl p-5 sm:p-6" onSubmit={e => { e.preventDefault(); void save(); }}>
      <h3 className="text-lg font-bold">Yangi vazifa</h3>
      <Segmented label="Turi" value={kind} onChange={setKind} options={[{ value: 'quiz', label: 'Mavzu testi' }, { value: 'mock', label: 'Mock variant' }]} />
      {kind === 'quiz' ? (
        <>
          <Select label="Mavzu" value={tp?.id ?? ''} onChange={setTopic}><TopicOptions topics={usable} /></Select>
          <Segmented label="Savollar soni" value={count} onChange={setCount} options={[5, 10, 15, 20].map(n => ({ value: n as 5, label: String(n) }))} hint="Har o‘quvchiga mavzudan tasodifiy savollar tushadi" />
          <Segmented label="Qiyinlik" value={level} onChange={setLevel} options={[{ value: 0, label: 'Aralash' }, { value: 1, label: 'Oson' }, { value: 2, label: 'O‘rta' }, { value: 3, label: 'Qiyin' }]} />
        </>
      ) : <Select label="Variant" value={String(vr?.id ?? '')} onChange={setVariant}>{variants.map(v => <option key={v.id} value={v.id}>{v.title}</option>)}</Select>}
      <Segmented label="Vaqt" value={timed} onChange={setTimed} options={[{ value: 1, label: kind === 'mock' ? '2:30 soat' : 'Taymer bilan' }, { value: 0, label: 'Vaqtsiz' }]} />
      <Field label="Topshirish muddati" type="datetime-local" value={due} onChange={e => setDue(e.target.value)} error={bad} hint={bad ? undefined : when(new Date(at).toISOString())} />
      <div className="grid grid-cols-2 gap-3"><button type="button" className="btn-glass" onClick={onClose}>Bekor qilish</button><button type="submit" className="btn-cta" disabled={busy || !!bad || (kind === 'quiz' ? !tp : !vr)}>Berish</button></div>
    </form>
  );
}
