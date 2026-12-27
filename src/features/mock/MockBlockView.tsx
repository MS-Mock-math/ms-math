import { useId, useRef } from 'react';
import { MathText } from '@/components/ui/MathText';
import { Option } from '@/components/ui/Option';
import { canon, preview } from '@/lib/answer';
import { LETTERS6, optionOrder, parts, type MockAnswer, type MockBlock } from '@/lib/mock';

interface Props {
  block: MockBlock;
  answers: Record<string, MockAnswer>;
  onAnswer: (id: string, a: MockAnswer) => void;
  /** jonli mock: variantlar shu so‘zga qarab aralashadi */
  seed?: string | undefined;
}

export function Picture({ src }: { src: string }) {
  return <img src={src} alt="Topshiriq chizmasi" className="mt-4 h-auto w-auto max-w-full rounded-2xl bg-paper p-2" />;
}

/** Bitta topshiriq: test, moslashtirish yoki ochiq savol */
export function MockBlockView({ block: b, answers, onAnswer, seed }: Props) {
  const id = (p: string) => `${b.variantId}:${p}`;
  const names = parts(b.slot);
  return (
    <div>
      <h1 className="text-pretty text-lg font-semibold leading-relaxed sm:text-xl sm:leading-relaxed"><MathText>{b.q}</MathText></h1>
      {b.img && <Picture src={b.img} />}
      {b.isVoid && <p className="mt-3 rounded-2xl border border-amber-300/30 bg-amber-300/10 px-4 py-3 text-[15px] text-amber-100">Bu savolning variantlari manbada buzilgan. U hisobga olinmaydi, o‘tkazib yuboring.</p>}
      {b.kind === 'mcq' && (
        <div className="mt-5 grid gap-3 sm:grid-cols-2" role="radiogroup" aria-label="Javob variantlari">
          {optionOrder(b, seed).map((k, i) => {
            const on = answers[id(names[0]!)] === LETTERS6[k];
            return <Option key={k} index={i} role="radio" data-letter={LETTERS6[k]} aria-checked={on} state={on ? 'on' : 'idle'} onClick={() => onAnswer(id(names[0]!), on ? '' : LETTERS6[k]!)}>{b.o[k]!}</Option>;
          })}
        </div>
      )}
      {b.kind === 'match' && (
        <>
          <ol className="mt-5 grid gap-2 sm:grid-cols-2" aria-label="Javoblar ro‘yxati">
            {b.o.map((o, i) => <li key={i} className="flex min-h-12 items-center gap-3 rounded-2xl bg-white/[0.06] px-3 py-2 text-ink"><b className="grid size-8 shrink-0 place-items-center rounded-lg bg-white/10 text-sm">{LETTERS6[i]}</b><span className="math-block min-w-0"><MathText>{o}</MathText></span></li>)}
          </ol>
          <div className="mt-5 space-y-4">
            {names.map((n, k) => (
              <div key={n} className="glass rounded-3xl p-4">
                <p className="leading-relaxed text-ink"><b className="text-cyan-300">{n}. </b><MathText>{b.items[k] ?? ''}</MathText></p>
                <div className="mt-3 grid grid-cols-6 gap-1.5" role="radiogroup" aria-label={`${n}-savol javobi`}>
                  {LETTERS6.map(l => {
                    const on = answers[id(n)] === l;
                    return <button key={l} type="button" role="radio" aria-checked={on} onClick={() => onAnswer(id(n), on ? '' : l)} className={`min-h-11 rounded-xl border font-bold transition-colors ${on ? 'border-cyan-300 bg-cyan-300 text-night' : 'border-white/15 bg-white/[0.06] text-ink hover:border-white/35'}`}>{l}</button>;
                  })}
                </div>
              </div>
            ))}
          </div>
        </>
      )}
      {b.kind === 'open' && (
        <div className="mt-5 space-y-4">
          {names.map((n, k) => (
            <div key={n} className="glass rounded-3xl p-4">
              <p className="leading-relaxed text-ink"><b className="text-cyan-300">{'ab'[k]}) </b><MathText>{b.items[k] ?? ''}</MathText></p>
              <OpenInput label={`${n} javobi`} value={(answers[id(n)] as { s: string } | undefined)?.s ?? ''} onChange={s => onAnswer(id(n), { s, ...canon(s) })} />
            </div>
          ))}
          <p className="text-sm text-dim">Yozish namunasi: 9,1; 18/11; 3√6/4; 2√2π; [−1; 3]. Daraja va foiz belgisini yozish shart emas.</p>
        </div>
      )}
    </div>
  );
}

const KEYS = ['√', '/', 'π', '^', '(', ')', ';', '∞', '-'];
function OpenInput({ label, value, onChange }: { label: string; value: string; onChange: (s: string) => void }) {
  const ref = useRef<HTMLInputElement>(null), id = useId();
  const tex = preview(value);
  const put = (k: string) => {
    const el = ref.current;
    if (!el) return;
    const a = el.selectionStart ?? value.length, b = el.selectionEnd ?? a;
    onChange(value.slice(0, a) + k + value.slice(b));
    requestAnimationFrame(() => { el.focus(); el.setSelectionRange(a + k.length, a + k.length); });
  };
  return (
    <div className="mt-3">
      <input ref={ref} value={value} onChange={e => onChange(e.target.value)} maxLength={80} autoComplete="off" autoCapitalize="off" autoCorrect="off" spellCheck={false} aria-label={label} aria-describedby={id} placeholder="Javobni yozing" className="field text-lg font-semibold" />
      <div className="mt-2 grid grid-cols-9 gap-1">{KEYS.map(k => <button key={k} type="button" onMouseDown={e => e.preventDefault()} onClick={() => put(k)} aria-label={`${k} belgisini qo‘shish`} className="min-h-10 rounded-xl bg-white/[0.08] font-semibold text-ink hover:bg-white/[0.16]">{k === '-' ? '−' : k}</button>)}</div>
      <p id={id} className="mt-2 min-h-7 text-[15px]">{!value.trim() ? '' : tex ? <><span className="text-dim">Qabul qilinadi: </span><MathText className="text-emerald-300">{`$${tex}$`}</MathText></> : <span className="text-amber-200">Yozuv tushunarsiz. Qavs va belgilarni tekshiring.</span>}</p>
    </div>
  );
}
