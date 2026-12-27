import { useId, type InputHTMLAttributes, type ReactNode, type TextareaHTMLAttributes } from 'react';

interface Base { label: string; error?: string | undefined; hint?: ReactNode }

export function Field({ label, error, hint, className = '', ...rest }: Base & InputHTMLAttributes<HTMLInputElement>) {
  const id = useId();
  return (
    <div className={className}>
      <label htmlFor={id} className="mb-1.5 block text-sm font-semibold text-ink">{label}</label>
      <input id={id} aria-invalid={!!error} aria-describedby={error || hint ? `${id}-x` : undefined} {...rest} className={`field ${error ? 'border-rose-400/70' : ''}`} />
      {(error || hint) && <p id={`${id}-x`} className={`mt-1.5 text-sm ${error ? 'text-rose-300' : 'text-dim'}`}>{error ?? hint}</p>}
    </div>
  );
}

export function TextArea({ label, error, hint, className = '', ...rest }: Base & TextareaHTMLAttributes<HTMLTextAreaElement>) {
  const id = useId();
  return (
    <div className={className}>
      <label htmlFor={id} className="mb-1.5 block text-sm font-semibold text-ink">{label}</label>
      <textarea id={id} aria-invalid={!!error} aria-describedby={error || hint ? `${id}-x` : undefined} {...rest} className={`field h-auto resize-y py-3 leading-relaxed ${error ? 'border-rose-400/70' : ''}`} />
      {(error || hint) && <p id={`${id}-x`} className={`mt-1.5 text-sm ${error ? 'text-rose-300' : 'text-dim'}`}>{error ?? hint}</p>}
    </div>
  );
}

export function Select({ label, hideLabel, value, onChange, children, className = '' }: { label: string; hideLabel?: boolean; value: string; onChange: (v: string) => void; children: ReactNode; className?: string }) {
  const id = useId();
  return (
    <div className={className}>
      <label htmlFor={id} className={hideLabel ? 'sr-only' : 'mb-1.5 block text-sm font-semibold text-ink'}>{label}</label>
      <select id={id} value={value} onChange={e => onChange(e.target.value)} className="field cursor-pointer pr-3 [&_option]:bg-night-2 [&_optgroup]:bg-night-2">{children}</select>
    </div>
  );
}
