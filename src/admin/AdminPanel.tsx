import { useCallback, useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { BookOpen, ClipboardCheck, DatabaseBackup, FileUp, Flag, ListChecks, PenLine, Radio, Users } from 'lucide-react';
import { SectionTitle } from '@/components/ui/SectionTitle';
import { spring } from '@/lib/motion';
import { stale } from '@/lib/backup';
import { backend } from '@/services/backend';
import type { ReportRow } from '@/services/care';
import { Backup } from './Backup';
import { BulkImport } from './BulkImport';
import { Groups } from './Groups';
import { LiveAdmin } from './LiveAdmin';
import { MockAdmin } from './MockAdmin';
import { QuestionEditor } from './QuestionEditor';
import { Reports } from './Reports';
import { Students } from './Students';
import { TopicsAdmin } from './TopicsAdmin';

const TABS = [
  { id: 'topics', label: 'Mavzular', icon: BookOpen },
  { id: 'questions', label: 'Savol qo‘shish', icon: PenLine },
  { id: 'import', label: 'Ommaviy yuklash', icon: FileUp },
  { id: 'mock', label: 'Mock', icon: ClipboardCheck },
  { id: 'live', label: 'Jonli mock', icon: Radio },
  { id: 'groups', label: 'Guruhlar', icon: ListChecks },
  { id: 'students', label: 'O‘quvchilar', icon: Users },
  { id: 'reports', label: 'Xabarlar', icon: Flag },
  { id: 'backup', label: 'Zaxira nusxa', icon: DatabaseBackup },
] as const;

export function AdminPanel() {
  const [tab, setTab] = useState<(typeof TABS)[number]['id']>('topics');
  const [count, setCount] = useState(0);
  const [late, setLate] = useState(false);
  const [fix, setFix] = useState<ReportRow | null>(null);
  useEffect(() => {
    backend.care?.admin.reportCount().then(setCount, () => {});
    backend.care?.admin.lastBackup().then(b => setLate(stale(b?.at)), () => {});
  }, []);
  // xabardan ochilgan savol saqlansa, xabar ham yopiladi va ro‘yxatga qaytiladi
  const fixed = useCallback(async () => {
    if (!fix) return;
    await backend.care!.admin.close(fix.target, true).catch(() => {});
    setFix(null);
    setTab('reports');
  }, [fix]);
  return (
    <section>
      <SectionTitle title="Admin Panel">Mavzular, savollar, guruhlar, jonli mock, o‘quvchilar natijasi va zaxira nusxa.</SectionTitle>
      {!backend.live && <p className="mb-4 rounded-2xl border border-amber-300/30 bg-amber-300/10 px-4 py-3 text-[15px] text-amber-100"><b>Sinov rejimi.</b> Supabase ulanmagan, shuning uchun o‘zgarishlar faqat shu brauzerda qoladi va boshqalarga ko‘rinmaydi.</p>}
      <div role="tablist" aria-label="Admin bo‘limlari" className="mb-5 grid grid-cols-2 gap-1 rounded-[22px] border border-white/10 bg-black/25 p-1 lg:grid-cols-5">
        {TABS.map(({ id, label, icon: Icon }) => {
          const on = id === tab;
          return (
            <button key={id} type="button" role="tab" id={`tab-${id}`} aria-selected={on} aria-controls="admin-body" onClick={() => { setFix(null); setTab(id); }} className={`relative isolate flex min-h-12 last:col-span-2 items-center justify-center gap-2 rounded-[18px] px-1 text-[15px] lg:text-sm font-semibold transition-colors ${on ? 'text-ink' : 'text-body hover:text-ink'}`}>
              {on && <motion.span layoutId="admin-pill" transition={spring} className="absolute inset-0 -z-10 rounded-[18px] pill" />}
              <Icon size={18} aria-hidden />{label}
              {id === 'reports' && count > 0 && <span className="grid h-5 min-w-5 place-items-center rounded-full bg-cyan-300 px-1 text-[11px] font-bold tabular-nums text-night"><span className="sr-only">yangi: </span>{count}</span>}
              {id === 'backup' && late && <span className="size-2.5 rounded-full bg-amber-300"><span className="sr-only">nusxa olish vaqti keldi</span></span>}
            </button>
          );
        })}
      </div>
      <div id="admin-body" role="tabpanel" aria-labelledby={`tab-${tab}`}>
        {tab === 'topics' && <TopicsAdmin />}
        {tab === 'questions' && <QuestionEditor start={fix?.question ?? undefined} onSaved={fix ? fixed : undefined} />}
        {tab === 'import' && <BulkImport />}
        {tab === 'mock' && <MockAdmin start={fix?.block ? [fix.block.variantId, fix.block.slot] : undefined} onSaved={fix ? fixed : undefined} />}
        {tab === 'live' && <LiveAdmin />}
        {tab === 'groups' && <Groups />}
        {tab === 'students' && <Students />}
        {tab === 'reports' && <Reports onCount={setCount} onFix={r => { setFix(r); setTab(r.question ? 'questions' : 'mock'); }} />}
        {tab === 'backup' && <Backup onSaved={() => setLate(false)} />}
      </div>
    </section>
  );
}
