import { useCallback, useEffect, useState } from 'react';
import { Check, Clock, LogOut, Play, Users } from 'lucide-react';
import { Confirm } from '@/components/ui/Confirm';
import { LoadError } from '@/components/ui/LoadError';
import { MathText } from '@/components/ui/MathText';
import { SectionTitle } from '@/components/ui/SectionTitle';
import { RowSkeletons } from '@/components/ui/Skeleton';
import { useToast } from '@/components/ui/Toast';
import { left, when } from '@/lib/study';
import { backend, message } from '@/services/backend';
import { useApp } from '@/store/AppStore';
import type { Group, Task, TaskResult } from '@/services/study';
import type { Tab } from '@/types';
import { Back, Empty, NeedAuth } from './parts';

export function Tasks({ code, onTab, onAuth, onStart }: { code: string | undefined; onTab: (t: Tab) => void; onAuth: () => void; onStart: (t: Task) => Promise<void> | void }) {
  const { profile, ready } = useApp();
  const toast = useToast();
  const [data, setData] = useState<{ groups: Group[]; tasks: Task[]; mine: Map<string, TaskResult> } | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [text, setText] = useState(code ?? '');
  const [busy, setBusy] = useState<string | null>(null);
  const [out, setOut] = useState<Group | null>(null);
  const id = profile?.id;
  const load = useCallback(async () => {
    setError(null);
    if (!id || !backend.study) return;
    const g = backend.study.groups;
    try {
      const [groups, tasks, mine] = await Promise.all([g.list(), g.tasks(), g.mine()]);
      setData({ groups, tasks, mine: new Map(mine.map(r => [r.taskId, r])) });
    } catch (e) { setError(message(e)); }
  }, [id]);
  useEffect(() => { void load(); }, [load]);
  useEffect(() => { if (code) setText(code); }, [code]);

  const join = async () => {
    setBusy('join');
    try {
      toast.ok(`«${await backend.study!.groups.join(text)}» guruhiga qo‘shildingiz`);
      setText('');
      if (code) onTab('vazifalar');
      await load();
    } catch (e) { toast.error(e); } finally { setBusy(null); }
  };
  const start = async (t: Task) => { setBusy(t.id); try { await onStart(t); } catch (e) { toast.error(e); } finally { setBusy(null); } };
  const now = Date.now();
  const open = data?.tasks.filter(t => !data.mine.has(t.id)).sort((a, b) => +new Date(a.dueAt) - +new Date(b.dueAt)) ?? [];
  const soon = open.filter(t => +new Date(t.dueAt) > now), late = open.filter(t => +new Date(t.dueAt) <= now), done = data?.tasks.filter(t => data.mine.has(t.id)) ?? [];
  const groupName = (t: Task) => (data && data.groups.length > 1 ? data.groups.find(g => g.id === t.groupId)?.name : undefined);
  const row = (t: Task) => {
    const r = data!.mine.get(t.id), ms = +new Date(t.dueAt) - now;
    return (
      <li key={t.id} className="glass flex flex-wrap items-center gap-x-4 gap-y-3 rounded-3xl p-4 sm:p-5" data-task={t.id}>
        <div className="min-w-0 flex-1 basis-56">
          <b className="block leading-snug text-ink"><MathText>{t.title}</MathText></b>
          <p className="mt-1 flex flex-wrap gap-x-3 text-sm">{groupName(t) && <span>{groupName(t)}</span>}<span>{t.kind === 'mock' ? 'Mock, 45 topshiriq' : `${t.count} ta savol`}</span>
            {r ? <span className="text-emerald-300"><Check size={14} className="mr-1 inline" aria-hidden />{+new Date(r.at) > +new Date(t.dueAt) ? 'Kechikib topshirilgan' : 'Vaqtida topshirilgan'}</span> : <span className={ms <= 0 ? 'text-rose-300' : ms < 864e5 ? 'text-amber-200' : ''}><Clock size={14} className="mr-1 inline" aria-hidden />{ms <= 0 ? `Muddati o‘tgan: ${when(t.dueAt)}` : `${when(t.dueAt)} gacha, ${left(ms)} qoldi`}</span>}</p>
        </div>
        {r && <p className="text-right max-sm:text-left"><b className="tabular-nums text-ink">{r.score}<span className="font-medium text-dim"> / {r.total}</span></b>{r.attempts > 1 && <span className="block text-sm text-dim">eng yaxshisi {r.best.score}/{r.best.total}</span>}</p>}
        <button type="button" className={`${r ? 'btn-glass' : 'btn-cta'} max-sm:w-full`} disabled={busy === t.id} onClick={() => start(t)}>{!r && <Play size={16} fill="currentColor" />}{r ? 'Qayta yechish' : 'Boshlash'}</button>
      </li>
    );
  };
  return (
    <section>
      <Back onClick={() => onTab('bosh')} />
      <SectionTitle title="Vazifalar">O‘qituvchingiz bergan testlar va ularning muddati. O‘qituvchiga birinchi topshirgan natijangiz hisoblanadi.</SectionTitle>
      {ready && !profile ? <NeedAuth text={code ? `Guruhga qo‘shilish uchun avval hisobingizga kiring. Kod saqlanib turadi: ${code}` : 'Vazifalarni ko‘rish uchun hisobingizga kiring.'} onAuth={onAuth} /> : error ? <LoadError text={error} onRetry={load} /> : !data ? <RowSkeletons n={4} /> : (
        <div className="space-y-6">
          {(!data.groups.length || code) && (
            <form className="glass rounded-3xl p-5" onSubmit={e => { e.preventDefault(); void join(); }}>
              <label htmlFor="guruh-kodi" className="block text-lg font-bold text-ink">Guruhga qo‘shilish</label><p className="mt-1">O‘qituvchingiz bergan 6 belgili kodni yozing.</p>
              <div className="mt-3 flex gap-2"><input id="guruh-kodi" className="field min-w-0 flex-1 text-lg font-bold uppercase tracking-[0.2em]" value={text} maxLength={6} autoComplete="off" autoCapitalize="characters" onChange={e => setText(e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, ''))} /><button type="submit" className="btn-cta shrink-0" disabled={text.length !== 6 || busy === 'join'}>Qo‘shilish</button></div>
            </form>
          )}
          {soon.length > 0 && <div><h2 className="mb-3 text-xl font-extrabold tracking-tight">Bajarish kerak: {soon.length}</h2><ul className="space-y-3">{soon.map(row)}</ul></div>}
          {late.length > 0 && <div><h2 className="mb-3 text-xl font-extrabold tracking-tight">Muddati o‘tgan: {late.length}</h2><ul className="space-y-3">{late.map(row)}</ul></div>}
          {data.groups.length > 0 && !open.length && <Empty title={done.length ? 'Hamma vazifa bajarilgan' : 'Hozircha vazifa yo‘q'}><p>Yangi vazifa berilsa, shu yerda chiqadi.</p></Empty>}
          {done.length > 0 && <div><h2 className="mb-3 text-xl font-extrabold tracking-tight">Bajarilgan: {done.length}</h2><ul className="space-y-3">{done.map(row)}</ul></div>}
          {data.groups.length > 0 && (
            <div className="glass rounded-3xl p-4 sm:p-5"><h2 className="flex items-center gap-2 font-bold"><Users size={18} className="text-cyan-300" aria-hidden />Guruhlarim</h2>
              <ul className="mt-1">{data.groups.map(g => <li key={g.id} className="flex min-h-12 items-center justify-between gap-3"><span className="min-w-0 truncate text-ink">{g.name}</span><button type="button" className="flex min-h-11 items-center gap-1.5 rounded-xl px-2 text-sm text-dim hover:text-rose-200" onClick={() => setOut(g)}><LogOut size={15} aria-hidden />Chiqish</button></li>)}</ul>
              {!code && <JoinMore onJoin={async c => { setText(c); await backend.study!.groups.join(c).then(n => toast.ok(`«${n}» guruhiga qo‘shildingiz`)); setText(''); await load(); }} />}
            </div>
          )}
        </div>
      )}
      <Confirm open={!!out} title="Guruhdan chiqasizmi?" text={`«${out?.name}» vazifalari sizga ko‘rinmay qoladi. Kod bilan qayta qo‘shilishingiz mumkin.`} action="Chiqish" onClose={() => setOut(null)} onYes={async () => { const g = out!; setOut(null); try { await backend.study!.groups.leave(g.id); await load(); } catch (e) { toast.error(e); } }} />
    </section>
  );
}

function JoinMore({ onJoin }: { onJoin: (code: string) => Promise<void> }) {
  const toast = useToast();
  const [open, setOpen] = useState(false), [v, setV] = useState('');
  if (!open) return <button type="button" className="mt-1 min-h-11 font-semibold text-cyan-300 hover:text-cyan-200" onClick={() => setOpen(true)}>Yana guruhga qo‘shilish</button>;
  return <form className="mt-2 flex gap-2" onSubmit={async e => { e.preventDefault(); try { await onJoin(v); setOpen(false); setV(''); } catch (x) { toast.error(x); } }}><input className="field min-w-0 flex-1 font-bold uppercase tracking-[0.2em]" aria-label="Guruh kodi" value={v} maxLength={6} autoComplete="off" onChange={e => setV(e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, ''))} /><button type="submit" className="btn-cta shrink-0" disabled={v.length !== 6}>Qo‘shilish</button></form>;
}
