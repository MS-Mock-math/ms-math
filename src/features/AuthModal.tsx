import { useEffect, useState, type FormEvent } from 'react';
import { LogOut, MailCheck, Wrench } from 'lucide-react';
import { Field } from '@/components/ui/Field';
import { Modal } from '@/components/ui/Modal';
import { Segmented } from '@/components/ui/Segmented';
import { useToast } from '@/components/ui/Toast';
import { backend, message } from '@/services/backend';
import { forget } from '@/services/guest';
import { useApp } from '@/store/AppStore';
import { fmt } from '@/lib/quiz';

export type AuthMode = 'in' | 'up';
type Values = { email: string; password: string; name: string; age: string };
type Errors = Partial<Record<keyof Values, string>>;

export function validate(v: Values, need: readonly (keyof Values)[]): Errors {
  const e: Errors = {}, age = Number(v.age);
  if (need.includes('email') && !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v.email.trim())) e.email = 'Email manzilni to‘liq yozing, masalan ism@mail.uz';
  if (need.includes('password') && v.password.length < 8) e.password = 'Kamida 8 ta belgi yozing';
  if (need.includes('name') && v.name.trim().split(/\s+/).filter(x => x.length > 1).length < 2) e.name = 'Ism va familiyangizni yozing';
  if (need.includes('age') && (!v.age || !Number.isInteger(age) || age < 6 || age > 99)) e.age = 'Yoshingizni 6 dan 99 gacha son bilan yozing';
  return e;
}
const clean = (s: string) => s.trim().replace(/\s+/g, ' ');

export function AuthModal({ open, mode, onClose, onPrivacy }: { open: boolean; mode: AuthMode; onClose: () => void; onPrivacy: () => void }) {
  const { profile, recovery, endRecovery } = useApp();
  if (recovery) return <Modal open onClose={endRecovery} title="Yangi parol" subtitle="Hisobingiz uchun yangi parol o‘ylab toping."><NewPassword onDone={endRecovery} /></Modal>;
  return (
    <Modal open={open} onClose={onClose} title={profile ? 'Profil' : 'Hisobingiz'} subtitle={profile ? undefined : 'Ism-familiyangiz reytingda ko‘rinadi, yosh va email ko‘rinmaydi.'}>
      {profile ? <ProfileCard onClose={onClose} onPrivacy={onPrivacy} /> : <Form start={mode} onClose={onClose} onPrivacy={onPrivacy} />}
    </Modal>
  );
}

