import { useMemo, type ReactNode } from 'react';
import { ArrowRight, BookOpen, BookX, ClipboardCheck, ListChecks, Play, Radio, TrendingUp } from 'lucide-react';
import { MathText } from '@/components/ui/MathText';
import { draft, hms, progress } from '@/lib/mock';
import { firstName } from '@/lib/progress';
import { fmt } from '@/lib/quiz';
import { left, when } from '@/lib/study';
import { backend } from '@/services/backend';
import { useApp } from '@/store/AppStore';
import type { Home } from '@/services/study';
import type { Tab } from '@/types';
import { BookMap } from './BookMap';
import { QuickCheck } from './QuickCheck';

interface Props { home: Home | null; onTab: (t: Tab) => void; onTopic: (slug: string) => void; onAuth: () => void }
interface Job { id: string; icon: typeof Play; title: ReactNode; text: string; action: string; run: () => void }

export function HomePage(p: Props) {
  const { ready, profile, stats } = useApp();
  // kirgan-kirmagani aniqlanguncha hech narsa miltillamasin
  if (!ready) return <div className="min-h-[70dvh]" role="status" aria-label="Yuklanmoqda" />;
  return (
    <>
      {profile ? <Desk {...p} /> : <Welcome {...p} />}
      {!profile && stats.tests > 0 && <Stats />}
      <Tools home={p.home} onTab={p.onTab} />
      <BookMap mocks={p.home?.mocks ?? 0} onTopic={p.onTopic} />
    </>
  );
}

/** Mehmon: saytni tushuntirish va darhol sinab ko‘rish */
function Welcome({ onTab, onTopic, onAuth }: Props) {
  const { topics } = useApp();
  const total = topics?.reduce((s, t) => s + t.count, 0) ?? 0;
  return (
    <>
      <section className="grid items-center gap-8 pb-6 pt-8 lg:grid-cols-[1.1fr_1fr] lg:gap-12 lg:pt-14">
        <div>
          <h1 className="text-[2.1rem] font-extrabold leading-[1.12] tracking-tight sm:text-5xl sm:leading-[1.08]">Kitobdan o‘qing, saytda mashq qiling</h1>
          <p className="mt-4 max-w-lg text-[17px] leading-relaxed">{total ? `${topics!.length} ta mavzu bo‘yicha ${fmt(total)} ta savol. ` : ''}Milliy sertifikatda tushgan variantlar ham shu yerda. Har test oxirida xatolaringizning yechimini ko‘rasiz.</p>
          <div className="mt-6 flex flex-wrap gap-3"><button type="button" className="btn-cta" onClick={() => onTab('mavzular')}>Mavzu tanlash<ArrowRight size={17} /></button><button type="button" className="btn-glass" onClick={onAuth}>Kirish yoki ro‘yxatdan o‘tish</button></div>
        </div>
        <QuickCheck onTopic={onTopic} className="min-h-[330px]" />
      </section>
      {backend.mock && <MockCard wide onOpen={() => onTab('mock')} />}
    </>
  );
}

