import type { PostgrestError, SupabaseClient } from '@supabase/supabase-js';
import type { Figure, LeaderRow, Level } from '@/types';
import type { BlockRef, MockAnswer, MockBlock, MockGrade } from '@/lib/mock';
import { toBlock, type BlockRow } from './mock';

/** kitob mavzusi (slug) yoki kitobda hali yo‘q bo‘lim nomi bo‘yicha natija */
export interface TopicScore { slug: string | null; name: string | null; total: number; correct: number }
export interface Home { due: number; active: number; mocks: number; groups: number; tasks: number; live: { title: string; starts: string; ends: string } | null; skew: number }

export interface Mistake {
  id: string; step: number; wrong: number; due: string; slug: string | null;
  book: { id: string; q: string; o: string[]; fig: Figure | null; level: Level; source: string | null } | null;
  mock: MockBlock | null;
}
export interface MistakeInfo { due: number; active: number; learned: number; next: { on: string; n: number }[]; topics: { slug: string | null; n: number }[] }
export interface MistakeReply { ok: boolean; due: string; learned: boolean; correct?: number; explanation?: string; grade?: MockGrade }

export interface Group { id: string; name: string; code: string }
export interface Member { groupId: string; userId: string; name: string }
export interface Task { id: string; groupId: string; kind: 'quiz' | 'mock'; topicId: string | null; level: 0 | Level; count: 5 | 10 | 15 | 20; variantId: number | null; timed: boolean; title: string; dueAt: string }
export type TaskInput = Omit<Task, 'id'>;
export interface TaskResult { taskId: string; userId: string; score: number; total: number; /** qayta yechgandagi eng yaxshi natija */ best: { score: number; total: number }; attempts: number; /** mock variantini vazifadan oldin ham yechgan */ seen: boolean; at: string }

export interface LiveRow { id: string; title: string; starts: string; ends: string; group: string | null; joined: number; me: boolean; submitted: boolean; score: number | null; rank: number | null }
export interface LivePaper { title: string; starts: string; ends: string; refs: BlockRef[]; blocks: MockBlock[]; answers: Record<string, MockAnswer>; submitted: boolean; skew: number }
export interface LivePlace { name: string; correct: number | null; total: number | null; score: number | null; rank: number | null; me: boolean; done: boolean; /** faqat adminga: sahifadan necha marta va jami necha soniya chiqqani */ away: [number, number] | null; parts?: Partial<Record<'a' | 'g', { ok: number; n: number; t: number }>> | null; filled: number | null }
export interface LiveReport {
  title: string; starts: string; ends: string; ready: boolean; attempt: string | null; rows: LivePlace[]; skew: number;
  stats: { n: number; /** daraja uchun eng kam to‘g‘ri javob */ min?: number; rash: boolean; mu: number | null; sigma: number | null } | null;
  /** «variant:javob» -> to‘g‘ri yechganlar soni va qiyinlik (logit) */
  items: Record<string, { ok: number; b: number | null }>;
  topics: Record<string, string>;
}
/** ikki kishining xato javoblari: both – ikkalasi ham xato qilgan savollar, same – aynan bir xil xato, expected – tasodifda kutilgani */
export interface LivePair { a: string; b: string; both: number; same: number; expected: number }
export interface LiveInput { title: string; refs: BlockRef[]; groupId: string | null; startsAt: string; minutes: number }