function Form({ start, onClose, onPrivacy }: { start: AuthMode; onClose: () => void; onPrivacy: () => void }) {
  const toast = useToast();
  const [mode, setMode] = useState<AuthMode | 'forgot'>(backend.live ? start : 'up');
  const [v, setV] = useState<Values>({ email: '', password: '', name: '', age: '' });
  const [errors, setErrors] = useState<Errors>({});
  const [busy, setBusy] = useState(false);
  const [sent, setSent] = useState<string | null>(null);
  const need: (keyof Values)[] = !backend.live ? ['name', 'age'] : mode === 'up' ? ['name', 'age', 'email', 'password'] : mode === 'in' ? ['email', 'password'] : ['email'];

  const submit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const form = e.currentTarget, err = validate(v, need);
    setErrors(err);
    const first = need.find(k => err[k]);
    if (first) return form.querySelector<HTMLInputElement>(`[name=${first}]`)?.focus();
    const email = v.email.trim().toLowerCase();
    setBusy(true);
    try {
      if (mode === 'forgot') {
        await backend.resetPassword(email);
        return setSent(`Agar ${email} ro‘yxatdan o‘tgan bo‘lsa, unga parolni almashtirish havolasi yuborildi.`);
      }
      if (mode === 'in') await backend.signIn(email, v.password);
      else if ((await backend.signUp({ email, password: v.password, name: clean(v.name), age: Number(v.age) })) === 'confirm') return setSent(`${email} manziliga xat yubordik. Undagi havolani bossangiz, hisobingiz ochiladi.`);
      toast.ok(mode === 'in' ? 'Xush kelibsiz!' : 'Profil tayyor. Omad!');
      onClose();
    } catch (x) {
      toast.error(x);
    } finally {
      setBusy(false);
    }
  };
  if (sent) return <div className="text-center"><MailCheck size={40} className="mx-auto text-cyan-300" aria-hidden /><p className="mt-4 text-[17px] text-ink">{sent}</p><p className="mt-2 text-sm text-dim">Xat ko‘rinmasa, «Spam» jildini tekshiring.</p><button type="button" className="btn-glass mt-5 w-full" onClick={onClose}>Tushunarli</button></div>;

  const field = (k: keyof Values, label: string, rest: object) => (
    <Field key={k} name={k} label={label} value={v[k]} error={errors[k]} onChange={e => { setV({ ...v, [k]: e.target.value }); if (errors[k]) setErrors({ ...errors, [k]: undefined }); }} maxLength={k === 'age' ? 2 : 80} {...rest} />
  );
  const inputs = {
    name: field('name', 'Ism-familiya', { autoComplete: 'name', placeholder: 'Aziza Karimova' }),
    age: field('age', 'Yosh', { inputMode: 'numeric', autoComplete: 'off', placeholder: '16' }),
    email: field('email', 'Email', { type: 'email', inputMode: 'email', autoComplete: 'email', placeholder: 'ism@mail.uz' }),
    password: field('password', 'Parol', { type: 'password', autoComplete: mode === 'in' ? 'current-password' : 'new-password', placeholder: 'Kamida 8 ta belgi' }),
  };
  return (
    <form noValidate onSubmit={submit} className="space-y-4">
      {backend.live && mode !== 'forgot' && <Segmented<AuthMode> label="Amal" hideLabel value={mode} onChange={m => { setMode(m); setErrors({}); }} options={[{ value: 'in', label: 'Kirish' }, { value: 'up', label: 'Ro‘yxatdan o‘tish' }]} />}
      {mode === 'forgot' && <p>Email manzilingizni yozing, parolni almashtirish havolasini yuboramiz.</p>}
      {need.map(k => inputs[k])}
      {mode === 'in' && <button type="button" className="-my-2 min-h-11 text-sm font-semibold text-cyan-300 hover:text-cyan-200" onClick={() => setMode('forgot')}>Parolni unutdingizmi?</button>}
      {backend.live && mode === 'up' && <p className="text-sm leading-relaxed text-dim">Yoshingiz 18 ga to‘lmagan bo‘lsa, ota-onangizdan ruxsat so‘rang. <button type="button" className="font-semibold text-cyan-300 underline underline-offset-4 hover:text-cyan-200" onClick={onPrivacy}>Qanday ma’lumot saqlanadi</button></p>}
      <button type="submit" className="btn-cta h-[52px] w-full text-base" disabled={busy}>{busy ? 'Kuting' : !backend.live ? 'Saqlash' : mode === 'up' ? 'Ro‘yxatdan o‘tish' : mode === 'in' ? 'Kirish' : 'Havola yuborish'}</button>
      {mode === 'forgot' ? <button type="button" className="btn-glass w-full" onClick={() => setMode('in')}>Orqaga</button> : <button type="button" className="btn-glass w-full" onClick={onClose}>Mehmon sifatida sinab ko‘rish</button>}
      {!backend.live && <p className="text-center text-sm text-dim">Ma’lumotlaringiz faqat shu qurilmada saqlanadi.</p>}
    </form>
  );
}

function NewPassword({ onDone }: { onDone: () => void }) {
  const toast = useToast();
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string>();
  const [busy, setBusy] = useState(false);
  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (password.length < 8) return setError('Kamida 8 ta belgi yozing');
    setBusy(true);
    try {
      await backend.setPassword(password);
      toast.ok('Parol almashtirildi');
      onDone();
    } catch (x) {
      toast.error(x);
    } finally {
      setBusy(false);
    }
  };
  return <form noValidate onSubmit={submit} className="space-y-4"><Field label="Yangi parol" type="password" autoComplete="new-password" value={password} error={error} onChange={e => { setPassword(e.target.value); setError(undefined); }} /><button type="submit" className="btn-cta h-[52px] w-full" disabled={busy}>Saqlash</button></form>;
}