/** Kirgan o‘quvchi: hozir nima qilish kerakligi birinchi ko‘rinadi */
function Desk({ home, onTab, onTopic }: Props) {
  const { profile, stats, results, topicById, solved } = useApp();
  const last = useMemo(() => [...results].sort((a, b) => b.at - a.at)[0], [results]);
  const now = Date.now() + (home?.skew ?? 0);
  const jobs: Job[] = [];
  const live = home?.live, wait = live ? +new Date(live.starts) - now : 0;
  if (live && wait < 36e5) jobs.push({ id: 'jonli', icon: Radio, title: live.title, text: wait <= 0 ? `Jonli mock ketmoqda, ${left(+new Date(live.ends) - now)} qoldi.` : `Jonli mock ${left(wait)}dan keyin boshlanadi.`, action: wait <= 0 ? 'Kirish' : 'Yozilish', run: () => onTab('jonli') });
  const d = backend.mock ? draft.get() : null;
  if (d) { const s = d.endsAt === null ? null : Math.max(0, Math.ceil((d.endsAt - Date.now()) / 1000)), g = progress(d); jobs.push({ id: 'mock', icon: ClipboardCheck, title: 'Tugallanmagan mock', text: `${d.title}: ${g.done} / ${g.total} javob. ${s === null ? 'Vaqtsiz.' : s ? `Qolgan vaqt ${hms(s)}.` : 'Vaqt tugagan, natijani ko‘ring.'}`, action: 'Davom ettirish', run: () => onTab('mock') }); }
  if (home?.tasks) jobs.push({ id: 'vazifalar', icon: ListChecks, title: `${home.tasks} ta vazifa kutmoqda`, text: 'O‘qituvchingiz bergan test muddati tugaguncha bajaring.', action: 'Vazifalarni ochish', run: () => onTab('vazifalar') });
  if (home?.due) jobs.push({ id: 'xatolar', icon: BookX, title: `${home.due} ta savolni takrorlang`, text: 'Avval xato qilgan savollaringiz. Bugun qayta yechsangiz, esda qoladi.', action: 'Takrorlash', run: () => onTab('xatolar') });
  const t = last && topicById(last.topicId);
  if (t) jobs.push({ id: 'mavzu', icon: BookOpen, title: <MathText>{t.title}</MathText>, text: `Oxirgi natijangiz ${last.correct} / ${last.total}. Bu mavzuda ${solved.get(t.id)?.size ?? 0} ta savolni to‘g‘ri yechdingiz.`, action: 'Davom etish', run: () => onTopic(t.slug) });
  if (live && wait >= 36e5) jobs.push({ id: 'jonli', icon: Radio, title: live.title, text: `Jonli mock ${when(live.starts, now)} da boshlanadi.`, action: 'Yozilish', run: () => onTab('jonli') });
  const [main, ...rest] = jobs, fresh = !stats.tests && !home?.mocks;
  return (
    <section className="pt-8 lg:pt-10">
      <h1 className="text-3xl font-extrabold tracking-tight sm:text-4xl">Salom, {firstName(profile!.name)}</h1>
      {!fresh && <Stats />}
      <div className="mt-5 grid items-stretch gap-4 lg:grid-cols-[1.55fr_1fr]">
        {main ? (
          <div className="glass flex flex-col rounded-3xl p-6 sm:p-8" data-main-job={main.id}>
            <main.icon size={26} className="text-cyan-300" aria-hidden />
            <h2 className="mt-4 text-2xl font-extrabold leading-snug tracking-tight sm:text-[1.7rem]">{main.title}</h2>
            <p className="mt-2 text-[17px] leading-relaxed">{main.text}</p>
            <div className="mt-auto pt-6"><button type="button" className="btn-cta h-[52px] max-sm:w-full sm:px-7" onClick={main.run}>{main.action}<ArrowRight size={17} /></button></div>
          </div>
        ) : <QuickCheck onTopic={onTopic} className="min-h-[330px]" />}
        {backend.mock && <MockCard onOpen={() => onTab('mock')} />}
      </div>
      {rest.length > 0 && <ul className="mt-4 divide-y divide-white/10 border-y border-white/10">{rest.slice(0, 3).map(j => <li key={j.id + j.action}><button type="button" onClick={j.run} className="flex min-h-[60px] w-full items-center gap-3.5 px-1 py-2.5 text-left hover:text-ink"><j.icon size={20} className="shrink-0 text-cyan-300" aria-hidden /><span className="min-w-0 flex-1"><b className="block leading-snug text-ink">{j.title}</b><span className="text-sm">{j.text}</span></span><ArrowRight size={17} className="shrink-0 text-dim" aria-hidden /></button></li>)}</ul>}
    </section>
  );
}

/** Statistika: kartasiz bitta qator */
function Stats() {
  const { stats } = useApp();
  const items: [string, string][] = [['XP', fmt(stats.xp)], ['test', String(stats.tests)], ['aniqlik', `${stats.accuracy}%`], ['kun ketma-ket', String(stats.streak)]];
  return <dl aria-label="Natijalaringiz" className="mt-3 flex flex-wrap gap-x-4 gap-y-1.5 sm:gap-x-6" data-stats>{items.map(([k, v]) => <div key={k} className="flex flex-row-reverse items-baseline gap-1"><dt className="text-[15px]">{k}</dt><dd className="font-bold tabular-nums text-ink">{v}</dd></div>)}</dl>;
}

