import { useCallback, useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { Crown, Medal } from 'lucide-react';
import { Select } from '@/components/ui/Field';
import { LoadError } from '@/components/ui/LoadError';
import { SectionTitle } from '@/components/ui/SectionTitle';
import { RowSkeletons } from '@/components/ui/Skeleton';
import { spring } from '@/lib/motion';
import { fmt } from '@/lib/quiz';
import { backend, message } from '@/services/backend';
import { useApp } from '@/store/AppStore';
import type { Group } from '@/services/study';
import type { LeaderRow } from '@/types';

const MEDAL = ['bg-amber-300 text-amber-950', 'bg-slate-300 text-slate-900', 'bg-orange-400 text-orange-950'];

export function Leaderboard({ onAuth }: { onAuth: () => void }) {
  const { profile, stats } = useApp();
  const [rows, setRows] = useState<LeaderRow[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [groups, setGroups] = useState<Group[]>([]);
  const [group, setGroup] = useState('');
  const id = profile?.id;
  useEffect(() => { setGroup(''); setGroups([]); if (id) backend.study?.groups.list().then(setGroups, () => {}); }, [id]);
  const load = useCallback(() => {
    let on = true;
    setError(null);
    (group ? backend.study!.groups.board(group) : backend.leaderboard()).then(r => on && setRows(r), e => on && setError(message(e)));
    return () => { on = false; };
  }, [group]);
  useEffect(load, [load, id, stats.xp]);

  const my = rows?.findIndex(r => r.me) ?? -1, me = rows?.[my], above = rows?.[my - 1];
  const line = !rows ? 'Eng ko‘p XP yig‘gan o‘quvchilar.'
    : me && me.rank === 1 ? 'Birinchi o‘rindasiz.'
    : me && above && me.xp > 0 ? `${me.rank}-o‘rindasiz. ${above.rank === me.rank - 1 ? `Yuqoridagi o‘ringa ${fmt(above.xp - me.xp + 1)} XP qoldi.` : `Birinchi ellikka kirish uchun ${fmt(above.xp - me.xp + 1)} XP kerak.`}`
    : profile ? 'Taymerli test yeching, ismingiz shu jadvalga qo‘shiladi.' : 'Eng ko‘p XP yig‘gan 50 o‘quvchi.';
  return (
    <section>
      <SectionTitle title="Reyting">{line} XP taymerli testdan, har savol uchun bir marta beriladi.</SectionTitle>
      {groups.length > 0 && <Select label="Kimlar orasida" className="mb-4 sm:max-w-sm" value={group} onChange={v => { setRows(null); setGroup(v); }}><option value="">Hamma o‘quvchilar</option>{groups.map(g => <option key={g.id} value={g.id}>{g.name}</option>)}</Select>}
      {!backend.live && <p className="mb-4 rounded-2xl border border-white/10 bg-black/25 px-4 py-3 text-[15px]">Umumiy reyting Supabase ulangach ishlaydi. Hozir faqat shu qurilmadagi natija ko‘rinadi.</p>}
      {backend.live && !profile && (
        <div className="glass mb-4 flex flex-wrap items-center gap-3 rounded-3xl p-4"><p className="min-w-0 flex-1 basis-56">{stats.xp ? `Mehmon sifatida ${fmt(stats.xp)} XP yig‘dingiz. Ro‘yxatdan o‘tsangiz, reytingga qo‘shiladi.` : 'Reytingda ko‘rinish uchun ro‘yxatdan o‘ting.'}</p><button type="button" className="btn-glass max-sm:w-full" onClick={onAuth}>Ro‘yxatdan o‘tish</button></div>
      )}
      {error && !rows ? <LoadError text={error} onRetry={load} /> : (
        <div className="glass overflow-hidden rounded-3xl p-1.5 sm:p-2">
          {!rows ? <RowSkeletons /> : !rows.length ? <p className="p-8 text-center">{group ? 'Bu guruhda hali o‘quvchi yo‘q.' : 'Hali hech kim test yechmagan. Birinchi bo‘ling!'}</p> : (
            <table className="w-full border-separate border-spacing-y-1 text-left">
              <thead className="text-sm text-dim">
                <tr><th scope="col" className="w-12 px-2.5 py-2 font-medium sm:w-20 sm:px-4">O‘rin</th><th scope="col" className="px-2 font-medium">O‘quvchi</th><th scope="col" className="px-2 text-right font-medium">XP</th><th scope="col" className="px-2 text-right font-medium sm:px-4">Aniqlik</th><th scope="col" className="hidden px-4 text-right font-medium sm:table-cell">Testlar</th></tr>
              </thead>
              <tbody>
                {rows.map((r, i) => {
                  const place = r.rank - 1;
                  return (
                    <motion.tr key={r.id} layout="position" transition={spring} data-me={r.me || undefined} aria-current={r.me ? 'true' : undefined} className={`h-14 [&>td:first-child]:rounded-l-2xl [&>td:last-child]:rounded-r-2xl ${r.me ? 'bg-cyan-500/20' : i % 2 ? '' : 'bg-white/[0.04]'}`}>
                      <td className="px-2.5 sm:px-4">{place < 3 ? <span className={`grid size-8 place-items-center rounded-full ${MEDAL[place]}`} title={`${r.rank}-o‘rin`}>{place ? <Medal size={16} aria-hidden /> : <Crown size={16} aria-hidden />}<span className="sr-only">{r.rank}</span></span> : <span className="pl-2.5 font-semibold tabular-nums text-body">{r.rank}</span>}</td>
                      <td className="max-w-0 px-2"><div className="flex items-center gap-2"><span className="truncate font-semibold text-ink">{r.name}</span>{r.me && <span className="shrink-0 rounded-full bg-cyan-300 px-2 py-0.5 text-xs font-bold text-night">Siz</span>}</div></td>
                      <td className="w-[60px] whitespace-nowrap px-1.5 text-right font-bold sm:w-24 sm:px-2 tabular-nums text-ink">{fmt(r.xp)}</td>
                      <td className="w-[64px] px-2 text-right tabular-nums sm:w-28 sm:px-4">{r.tests ? `${r.accuracy}%` : '–'}</td>
                      <td className="hidden w-28 px-4 text-right tabular-nums sm:table-cell">{r.tests}</td>
                    </motion.tr>
                  );
                })}
              </tbody>
            </table>
          )}
        </div>
      )}
    </section>
  );
}