function ProfileCard({ onClose, onPrivacy }: { onClose: () => void; onPrivacy: () => void }) {
  const { profile: p, stats, signOut, refreshProfile } = useApp();
  const toast = useToast();
  const [edit, setEdit] = useState(false);
  const [drop, setDrop] = useState(false);
  const [v, setV] = useState<Values>({ email: '', password: '', name: p?.name ?? '', age: String(p?.age ?? '') });
  const [errors, setErrors] = useState<Errors>({});
  useEffect(() => { if (!edit && p) setV(x => ({ ...x, name: p.name, age: String(p.age ?? '') })); }, [edit, p]);
  if (!p) return null;
  const save = async (e: FormEvent) => {
    e.preventDefault();
    const err = validate(v, ['name', 'age']);
    setErrors(err);
    if (Object.keys(err).length) return;
    try {
      await backend.updateProfile({ name: clean(v.name), age: Number(v.age) });
      await refreshProfile();
      toast.ok('Profil yangilandi');
      setEdit(false);
    } catch (x) {
      toast.error(x);
    }
  };
  if (drop) return <DeleteAccount onBack={() => setDrop(false)} onDone={onClose} />;
  if (edit) return (
    <form noValidate onSubmit={save} className="space-y-4">
      <Field label="Ism-familiya" value={v.name} error={errors.name} maxLength={80} onChange={e => setV({ ...v, name: e.target.value })} />
      <Field label="Yosh" inputMode="numeric" value={v.age} error={errors.age} maxLength={2} onChange={e => setV({ ...v, age: e.target.value })} />
      <div className="grid grid-cols-2 gap-3"><button type="button" className="btn-glass" onClick={() => setEdit(false)}>Bekor qilish</button><button type="submit" className="btn-cta">Saqlash</button></div>
    </form>
  );
  const rows = [...(p.email ? [['Email', p.email]] : []), ['Yosh', String(p.age ?? '–')], ['Jami ball', `${fmt(stats.xp)} XP`], ['Yechilgan testlar', String(stats.tests)]] as [string, string][];
  return (
    <>
      <p className="break-words text-2xl font-extrabold text-ink">{p.name}</p>
      {p.role === 'admin' && <p className="mt-1 font-semibold text-cyan-300">O‘qituvchi (admin)</p>}
      <dl className="mt-4 divide-y divide-white/10 border-y border-white/10">{rows.map(([k, x]) => <div key={k} className="flex justify-between gap-4 py-3"><dt>{k}</dt><dd className="min-w-0 break-words text-right font-semibold text-ink">{x}</dd></div>)}</dl>
      <div className="mt-5 grid grid-cols-2 gap-3"><button type="button" className="btn-glass" onClick={() => setEdit(true)}>Tahrirlash</button><button type="button" className="btn-glass" onClick={async () => { onClose(); await signOut(); }}><LogOut size={17} />Chiqish</button></div>
      {backend.tryAdmin && (
        <button type="button" className="btn-glass mt-3 w-full" onClick={async () => { await backend.tryAdmin!(p.role !== 'admin'); await refreshProfile(); toast.ok(p.role === 'admin' ? 'O‘quvchi ko‘rinishi qaytdi' : 'Menyuda «Admin» paydo bo‘ldi'); onClose(); }}><Wrench size={17} />{p.role === 'admin' ? 'O‘quvchi ko‘rinishiga qaytish' : 'Admin panelni sinab ko‘rish'}</button>
      )}
      {backend.care && <div className="mt-3 flex flex-wrap justify-between gap-x-4"><button type="button" className="min-h-11 text-sm font-semibold text-body hover:text-ink" onClick={onPrivacy}>Maxfiylik</button>{p.role !== 'admin' && <button type="button" className="min-h-11 text-sm font-semibold text-rose-300 hover:text-rose-200" onClick={() => setDrop(true)}>Hisobni o‘chirish</button>}</div>}
      {!backend.live && <p className="mt-3 text-center text-sm text-dim">Supabase ulanmagan: natija va o‘zgarishlar faqat shu qurilmada.</p>}
    </>
  );
}

/** Ochiq qolgan telefonda birov o‘chirib yubormasligi uchun parol so‘raladi */
function DeleteAccount({ onBack, onDone }: { onBack: () => void; onDone: () => void }) {
  const toast = useToast();
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string>();
  const [busy, setBusy] = useState(false);
  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (!password) return setError('Parolingizni yozing');
    setBusy(true);
    try {
      await backend.care!.deleteMe(password);
      forget();
      toast.ok('Hisobingiz va hamma natijalaringiz o‘chirildi');
      onDone();
    } catch (x) {
      setError(message(x));
      setBusy(false);
    }
  };
  return (
    <form noValidate onSubmit={submit} className="space-y-4">
      <p className="leading-relaxed"><b className="text-ink">Hisobni o‘chirasizmi?</b> Ismingiz, emailingiz, ballaringiz, mock natijalari va xatolar daftari butunlay o‘chadi. Ularni qaytarib bo‘lmaydi.</p>
      <Field label="Tasdiqlash uchun parolingiz" name="password" type="password" autoComplete="current-password" value={password} error={error} onChange={e => { setPassword(e.target.value); setError(undefined); }} />
      <div className="grid grid-cols-2 gap-3"><button type="button" className="btn-glass" onClick={onBack}>Bekor qilish</button><button type="submit" className="btn bg-rose-600 text-white hover:bg-rose-500" disabled={busy}>{busy ? 'O‘chirilmoqda' : 'O‘chirish'}</button></div>
    </form>
  );
}
