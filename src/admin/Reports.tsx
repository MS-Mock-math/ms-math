import { useCallback, useEffect, useState } from 'react';
import { Check, Pencil, X } from 'lucide-react';
import { MathFigure } from '@/components/MathFigure';
import { LoadError } from '@/components/ui/LoadError';
import { MathText } from '@/components/ui/MathText';
import { Steps } from '@/components/ui/Option';
import { RowSkeletons } from '@/components/ui/Skeleton';
import { useToast } from '@/components/ui/Toast';
import { Picture } from '@/features/mock/MockBlockView';
import { LETTERS6, parts } from '@/lib/mock';
import { date } from '@/lib/text';
import { backend, message } from '@/services/backend';
import { REASONS, type ReportRow } from '@/services/care';
import { useApp } from '@/store/AppStore';

const reasonOf = (id: string) => REASONS.find(r => r.id === id)?.label ?? id;

/** O‘quvchilar «Xato bor» deb belgilagan savollar */
export function Reports({ onFix, onCount }: { onFix: (r: ReportRow) => void; onCount: (n: number) => void }) {
  const { topicById } = useApp();
  const toast = useToast();
  const [data, setData] = useState<{ total: number; rows: ReportRow[] } | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const load = useCallback(async () => {
    setError(null);
    try { const d = await backend.care!.admin.reports(); setData(d); onCount(d.total); } catch (e) { setError(message(e)); }
  }, [onCount]);
  useEffect(() => { if (backend.care) void load(); }, [load]);
  if (!backend.care) return <p className="glass rounded-3xl p-8 text-center">Xabarlar Supabase ulangan saytda ishlaydi.</p>;
  if (error) return <LoadError text={error} onRetry={load} />;
  if (!data) return <RowSkeletons n={3} h="h-28" />;
  const close = async (r: ReportRow, fixed: boolean) => {
    setBusy(true);
    try { await backend.care!.admin.close(r.target, fixed); toast.ok(fixed ? 'Tuzatilgan deb belgilandi' : 'Ro‘yxatdan olindi'); await load(); } catch (e) { toast.error(e); } finally { setBusy(false); }
  };
  if (!data.rows.length) return <p className="glass rounded-3xl p-8 text-center">Yangi xabar yo‘q. O‘quvchi savol yonidagi «Xato bor» tugmasini bossa, savol shu yerda chiqadi.</p>;
  return (
    <>
      <p className="mb-3">{data.total} ta savol bo‘yicha xabar bor.{data.total > data.rows.length && ` Birinchi ${data.rows.length} tasi ko‘rsatilyapti.`}</p>
      <ul className="space-y-4">{data.rows.map(r => {
        const q = r.question, b = r.block;
        return (
          <li key={q ? q.id : `${b!.variantId}:${b!.slot}`} data-report-row className="glass rounded-3xl p-4 sm:p-6">
            <p className="text-sm text-dim">{q ? topicById(q.topicId)?.title ?? 'Kitob savoli' : `${r.variant}, ${b!.slot === 33 ? '33–35' : b!.slot}-topshiriq`} · {r.n} ta xabar</p>
            <div className="math-block mt-2 text-lg font-semibold leading-relaxed text-ink"><MathText>{q ? q.q : b!.q}</MathText></div>
            {q?.fig && <div className="mt-3"><MathFigure fig={q.fig} /></div>}
            {b?.img && <Picture src={b.img} />}
            {q && <ul className="mt-3 grid gap-2 sm:grid-cols-2">{q.options.map((o, i) => <li key={i} className={`flex min-h-11 items-center gap-2 rounded-2xl border px-3 py-2 ${i === q.correct ? 'border-emerald-400/50 bg-emerald-500/10 text-ink' : 'border-white/10'}`}>{i === q.correct && <Check size={17} strokeWidth={3} className="shrink-0 text-emerald-300" aria-label="Bazadagi to‘g‘ri javob" />}<span className="math-block min-w-0"><MathText>{o}</MathText></span></li>)}</ul>}
            {b && b.o.length > 0 && <ol className="mt-3 grid gap-1.5 sm:grid-cols-2">{b.o.map((o, i) => <li key={i} className="math-block"><b className="text-dim">{LETTERS6[i]}) </b><MathText>{o}</MathText></li>)}</ol>}
            {b && r.key && <div className="mt-3 space-y-1">{parts(b.slot).map((p, k) => <p key={p} className="math-block">{b.items[k] && <><b>{p}. </b><MathText>{b.items[k]!}</MathText> </>}<span className="text-dim">Kalit: </span><b className="text-emerald-300"><MathText>{r.key![p] ?? '–'}</MathText></b></p>)}</div>}
            {q?.explanation && <details className="mt-3"><summary className="flex min-h-11 cursor-pointer items-center font-semibold text-body hover:text-ink">Yechimini ko‘rish</summary><Steps text={q.explanation} /></details>}
            <ul className="mt-4 divide-y divide-white/10 rounded-2xl bg-black/25 px-4">{r.reports.map((x, i) => (
              <li key={i} className="py-3"><p><b className="text-ink">{reasonOf(x.reason)}</b> <span className="text-sm text-dim">{x.name ?? `mehmon${x.times > 1 ? `, ${x.times} marta` : ''}`}, {date(x.at)}</span></p>{x.note && <p className="mt-1 break-words">{x.note}</p>}{x.picked && <p className="math-block mt-1 text-sm"><span className="text-dim">Tanlagan javobi: </span><MathText>{x.picked}</MathText></p>}</li>
            ))}</ul>
            <div className="mt-4 flex flex-wrap gap-3">
              <button type="button" className="btn-cta max-sm:w-full" onClick={() => onFix(r)}><Pencil size={17} />{q ? 'Savolni tuzatish' : 'Kalitni tuzatish'}</button>
              <button type="button" className="btn-glass max-sm:flex-1" disabled={busy} onClick={() => close(r, true)}><Check size={17} />Tuzatilgan</button>
              <button type="button" className="btn-glass max-sm:flex-1" disabled={busy} onClick={() => close(r, false)}><X size={17} />Xato yo‘q</button>
            </div>
          </li>
        );
      })}</ul>
    </>
  );
}
