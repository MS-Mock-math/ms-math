import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import type { Profile, QuizResult, Stats, Topic } from '@/types';
import { backend, message } from '@/services/backend';
import { guest } from '@/services/guest';
import { useToast } from '@/components/ui/Toast';
import { solvedByTopic, summary } from '@/lib/quiz';

interface Store {
  /** kirgan-kirmagani aniqlandi */
  ready: boolean;
  profile: Profile | null;
  topics: Topic[] | null;
  topicsError: string | null;
  loadTopics: () => Promise<void>;
  topicBySlug: (slug: string) => Topic | undefined;
  topicById: (id: string) => Topic | undefined;
  stats: Stats;
  results: QuizResult[];
  solved: ReadonlyMap<string, ReadonlySet<string>>;
  refreshProfile: () => Promise<void>;
  signOut: () => Promise<void>;
  addResult: (r: QuizResult) => Promise<void>;
  /** parolni tiklash havolasidan kirilgan: yangi parol so‘raladi */
  recovery: boolean;
  endRecovery: () => void;
}

const Ctx = createContext<Store | null>(null);
/** hali hisobga ko‘chmagan mehmon natijalari */
const withGuest = (server: QuizResult[]) => [...server, ...guest.all().filter(g => !server.some(s => s.id === g.id))];

export function AppStoreProvider({ children }: { children: ReactNode }) {
  const toast = useToast();
  const [ready, setReady] = useState(false);
  const [profile, setProfile] = useState<Profile | null>(null);
  const [topics, setTopics] = useState<Topic[] | null>(null);
  const [topicsError, setTopicsError] = useState<string | null>(null);
  const [results, setResults] = useState<QuizResult[]>(guest.all);
  const [recovery, setRecovery] = useState(false);
  const role = profile?.role;

  const loadTopics = useCallback(async () => {
    setTopicsError(null);
    try {
      setTopics(await backend.topics());
    } catch (e) {
      setTopicsError(message(e));
    }
  }, []);
  const refreshProfile = useCallback(async () => setProfile(await backend.profile()), []);

  /** Mehmon paytida yig‘ilgan natijalarni hisobga ko‘chiradi */
  const sync = useCallback(async () => {
    const mine = guest.all();
    if (!backend.live || !mine.length) return;
    const n = await backend.claim(mine.map(r => r.id));
    guest.clear();
    if (n) toast.ok(`${n} ta test natijasi hisobingizga qo‘shildi`);
    await refreshProfile();
  }, [toast, refreshProfile]);
  const syncRef = useRef(sync);
  syncRef.current = sync;

  useEffect(() => backend.watch((p, event) => {
    setProfile(p);
    setReady(true);
    if (event === 'recovery') setRecovery(true);
    if (event === 'out') return setResults(guest.all());
    if (!p) return;
    syncRef.current().catch(() => {}).then(() => backend.results()).then(r => setResults(withGuest(r))).catch(toast.error);
  }), [toast]);
  // admin e’lon qilinmagan mavzularni ham ko‘radi, shuning uchun rol o‘zgarganda ro‘yxat yangilanadi
  useEffect(() => { if (ready) void loadTopics(); }, [ready, role, loadTopics]);

  const signOut = useCallback(async () => {
    await backend.signOut();
    setProfile(null);
  }, []);
  const addResult = useCallback(async (r: QuizResult) => {
    setResults(l => (l.some(x => x.id === r.id) ? l : [...l, r]));
    if (!backend.live || !profile) return guest.add(r);
    await refreshProfile().catch(() => {}); // natijani serverning o‘zi yozgan, bu yerda faqat ball yangilanadi
  }, [profile, refreshProfile]);

  const solved = useMemo(() => solvedByTopic(results), [results]);
  const stats = useMemo(() => (backend.live && profile?.stats) || summary(results), [profile, results]);
  const topicBySlug = useCallback((slug: string) => topics?.find(t => t.slug === slug), [topics]);
  const topicById = useCallback((id: string) => topics?.find(t => t.id === id), [topics]);
  const endRecovery = useCallback(() => setRecovery(false), []);

  const value = useMemo<Store>(
    () => ({ ready, profile, topics, topicsError, loadTopics, topicBySlug, topicById, stats, results, solved, refreshProfile, signOut, addResult, recovery, endRecovery }),
    [ready, profile, topics, topicsError, loadTopics, topicBySlug, topicById, stats, results, solved, refreshProfile, signOut, addResult, recovery, endRecovery],
  );
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useApp() {
  const v = useContext(Ctx);
  if (!v) throw new Error('useApp AppStoreProvider ichida ishlatiladi');
  return v;
}
