import type { ReactNode } from 'react';
import { ArrowLeft, ArrowRight, LogIn } from 'lucide-react';
import { MathText } from '@/components/ui/MathText';
import { pct } from '@/lib/study';
import { useApp } from '@/store/AppStore';
import type { TopicScore } from '@/services/study';

/** Bosh sahifaga qaytish: bu sahifalar menyuda yo‘q */
export const Back = ({ onClick, children = 'Bosh sahifa' }: { onClick: () => void; children?: ReactNode }) => (
  <button type="button" onClick={onClick} className="-ml-2 mb-3 inline-flex min-h-11 items-center gap-2 rounded-2xl px-2 font-semibold text-body hover:text-ink"><ArrowLeft size={18} aria-hidden />{children}</button>
);

export const NeedAuth = ({ text, onAuth }: { text: string; onAuth: () => void }) => (
  <div className="glass rounded-3xl p-7 text-center"><p className="mx-auto max-w-md text-[17px] leading-relaxed">{text}</p><button type="button" className="btn-cta mt-5" onClick={onAuth}><LogIn size={17} />Kirish yoki ro‘yxatdan o‘tish</button></div>
);
export const Empty = ({ title, children }: { title: string; children: ReactNode }) => (
  <div className="glass rounded-3xl p-7 text-center"><p className="text-lg font-bold text-ink">{title}</p><div className="mx-auto mt-2 max-w-md leading-relaxed">{children}</div></div>
);

/** Mavzu qatori: nomi, natija chizig‘i, testga o‘tish */
export function TopicLine({ s, onTopic }: { s: TopicScore; onTopic: (slug: string) => void }) {
  const { topicBySlug } = useApp();
  const t = s.slug ? topicBySlug(s.slug) : undefined, p = pct(s);
  const color = p < 40 ? 'bg-rose-400' : p < 60 ? 'bg-amber-300' : 'bg-emerald-400';
  const body = (
    <>
      <span className="min-w-0 flex-1">
        <span className="block font-semibold leading-snug text-ink"><MathText>{t?.title ?? s.name ?? s.slug ?? ''}</MathText></span>
        <span className="mt-2 flex items-center gap-3"><span className="h-1.5 flex-1 overflow-hidden rounded-full bg-white/10"><span className={`block h-full rounded-full ${color}`} style={{ width: `${Math.max(p, 3)}%` }} /></span><span className="w-24 shrink-0 text-right text-sm tabular-nums text-body">{s.correct} / {s.total} to‘g‘ri</span></span>
        {!t && <span className="mt-1 block text-sm text-dim">Kitobda bu mavzu hali yo‘q</span>}
      </span>
      {t && <span className="flex shrink-0 items-center gap-1 text-sm font-semibold text-cyan-300">Mashq<ArrowRight size={16} aria-hidden /></span>}
    </>
  );
  return <li>{t ? <button type="button" onClick={() => onTopic(t.slug)} className="flex w-full items-center gap-4 rounded-2xl px-3 py-3.5 text-left hover:bg-white/[0.05]">{body}</button> : <div className="flex items-center gap-4 px-3 py-3.5">{body}</div>}</li>;
}
