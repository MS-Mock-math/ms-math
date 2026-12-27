import { useCallback, useEffect, useRef, useState, type FormEvent } from 'react';
import { Pencil, Trash2, X } from 'lucide-react';
import { MathFigure } from '@/components/MathFigure';
import { Confirm } from '@/components/ui/Confirm';
import { Field, Select, TextArea } from '@/components/ui/Field';
import { LoadError } from '@/components/ui/LoadError';
import { MathText } from '@/components/ui/MathText';
import { LETTERS, Option, Steps } from '@/components/ui/Option';
import { Pager } from '@/components/ui/Pager';
import { Segmented } from '@/components/ui/Segmented';
import { RowSkeletons } from '@/components/ui/Skeleton';
import { useToast } from '@/components/ui/Toast';
import { useDebounced } from '@/hooks/useDebounced';
import { texError } from '@/lib/importer';
import { fmt, LEVEL_NAME, XP } from '@/lib/quiz';
import { backend, message, type Page } from '@/services/backend';
import { useApp } from '@/store/AppStore';
import type { Level, LevelChoice, Question, QuestionInput } from '@/types';
import { TopicOptions } from './TopicOptions';

const empty = (topicId: string, level: Level = 1): QuestionInput => ({ topicId, level, q: '', options: ['', '', '', ''], correct: 0, explanation: '', fig: null, source: null });

