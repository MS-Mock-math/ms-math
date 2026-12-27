import { useCallback, useEffect, useState } from 'react';
import { ChevronRight, Radio, Square, Trash2 } from 'lucide-react';
import { Confirm } from '@/components/ui/Confirm';
import { Field, Select } from '@/components/ui/Field';
import { LoadError } from '@/components/ui/LoadError';
import { Segmented } from '@/components/ui/Segmented';
import { RowSkeletons } from '@/components/ui/Skeleton';
import { useToast } from '@/components/ui/Toast';
import { LiveResults } from '@/features/live/LiveResults';
import { mixedRefs, type MockVariant } from '@/lib/mock';
import { left, localInput, when } from '@/lib/study';
import { backend, message } from '@/services/backend';
import type { Group, LiveRow } from '@/services/study';

/** Keyingi butun soat, kamida 30 daqiqadan keyin */
const nextHour = () => { const d = new Date(Date.now() + 30 * 60_000); d.setMinutes(0, 0, 0); return localInput(+d + 3600_000); };

export function LiveAdmin() {
  const toast = useToast();
  const [data, setData] = useState<{ rows: LiveRow[]; skew: number; variants: MockVariant[]; groups: Group[] } | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [open, setOpen] = useState<string | null>(null);
  const [ask, setAsk] = useState<{ row: LiveRow; what: 'stop' | 'remove' } | null>(null);
  const load = useCallback(async () => {
    setError(null);
    try {
      const [l, variants, groups] = await Promise.all([backend.study!.live.list(), backend.mock!.variants(), backend.study!.groups.list()]);
      setData({ ...l, variants, groups });
    } catch (e) { setError(message(e)); }
  }, []);
  useEffect(() => { if (backend.study) void load(); }, [load]);
  if (!backend.study) return <p className="glass rounded-3xl p-8 text-center">Jonli mock Supabase ulangan saytda ishlaydi.</p>;
  if (open) return <LiveResults id={open} admin onBack={() => { setOpen(null); void load(); }} onTopic={() => {}} onAuth={() => {}} />;
  if (error) return <LoadError text={error} onRetry={load} />;
  if (!data) return <RowSkeletons n={4} />;
  const now = Date.now() + data.skew;
  return (
    <div className="space-y-4">
      {data.variants.length ? <Create variants={data.variants} groups={data.groups} onDone={load} /> : <p className="glass rounded-3xl p-6 text-center">Avval «Mock» bo‘limida variantlarni yuklang.</p>}
      {data.rows.length > 0 && (
        <ul className="glass divide-y divide-white/10 rounded-3xl px-2">{data.rows.map(r => {
          const st = +new Date(r.starts) > now ? 'soon' : +new Date(r.ends) > now ? 'on' : 'past';
          return (
            <li key={r.id} className="flex items-center gap-1 py-1">
              <button type="button" data-row={r.id} onClick={() => setOpen(r.id)} className="flex min-h-14 min-w-0 flex-1 items-center gap-3 rounded-2xl px-3 text-left hover:bg-white/[0.05]">
                <span className="min-w-0 flex-1"><b className="block truncate text-ink">{r.title}</b><span className="text-sm">{st === 'on' ? <span className="text-rose-200">Hozir ketmoqda, {left(+new Date(r.ends) - now)} qoldi</span> : when(r.starts, now)}, {r.joined} kishi{r.group && `, ${r.group}`}</span></span><ChevronRight size={17} className="shrink-0 text-dim" aria-hidden />
              </button>
              {st === 'on' && <button type="button" className="btn-icon" aria-label={`${r.title}: tugatish`} title="Tugatish" onClick={() => setAsk({ row: r, what: 'stop' })}><Square size={17} /></button>}
              <button type="button" className="btn-icon" aria-label={`${r.title}: o‘chirish`} onClick={() => setAsk({ row: r, what: 'remove' })}><Trash2 size={18} /></button>
            </li>
          );
        })}</ul>
      )}
      <Confirm open={!!ask} title={ask?.what === 'stop' ? 'Hozir tugatilsinmi?' : 'Jonli mock o‘chirilsinmi?'} text={ask?.what === 'stop' ? 'Hammaning vaqti tugaydi, shu paytgacha belgilangan javoblar tekshiriladi.' : 'Reyting va Rash ballari o‘chadi. O‘quvchilarning «Natijalarim» ro‘yxatidagi yozuvi qoladi.'} action={ask?.what === 'stop' ? 'Tugatish' : 'O‘chirish'} onClose={() => setAsk(null)}
        onYes={async () => { const a = ask!; setAsk(null); try { await (a.what === 'stop' ? backend.study!.live.stop(a.row.id) : backend.study!.live.remove(a.row.id)); toast.ok(a.what === 'stop' ? 'Jonli mock tugatildi' : 'O‘chirildi'); } catch (e) { toast.error(e); } await load(); }} />
    </div>
  );
}

