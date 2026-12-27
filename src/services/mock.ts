import type { SupabaseClient, PostgrestError } from '@supabase/supabase-js';
import { canon } from '@/lib/answer';
import { spent, type BlockKind, type BlockRef, type MockAnswer, type MockAttempt, type MockBlock, type MockGrade, type MockKind, type MockSession, type MockTopic, type MockVariant } from '@/lib/mock';
import { AppError, PAGE, type Page } from './core';

/** Kalit: test va moslashtirishda harf, ochiq savolda LaTeX */
export type RawKey = Record<string, string>;
export interface MockFileBlock { slot: number; kind: BlockKind; topic: string; /** kitob mavzusi; berilmasa server raqamiga qarab qo‘yadi */ slug?: string; content: { q: string; o?: string[]; items?: string[]; img?: string; void?: boolean }; key: RawKey }
export interface MockFileVariant { title: string; held_on: string | null; blocks: MockFileBlock[] }

export interface MockBackend {
  variants(): Promise<MockVariant[]>;
  topics(variantId: number): Promise<MockTopic[]>;
  blocks(refs: BlockRef[]): Promise<MockBlock[]>;
  submit(s: MockSession): Promise<MockGrade>;
  history(): Promise<MockAttempt[]>;
  review(id: string): Promise<{ refs: BlockRef[]; answers: Record<string, MockAnswer>; grade: MockGrade; content: MockBlock[]; seconds: number }>;
  admin: {
    import(vs: MockFileVariant[], onProgress: (done: number) => void): Promise<void>;
    publish(id: number, on: boolean): Promise<void>;
    remove(id: number): Promise<void>;
    key(ref: BlockRef): Promise<RawKey>;
    /** nechta o‘quvchi natijasi qayta hisoblangani qaytadi */
    setKey(ref: BlockRef, kind: BlockKind, key: RawKey): Promise<number>;
    attempts(page: number): Promise<Page<MockAttempt>>;
  };
}

const pack = (kind: BlockKind, key: RawKey) => (kind === 'open' ? Object.fromEntries(Object.entries(key).map(([k, t]) => [k, { t, ...canon(t) }])) : key);

export type BlockRow = { variant_id: number; slot: number; kind: BlockKind; topic: string; topic_slug: string | null; content: MockFileBlock['content'] };
type AttemptRow = { id: string; kind: MockKind; variant_id: number | null; title: string; timed: boolean; correct: number; total: number; seconds: number; created_at: string; profiles?: { full_name: string } | null };
const COLS = 'id, kind, variant_id, title, timed, correct, total, seconds, created_at';
export const toBlock = (r: BlockRow): MockBlock => ({ variantId: r.variant_id, slot: r.slot, kind: r.kind, topic: r.topic, topicSlug: r.topic_slug, q: r.content.q, o: r.content.o ?? [], items: r.content.items ?? [], img: r.content.img ?? null, isVoid: !!r.content.void });
const toAttempt = (r: AttemptRow): MockAttempt => ({ id: r.id, kind: r.kind, variantId: r.variant_id, title: r.title, timed: r.timed, correct: r.correct, total: r.total, seconds: r.seconds, at: r.created_at, name: r.profiles?.full_name });

export function createMock(db: SupabaseClient, fail: (e: PostgrestError) => never, uid: () => string | null): MockBackend {
  const must = <T,>(r: { data: T | null; error: PostgrestError | null }): T => (r.error ? fail(r.error) : (r.data as T));
  return {
    async variants() {
      const rows = must(await db.from('mock_variants').select('id, title, held_on, is_published').order('held_on', { ascending: false }).order('title').returns<{ id: number; title: string; held_on: string | null; is_published: boolean }[]>());
      return rows.map(r => ({ id: r.id, title: r.title, heldOn: r.held_on, published: r.is_published }));
    },
    async topics(variantId) {
      return must(await db.from('mock_blocks').select('slot, kind, topic').eq('variant_id', variantId).order('slot').returns<MockTopic[]>());
    },
    async blocks(refs) {
      return (must(await db.rpc('mock_pick', { p_blocks: refs })) as BlockRow[]).map(toBlock);
    },
    async submit(s) {
      const answers = Object.fromEntries(Object.entries(s.answers).filter(([, a]) => (typeof a === 'string' ? a : a.s.trim())));
      return must(await db.rpc('mock_submit', { p_kind: s.kind, p_title: s.title, p_variant: s.variantId, p_timed: s.endsAt !== null, p_blocks: s.refs, p_answers: answers, p_seconds: Math.min(spent(s), 86400), p_client: s.id, ...(s.taskId ? { p_task: s.taskId } : {}) })) as MockGrade;
    },
    async history() {
      if (!uid()) return [];
      return must(await db.from('mock_attempts').select(COLS).eq('user_id', uid()!).order('created_at', { ascending: false }).limit(200).returns<AttemptRow[]>()).map(toAttempt);
    },
    async review(id) {
      const r = must(await db.rpc('mock_review', { p_id: id })) as { blocks: BlockRef[]; answers: Record<string, MockAnswer>; grade: MockGrade; content: BlockRow[]; seconds: number } | null;
      if (!r) throw new AppError('Bu natija topilmadi.');
      return { refs: r.blocks, answers: r.answers, grade: r.grade, content: r.content.map(toBlock), seconds: r.seconds };
    },
    admin: {
      async import(vs, onProgress) {
        let done = 0;
        for (const v of vs) {
          const row = must(await db.from('mock_variants').upsert({ title: v.title, held_on: v.held_on }, { onConflict: 'title' }).select('id').single<{ id: number }>());
          const b = await db.from('mock_blocks').upsert(v.blocks.map(x => ({ variant_id: row.id, slot: x.slot, kind: x.kind, topic: x.topic, content: x.content, ...(v.blocks.every(y => y.slug !== undefined) ? { topic_slug: x.slug || null } : {}) })));
          if (b.error) fail(b.error);
          const k = await db.from('mock_keys').upsert(v.blocks.map(x => ({ variant_id: row.id, slot: x.slot, key: pack(x.kind, x.key) })));
          if (k.error) fail(k.error);
          onProgress(++done);
        }
      },
      async publish(id, on) {
        const { error } = await db.from('mock_variants').update({ is_published: on }).eq('id', id);
        if (error) fail(error);
      },
      async remove(id) {
        const { error } = await db.from('mock_variants').delete().eq('id', id);
        if (error) fail(error);
      },
      async key([v, s]) {
        const r = must(await db.from('mock_keys').select('key').eq('variant_id', v).eq('slot', s).single<{ key: Record<string, string | { t: string }> }>());
        return Object.fromEntries(Object.entries(r.key).map(([k, x]) => [k, typeof x === 'string' ? x : x.t]));
      },
      async setKey([v, s], kind, key) {
        return must(await db.rpc('mock_set_key', { p_variant: v, p_slot: s, p_key: pack(kind, key) })) as number;
      },
      async attempts(page) {
        const r = await db.from('mock_attempts').select(`${COLS}, profiles(full_name)`, { count: 'exact' }).order('created_at', { ascending: false }).range(page * PAGE, (page + 1) * PAGE - 1).returns<AttemptRow[]>();
        const rows = must(r);
        return { rows: rows.map(toAttempt), total: r.count ?? rows.length };
      },
    },
  };
}
