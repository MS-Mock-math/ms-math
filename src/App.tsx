import { lazy, Suspense, useCallback, useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion, MotionConfig } from 'framer-motion';
import { AuroraBackground } from '@/components/AuroraBackground';
import { BottomNav, Navbar } from '@/components/Navbar';
import { RowSkeletons } from '@/components/ui/Skeleton';
import { useToast } from '@/components/ui/Toast';
import { AuthModal, type AuthMode } from '@/features/AuthModal';
import { HomePage } from '@/features/home/HomePage';
import { LiveSection } from '@/features/live/LiveSection';
import { Privacy } from '@/features/Privacy';
import { MockSection, type MockTask } from '@/features/mock/MockSection';
import { Mistakes } from '@/features/study/Mistakes';
import { Tasks } from '@/features/study/Tasks';
import { WeakTopics } from '@/features/study/WeakTopics';
import { Leaderboard } from '@/features/Leaderboard';
import { QRModal } from '@/features/QRModal';
import { QuizRunner } from '@/features/QuizRunner';
import { QuizSetupModal } from '@/features/QuizSetupModal';
import { ResultsReview } from '@/features/ResultsReview';
import { TheoryHub } from '@/features/TheoryHub';
import { TopicCatalog } from '@/features/TopicCatalog';
import { VideoLessons } from '@/features/VideoLessons';
import { useRoute } from '@/hooks/useRoute';
import { tabPath, TELEGRAM_URL } from '@/lib/links';
import { smooth } from '@/lib/motion';
import { backend } from '@/services/backend';
import { useApp } from '@/store/AppStore';
import type { Home, Task } from '@/services/study';
import type { QuizConfig, QuizResult, QuizSession, Tab, Topic } from '@/types';

const AdminPanel = lazy(() => import('@/admin/AdminPanel').then(m => ({ default: m.AdminPanel })));

type Screen = { name: 'home' } | { name: 'quiz'; session: QuizSession } | { name: 'results'; session: QuizSession; result: QuizResult };

/** Yarim qolgan test sahifa yangilansa ham davom etadi */
const DRAFT = 'msmath.draft.v3';
function readDraft(): Screen {
  try {
    const s = JSON.parse(sessionStorage.getItem(DRAFT) ?? 'null') as QuizSession | null;
    if (s?.questions?.length && s.config.topicId) return { name: 'quiz', session: s };
  } catch { /* buzilgan yozuv: bosh sahifadan boshlaymiz */ }
  return { name: 'home' };
}
function writeDraft(s: QuizSession | null) {
  try {
    if (s) sessionStorage.setItem(DRAFT, JSON.stringify(s));
    else sessionStorage.removeItem(DRAFT);
  } catch { /* saqlash imkoni yo‘q */ }
}

