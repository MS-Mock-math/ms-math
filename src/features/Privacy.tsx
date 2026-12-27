import type { ReactNode } from 'react';
import { SectionTitle } from '@/components/ui/SectionTitle';
import { TELEGRAM_URL } from '@/lib/links';
import { useApp } from '@/store/AppStore';

const Part = ({ title, children }: { title: string; children: ReactNode }) => <section className="mt-8"><h2 className="text-xl font-extrabold tracking-tight">{title}</h2><div className="mt-2 space-y-3 leading-relaxed [&_li]:mt-1.5 [&_ul]:list-disc [&_ul]:pl-5">{children}</div></section>;

/** Qanday ma’lumot saqlanadi, kim ko‘radi, qanday o‘chiriladi. Saqlanadigan narsa o‘zgarsa, shu sahifa ham yangilanadi. */
export function Privacy({ onProfile }: { onProfile: () => void }) {
  const { profile } = useApp();
  return (
    <article className="mx-auto max-w-3xl pb-6">
      <SectionTitle title="Maxfiylik">MS Math o‘quvchi haqida nimani saqlaydi, uni kim ko‘radi va qanday o‘chirasiz.</SectionTitle>
      <Part title="Nima saqlanadi">
        <ul>
          <li>Ro‘yxatdan o‘tganda yozganingiz: ism-familiya, yosh, email.</li>
          <li>Parol shifrlangan holda saqlanadi. Uni o‘qituvchi ham ko‘ra olmaydi.</li>
          <li>O‘qish natijalari: yechgan testlaringiz, mock javoblari, ball, xatolar daftari, guruh va vazifalar, faol bo‘lgan kunlaringiz.</li>
          <li>Jonli mockda sahifadan necha marta va qancha vaqtga chiqqaningiz.</li>
          <li>«Xato bor» tugmasi orqali yuborgan xabarlaringiz.</li>
        </ul>
        <p>Telefon raqami, manzil, rasm va hujjat so‘ralmaydi. Saytda reklama va kuzatuv dasturlari yo‘q.</p>
      </Part>
      <Part title="Kim ko‘radi">
        <ul>
          <li><b className="text-ink">Hamma:</b> reytingda ism-familiya, XP, aniqlik va testlar soni. Guruhdoshlaringiz xuddi shu ma’lumotni guruh reytingida ko‘radi. Yosh va email ko‘rinmaydi.</li>
          <li><b className="text-ink">Jonli mockni ko‘ra oladigan o‘quvchilar:</b> natijalar jadvalida ism-familiya, ball va o‘rin.</li>
          <li><b className="text-ink">O‘qituvchi:</b> yuqoridagi hamma ma’lumot, paroldan tashqari.</li>
        </ul>
        <p>Ma’lumot sotilmaydi va reklama uchun berilmaydi. To‘liq ismingiz reytingda chiqishini istamasangiz, profilda ismni qisqartirib yozing, masalan «Aziza K.».</p>
      </Part>
      <Part title="Qayerda saqlanadi">
        <p>Baza Supabase xizmatida, Germaniyadagi serverda turadi. Sahifalar GitHub Pages orqali ochiladi, parolni tiklash xati Gmail orqali boradi. Bu xizmatlar saytni ishlatish uchun kerakli texnik ma’lumotni, masalan IP manzilni qayd etishi mumkin.</p>
        <p>O‘qituvchi baza buzilib qolishidan saqlanish uchun zaxira nusxa oladi va uni o‘zida saqlaydi.</p>
        <p>Ro‘yxatdan o‘tmasangiz, yechgan testingiz serverda ismsiz turadi va 30 kundan keyin o‘chadi. Tugallanmagan ish va tanlagan rang rejimi qurilmangizda saqlanadi.</p>
      </Part>
      <Part title="Yoshi 18 ga to‘lmaganlar">
        <p>Ro‘yxatdan o‘tishdan oldin ota-onangiz yoki vasiyingizdan ruxsat so‘rang. Ota-ona farzandi haqida nima saqlanganini so‘rashi yoki o‘chirtirishi mumkin.</p>
      </Part>
      <Part title="Tuzatish va o‘chirish">
        <p>Ism va yoshni profilda o‘zingiz o‘zgartirasiz. Hisobni ham o‘sha yerdan o‘chirasiz: ism, email va hamma natijalar bazadan darhol o‘chadi, ularni qaytarib bo‘lmaydi. O‘qituvchi oldin olgan zaxira nusxa faylida yozuv qolishi mumkin.</p>
        {profile && <button type="button" className="btn-glass" onClick={onProfile}>Profilni ochish</button>}
      </Part>
      <Part title="Savol bo‘lsa"><p>O‘qituvchingizga ayting yoki Telegram kanalimiz orqali murojaat qiling: <a href={TELEGRAM_URL} target="_blank" rel="noreferrer" className="font-semibold text-cyan-300 underline underline-offset-4 hover:text-cyan-200">t.me/MS_mock_Math</a>.</p></Part>
      <p className="mt-8 text-sm text-dim">Oxirgi o‘zgarish: 27-dekabr 2026.</p>
    </article>
  );
}
