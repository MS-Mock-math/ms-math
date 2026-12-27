import { useCallback, useEffect, useRef, useState } from 'react';
import { Eye, EyeOff, FileUp, Trash2 } from 'lucide-react';
import { Confirm } from '@/components/ui/Confirm';
import { Field, Select } from '@/components/ui/Field';
import { LoadError } from '@/components/ui/LoadError';
import { MathText } from '@/components/ui/MathText';
import { Pager } from '@/components/ui/Pager';
import { RowSkeletons } from '@/components/ui/Skeleton';
import { useToast } from '@/components/ui/Toast';
import { Picture } from '@/features/mock/MockBlockView';
import { canon } from '@/lib/answer';
import { hms, LETTERS6, parts, type MockAttempt, type MockBlock, type MockVariant } from '@/lib/mock';
import { checkMock } from '@/lib/mockfile';
import { date } from '@/lib/text';
import { backend, message, type Page } from '@/services/backend';
import type { MockFileVariant, RawKey } from '@/services/mock';

export function MockAdmin({ start, onSaved }: { start?: [number, number] | undefined; onSaved?: (() => void) | undefined }) {
  const [variants, setVariants] = useState<MockVariant[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const load = useCallback(() => { setError(null); backend.mock!.variants().then(setVariants, e => setError(message(e))); }, []);
  useEffect(() => { if (backend.mock) load(); }, [load]);
  if (!backend.mock) return <p className="glass rounded-3xl p-8 text-center">Mock imtihon Supabase ulangan saytda ishlaydi.</p>;
  if (error) return <LoadError text={error} onRetry={load} />;
  return (
    <div className="space-y-4">
      <Upload onDone={load} have={variants?.length ?? 0} />
      {!variants ? <RowSkeletons /> : variants.length > 0 && <>{!start && <Attempts />}<KeyEditor variants={variants} start={start} onSaved={onSaved} /><Variants list={variants} onChange={load} /></>}
    </div>
  );
}

function Upload({ onDone, have }: { onDone: () => void; have: number }) {
  const toast = useToast();
  const file = useRef<HTMLInputElement>(null);
  const [check, setCheck] = useState<{ ok: MockFileVariant[]; errors: string[] } | null>(null);
  const [done, setDone] = useState<number | null>(null);
  const read = async (fs: FileList | null) => {
    const all = await Promise.all([...(fs ?? [])].map(async f => checkMock(await f.text())));
    if (all.length) setCheck({ ok: all.flatMap(c => c.ok), errors: all.flatMap(c => c.errors) });
  };
  const send = async () => {
    if (!check) return;
    setDone(0);
    try {
      await backend.mock!.admin.import(check.ok, setDone);
      toast.ok(`${check.ok.length} ta variant yuklandi`);
      setCheck(null);
    } catch (e) { toast.error(e); } finally { setDone(null); onDone(); }
  };
  return (
    <div className="glass rounded-3xl p-5">
      <div className="flex flex-wrap items-center gap-4">
        <FileUp size={24} className="shrink-0 text-cyan-300" aria-hidden />
        <p className="min-w-0 flex-1 basis-64"><b className="text-ink">Mock variantlarini yuklash</b><br />{have ? `Serverda ${have} ta variant bor. Nomi bir xil variant yangilanadi.` : 'Variantlar fayli (.json) kerak.'}</p>
        <button type="button" className="btn-glass max-sm:w-full" disabled={done !== null} onClick={() => file.current?.click()}>Fayl tanlash</button>
        <input ref={file} type="file" multiple accept=".json,application/json" className="hidden" aria-label="Mock fayli" onChange={e => { void read(e.target.files); }} />
      </div>
      {check && (
        <div role="status" className="mt-4 rounded-2xl bg-black/25 p-4">
          <p className="font-bold"><span className="text-emerald-300">{check.ok.length} ta variant tayyor</span>{check.errors.length > 0 && <span className="text-rose-300">, {check.errors.length} tasida xato</span>}</p>
          {check.errors.slice(0, 5).map((e, i) => <p key={i} className="mt-1.5 break-words text-sm text-rose-200">{e}</p>)}
          <button type="button" className="btn-cta mt-4 w-full" disabled={!check.ok.length || done !== null} onClick={send}>{done === null ? `${check.ok.length} ta variantni yuklash` : `Yuklanmoqda: ${done} / ${check.ok.length}`}</button>
        </div>
      )}
    </div>
  );
}

function Attempts() {
  const [page, setPage] = useState(0);
  const [data, setData] = useState<Page<MockAttempt> | null>(null);
  const [error, setError] = useState<string | null>(null);
  const load = useCallback(() => { setError(null); backend.mock!.admin.attempts(page).then(setData, e => setError(message(e))); }, [page]);
  useEffect(load, [load]);
  return (
    <div className="glass rounded-3xl p-4 sm:p-5">
      <h2 className="mb-3 text-lg font-bold">O‘quvchilarning mock natijalari</h2>
      {error ? <LoadError text={error} onRetry={load} /> : !data ? <RowSkeletons n={3} /> : !data.rows.length ? <p className="py-4 text-center">Hali hech kim mock topshirmagan.</p> : (
        <div className="overflow-x-auto"><table className="w-full min-w-[560px] text-left">
          <thead className="text-sm text-dim"><tr><th className="px-3 py-2 font-medium">O‘quvchi</th><th className="px-3 font-medium">Variant</th><th className="px-3 text-right font-medium">Natija</th><th className="px-3 text-right font-medium">Vaqt</th><th className="px-3 text-right font-medium">Sana</th></tr></thead>
          <tbody>{data.rows.map(a => <tr key={a.id} className="h-12 border-t border-white/10"><td className="px-3 font-semibold text-ink">{a.name ?? '–'}</td><td className="px-3">{a.title}</td><td className="px-3 text-right font-bold tabular-nums text-ink">{a.correct} / {a.total}</td><td className="px-3 text-right tabular-nums">{hms(a.seconds)}</td><td className="px-3 text-right tabular-nums">{date(a.at)}</td></tr>)}</tbody>
        </table></div>
      )}
      {data && <Pager page={page} total={data.total} onPage={setPage} />}
    </div>
  );
}

const SLOTS = Array.from({ length: 45 }, (_, i) => i + 1).filter(n => n !== 34 && n !== 35);
function KeyEditor({ variants, start, onSaved }: { variants: MockVariant[]; start?: [number, number] | undefined; onSaved?: (() => void) | undefined }) {
  const toast = useToast();
  const [variant, setVariant] = useState(String(start?.[0] ?? variants[0]!.id));
  const [slot, setSlot] = useState(String(start?.[1] ?? 1));
  const [data, setData] = useState<{ b: MockBlock; key: RawKey } | null>(null);
  const [busy, setBusy] = useState(false);
  useEffect(() => {
    let on = true;
    setData(null);
    const ref: [number, number] = [Number(variant), Number(slot)];
    Promise.all([backend.mock!.blocks([ref]), backend.mock!.admin.key(ref)]).then(([b, key]) => on && b[0] && setData({ b: b[0], key }), e => on && toast.error(e));
    return () => { on = false; };
  }, [variant, slot, toast]);
  const save = async () => {
    if (!data) return;
    setBusy(true);
    try {
      const n = await backend.mock!.admin.setKey([data.b.variantId, data.b.slot], data.b.kind, data.key);
      toast.ok(n ? `Kalit saqlandi, ${n} ta natija qayta hisoblandi` : 'Kalit saqlandi');
      if (start && data.b.variantId === start[0] && data.b.slot === start[1]) onSaved?.();
    } catch (e) { toast.error(e); } finally { setBusy(false); }
  };
  const good = data && Object.values(data.key).every(k => (data.b.kind === 'open' ? canon(k).n : k));
  return (
    <details open={!!start} className="glass group rounded-3xl p-4 sm:p-5">
      <summary className="flex min-h-11 cursor-pointer items-center text-lg font-bold text-ink">Javob kalitini tuzatish</summary>
      <div className="mt-3 grid gap-3 sm:grid-cols-2">
        <Select label="Variant" value={variant} onChange={setVariant}>{variants.map(v => <option key={v.id} value={v.id}>{v.title}</option>)}</Select>
        <Select label="Topshiriq" value={slot} onChange={setSlot}>{SLOTS.map(n => <option key={n} value={n}>{n === 33 ? '33–35' : n}</option>)}</Select>
      </div>
      {!data ? <RowSkeletons n={2} /> : (
        <div className="mt-4 space-y-3">
          <p className="leading-relaxed text-ink"><MathText>{data.b.q}</MathText></p>
          {data.b.img && <Picture src={data.b.img} />}
          {data.b.o.length > 0 && <ol className="grid gap-1.5 sm:grid-cols-2">{data.b.o.map((o, i) => <li key={i} className="math-block"><b className="text-dim">{LETTERS6[i]}) </b><MathText>{o}</MathText></li>)}</ol>}
          {parts(data.b.slot).map((p, k) => (
            <div key={p}>
              {data.b.items[k] && <p className="mb-1"><b>{p}. </b><MathText>{data.b.items[k]!}</MathText></p>}
              {data.b.kind === 'open'
                ? <Field label={`${p} kaliti`} value={data.key[p] ?? ''} onChange={e => setData({ ...data, key: { ...data.key, [p]: e.target.value } })} hint={<MathText>{data.key[p] ?? ''}</MathText>} error={canon(data.key[p] ?? '').n ? undefined : 'Javobni yozing'} />
                : <Select label={`${p} kaliti`} value={data.key[p] ?? 'A'} onChange={v => setData({ ...data, key: { ...data.key, [p]: v } })}>{data.b.o.map((_, i) => <option key={i} value={LETTERS6[i]}>{LETTERS6[i]}</option>)}</Select>}
            </div>
          ))}
          <button type="button" className="btn-cta w-full sm:w-auto" disabled={busy || !good} onClick={save}>Kalitni saqlash</button>
        </div>
      )}
    </details>
  );
}

