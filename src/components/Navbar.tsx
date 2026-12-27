import { useState } from 'react';
import { motion } from 'framer-motion';
import { BookOpen, ChevronRight, ClipboardCheck, GraduationCap, Home, ListChecks, LogIn, Moon, PlayCircle, Send, Settings, Sun, Trophy, User } from 'lucide-react';
import type { Profile, Tab } from '@/types';
import { TABS, TELEGRAM_URL } from '@/lib/links';
import { spring } from '@/lib/motion';
import { flipTheme, useTheme } from '@/lib/theme';
import { Modal } from './ui/Modal';

interface Props {
  tab: Tab;
  onTab: (t: Tab) => void;
  profile: Profile | null;
  ready: boolean;
  onAuth: () => void;
  /** bajarilmagan vazifalar soni */
  tasks: number;
}
const Badge = ({ n, className = '' }: { n: number; className?: string }) => (n ? <span className={`grid h-5 min-w-5 place-items-center rounded-full bg-cyan-300 px-1 text-[11px] font-bold tabular-nums text-night ${className}`}><span className="sr-only">bajarilmagan: </span>{n}</span> : null);

export function Navbar({ tab, onTab, profile, ready, onAuth, tasks }: Props) {
  const theme = useTheme();
  const items: { id: Tab; label: string }[] = profile?.role === 'admin' ? [...TABS, { id: 'admin', label: 'Admin' }] : TABS;
  return (
    <header className="sticky top-0 z-30 px-3 pt-3 sm:px-5">
      <nav aria-label="Asosiy" className="glass-strong mx-auto flex max-w-6xl items-center justify-between gap-2 rounded-[24px] p-2">
        <button type="button" onClick={() => onTab('bosh')} className="flex min-h-11 items-center gap-2.5 rounded-2xl pl-1 pr-2 text-lg font-extrabold tracking-tight text-ink"><Logo />MS Math</button>
        <div className="hidden lg:flex">
          {items.map(t => {
            const on = t.id === tab;
            return (
              <button key={t.id} type="button" onClick={() => onTab(t.id)} aria-current={on ? 'page' : undefined} className={`relative isolate flex min-h-11 items-center gap-1.5 whitespace-nowrap rounded-2xl px-2.5 text-[15px] font-semibold transition-colors xl:px-3.5 ${on ? 'text-ink' : 'text-body hover:text-ink'}`}>
                {on && <motion.span layoutId="nav-pill" transition={spring} className="pill absolute inset-0 -z-10 rounded-2xl" />}
                {t.label}{t.id === 'vazifalar' && <Badge n={tasks} />}
              </button>
            );
          })}
        </div>
        <div className="flex items-center gap-2">
          <button type="button" onClick={flipTheme} className="btn-icon" aria-label={theme === 'light' ? 'Tungi rejimga o‘tish' : 'Yorug‘ rejimga o‘tish'} title={theme === 'light' ? 'Tungi rejim' : 'Yorug‘ rejim'}>{theme === 'light' ? <Moon size={18} /> : <Sun size={18} />}</button>
          <a href={TELEGRAM_URL} target="_blank" rel="noreferrer" className="btn-icon" aria-label="Telegram kanal" title="Telegram kanal"><Send size={17} /></a>
          <button type="button" onClick={onAuth} disabled={!ready} className="btn-glass max-w-40 px-3.5 max-lg:hidden">{profile ? <Initial name={profile.name} /> : <LogIn size={17} />}<span className="truncate">{profile ? 'Profil' : 'Kirish'}</span></button>
        </div>
      </nav>
    </header>
  );
}

const BOTTOM: { id: Tab; label: string; icon: typeof Home }[] = [
  { id: 'bosh', label: 'Bosh sahifa', icon: Home }, { id: 'mavzular', label: 'Mavzular', icon: BookOpen }, { id: 'mock', label: 'Mock', icon: ClipboardCheck }, { id: 'vazifalar', label: 'Vazifalar', icon: ListChecks },
];
const MORE: { id: Tab; label: string; icon: typeof Home }[] = [
  { id: 'reyting', label: 'Reyting', icon: Trophy }, { id: 'nazariya', label: 'Nazariya', icon: GraduationCap }, { id: 'videodarslar', label: 'Videodarslar', icon: PlayCircle },
];

