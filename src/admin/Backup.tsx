import { useCallback, useEffect, useState } from 'react';
import { Download, ShieldAlert } from 'lucide-react';
import { LoadError } from '@/components/ui/LoadError';
import { RowSkeletons } from '@/components/ui/Skeleton';
import { useToast } from '@/components/ui/Toast';
import { download } from '@/lib/download';
import { gzip, stale } from '@/lib/backup';
import { fmt } from '@/lib/quiz';
import { when } from '@/lib/study';
import { backend, message } from '@/services/backend';
import type { BackupInfo } from '@/services/care';

const NAMES: [string, string][] = [['profiles', 'foydalanuvchi'], ['quiz_attempts', 'mavzu testi natijasi'], ['mock_attempts', 'mock natijasi'], ['live_mocks', 'jonli mock'], ['study_groups', 'guruh'], ['questions', 'kitob savoli'], ['mock_blocks', 'mock topshirig‘i']];

export function Backup({ onSaved }: { onSaved: () => void }) {
  const toast = useToast();
  const [last, setLast] = useState<BackupInfo | null | undefined>(undefined);
  const [error, setError] = useState<string | null>(null);
  const [rows, setRows] = useState<number | null>(null);
  const [counts, setCounts] = useState<Record<string, number> | null>(null);
  const load = useCallback(() => { setError(null); backend.care!.admin.lastBackup().then(setLast, e => setError(message(e))); }, []);
  useEffect(() => { if (backend.care) load(); }, [load]);
  if (!backend.care) return <p className="glass rounded-3xl p-8 text-center">Zaxira nusxa Supabase ulangan saytda ishlaydi.</p>;
  if (error) return <LoadError text={error} onRetry={load} />;
  if (last === undefined) return <RowSkeletons n={2} />;
  const run = async () => {
    setRows(0);
    try {
      const file = await backend.care!.admin.backup(setRows), n = Object.values(file.counts).reduce((a, b) => a + b, 0);
      const f = await gzip(JSON.stringify(file)), day = new Date(file.at).toLocaleDateString('en-CA', { timeZone: 'Asia/Tashkent' });
      await download(`ms-math-nusxa-${day}.json${f.zipped ? '.gz' : ''}`, f.blob);
      setCounts(file.counts);
      await backend.care!.admin.logBackup(n, f.blob.size);
      toast.ok('Zaxira nusxa yuklab olindi');
      load();
      onSaved();
    } catch (e) { toast.error(e); } finally { setRows(null); }
  };
  return (
    <div className="glass rounded-3xl p-5 sm:p-7">
      <h2 className="text-xl font-extrabold">Zaxira nusxa</h2>
      <p className="mt-2 max-w-2xl leading-relaxed">Saytdagi hamma ma’lumot bitta faylga yoziladi: o‘quvchilar, natijalar, guruhlar, savollar va mock kalitlari. Baza buzilsa, shu fayldan tiklanadi. Haftada bir marta yuklab oling.</p>
      <p className={`mt-4 font-semibold ${stale(last?.at) ? 'text-amber-200' : 'text-emerald-300'}`} data-last>{last ? `Oxirgi nusxa: ${when(last.at)}, ${fmt(last.rows)} ta yozuv, ${(last.bytes / 1048576).toFixed(1).replace('.', ',')} MB` : 'Hali nusxa olinmagan.'}</p>
      <button type="button" className="btn-cta mt-4 h-[52px] w-full sm:w-auto sm:px-8" disabled={rows !== null} onClick={run}><Download size={18} />{rows === null ? 'Zaxira nusxani yuklab olish' : `Yig‘ilmoqda: ${fmt(rows)}`}</button>
      {counts && <p className="mt-4">Faylda: {NAMES.filter(([k]) => counts[k]).map(([k, t]) => `${fmt(counts[k]!)} ta ${t}`).join(', ')}.</p>}
      <p className="mt-5 flex gap-3 rounded-2xl border border-amber-300/30 bg-amber-300/10 px-4 py-3 text-[15px] leading-relaxed text-amber-100"><ShieldAlert size={20} className="mt-0.5 shrink-0" aria-hidden /><span>Faylda o‘quvchilarning ismi, yoshi va emaili hamda mock kalitlari bor. Uni guruhga yoki kanalga tashlamang, faqat o‘zingizda saqlang. Parollar faylga kirmaydi.</span></p>
    </div>
  );
}
