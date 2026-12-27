import type { PostgrestError, SupabaseClient } from '@supabase/supabase-js';
import type { Question } from '@/types';
import type { MockBlock } from '@/lib/mock';
import { toBlock, type BlockRow, type RawKey } from './mock';

export type Reason = 'javob' | 'matn' | 'chizma' | 'boshqa';
export const REASONS: { id: Reason; label: string }[] = [
  { id: 'javob', label: 'Javobi noto‘g‘ri' }, { id: 'matn', label: 'Matnda xato bor' }, { id: 'chizma', label: 'Chizma yoki formula ko‘rinmayapti' }, { id: 'boshqa', label: 'Boshqa' },
];
/** kitob savoli yoki mock topshirig‘i */
export type Target = { question: string } | { variant: number; slot: number };
export interface Report { reason: Reason; note: string | null; picked: string | null; name: string | null; times: number; at: string }
export interface ReportRow { target: Target; n: number; reports: Report[]; question: Question | null; block: MockBlock | null; key: RawKey | null; variant: string | null }

/** Zaxira nusxa fayli. Parollar kirmaydi; mock kalitlari va o‘quvchilar emaili kiradi, shuning uchun fayl maxfiy. */
export interface BackupFile { app: 'ms-math'; version: 1; at: string; counts: Record<string, number>; tables: Record<string, unknown[]> }
export interface BackupInfo { at: string; rows: number; bytes: number }

export interface CareBackend {
  report(t: Target, reason: Reason, note: string, picked?: string): Promise<void>;
  /** hisob va unga bog‘langan hamma yozuv o‘chadi */
  deleteMe(password: string): Promise<void>;
  admin: {
    reports(): Promise<{ total: number; rows: ReportRow[] }>;
    reportCount(): Promise<number>;
    close(t: Target, fixed: boolean): Promise<void>;
    lastBackup(): Promise<BackupInfo | null>;
    backup(onProgress: (rows: number) => void): Promise<BackupFile>;
    logBackup(rows: number, bytes: number): Promise<void>;
  };
}

const ref = (t: Target) => ({ p_question: 'question' in t ? t.question : null, p_variant: 'question' in t ? null : t.variant, p_slot: 'question' in t ? null : t.slot });

export function createCare(db: SupabaseClient, fail: (e: PostgrestError) => never, toQuestion: (r: never) => Question, login: (password: string) => Promise<void>): CareBackend {
  const must = <T,>(r: { data: unknown; error: PostgrestError | null }): T => (r.error ? fail(r.error) : (r.data as T));
  return {
    async report(t, reason, note, picked) { must(await db.rpc('report_question', { ...ref(t), p_reason: reason, p_note: note, p_picked: picked ?? null })); },
    async deleteMe(password) {
      await login(password);
      must(await db.rpc('delete_me'));
      await db.auth.signOut({ scope: 'local' });
    },
    admin: {
      async reports() {
        type Row = { n: number; reports: Report[]; question: unknown; block: BlockRow | null; key: Record<string, string | { t: string }> | null; variant: string | null };
        const r = must<{ total: number; rows: Row[] }>(await db.rpc('report_list'));
        return { total: r.total, rows: r.rows.map((x): ReportRow => {
          const question = x.question ? toQuestion(x.question as never) : null, block = x.block && toBlock(x.block);
          return { n: x.n, reports: x.reports, variant: x.variant, question, block, target: question ? { question: question.id } : { variant: block!.variantId, slot: block!.slot },
            key: x.key && Object.fromEntries(Object.entries(x.key).map(([k, v]) => [k, typeof v === 'string' ? v : v.t])) };
        }) };
      },
      async reportCount() { return must<number>(await db.rpc('report_count')); },
      async close(t, fixed) { must(await db.rpc('report_close', { ...ref(t), p_fixed: fixed })); },
      async lastBackup() {
        const r = must<{ created_at: string; rows: number; bytes: number }[]>(await db.from('backups').select('created_at, rows, bytes').order('created_at', { ascending: false }).limit(1))[0];
        return r ? { at: r.created_at, rows: r.rows, bytes: r.bytes } : null;
      },
      async backup(onProgress) {
        const names = must<{ ord: number; name: string }[]>(await db.rpc('backup_tables')).sort((a, b) => a.ord - b.ord).map(t => t.name);
        const file: BackupFile = { app: 'ms-math', version: 1, at: new Date().toISOString(), counts: {}, tables: {} };
        let n = 0;
        for (const name of names) {
          const all: unknown[] = [];
          for (let after: string | null = null; ;) {
            const p: { rows: unknown[]; last: string | null } = must(await db.rpc('backup_part', { p_table: name, p_after: after, p_limit: 1000 }));
            all.push(...p.rows);
            onProgress((n += p.rows.length));
            if (p.rows.length < 1000) break;
            after = p.last;
          }
          file.tables[name] = all;
          file.counts[name] = all.length;
        }
        return file;
      },
      async logBackup(rows, bytes) { must(await db.from('backups').insert({ rows, bytes })); },
    },
  };
}
