import { read, write } from '@/services/guest';

/** Milliy sertifikat: 45 topshiriq, 150 daqiqa. 33–35 bitta moslashtirish, 36–45 da a) va b) bor, jami 55 javob. */
export const MOCK_MINUTES = 150;
export type MockKind = 'variant' | 'mixed' | 'topic' | 'live';
export type BlockKind = 'mcq' | 'match' | 'open';
/** [variant, topshiriq raqami] */
export type BlockRef = [number, number];
export interface OpenAnswer { s: string; v: number | null; n: string }
export type MockAnswer = string | OpenAnswer;

export interface MockVariant { id: number; title: string; heldOn: string | null; published: boolean }
export interface MockTopic { slot: number; kind: BlockKind; topic: string }
export interface MockBlock { variantId: number; slot: number; kind: BlockKind; topic: string; topicSlug: string | null; q: string; o: string[]; items: string[]; img: string | null; isVoid: boolean }
export interface MockGrade { correct: number; total: number; items: Record<string, { ok: boolean; key: string; void: boolean }> }
export interface MockAttempt { id: string; kind: MockKind; variantId: number | null; title: string; timed: boolean; correct: number; total: number; seconds: number; at: string; name?: string }

export interface MockSession {
  id: string;
  kind: MockKind;
  title: string;
  variantId: number | null;
  taskId?: string | undefined;
  refs: BlockRef[];
  answers: Record<string, MockAnswer>;
  /** «keyin qaytaman» belgisi */
  flags: string[];
  index: number;
  startedAt: number;
  /** null – vaqtsiz */
  endsAt: number | null;
}

export const LETTERS6 = ['A', 'B', 'C', 'D', 'E', 'F'];
export const refKey = (r: BlockRef) => `${r[0]}:${r[1]}`;
/** Topshiriqdagi javob katakchalari: 5 -> [5], 33 -> [33,34,35], 36 -> [36a,36b] */
export const parts = (slot: number): string[] => (slot === 33 ? ['33', '34', '35'] : slot >= 36 ? [`${slot}a`, `${slot}b`] : [String(slot)]);
export const ids = (r: BlockRef) => parts(r[1]).map(p => `${r[0]}:${p}`);
export const filled = (a: MockAnswer | undefined) => (typeof a === 'string' ? a !== '' : !!a?.s.trim());
/** 0 – bo‘sh, 1 – qisman, 2 – to‘liq javob berilgan */
export const state = (s: MockSession, r: BlockRef) => {
  const all = ids(r), n = all.filter(i => filled(s.answers[i])).length;
  return n === 0 ? 0 : n < all.length ? 1 : 2;
};
/** Varaqdagi hisob: 33–35 uchta topshiriq, 36–45 a) va b) to‘liq bo‘lsa sanaladi. Mashqda har savol bitta. */
export const progress = (s: MockSession) => {
  const w = (r: BlockRef) => (s.kind !== 'topic' && r[1] === 33 ? 3 : 1);
  const did = (r: BlockRef) => (w(r) === 3 ? ids(r).filter(i => filled(s.answers[i])).length : state(s, r) === 2 ? 1 : 0);
  return { done: s.refs.reduce((n, r) => n + did(r), 0), total: s.refs.reduce((n, r) => n + w(r), 0) };
};
/** Jonli mockda savollar tartibi har kimda boshqa, shuning uchun raqam savolning o‘zidan emas, o‘rnidan olinadi */
export const label = (s: Pick<MockSession, 'kind' | 'refs'>, r: BlockRef, i: number) => {
  if (s.kind === 'topic') return String(i + 1);
  const slot = s.kind === 'live' ? s.refs.map(x => x[1]).sort((a, b) => a - b)[i]! : r[1];
  return slot === 33 ? '33–35' : String(slot);
};
/** Variantlar tartibi: bir o‘quvchida doim bir xil, boshqalarda boshqacha. «Hammasi» kabi tartibga bog‘liq variantlar aralashmaydi. */
export function optionOrder(b: Pick<MockBlock, 'variantId' | 'slot' | 'o'>, seed: string | undefined): number[] {
  const plain = b.o.map((_, i) => i);
  if (!seed || b.o.some(o => /^\s*\$?[A-F]\$?\s*$|hammasi|barchasi|yuqoridagi/i.test(o))) return plain;
  let h = 2166136261;
  for (const c of `${seed}:${b.variantId}:${b.slot}`) h = Math.imul(h ^ c.charCodeAt(0), 16777619);
  const next = () => { h = Math.imul(h ^ (h >>> 15), 2246822507); h = Math.imul(h ^ (h >>> 13), 3266489909); return ((h ^= h >>> 16) >>> 0) / 4294967296; };
  for (let i = plain.length - 1; i > 0; i--) { const j = Math.floor(next() * (i + 1)); [plain[i], plain[j]] = [plain[j]!, plain[i]!]; }
  return plain;
}
export const spent = (s: MockSession, now = Date.now()) => Math.max(1, Math.round((Math.min(now, s.endsAt ?? now) - s.startedAt) / 1000));

export function newSession(v: Pick<MockSession, 'kind' | 'title' | 'variantId' | 'refs' | 'taskId'>, timed: boolean, now = Date.now()): MockSession {
  return { ...v, id: `${now.toString(36)}-${Math.random().toString(36).slice(2, 10)}`, answers: {}, flags: [], index: 0, startedAt: now, endsAt: timed ? now + MOCK_MINUTES * 60_000 : null };
}

const shuffled = <T,>(a: T[]) => a.map(x => [Math.random(), x] as const).sort((p, q) => p[0] - q[0]).map(p => p[1]);
/** Har topshiriq raqamiga tasodifiy variantdan bittadan savol */
export const mixedRefs = (variants: number[], slots: number[]): BlockRef[] => slots.map(s => [variants[Math.floor(Math.random() * variants.length)]!, s]);
export const topicRefs = (variants: number[], slot: number, count: number): BlockRef[] => shuffled(variants).slice(0, count).map(v => [v, slot]);

/** Javoblar har bosishda shu qurilmada saqlanadi: sahifa yopilsa ham imtihon davom etadi, vaqt esa to‘xtamaydi */
const KEY = 'msmath.mock.v1';
export const draft = {
  get: () => { const s = read<MockSession | null>(KEY, null); return s?.refs?.length ? s : null; },
  set: (s: MockSession | null) => write(KEY, s),
};

export const hms = (sec: number) => [Math.floor(sec / 3600), Math.floor(sec / 60) % 60, sec % 60].map((x, i) => (i ? String(x).padStart(2, '0') : x)).join(':');