/** Eng katta bo‘lim: yagona rangli karta */
const MockCard = ({ onOpen, wide }: { onOpen: () => void; wide?: boolean }) => (
  <button type="button" onClick={onOpen} data-mock-card className={`group flex w-full flex-col overflow-hidden rounded-3xl bg-brand p-6 text-left text-indigo-100 transition-transform duration-200 active:scale-[0.99] sm:p-8 ${wide ? 'sm:flex-row sm:items-center sm:justify-between sm:gap-8' : ''}`}>
    <span className={`min-w-0 ${wide ? '' : 'mb-6'}`}><b className="block text-2xl font-extrabold leading-snug tracking-tight text-[#FFFFFF] sm:text-[1.7rem]">Milliy sertifikat mock imtihoni</b><span className="mt-2 block text-[17px] leading-relaxed">Oldingi yillarda tushgan 40 ta variant. 45 topshiriq, 2 soat 30 daqiqa, natija darhol.</span></span>
    <span className={`inline-flex min-h-[52px] shrink-0 items-center justify-center gap-2 rounded-2xl bg-paper px-6 font-semibold text-brand ${wide ? 'mt-6 sm:mt-0' : 'mt-auto'}`}>Variant tanlash<ArrowRight size={17} className="transition-transform group-hover:translate-x-0.5" /></span>
  </button>
);

/** Qolgan mashg‘ulotlar: ramkasiz, sokin */
function Tools({ home: h, onTab }: { home: Home | null; onTab: (t: Tab) => void }) {
  if (!backend.study) return null;
  const now = Date.now() + (h?.skew ?? 0), live = h?.live, on = !!live && +new Date(live.starts) <= now;
  const list: { id: Tab; icon: typeof Radio; title: string; text: string; n?: number | undefined }[] = [
    { id: 'jonli', icon: Radio, title: 'Jonli mock', text: !live ? 'Hamma bir vaqtda yechadi, Rash bali chiqadi' : on ? `Hozir ketmoqda, ${left(+new Date(live.ends) - now)} qoldi` : `Boshlanishi: ${when(live.starts, now)}` },
    { id: 'vazifalar', icon: ListChecks, title: 'Vazifalar', text: h?.tasks ? 'Bajarilmagan vazifangiz bor' : h?.groups ? 'Hammasi bajarilgan' : 'Guruh kodi bilan qo‘shiling', n: h?.tasks },
    { id: 'xatolar', icon: BookX, title: 'Xatolar daftari', text: h?.due ? 'Bugun takrorlash kerak' : h?.active ? `${h.active} ta savol navbatda` : 'Xato savollar qayta so‘raladi', n: h?.due },
    { id: 'tahlil', icon: TrendingUp, title: 'Zaif mavzular', text: h?.mocks ? 'Nimani takrorlash kerakligi' : 'Birinchi mockdan keyin chiqadi' },
  ];
  return (
    <nav aria-label="Mashg‘ulotlar" className="mt-6 grid grid-cols-2 gap-x-2 gap-y-1 lg:grid-cols-4">
      {list.map(({ id, icon: Icon, title, text, n }) => (
        <button key={id} type="button" data-hub={id} onClick={() => onTab(id)} className="flex flex-col rounded-2xl p-3.5 text-left transition-colors hover:bg-white/[0.06] sm:p-4">
          <span className="flex items-center gap-2"><Icon size={21} className={id === 'jonli' && on ? 'text-rose-300' : 'text-cyan-300'} aria-hidden />{!!n && <span className="grid h-6 min-w-6 place-items-center rounded-full bg-cyan-300 px-1.5 text-xs font-bold tabular-nums text-night">{n}</span>}</span>
          <b className="mt-2 leading-snug text-ink">{title}</b><span className="mt-0.5 text-sm leading-snug">{text}</span>
        </button>
      ))}
    </nav>
  );
}
