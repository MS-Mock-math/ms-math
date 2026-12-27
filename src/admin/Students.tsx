import { useCallback, useEffect, useState } from 'react';
import { ArrowDown, ArrowUp } from 'lucide-react';
import { LoadError } from '@/components/ui/LoadError';
import { Pager } from '@/components/ui/Pager';
import { RowSkeletons } from '@/components/ui/Skeleton';
import { useDebounced } from '@/hooks/useDebounced';
import { fmt } from '@/lib/quiz';
import { date } from '@/lib/text';
import { backend, message, type Page } from '@/services/backend';
import type { Student, StudentSort } from '@/types';

const COLS: { id: StudentSort; label: string; right?: boolean }[] = [
  { id: 'name', label: 'Ism-familiya' }, { id: 'age', label: 'Yosh', right: true }, { id: 'xp', label: 'XP', right: true },
  { id: 'tests', label: 'Testlar', right: true }, { id: 'accuracy', label: 'Aniqlik', right: true }, { id: 'lastActive', label: 'Oxirgi faollik', right: true },
];

export function Students() {
  const [search, setSearch] = useState('');
  const [sort, setSort] = useState<{ by: StudentSort; desc: boolean }>({ by: 'xp', desc: true });
  const [page, setPage] = useState(0);
  const [data, setData] = useState<Page<Student> | null>(null);
  const [error, setError] = useState<string | null>(null);
  const text = useDebounced(search);
  const load = useCallback(() => {
    let on = true;
    setError(null);
    backend.admin.students({ search: text, sort: sort.by, desc: sort.desc, page }).then(d => on && setData(d), e => on && setError(message(e)));
    return () => { on = false; };
  }, [text, sort, page]);
  useEffect(load, [load]);
  const by = (id: StudentSort) => { setPage(0); setSort(s => (s.by === id ? { by: id, desc: !s.desc } : { by: id, desc: id !== 'name' })); };
  return (
    <>
      <div className="mb-3 flex flex-wrap items-center gap-3"><input className="field flex-1 basis-56" value={search} onChange={e => { setSearch(e.target.value); setPage(0); }} placeholder="Ism bo‘yicha qidirish" aria-label="O‘quvchini qidirish" />{data && <p className="text-sm tabular-nums text-dim">{fmt(data.total)} kishi</p>}</div>
      {error ? <LoadError text={error} onRetry={load} /> : (
        <div className="glass overflow-x-auto rounded-3xl p-2">
          {!data ? <RowSkeletons /> : !data.rows.length ? <p className="p-8 text-center">{text ? 'Bunday o‘quvchi topilmadi.' : 'Hali hech kim ro‘yxatdan o‘tmagan.'}</p> : (
            <table className="w-full min-w-[680px] border-separate border-spacing-y-1 text-left">
              <thead className="text-sm text-dim"><tr>{COLS.map(c => (
                <th key={c.id} scope="col" aria-sort={sort.by === c.id ? (sort.desc ? 'descending' : 'ascending') : 'none'} className={c.right ? 'text-right' : ''}>
                  <button type="button" onClick={() => by(c.id)} className={`inline-flex min-h-11 items-center gap-1 rounded-xl px-3 font-semibold hover:text-ink ${sort.by === c.id ? 'text-ink' : ''}`}>{c.label}{sort.by === c.id && (sort.desc ? <ArrowDown size={14} aria-hidden /> : <ArrowUp size={14} aria-hidden />)}</button>
                </th>))}</tr></thead>
              <tbody>{data.rows.map((s, i) => (
                <tr key={s.id} className={`h-12 [&>td:first-child]:rounded-l-2xl [&>td:last-child]:rounded-r-2xl [&>td]:px-3 ${i % 2 ? '' : 'bg-white/[0.04]'}`}>
                  <td className="font-semibold text-ink">{s.name}{s.role === 'admin' && <span className="ml-2 rounded-full bg-cyan-300 px-2 py-0.5 text-xs font-bold text-night">admin</span>}</td>
                  <td className="text-right tabular-nums">{s.age ?? '–'}</td><td className="text-right font-bold tabular-nums text-ink">{fmt(s.xp)}</td><td className="text-right tabular-nums">{s.tests}</td><td className="text-right tabular-nums">{s.tests ? `${s.accuracy}%` : '–'}</td><td className="text-right tabular-nums">{date(s.lastActive)}</td>
                </tr>))}</tbody>
            </table>
          )}
        </div>
      )}
      {data && <Pager page={page} total={data.total} onPage={setPage} />}
    </>
  );
}
