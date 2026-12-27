import { useEffect, useMemo, useState } from 'react';
import { topicStates, type TopicState } from '@/lib/progress';
import { rankWeak } from '@/lib/study';
import { backend } from '@/services/backend';
import { useApp } from '@/store/AppStore';
import type { Topic } from '@/types';

const SKIN: Record<TopicState, string> = { new: 'bg-white/[0.09] text-body hover:bg-white/20', weak: 'map-weak hover:brightness-95', good: 'map-good hover:brightness-95' };
const NAME: Record<TopicState, string> = { new: 'boshlanmagan', weak: 'takrorlash kerak', good: 'o‘zlashtirilgan' };

/** 102 ta mavzu bir qarashda: yashil – o‘zlashtirilgan, sariq – zaif, kulrang – boshlanmagan */
export function BookMap({ mocks, onTopic }: { mocks: number; onTopic: (slug: string) => void }) {
  const { topics, topicById, results, profile } = useApp();
  const [weak, setWeak] = useState<ReadonlySet<string>>(new Set());
  const id = profile?.id;
  useEffect(() => {
    if (!mocks || !id) return setWeak(new Set());
    backend.study?.weak().then(l => setWeak(new Set(rankWeak(l).flatMap(s => (s.slug ? [s.slug] : [])))), () => {});
  }, [mocks, id]);
  const book = useMemo(() => (topics ?? []).filter(t => t.subject === 'Algebra' && t.published), [topics]);
  const states = useMemo(() => topicStates(results, weak, x => topicById(x)?.slug), [results, weak, topicById]);
  const sections = useMemo(() => {
    const m = new Map<string, Topic[]>();
    for (const t of book) m.set(t.section ?? '', [...(m.get(t.section ?? '') ?? []), t]);
    return [...m];
  }, [book]);
  if (!book.length) return null;
  const of = (t: Topic) => states.get(t.slug) ?? 'new';
  const good = book.filter(t => of(t) === 'good').length, bad = book.filter(t => of(t) === 'weak').length;
  return (
    <section aria-labelledby="xarita-h" className="pt-12" data-map>
      <div className="flex flex-wrap items-end justify-between gap-x-6 gap-y-3">
        <div><h2 id="xarita-h" className="text-2xl font-extrabold tracking-tight">Kitob xaritasi</h2><p className="mt-1.5">{good || bad ? `${book.length} mavzudan ${good} tasi o‘zlashtirilgan${bad ? `, ${bad} tasini takrorlash kerak` : ''}.` : `${book.length} ta mavzu. Test yechganingiz sari kataklar rangga kiradi.`}</p></div>
        <ul className="flex flex-wrap gap-x-4 gap-y-1 text-sm">{(['good', 'weak', 'new'] as const).map(s => <li key={s} className="flex items-center gap-2"><i className={`size-3 rounded ${SKIN[s].split(' ')[0]} ${s === 'new' ? 'ring-1 ring-inset ring-white/20' : ''}`} />{NAME[s]}</li>)}</ul>
      </div>
      <div className="mt-5 grid gap-x-8 gap-y-5 sm:grid-cols-2 lg:grid-cols-3">
        {sections.map(([name, ts]) => (
          <div key={name}>
            <h3 className="mb-2 line-clamp-1 text-sm font-semibold text-body" title={name}>{name}</h3>
            <div className="flex flex-wrap gap-1.5">{ts.map(t => {
              const s = of(t), title = `${t.no}. ${t.title.replace(/\$[^$]*\$/g, '').replace(/\(\s*\)/g, '').trim()}: ${NAME[s]}`;
              return <button key={t.id} type="button" data-cell={s} title={title} aria-label={title} onClick={() => onTopic(t.slug)} className={`grid size-9 place-items-center rounded-lg text-[13px] font-bold tabular-nums transition ${SKIN[s]}`}>{t.no}</button>;
            })}</div>
          </div>
        ))}
      </div>
    </section>
  );
}