function Variants({ list, onChange }: { list: MockVariant[]; onChange: () => void }) {
  const toast = useToast();
  const [drop, setDrop] = useState<MockVariant | null>(null);
  const run = async (f: () => Promise<void>, text: string) => { try { await f(); toast.ok(text); onChange(); } catch (e) { toast.error(e); } };
  return (
    <details className="glass rounded-3xl p-4 sm:p-5">
      <summary className="flex min-h-11 cursor-pointer items-center text-lg font-bold text-ink">Variantlar: {list.length}</summary>
      <ul className="mt-2 divide-y divide-white/10">
        {list.map(v => (
          <li key={v.id} className="flex min-h-14 items-center gap-2 py-1.5">
            <span className={`min-w-0 flex-1 font-semibold ${v.published ? 'text-ink' : 'text-dim'}`}>{v.title}{!v.published && ' (yashirin)'}</span>
            <button type="button" className="btn-icon" aria-label={`${v.title}: ${v.published ? 'yashirish' : 'ochish'}`} onClick={() => run(() => backend.mock!.admin.publish(v.id, !v.published), v.published ? 'Variant yashirildi' : 'Variant ochildi')}>{v.published ? <Eye size={18} /> : <EyeOff size={18} />}</button>
            <button type="button" className="btn-icon" aria-label={`${v.title}: o‘chirish`} onClick={() => setDrop(v)}><Trash2 size={18} /></button>
          </li>
        ))}
      </ul>
      <Confirm open={!!drop} title="Variant o‘chirilsinmi?" text={`«${drop?.title}» savollari va kalitlari o‘chadi. O‘quvchilarning balli qoladi, lekin javoblar tahlili ochilmaydi. Vaqtincha olib qo‘yish uchun yashirish yetarli.`} action="O‘chirish" onClose={() => setDrop(null)} onYes={async () => { const v = drop!; setDrop(null); await run(() => backend.mock!.admin.remove(v.id), 'Variant o‘chirildi'); }} />
    </details>
  );
}