/** start – «Xabarlar» dan ochilgan savol; onSaved – shu savol saqlangach */
export function QuestionEditor({ start, onSaved }: { start?: Question | undefined; onSaved?: (() => void) | undefined }) {
  const { topics, loadTopics } = useApp();
  const toast = useToast();
  const form = useRef<HTMLDivElement>(null);
  const [v, setV] = useState<QuestionInput>(() => { if (!start) return empty(''); const { id: _, ...q } = start; return q; });
  const [id, setId] = useState<string | null>(start?.id ?? null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [version, setVersion] = useState(0);
  const topicId = v.topicId || topics?.[0]?.id || '';
  const set = (p: Partial<QuestionInput>) => { setV(x => ({ ...x, ...p })); setError(null); };

  const save = async (e: FormEvent) => {
    e.preventDefault();
    const options = v.options.map(o => o.trim()), q = v.q.trim();
    const err = !topicId ? 'Avval mavzu qo‘shing.' : !q ? 'Savol matnini yozing.' : options.some(o => !o) ? 'To‘rtta variantni ham to‘ldiring.' : new Set(options).size < 4 ? 'Variantlar bir-biridan farq qilsin.' : await texError(q, ...options, v.explanation);
    if (err) return setError(err);
    setBusy(true);
    try {
      await backend.admin.saveQuestion({ ...v, topicId, q, options, explanation: v.explanation.trim() }, id ?? undefined);
      toast.ok('Savol muvaffaqiyatli saqlandi!');
      if (onSaved && id === start?.id) return onSaved();
      setV(empty(topicId, v.level)); // mavzu va daraja qoladi: ketma-ket kiritish qulay
      setId(null);
      setVersion(n => n + 1);
      void loadTopics();
    } catch (x) {
      toast.error(x);
    } finally {
      setBusy(false);
    }
  };
  const edit = ({ id, ...q }: Question) => {
    setId(id);
    setV(q);
    setError(null);
    form.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };
  return (
    <>
      <div ref={form} className="grid scroll-mt-32 gap-4 lg:grid-cols-2 lg:items-start">
        <form noValidate onSubmit={save} className="glass space-y-4 rounded-3xl p-4 sm:p-6" aria-label="Savol shakli">
          <div className="flex min-h-11 items-center justify-between gap-3"><h2 className="text-lg font-bold">{id ? 'Savolni tahrirlash' : 'Yangi savol'}</h2>{id && <button type="button" className="btn-glass" onClick={() => { setId(null); setV(empty(topicId)); }}><X size={16} />Bekor qilish</button>}</div>
          <Select label="Mavzu" value={topicId} onChange={t => set({ topicId: t })}><TopicOptions /></Select>
          <Segmented<Level> label="Qiyinlik darajasi" value={v.level} onChange={level => set({ level })} options={([1, 2, 3] as const).map(l => ({ value: l, label: LEVEL_NAME[l] }))} />
          <TextArea label="Savol matni" rows={3} value={v.q} onChange={e => set({ q: e.target.value })} placeholder="Tenglamani yeching: $x^2-5x+6=0$" hint="Formulani $...$ ichida yozing." />
          <fieldset>
            <legend className="mb-1.5 text-sm font-semibold text-ink">Variantlar. To‘g‘risini belgilang</legend>
            <div className="space-y-2">
              {v.options.map((o, i) => (
                <div key={i} className="flex items-center gap-2">
                  <label className={`grid size-12 shrink-0 cursor-pointer place-items-center rounded-2xl border text-sm font-bold transition-colors has-[:focus-visible]:outline has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-cyan-300 ${v.correct === i ? 'border-emerald-400/70 bg-emerald-500 text-night' : 'border-white/15 bg-white/[0.07] text-body'}`} title="To‘g‘ri javob">
                    <input type="radio" name="correct" className="sr-only" checked={v.correct === i} onChange={() => set({ correct: i })} aria-label={`${LETTERS[i]} to‘g‘ri javob`} />{LETTERS[i]}
                  </label>
                  <input className="field" value={o} aria-label={`${LETTERS[i]} variant`} placeholder={i ? '' : '$x=2,\\ x=3$'} onChange={e => set({ options: v.options.map((x, j) => (j === i ? e.target.value : x)) })} />
                </div>
              ))}
            </div>
          </fieldset>
          <TextArea label="Yechim" rows={4} value={v.explanation} onChange={e => set({ explanation: e.target.value })} hint="Har bir qadamni yangi qatordan yozing." />
          <Field label="Manba (ixtiyoriy)" value={v.source ?? ''} maxLength={60} onChange={e => set({ source: e.target.value })} placeholder="MS, 28.11.2026" />
          {v.fig && <button type="button" className="btn-glass" onClick={() => set({ fig: null })}><Trash2 size={16} />Chizmani olib tashlash</button>}
          {error && <p role="alert" className="text-sm text-rose-300">{error}</p>}
          <button type="submit" className="btn-cta h-[52px] w-full" disabled={busy}>{busy ? 'Saqlanmoqda' : id ? 'O‘zgarishni saqlash' : 'Savolni saqlash'}</button>
        </form>
        <Preview v={v} />
      </div>
      <QuestionList version={version} onEdit={edit} onChanged={() => { setVersion(n => n + 1); void loadTopics(); }} />
    </>
  );
}

/** O‘quvchi ko‘radigan ko‘rinish: matn yozilishi bilan yangilanadi */
function Preview({ v }: { v: QuestionInput }) {
  const blank = !v.q.trim() && v.options.every(o => !o.trim());
  return (
    <section aria-label="Jonli ko‘rinish" className="glass rounded-3xl p-4 sm:p-6 lg:sticky lg:top-28" data-preview>
      <h2 className="flex min-h-11 items-center text-lg font-bold">O‘quvchi shunday ko‘radi</h2>
      {blank ? <p className="py-10 text-center text-dim">Savolni yozishni boshlang, ko‘rinishi shu yerda chiqadi.</p> : (
        <>
          <p className="text-sm text-dim">{LEVEL_NAME[v.level]} savol, {XP[v.level]} XP{v.source && ` · ${v.source}`}</p>
          <div className="mt-2 text-pretty text-xl font-semibold leading-relaxed text-ink"><MathText>{v.q || 'Savol matni'}</MathText></div>
          {v.fig && <div className="mt-4"><MathFigure fig={v.fig} /></div>}
          <div className="mt-5 grid gap-2.5">{v.options.map((o, i) => <Option key={i} index={i} tabIndex={-1} state={i === v.correct ? 'right' : 'idle'}>{o || '…'}</Option>)}</div>
          {v.explanation.trim() && <div className="mt-5 border-t border-white/10 pt-4"><h3 className="mb-2 font-bold">Yechim</h3><Steps text={v.explanation} /></div>}
        </>
      )}
    </section>
  );
}

function QuestionList({ version, onEdit, onChanged }: { version: number; onEdit: (q: Question) => void; onChanged: () => void }) {
  const { topicById } = useApp();
  const toast = useToast();
  const [topicId, setTopicId] = useState('');
  const [level, setLevel] = useState<LevelChoice>(0);
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(0);
  const [data, setData] = useState<Page<Question> | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [drop, setDrop] = useState<Question | null>(null);
  const text = useDebounced(search);
  const load = useCallback(() => {
    let on = true;
    setError(null);
    backend.admin.questions({ topicId, level, search: text, page }).then(d => on && setData(d), e => on && setError(message(e)));
    return () => { on = false; };
  }, [topicId, level, text, page]);
  useEffect(load, [load, version]);
  const filter = (f: () => void) => { f(); setPage(0); setData(null); };
  return (
    <section className="mt-8" aria-labelledby="savollar">
      <h2 id="savollar" className="text-xl font-extrabold">Mavjud savollar{data && <span className="font-medium text-dim"> {fmt(data.total)}</span>}</h2>
      <div className="my-3 grid gap-3 md:grid-cols-[1fr_1fr_170px]">
        <input className="field" value={search} onChange={e => { setSearch(e.target.value); setPage(0); }} placeholder="Savol matnidan qidirish" aria-label="Savollarni qidirish" />
        <Select label="Mavzu bo‘yicha" hideLabel value={topicId} onChange={t => filter(() => setTopicId(t))}><option value="">Hamma mavzular</option><TopicOptions /></Select>
        <Select label="Daraja bo‘yicha" hideLabel value={String(level)} onChange={l => filter(() => setLevel(Number(l) as LevelChoice))}><option value="0">Hamma daraja</option>{([1, 2, 3] as const).map(l => <option key={l} value={l}>{LEVEL_NAME[l]}</option>)}</Select>
      </div>
      {error ? <LoadError text={error} onRetry={load} /> : (
        <div className="glass rounded-3xl p-2">
          {!data ? <RowSkeletons h="h-16" /> : !data.rows.length ? <p className="p-8 text-center">Savol topilmadi.</p> : (
            <ul className="divide-y divide-white/10">
              {data.rows.map(q => (
                <li key={q.id} className="flex items-center gap-3 px-2 py-3 sm:px-3">
                  <div className="min-w-0 flex-1">
                    <div className="math-block text-ink"><MathText>{q.q}</MathText></div>
                    <p className="mt-1 truncate text-sm text-dim">{LEVEL_NAME[q.level]}, {topicById(q.topicId)?.title ?? 'mavzusiz'}{q.fig && ', chizmali'} · <MathText>{q.options[q.correct] ?? ''}</MathText></p>
                  </div>
                  <button type="button" className="btn-icon" onClick={() => onEdit(q)} aria-label="Savolni tahrirlash" title="Tahrirlash"><Pencil size={18} /></button>
                  <button type="button" className="btn-icon text-rose-300" onClick={() => setDrop(q)} aria-label="Savolni o‘chirish" title="O‘chirish"><Trash2 size={18} /></button>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}
      {data && <Pager page={page} total={data.total} onPage={setPage} />}
      <Confirm open={!!drop} title="Savolni o‘chirasizmi?" text="Savol bazadan butunlay o‘chadi. O‘quvchilarning avvalgi ballari o‘zgarmaydi." action="O‘chirish" onClose={() => setDrop(null)}
        onYes={async () => {
          try {
            await backend.admin.deleteQuestion(drop!.id);
            toast.ok('Savol o‘chirildi');
            setDrop(null);
            onChanged();
          } catch (e) {
            toast.error(e);
          }
        }} />
    </section>
  );
}
