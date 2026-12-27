import { useId } from 'react';
import { motion } from 'framer-motion';
import { spring } from '@/lib/motion';

interface Props<T extends string | number> {
  label: string;
  /** sarlavhani faqat ekran o‘quvchiga qoldiradi */
  hideLabel?: boolean;
  value: T;
  options: { value: T; label: string; disabled?: boolean }[];
  onChange: (v: T) => void;
  hint?: string | undefined;
}

/** Sirpanuvchi belgili tanlov: native radio, shuning uchun strelkalar ham ishlaydi. */
export function Segmented<T extends string | number>({ label, hideLabel, value, options, onChange, hint }: Props<T>) {
  const id = useId();
  return (
    <fieldset className="min-w-0">
      <legend className={hideLabel ? 'sr-only' : 'mb-2 text-sm font-semibold text-ink'}>{label}</legend>
      <div className="grid gap-1 rounded-[20px] border border-white/10 bg-black/25 p-1" style={{ gridTemplateColumns: `repeat(${options.length}, minmax(0, 1fr))` }}>
        {options.map(o => {
          const on = o.value === value;
          return (
            <label key={o.value} className={`${o.disabled ? 'pointer-events-none opacity-40 ' : ''}relative isolate grid min-h-11 cursor-pointer place-items-center rounded-2xl px-1.5 text-center text-sm font-semibold transition-colors has-[:focus-visible]:outline has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-cyan-300 ${on ? 'text-ink' : 'text-body hover:text-ink'}`}>
              <input type="radio" name={id} className="sr-only" checked={on} disabled={o.disabled} onChange={() => onChange(o.value)} />
              {on && <motion.span layoutId={id} transition={spring} className="absolute inset-0 -z-10 rounded-2xl pill" />}
              {o.label}
            </label>
          );
        })}
      </div>
      {hint && <p className="mt-2 text-sm text-dim">{hint}</p>}
    </fieldset>
  );
}