/** Telefondagi pastki menyu. Beshinchi tugma profil va qolgan bo‘limlarni ochadi. */
export function BottomNav({ tab, onTab, profile, ready, onAuth, tasks }: Props) {
  const [open, setOpen] = useState(false);
  const theme = useTheme();
  const more = [...MORE, ...(profile?.role === 'admin' ? [{ id: 'admin' as Tab, label: 'Admin Panel', icon: Settings }] : [])];
  const inMore = more.some(m => m.id === tab);
  const item = (on: boolean) => `relative flex min-h-[54px] flex-1 flex-col items-center justify-center gap-1 rounded-2xl text-[11px] font-semibold ${on ? 'text-ink' : 'text-dim'}`;
  const row = 'flex min-h-14 w-full items-center gap-3.5 px-1 text-left font-semibold text-ink';
  return (
    <>
      <nav aria-label="Pastki menyu" className="fixed inset-x-0 bottom-0 z-30 border-t px-1.5 pt-1 backdrop-blur-xl lg:hidden" style={{ background: 'var(--bar)', borderColor: 'var(--card-line)', paddingBottom: 'max(0.25rem, env(safe-area-inset-bottom))' }}>
        <div className="mx-auto flex max-w-md">
          {BOTTOM.map(({ id, label, icon: Icon }) => {
            const on = id === tab;
            return <button key={id} type="button" data-nav={id} onClick={() => onTab(id)} aria-current={on ? 'page' : undefined} className={item(on)}><Icon size={22} strokeWidth={on ? 2.4 : 2} className={on ? 'text-cyan-300' : ''} aria-hidden />{label}{id === 'vazifalar' && <Badge n={tasks} className="absolute left-1/2 top-1 ml-1.5" />}</button>;
          })}
          <button type="button" data-nav="profil" onClick={() => setOpen(true)} aria-haspopup="dialog" className={item(inMore)}><User size={22} strokeWidth={inMore ? 2.4 : 2} className={inMore ? 'text-cyan-300' : ''} aria-hidden />Profil</button>
        </div>
      </nav>
      <Modal open={open} onClose={() => setOpen(false)} title={profile ? profile.name : 'Profil'}>
        <button type="button" disabled={!ready} className={profile ? 'btn-glass w-full' : 'btn-cta h-[52px] w-full'} onClick={() => { setOpen(false); onAuth(); }}>{profile ? <User size={17} /> : <LogIn size={17} />}{profile ? 'Hisobim' : 'Kirish yoki ro‘yxatdan o‘tish'}</button>
        <ul className="mt-4 divide-y divide-white/10">
          {more.map(({ id, label, icon: Icon }) => <li key={id}><button type="button" className={row} aria-current={id === tab ? 'page' : undefined} onClick={() => { setOpen(false); onTab(id); }}><Icon size={20} className="text-cyan-300" aria-hidden /><span className="flex-1">{label}</span><ChevronRight size={17} className="text-dim" aria-hidden /></button></li>)}
          <li><button type="button" className={row} onClick={flipTheme}>{theme === 'light' ? <Moon size={20} className="text-cyan-300" aria-hidden /> : <Sun size={20} className="text-cyan-300" aria-hidden />}<span className="flex-1">{theme === 'light' ? 'Tungi rejim' : 'Yorug‘ rejim'}</span></button></li>
        </ul>
      </Modal>
    </>
  );
}

const Initial = ({ name }: { name: string }) => (
  <span aria-hidden className="-ml-1 grid size-7 place-items-center rounded-full bg-cyan-700 text-xs font-bold text-[#FFFFFF]">{name.trim()[0]?.toUpperCase()}</span>
);

export const Logo = () => (
  <svg width="36" height="36" viewBox="0 0 32 32" aria-hidden>
    <defs><linearGradient id="logo" x1="0" y1="0" x2="1" y2="1"><stop stopColor="#22D3EE" /><stop offset="1" stopColor="#6366F1" /></linearGradient></defs>
    <rect width="32" height="32" rx="10" fill="url(#logo)" />
    <path d="M6 17h3.6l3.2 7 5.2-16h8" fill="none" stroke="#fff" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);