export interface StudyBackend {
  home(): Promise<Home>;
  weak(): Promise<TopicScore[]>;
  mistakes: { info(): Promise<MistakeInfo>; due(limit: number, early: boolean): Promise<Mistake[]>; answer(id: string, a: number | Record<string, MockAnswer>): Promise<MistakeReply> };
  groups: {
    list(): Promise<Group[]>; board(id: string): Promise<LeaderRow[]>; join(code: string): Promise<string>; leave(id: string): Promise<void>;
    tasks(): Promise<Task[]>; mine(): Promise<TaskResult[]>;
    create(name: string): Promise<void>; remove(id: string): Promise<void>; members(id: string): Promise<Member[]>; kick(m: Member): Promise<void>;
    addTask(t: TaskInput): Promise<void>; removeTask(id: string): Promise<void>; results(taskIds: string[]): Promise<TaskResult[]>;
  };
  live: {
    list(): Promise<{ rows: LiveRow[]; skew: number }>; join(id: string): Promise<void>; open(id: string): Promise<LivePaper>;
    /** closed – ish topshirilgan yoki vaqt tugagan; endsAt – tugash vaqti, qurilma soati bo‘yicha (admin erta tugatishi mumkin) */
    save(id: string, answers: Record<string, MockAnswer>, done: boolean): Promise<{ closed: boolean; endsAt: number }>;
    results(id: string): Promise<LiveReport>;
    /** 0 – sahifadan chiqdi, musbat son – necha soniyadan keyin qaytdi */
    away(id: string, seconds: number): Promise<void>;
    pairs(id: string): Promise<LivePair[]>;
    create(v: LiveInput): Promise<void>; stop(id: string): Promise<void>; remove(id: string): Promise<void>;
  };
}

const NAME = { 1: 'Oson', 2: 'O‘rta', 3: 'Qiyin' } as const;
const LEVEL: Record<string, Level> = { Oson: 1, 'O‘rta': 2, Qiyin: 3 };
/** server soati bilan qurilma soati farqi, ms */
const skewOf = (now: string) => +new Date(now) - Date.now();
type TaskRow = { id: string; group_id: string; kind: 'quiz' | 'mock'; topic_id: string | null; difficulty: string | null; count: Task['count'] | null; variant_id: number | null; timed: boolean; title: string; due_at: string };
type ResultRow = { task_id: string; user_id: string; score: number; total: number; best_score: number | null; best_total: number | null; seen: boolean; attempts: number; done_at: string };
const toTask = (r: TaskRow): Task => ({ id: r.id, groupId: r.group_id, kind: r.kind, topicId: r.topic_id, level: r.difficulty ? LEVEL[r.difficulty] ?? 0 : 0, count: r.count ?? 10, variantId: r.variant_id, timed: r.timed, title: r.title, dueAt: r.due_at });
const toResult = (r: ResultRow): TaskResult => ({ taskId: r.task_id, userId: r.user_id, score: r.score, total: r.total, best: { score: r.best_score ?? r.score, total: r.best_total ?? r.total }, seen: r.seen, attempts: r.attempts, at: r.done_at });

