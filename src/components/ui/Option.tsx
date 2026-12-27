import type { ButtonHTMLAttributes } from 'react';
import { Check, X } from 'lucide-react';
import { spotlight } from '@/lib/spotlight';
import { MathText } from './MathText';

export type OptionState = 'idle' | 'on' | 'right' | 'wrong' | 'faded';
export const LETTERS = ['A', 'B', 'C', 'D', 'E', 'F'];
const SKIN: Record<OptionState, string> = {
  idle: 'lift option-idle', on: 'lift border-cyan-300/70 bg-cyan-400/15',
  right: 'border-emerald-400/70 bg-emerald-500/20', wrong: 'border-rose-400/70 bg-rose-500/20', faded: 'option-idle opacity-50',
};
const BADGE: Record<OptionState, string> = { idle: 'bg-white/10 text-body', on: 'bg-cyan-300 text-night', right: 'bg-emerald-500 text-night', wrong: 'bg-rose-500 text-white', faded: 'bg-white/10 text-body' };

/** Javob varianti: testda va admin ko‘rigida bir xil */
export function Option({ index, state, children, ...rest }: { index: number; state: OptionState; children: string } & Omit<ButtonHTMLAttributes<HTMLButtonElement>, 'children'>) {
  return (
    <button type="button" onPointerMove={spotlight} {...rest} className={`spot flex min-h-[64px] items-center gap-3.5 rounded-[20px] border px-3.5 py-3 text-left text-[17px] text-ink shadow-glass backdrop-blur-xl transition-[transform,opacity] duration-200 ease-out ${SKIN[state]} ${state === 'idle' || state === 'on' ? '' : 'cursor-default'}`}>
      <span aria-hidden className={`grid size-9 shrink-0 place-items-center rounded-xl text-sm font-bold ${BADGE[state]}`}>{state === 'right' ? <Check size={18} strokeWidth={3} /> : state === 'wrong' ? <X size={18} strokeWidth={3} /> : LETTERS[index]}</span>
      <span className="math-block min-w-0 flex-1"><MathText>{children}</MathText></span>
      {state === 'right' && <span className="sr-only">to‘g‘ri javob</span>}{state === 'wrong' && <span className="sr-only">sizning javobingiz, noto‘g‘ri</span>}
    </button>
  );
}

/** Yechim: har bir qator alohida qadam */
export function Steps({ text }: { text: string }) {
  const steps = text.split('\n').map(s => s.trim()).filter(Boolean);
  return (
    <ol className="space-y-2.5">
      {steps.map((s, i) => (
        <li key={i} className="flex gap-3 leading-relaxed">
          {steps.length > 1 && <span aria-hidden className="mt-0.5 grid size-6 shrink-0 place-items-center rounded-lg bg-white/10 text-xs font-bold text-ink">{i + 1}</span>}
          <span className="math-block min-w-0"><MathText>{s}</MathText></span>
        </li>
      ))}
    </ol>
  );
}
