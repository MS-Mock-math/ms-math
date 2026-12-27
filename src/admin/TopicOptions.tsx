import { useMemo } from 'react';
import { useApp } from '@/store/AppStore';
import type { Topic } from '@/types';

/** <select> ichida mavzular kitob bo‘limlari bo‘yicha guruhlanadi */
export function TopicOptions({ topics: only }: { topics?: Topic[] }) {
  const app = useApp(), topics = only ?? app.topics;
  const groups = useMemo(() => {
    const m = new Map<string, Topic[]>();
    for (const t of topics ?? []) {
      const k = t.section ?? t.subject;
      m.set(k, [...(m.get(k) ?? []), t]);
    }
    return [...m];
  }, [topics]);
  return groups.map(([g, ts]) => <optgroup key={g} label={g}>{ts.map(t => <option key={t.id} value={t.id}>{t.no}. {t.title.replace(/\$/g, '')}</option>)}</optgroup>);
}
