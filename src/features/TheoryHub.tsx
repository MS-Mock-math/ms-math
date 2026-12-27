import { ArrowRight, TriangleAlert, X, Check } from 'lucide-react';
import { GlassCard } from '@/components/ui/GlassCard';
import { Formula, MathText } from '@/components/ui/MathText';
import { SectionTitle } from '@/components/ui/SectionTitle';
import { THEORY } from '@/data/theory';
import { useApp } from '@/store/AppStore';
import type { Topic } from '@/types';

export function TheoryHub({ onStart }: { onStart: (c: Topic) => void }) {
  const { topicBySlug } = useApp();
  return (
    <section>
      <SectionTitle title="Nazariya">Asosiy mavzularning formulalari va eng ko‘p uchraydigan xatosi. To‘liq nazariya kitobda.</SectionTitle>
      <div className="grid gap-4 lg:grid-cols-2">
        {THEORY.map(t => {
          const c = topicBySlug(t.slug);
          return (
            <GlassCard key={t.slug} className="flex flex-col p-5 sm:p-6 lg:last:odd:col-span-2">
              <p className="text-sm text-dim">{c ? `${c.no}-mavzu, ${c.subject}` : '\u00A0'}</p>
              <h2 className="mt-1 text-xl font-bold">{t.title}</h2>
              <p className="mt-2 leading-relaxed"><MathText>{t.lead}</MathText></p>
              <dl className="mt-4 divide-y divide-white/10 border-y border-white/10">
                {t.formulas.map(f => (
                  <div key={f.label} className="py-3"><dt className="text-sm text-dim"><MathText>{f.label}</MathText></dt><dd className="mt-1 text-[17px] text-ink"><Formula tex={f.tex} /></dd></div>
                ))}
              </dl>
              <div className="mt-4 rounded-2xl bg-amber-300/10 p-4 leading-relaxed">
                <p className="mb-1 flex items-center gap-2 font-bold text-amber-200"><TriangleAlert size={17} aria-hidden />Diqqat!</p>
                <MathText>{t.attention}</MathText>
              </div>
              <div className="mt-3 rounded-2xl bg-rose-400/10 p-4 leading-relaxed">
                <p className="mb-2 font-bold text-rose-200">Tipik xato</p>
                <div className="flex items-center gap-2 text-ink"><X size={17} className="shrink-0 text-rose-300" aria-label="Noto‘g‘ri" /><Formula tex={t.mistake.wrong} className="min-w-0" /></div>
                <div className="mt-2 flex items-center gap-2 text-ink"><Check size={17} className="shrink-0 text-emerald-300" aria-label="To‘g‘ri" /><Formula tex={t.mistake.right} className="min-w-0" /></div>
                <p className="mt-2"><MathText>{t.mistake.why}</MathText></p>
              </div>
              {c && <div className="mt-auto pt-5"><button type="button" className="btn-glass w-full" onClick={() => onStart(c)}>Shu mavzudan test yechish<ArrowRight size={17} /></button></div>}
            </GlassCard>
          );
        })}
      </div>
    </section>
  );
}