export function createStudy(db: SupabaseClient, fail: (e: PostgrestError) => never, uid: () => string | null): StudyBackend {
  const must = <T,>(r: { data: unknown; error: PostgrestError | null }): T => (r.error ? fail(r.error) : (r.data as T));
  const done = (r: { error: PostgrestError | null }) => { if (r.error) fail(r.error); };
  return {
    async home() {
      const { now, ...h } = must<Omit<Home, 'skew'> & { now: string }>(await db.rpc('study_home'));
      return { ...h, skew: skewOf(now) };
    },
    async weak() { return must<TopicScore[]>(await db.rpc('weak_topics')); },
    mistakes: {
      async info() { return must<MistakeInfo>(await db.rpc('mistakes_info')); },
      async due(limit, early) {
        type Row = Omit<Mistake, 'mock' | 'book'> & { mock: BlockRow | null; book: (Omit<NonNullable<Mistake['book']>, 'level'> & { level: string }) | null };
        return must<Row[]>(await db.rpc('mistakes_due', { p_limit: limit, p_early: early })).map(r => ({ ...r, mock: r.mock && toBlock(r.mock), book: r.book && { ...r.book, level: LEVEL[r.book.level] ?? 1 } }));
      },
      async answer(id, a) { return must<MistakeReply>(await db.rpc('mistake_answer', { p_id: id, p_answer: a })); },
    },
    groups: {
      async list() { return must<Group[]>(await db.from('study_groups').select('id, name, code').order('created_at')); },
      async board(id) {
        type Row = { id: string; full_name: string; total_xp: number; tests_completed: number; avg_accuracy: number; rank: number };
        return must<Row[]>(await db.rpc('group_board', { p_group: id })).map(r => ({ id: r.id, name: r.full_name, xp: r.total_xp, accuracy: Math.round(r.avg_accuracy), tests: r.tests_completed, rank: r.rank, me: r.id === uid() }));
      },
      async join(code) { return must<string>(await db.rpc('group_join', { p_code: code })); },
      async leave(id) { done(await db.from('group_members').delete().eq('group_id', id).eq('user_id', uid() ?? '')); },
      async tasks() { return must<TaskRow[]>(await db.from('tasks').select('*').order('due_at', { ascending: false }).limit(200)).map(toTask); },
      async mine() { return uid() ? must<ResultRow[]>(await db.from('task_results').select('*').eq('user_id', uid()!)).map(toResult) : []; },
      async create(name) { done(await db.from('study_groups').insert({ name })); },
      async remove(id) { done(await db.from('study_groups').delete().eq('id', id)); },
      async members(id) {
        const rows = must<{ group_id: string; user_id: string; profiles: { full_name: string } | null }[]>(await db.from('group_members').select('group_id, user_id, profiles(full_name)').eq('group_id', id).limit(1000));
        return rows.map(r => ({ groupId: r.group_id, userId: r.user_id, name: r.profiles?.full_name ?? '–' })).sort((a, b) => a.name.localeCompare(b.name));
      },
      async kick(m) { done(await db.from('group_members').delete().eq('group_id', m.groupId).eq('user_id', m.userId)); },
      async addTask(t) {
        const quiz = t.kind === 'quiz';
        done(await db.from('tasks').insert({ group_id: t.groupId, kind: t.kind, topic_id: quiz ? t.topicId : null, difficulty: quiz && t.level ? NAME[t.level] : null, count: quiz ? t.count : null, variant_id: quiz ? null : t.variantId, timed: t.timed, title: t.title, due_at: t.dueAt }));
      },
      async removeTask(id) { done(await db.from('tasks').delete().eq('id', id)); },
      async results(ids) {
        const out: TaskResult[] = [];
        for (const id of ids) out.push(...must<ResultRow[]>(await db.from('task_results').select('*').eq('task_id', id).limit(1000)).map(toResult));
        return out;
      },
    },
    live: {
      async list() {
        const r = must<{ now: string; rows: LiveRow[] }>(await db.rpc('live_list'));
        return { rows: r.rows, skew: skewOf(r.now) };
      },
      async join(id) { done(await db.rpc('live_join', { p_id: id })); },
      async open(id) {
        const r = must<{ now: string; title: string; starts: string; ends: string; blocks: BlockRef[]; content: BlockRow[]; answers: Record<string, MockAnswer>; submitted: boolean }>(await db.rpc('live_open', { p_id: id }));
        return { title: r.title, starts: r.starts, ends: r.ends, refs: r.blocks, blocks: r.content.map(toBlock), answers: r.answers, submitted: r.submitted, skew: skewOf(r.now) };
      },
      async save(id, answers, end) {
        const full = Object.fromEntries(Object.entries(answers).filter(([, a]) => (typeof a === 'string' ? a : a.s.trim())));
        const r = must<{ now: string; ends: string; submitted: boolean }>(await db.rpc('live_save', { p_id: id, p_answers: full, p_done: end }));
        return { closed: r.submitted, endsAt: +new Date(r.ends) - skewOf(r.now) };
      },
      async results(id) {
        const { now, ...r } = must<Omit<LiveReport, 'skew'> & { now: string }>(await db.rpc('live_results', { p_id: id }));
        return { ...r, items: r.items ?? {}, topics: r.topics ?? {}, skew: skewOf(now) };
      },
      async away(id, seconds) { done(await db.rpc('live_away', { p_id: id, p_seconds: Math.round(seconds) })); },
      async pairs(id) { return must<LivePair[]>(await db.rpc('live_pairs', { p_id: id })); },
      async create(v) {
        const s = +new Date(v.startsAt);
        done(await db.from('live_mocks').insert({ title: v.title, blocks: v.refs, group_id: v.groupId, starts_at: v.startsAt, ends_at: new Date(s + v.minutes * 60_000).toISOString() }));
      },
      async stop(id) { done(await db.rpc('live_stop', { p_id: id })); },
      async remove(id) { done(await db.from('live_mocks').delete().eq('id', id)); },
    },
  };
}