function Create({ variants, groups, onDone }: { variants: MockVariant[]; groups: Group[]; onDone: () => void }) {
  const toast = useToast();
  const [title, setTitle] = useState('Jonli mock');
  const hidden = variants.filter(v => !v.published), open = variants.filter(v => v.published);
  const [variant, setVariant] = useState(hidden.length ? 'hidden' : 'mixed');
  const [group, setGroup] = useState('');
  const [at, setAt] = useState(nextHour);
  const [minutes, setMinutes] = useState(150);
  const [busy, setBusy] = useState(false);
  const picked = variants.find(v => String(v.id) === variant);
  const t = +new Date(at), bad = !at || Number.isNaN(t);
  const save = async (startsAt: number) => {
    setBusy(true);
    try {
      const pool = variant === 'hidden' ? hidden : open.length ? open : variants;
      const slots = (await backend.mock!.topics((picked ?? pool[0]!).id)).map(x => x.slot);
      const refs = picked ? slots.map((s): [number, number] => [picked.id, s]) : mixedRefs(pool.map(v => v.id), slots);
      await backend.study!.live.create({ title: title.trim(), refs, groupId: group || null, startsAt: new Date(startsAt).toISOString(), minutes });
      toast.ok('Jonli mock e’lon qilindi');
      setAt(nextHour());
      onDone();
    } catch (e) { toast.error(e); } finally { setBusy(false); }
  };
  return (
    <form className="glass rounded-3xl p-5 sm:p-6" onSubmit={e => { e.preventDefault(); if (t < Date.now()) return toast.error('Boshlanish vaqti o‘tib ketgan. Keyinroq vaqt tanlang.'); void save(t); }}>
      <h2 className="flex items-center gap-2 text-lg font-bold"><Radio size={20} className="text-cyan-300" aria-hidden />Yangi jonli mock</h2>
      <div className="mt-4 grid gap-4 sm:grid-cols-2">
        <Field label="Nomi" value={title} maxLength={120} onChange={e => setTitle(e.target.value)} hint="O‘quvchilar shu nomni ko‘radi" />
        <Select label="Kimlar uchun" value={group} onChange={setGroup}><option value="">Hamma uchun</option>{groups.map(g => <option key={g.id} value={g.id}>{g.name}</option>)}</Select>
        <Select label="Savollar" value={variant} onChange={setVariant}>{hidden.length > 0 && <option value="hidden">Aralash: yashirin variantlardan ({hidden.length} ta)</option>}{open.length > 0 && <option value="mixed">Aralash: ochiq variantlardan</option>}{variants.map(v => <option key={v.id} value={v.id}>{v.title}{v.published ? '' : ' (yashirin)'}</option>)}</Select>
        <Field label="Boshlanish vaqti" type="datetime-local" value={at} onChange={e => setAt(e.target.value)} error={bad ? 'Vaqtni tanlang' : undefined} hint={bad ? undefined : when(new Date(t).toISOString())} />
      </div>
      <div className="mt-4 sm:max-w-md"><Segmented label="Davomiyligi" value={minutes} onChange={setMinutes} options={[{ value: 60, label: '1 soat' }, { value: 120, label: '2 soat' }, { value: 150, label: '2:30' }, { value: 180, label: '3 soat' }]} hint={minutes === 150 ? 'Haqiqiy imtihondagi vaqt' : undefined} /></div>
      {(picked?.published || variant === 'mixed') && <p className="mt-4 rounded-2xl border border-amber-300/30 bg-amber-300/10 px-4 py-3 text-[15px] text-amber-100">{picked ? 'Bu variant' : 'Bu savollar'} saytda ochiq: o‘quvchi uni oldin yechib, javoblarini ko‘rgan bo‘lishi mumkin. Adolatli reyting uchun «Mock» bo‘limida bir nechta variantni oldindan yashiring va shulardan foydalaning.</p>}
      <div className="mt-5 flex flex-wrap gap-3"><button type="submit" className="btn-cta max-sm:w-full" disabled={busy || bad || !title.trim()}>E’lon qilish</button><button type="button" className="btn-glass max-sm:w-full" disabled={busy || !title.trim()} onClick={() => save(Date.now() + 2 * 60_000)}>2 daqiqadan keyin boshlash</button></div>
    </form>
  );
}
