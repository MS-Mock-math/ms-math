import { useDeferredValue, useEffect, useMemo, useRef, useState } from 'react';
import { motion } from 'framer-motion';
import { Play, QrCode, Search, X } from 'lucide-react';
import { GlassCard } from '@/components/ui/GlassCard';
import { LoadError } from '@/components/ui/LoadError';
import { Formula, MathText } from '@/components/ui/MathText';
import { Segmented } from '@/components/ui/Segmented';
import { TopicSkeletons } from '@/components/ui/Skeleton';
import { smooth, spring } from '@/lib/motion';
import { fold } from '@/lib/text';
import { useApp } from '@/store/AppStore';
import type { Subject, Topic } from '@/types';

const OTHER = 'Boshqa mavzular';

interface Props {
  onStart: (t: Topic) => void;
  onQR: (t: Topic) => void;
}

export function TopicCatalog({ onStart, onQR }: Props) {
  const { topics, topicsError, loadTopics, solved } = useApp();
  const [query, setQuery] = useState('');
  const [subject, setSubject] = useState<'all' | Subject>('all');
  const [picked, setPicked] = useState<string | null>(null);
  const q = fold(useDeferredValue(query).trim());

  const pool = useMemo(() => (topics ?? []).filter(t => subject === 'all' || t.subject === subject), [topics, subject]);
  const sections = useMemo(() => {
    const m = new Map<string, Topic[]>();
    for (const t of pool) m.set(t.section ?? OTHER, [...(m.get(t.section ?? OTHER) ?? []), t]);
    return [...m];
  }, [pool]);
  const section = sections.find(([s]) => s === picked) ?? sections[0];
  const list = q ? pool.filter(t => fold(`${t.no}-mavzu ${t.title} ${t.description} ${t.section ?? ''}`).includes(q)).slice(0, 40) : (section?.[1] ?? []);

  return (
    <section aria-labelledby="mavzular-h" className="pt-10">
      <h1 id="mavzular-h" className="text-3xl font-extrabold tracking-tight sm:text-4xl">Kitob mavzulari</h1>
      <div className="mb-5 mt-4 grid gap-3 md:grid-cols-[1fr_auto]">
        <div className="relative">
          <Search size={18} className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-dim" aria-hidden />
          <input value={query} onChange={e => setQuery(e.target.value)} className="field h-[54px] rounded-[20px] px-12" placeholder="Mavzu nomi yoki raqami" aria-label="Mavzuni qidirish" enterKeyHint="search" />
          {query && <button type="button" onClick={() => setQuery('')} aria-label="Tozalash" className="absolute right-1 top-1/2 grid size-11 -translate-y-1/2 place-items-center rounded-2xl text-dim hover:text-ink"><X size={18} /></button>}
        </div>
        <div className="md:w-[340px]">
          <Segmented label="Fan" hideLabel value={subject} onChange={setSubject} options={[{ value: 'all', label: 'Barchasi' }, { value: 'Algebra', label: 'Algebra' }, { value: 'Geometriya', label: 'Geometriya' }]} />
        </div>
      </div>

      {topicsError && !topics ? <LoadError text={topicsError} onRetry={loadTopics} /> : !topics ? <TopicSkeletons /> : (
        <div className={q || sections.length < 2 ? '' : 'lg:grid lg:grid-cols-[270px_1fr] lg:items-start lg:gap-5'}>
          {!q && sections.length > 1 && <Sections items={sections} active={section![0]} onPick={setPicked} />}
          <div className="min-w-0">
            {!q && section && sections.length > 1 && <h3 className="mb-3 text-lg font-bold max-lg:sr-only">{section[0]}</h3>}
            <div className="grid gap-4 sm:grid-cols-2">
              {list.map(t => <TopicCard key={t.id} topic={t} solved={solved.get(t.id)?.size ?? 0} onStart={onStart} onQR={onQR} />)}
            </div>
            {!list.length && (
              <div className="glass rounded-3xl p-8 text-center">
                <p className="text-ink">{q ? `«${query}» bo‘yicha mavzu topilmadi.` : 'Hali mavzu qo‘shilmagan.'}</p>
                {(q || subject !== 'all') && <button type="button" className="btn-glass mt-4" onClick={() => { setQuery(''); setSubject('all'); }}>Hamma mavzularni ko‘rsatish</button>}
              </div>
            )}
          </div>
        </div>
      )}
    </section>
  );
}

