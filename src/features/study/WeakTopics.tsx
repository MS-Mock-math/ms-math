import { useCallback, useEffect, useState } from 'react';
import { LoadError } from '@/components/ui/LoadError';
import { SectionTitle } from '@/components/ui/SectionTitle';
import { RowSkeletons } from '@/components/ui/Skeleton';
import { PASS, pct, rankWeak } from '@/lib/study';
import { backend, message } from '@/services/backend';
import { useApp } from '@/store/AppStore';
import type { TopicScore } from '@/services/study';
import type { Tab } from '@/types';
import { Back, Empty, NeedAuth, TopicLine } from './parts';

export function WeakTopics({ onTab, onTopic, onAuth }: { onTab: (t: Tab) => void; onTopic: (slug: string) => void; onAuth: () => void }) {
  const { profile, ready } = useApp();
  const [data, setData] = useState<TopicScore[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [all, setAll] = useState(false);
  const id = profile?.id;
  const load = useCallback(() => { setError(null); if (id) backend.study?.weak().then(setData, e => setError(message(e))); }, [id]);
  useEffect(load, [load]);
  const weak = rankWeak(data ?? []), good = (data ?? []).filter(s => pct(s) >= PASS).sort((a, b) => pct(b) - pct(a) || b.total - a.total);
  return (
    <section>
      <Back onClick={() => onTab('bosh')} />
      <SectionTitle title="Zaif mavzular">Oxirgi 20 ta mock natijangiz kitob mavzulari bo‘yicha. Tepada eng ko‘p ball yo‘qotgan mavzularingiz turadi.</SectionTitle>
      {ready && !profile ? <NeedAuth text="Tahlil mock natijalaringizdan yig‘iladi. Hisobingizga kiring va bitta mock yeching." onAuth={onAuth} /> : error ? <LoadError text={error} onRetry={load} /> : !data ? <RowSkeletons n={6} /> : !data.length ? (
        <Empty title="Hali mock yechmagansiz"><p>Bitta mockdan keyin qaysi mavzuni takrorlash kerakligi shu yerda chiqadi.</p><button type="button" className="btn-cta mt-5" onClick={() => onTab('mock')}>Mockka o‘tish</button></Empty>
      ) : (
        <>
          <h2 className="mb-3 text-xl font-extrabold tracking-tight">Takrorlash kerak: {weak.length}</h2>
          {weak.length ? <ul className="glass divide-y divide-white/10 rounded-3xl px-2">{(all ? weak : weak.slice(0, 10)).map(s => <TopicLine key={s.slug ?? s.name} s={s} onTopic={onTopic} />)}</ul> : <p className="glass rounded-3xl p-6 text-center">Hamma mavzuda natijangiz {PASS}% dan yuqori.</p>}
          {weak.length > 10 && !all && <button type="button" className="btn-glass mt-3 w-full" onClick={() => setAll(true)}>Yana {weak.length - 10} ta mavzu</button>}
          {good.length > 0 && <details className="glass mt-5 rounded-3xl p-4"><summary className="flex min-h-11 cursor-pointer items-center px-1 text-lg font-bold text-ink">Yaxshi o‘zlashtirilgan: {good.length}</summary><ul className="mt-1 divide-y divide-white/10">{good.map(s => <TopicLine key={s.slug ?? s.name} s={s} onTopic={onTopic} />)}</ul></details>}
        </>
      )}
    </section>
  );
}
