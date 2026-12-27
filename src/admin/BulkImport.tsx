import { useEffect, useRef, useState, type DragEvent } from 'react';
import { Download, FileUp } from 'lucide-react';
import { Select } from '@/components/ui/Field';
import { MathText } from '@/components/ui/MathText';
import { useToast } from '@/components/ui/Toast';
import { useDebounced } from '@/hooks/useDebounced';
import { download } from '@/lib/download';
import { checkImport, SAMPLE_JSON, type ImportCheck } from '@/lib/importer';
import { fmt, LEVEL_NAME } from '@/lib/quiz';
import { backend } from '@/services/backend';
import { useApp } from '@/store/AppStore';
import { TopicOptions } from './TopicOptions';


export function BulkImport() {
  const { topics, loadTopics } = useApp();
  const toast = useToast();
  const file = useRef<HTMLInputElement>(null);
  const [topicId, setTopicId] = useState('');
  const [text, setText] = useState('');
  const [check, setCheck] = useState<ImportCheck | null>(null);
  const [over, setOver] = useState(false);
  const [busy, setBusy] = useState<{ done: number; total: number } | null>(null);
  const topic = topicId || topics?.[0]?.id || '';
  const src = useDebounced(text);

  useEffect(() => {
    let on = true;
    if (!src.trim()) setCheck(null);
    else void checkImport(src, topic).then(c => on && setCheck(c));
    return () => { on = false; };
  }, [src, topic]);

  const read = async (f?: File) => {
    if (!f) return;
    if (f.size > 8e6) return toast.error('Fayl juda katta: 8 MB gacha bo‘lsin.');
    setText(await f.text());
  };
  const onDrop = (e: DragEvent) => { e.preventDefault(); setOver(false); void read(e.dataTransfer.files[0]); };
  const send = async () => {
    if (!check?.valid.length) return;
    setBusy({ done: 0, total: check.valid.length });
    try {
      const n = await backend.admin.importQuestions(check.valid, done => setBusy({ done, total: check.valid.length }));
      toast.ok(`${n} ta savol qo‘shildi`);
      setText('');
    } catch (e) {
      toast.error(e);
    } finally {
      setBusy(null);
      void loadTopics();
    }
  };
  return (
    <div className="space-y-4">
      <div className="glass space-y-4 rounded-3xl p-4 sm:p-6">
        <div className="flex flex-wrap items-end gap-3">
          <Select label="Qaysi mavzuga" value={topic} onChange={setTopicId} className="min-w-0 flex-1 basis-64"><TopicOptions /></Select>
          <button type="button" className="btn-glass h-12 max-sm:w-full" onClick={() => download('namuna-savollar.json', new Blob([SAMPLE_JSON], { type: 'application/json' })).catch(() => toast.error('Fayl saqlanmadi. Qayta urinib ko‘ring.'))}><Download size={17} />Namuna JSON yuklab olish</button>
        </div>
        <button type="button" onClick={() => file.current?.click()} onDragOver={e => { e.preventDefault(); setOver(true); }} onDragLeave={() => setOver(false)} onDrop={onDrop} className={`flex w-full flex-col items-center gap-1 rounded-2xl border border-dashed px-4 py-6 text-center transition-colors ${over ? 'border-cyan-300 bg-cyan-400/10' : 'border-white/25 bg-black/20 hover:border-white/45'}`}>
          <FileUp size={24} className="text-cyan-300" aria-hidden /><span className="font-semibold text-ink">.json yoki .csv faylni tanlang</span><span className="text-sm text-dim">yoki shu yerga tashlang</span>
        </button>
        <input ref={file} type="file" accept=".json,.csv,application/json,text/csv" className="hidden" aria-label="Savollar fayli" onChange={e => { void read(e.target.files?.[0]); e.target.value = ''; }} />
        <textarea value={text} onChange={e => setText(e.target.value)} rows={8} spellCheck={false} aria-label="JSON yoki CSV matni" placeholder={'[{ "difficulty": "Oson", "question_latex": "…", "options": ["…","…","…","…"], "correct_index": 0, "explanation_latex": "…" }]'} className="field h-auto resize-y py-3 font-mono text-sm leading-relaxed" />
        <details className="text-sm text-dim"><summary className="flex min-h-11 cursor-pointer items-center font-semibold text-body">CSV ustunlari</summary><p className="break-words pb-2">difficulty, question_latex, option_a, option_b, option_c, option_d, correct (A–D), explanation_latex</p></details>
        {check && (
          <div role="status" className="rounded-2xl bg-black/25 p-4">
            <p className="font-bold"><span className="text-emerald-300">{check.valid.length} ta savol tayyor</span>{check.errors.length > 0 && <span className="text-rose-300">, {check.errors.length} tasida xato</span>}</p>
            {check.errors.slice(0, 6).map((e, i) => <p key={i} className="mt-1.5 break-words text-sm text-rose-200">{e.row ? `${e.row}-savol: ` : ''}{e.text}</p>)}
            {check.errors.length > 6 && <p className="mt-1.5 text-sm text-dim">va yana {check.errors.length - 6} ta</p>}
            {check.valid.slice(0, 3).map((q, i) => <p key={i} className="math-block mt-2 border-t border-white/10 pt-2 text-[15px]"><span className="text-dim">{LEVEL_NAME[q.level]}. </span><MathText className="text-ink">{q.q}</MathText></p>)}
          </div>
        )}
        <button type="button" className="btn-cta h-[52px] w-full" disabled={!check?.valid.length || !!busy} onClick={send}>{check?.valid.length ? `${check.valid.length} ta savolni yuklash` : 'Yuklash'}</button>
      </div>
      {busy && (
        <div className="glass rounded-3xl p-5" role="progressbar" aria-label="Yuklanmoqda" aria-valuemin={0} aria-valuemax={busy.total} aria-valuenow={busy.done}>
          <div className="flex justify-between text-[15px]"><span className="text-ink">Yuklanmoqda. Sahifani yopmang.</span><span className="tabular-nums">{fmt(busy.done)} / {fmt(busy.total)}</span></div>
          <div className="mt-3 h-2 overflow-hidden rounded-full bg-white/10"><div className="h-full origin-left rounded-full bg-cyan-400 transition-transform duration-300" style={{ transform: `scaleX(${busy.done / busy.total})` }} /></div>
        </div>
      )}
    </div>
  );
}