/** Kitob bo‘limlari: kompyuterda yon ro‘yxat, telefonda suriladigan qator */
function Sections({ items, active, onPick }: { items: [string, Topic[]][]; active: string; onPick: (s: string) => void }) {
  const box = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = box.current?.querySelector<HTMLElement>('[aria-current]'), b = box.current;
    if (el && b) b.scrollTo({ left: el.offsetLeft - (b.clientWidth - el.clientWidth) / 2, behavior: 'smooth' });
  }, [active]);
  return (
    <nav aria-label="Kitob bo‘limlari" className="mb-4 max-lg:-mx-4 lg:sticky lg:top-28 lg:mb-0">
      <div ref={box} className="relative flex gap-1.5 overflow-x-auto px-4 pb-1 [scrollbar-width:none] lg:glass lg:max-h-[calc(100dvh-9rem)] lg:flex-col lg:gap-0.5 lg:overflow-y-auto lg:rounded-3xl lg:p-2">
        {items.map(([s, ts]) => {
          const on = s === active;
          return (
            <button key={s} type="button" onClick={() => onPick(s)} aria-current={on ? 'true' : undefined} className={`relative isolate flex min-h-11 shrink-0 items-center gap-2 rounded-2xl px-3.5 py-2 text-left text-sm font-semibold leading-snug transition-colors max-lg:max-w-[260px] max-lg:border max-lg:border-white/10 max-lg:bg-white/[0.06] ${on ? 'text-ink' : 'text-body hover:text-ink'}`}>
              {on && <motion.span layoutId="section-pill" transition={spring} className="absolute inset-0 -z-10 rounded-2xl pill" />}
              <span className="flex-1 max-lg:truncate">{s}</span><span className={`text-xs tabular-nums ${on ? 'text-body' : 'text-dim'}`}>{ts.length}</span>
            </button>
          );
        })}
      </div>
    </nav>
  );
}

function TopicCard({ topic: t, solved, onStart, onQR }: { topic: Topic; solved: number } & Props) {
  const share = t.count ? Math.min(1, solved / t.count) : 0;
  return (
    <GlassCard lift className="flex min-w-0 flex-col p-5 sm:p-6" data-topic={t.slug}>
      <div className="flex items-center justify-between gap-3 text-sm">
        <span className="rounded-full bg-white/10 px-3 py-1 font-bold text-ink">{t.no}-mavzu</span>
        <span className={t.published ? (t.subject === 'Algebra' ? 'font-semibold text-indigo-300' : 'font-semibold text-cyan-300') : 'font-semibold text-amber-200'}>{t.published ? t.subject : 'Yashirin'}</span>
      </div>
      {t.formula && <Formula tex={t.formula} className="mt-5 text-lg text-ink/85" />}
      <h3 className="mt-5 text-lg font-bold leading-snug"><MathText>{t.title}</MathText></h3>
      {t.description && t.description !== t.title && <p className="mt-1.5 line-clamp-2 text-[15px] leading-relaxed"><MathText>{t.description}</MathText></p>}
      <div className="mt-auto pt-4">
        <div className="flex justify-between text-sm"><span className="text-body">{t.count ? `${t.count} ta savol` : 'Savol hali yo‘q'}</span><span className="tabular-nums text-dim">{solved ? `${solved} tasi yechilgan` : 'Hali boshlanmagan'}</span></div>
        <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-white/10" role="progressbar" aria-valuenow={Math.round(share * 100)} aria-valuemin={0} aria-valuemax={100} aria-label={`${t.title}: o‘zlashtirish`}>
          <motion.div className="h-full origin-left rounded-full bg-emerald-400" initial={false} animate={{ scaleX: share }} transition={smooth} />
        </div>
        <div className="mt-5 flex gap-2.5">
          <button type="button" className="btn-cta flex-1" onClick={() => onStart(t)} disabled={!t.count}><Play size={16} fill="currentColor" />Testni boshlash</button>
          <button type="button" className="btn-icon" onClick={() => onQR(t)} aria-label={`${t.title}: QR-kod`} title="QR-kod"><QrCode size={19} /></button>
        </div>
      </div>
    </GlassCard>
  );
}