export function App() {
  const { ready, profile, topics, topicBySlug, topicById, solved, addResult } = useApp();
  const toast = useToast();
  const { tab: routeTab, topic: linked, code, goTab, goTopic: openTopic } = useRoute();
  // mavzu oynasi qaysi sahifada ochilgan bo‘lsa, orqada o‘sha sahifa turadi; QR-kod bilan kirganda mavzular ro‘yxati
  const under = useRef<Tab>('mavzular');
  const tab = linked ? under.current : routeTab;
  const goTopic = useCallback((slug: string) => { under.current = tab; openTopic(slug); }, [tab, openTopic]);
  const closeTopic = () => { const back = under.current; under.current = 'mavzular'; goTab(back); };
  const [screen, setScreen] = useState<Screen>(readDraft);
  const [qr, setQr] = useState<Topic | null>(null);
  const [auth, setAuth] = useState<{ open: boolean; mode: AuthMode }>({ open: false, mode: 'in' });
  const [exam, setExam] = useState(false);
  const [task, setTask] = useState<MockTask | null>(null);
  const taskOpened = useCallback(() => setTask(null), []);
  const [home, setHome] = useState<Home | null>(null);
  const graded = useRef<string | null>(null);
  const isAdmin = profile?.role === 'admin';

  // vazifa va takrorlash soni: bosh sahifaga har qaytganda yangilanadi
  useEffect(() => { if (ready && !exam) backend.study?.home().then(setHome, () => {}); }, [ready, profile, tab, exam]);
  useEffect(() => writeDraft(screen.name === 'quiz' ? screen.session : null), [screen]);
  useEffect(() => {
    window.scrollTo({ top: 0 }); // qavs shart: yangi brauzerlarda scrollTo Promise qaytaradi
  }, [screen.name, tab]);
  // «orqaga» tugmasi yoki yangi havola natijalar sahifasini yopadi; QR-kod yarim qolgan testdan ham ustun
  useEffect(() => setScreen(s => (s.name === 'results' || (linked && s.name === 'quiz') ? { name: 'home' } : s)), [tab, linked]);
  // /admin faqat adminga; boshqalar bosh sahifaga qaytadi
  useEffect(() => {
    if (tab !== 'admin' || !ready || isAdmin) return;
    goTab('bosh', true);
    toast.error('Bu sahifa faqat admin uchun.');
  }, [tab, ready, isAdmin, goTab, toast]);
  const linkedTopic = linked ? topicBySlug(linked) : undefined;
  useEffect(() => {
    if (!linked || !topics || linkedTopic) return;
    goTab('mavzular', true);
    toast.error('Bu mavzu topilmadi. Ro‘yxatdan tanlang.');
  }, [linked, topics, linkedTopic, goTab, toast]);

  const openSetup = useCallback((t: Topic) => goTopic(t.slug), [goTopic]);
  const change = (t: Tab) => { setScreen({ name: 'home' }); goTab(t); };
  const openAuth = useCallback((mode: AuthMode) => setAuth({ open: true, mode }), []);

  const start = async (config: QuizConfig) => {
    const topic = topicById(config.topicId);
    if (!topic) throw new Error('mavzu yo‘q');
    const session = await backend.quiz.start(topic, config, solved.get(config.topicId) ?? new Set());
    under.current = 'mavzular';
    goTab('mavzular');
    setScreen({ name: 'quiz', session });
  };
  const startTask = (t: Task) => {
    if (t.kind === 'quiz') return start({ topicId: t.topicId!, count: t.count, level: t.level, timed: t.timed, taskId: t.id });
    setTask({ id: t.id, variantId: t.variantId!, title: t.title, timed: t.timed });
    goTab('mock');
  };
  const finish = async (s: QuizSession) => {
    if (graded.current === s.id) return; // taymer va tugma bir vaqtda bosilsa
    graded.current = s.id;
    try {
      const { session, result } = await backend.quiz.finish(s);
      setScreen({ name: 'results', session, result });
      void addResult(result);
    } catch (e) {
      graded.current = null; // qayta bosish mumkin
      throw e;
    }
  };
  const retry = (s: QuizSession) => {
    setScreen({ name: 'home' });
    const t = topicById(s.config.topicId);
    if (t) goTopic(t.slug);
  };

  return (
    <MotionConfig reducedMotion="user">
      <AuroraBackground still={screen.name === 'quiz' || exam || tab === 'admin'} />
      {screen.name === 'quiz' ? (
        <QuizRunner session={screen.session} onChange={session => setScreen({ name: 'quiz', session })} onFinish={finish} onExit={() => setScreen({ name: 'home' })} />
      ) : (
        <>
          {!exam && <Navbar tab={tab} onTab={change} profile={profile} ready={ready} onAuth={() => openAuth('in')} tasks={home?.tasks ?? 0} />}
          {screen.name === 'results' ? (
            <ResultsReview session={screen.session} result={screen.result} onHome={() => setScreen({ name: 'home' })} onAuth={() => openAuth('up')} onRetry={() => retry(screen.session)} />
          ) : (tab === 'mock' || tab === 'jonli' || tab === 'xatolar') && screen.name === 'home' ? (
            // imtihon va takrorlash butun ekranni egallaydi, shuning uchun umumiy ramkadan tashqarida
            <div className={exam ? '' : `mx-auto min-h-dvh px-4 pb-16 pt-10 sm:px-6 ${tab === 'xatolar' ? 'max-w-3xl' : 'max-w-6xl'}`}>
              {tab === 'mock' ? <MockSection onFocus={setExam} onAuth={() => openAuth('up')} onTopic={goTopic} task={task} onTaskOpen={taskOpened} />
                : tab === 'jonli' ? <LiveSection onFocus={setExam} onAuth={() => openAuth('up')} onTab={goTab} onTopic={goTopic} />
                : <Mistakes onFocus={setExam} onAuth={() => openAuth('up')} onTab={goTab} />}
            </div>
          ) : (
            <main className="mx-auto min-h-dvh max-w-6xl px-4 pb-16 sm:px-6">
              <AnimatePresence mode="wait" initial={false}>
                <motion.div key={tab} initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -8 }} transition={{ ...smooth, duration: 0.22 }} className={tab === 'mavzular' || tab === 'bosh' ? '' : 'pt-10'}>
                  {tab === 'bosh' && <HomePage home={home} onTab={goTab} onTopic={goTopic} onAuth={() => openAuth('up')} />}
                  {tab === 'mavzular' && <TopicCatalog onStart={openSetup} onQR={setQr} />}
                  {tab === 'vazifalar' && <div className="mx-auto max-w-3xl"><Tasks code={code} onTab={goTab} onAuth={() => openAuth('up')} onStart={startTask} /></div>}
                  {tab === 'tahlil' && <div className="mx-auto max-w-3xl"><WeakTopics onTab={goTab} onTopic={goTopic} onAuth={() => openAuth('up')} /></div>}
                  {tab === 'reyting' && <Leaderboard onAuth={() => openAuth('up')} />}
                  {tab === 'videodarslar' && <VideoLessons />}
                  {tab === 'maxfiylik' && <Privacy onProfile={() => openAuth('in')} />}
                  {tab === 'nazariya' && <TheoryHub onStart={openSetup} />}
                  {tab === 'admin' && (isAdmin ? <Suspense fallback={<RowSkeletons />}><AdminPanel /></Suspense> : <RowSkeletons />)}
                </motion.div>
              </AnimatePresence>
            </main>
          )}
          {!exam && <footer className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-2 px-5 pb-8 pt-4 text-sm text-dim max-lg:pb-24"><span>MS Math</span><span className="flex flex-wrap gap-x-6"><a href={tabPath('maxfiylik')} onClick={() => setScreen({ name: 'home' })} className="flex min-h-11 items-center hover:text-ink">Maxfiylik</a><a href={TELEGRAM_URL} target="_blank" rel="noreferrer" className="flex min-h-11 items-center hover:text-ink">t.me/MS_mock_Math</a></span></footer>}
          {!exam && <BottomNav tab={tab} onTab={change} profile={profile} ready={ready} onAuth={() => openAuth('in')} tasks={home?.tasks ?? 0} />}
        </>
      )}
      <QuizSetupModal topic={screen.name === 'home' ? (linkedTopic ?? null) : null} onClose={closeTopic} onStart={start} />
      <QRModal topic={qr} onClose={() => setQr(null)} />
      <AuthModal open={auth.open} mode={auth.mode} onClose={() => setAuth(a => ({ ...a, open: false }))} onPrivacy={() => { setAuth(a => ({ ...a, open: false })); change('maxfiylik'); }} />
    </MotionConfig>
  );
}
