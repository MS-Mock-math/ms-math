import { useCallback, useEffect, useState } from 'react';
import { Download, FileSearch } from 'lucide-react';
import { LoadError } from '@/components/ui/LoadError';
import { SectionTitle } from '@/components/ui/SectionTitle';
import { RowSkeletons } from '@/components/ui/Skeleton';
import { useToast } from '@/components/ui/Toast';
import { MockResults, type MockReport } from '@/features/mock/MockResults';
import { Back } from '@/features/study/parts';
import { download } from '@/lib/download';
import { ball, csv, FAIL, GRADES, level, when } from '@/lib/study';
import { backend, message } from '@/services/backend';
import type { LivePair, LivePlace, LiveReport } from '@/services/study';

const TINT: Record<string, string> = { 'A+': 'bg-emerald-300 text-night', A: 'bg-emerald-300 text-night', 'B+': 'bg-cyan-300 text-night', B: 'bg-cyan-300 text-night', 'C+': 'bg-amber-200 text-night', C: 'bg-amber-200 text-night' };
const Grade = ({ x, min }: { x: LivePlace; min: number | undefined }) => { const g = level(x.score, x.correct, min); return <span className={`inline-grid min-h-7 min-w-10 place-items-center rounded-full px-2 text-sm font-bold ${g ? TINT[g] : 'h-auto w-[3.9rem] rounded-xl bg-white/10 py-1 text-center !text-xs leading-tight text-body'}`}>{g ?? FAIL}</span>; };

const awayText = (n: number, sec: number) => `${n} marta${sec ? `, jami ${sec < 60 ? `${sec} soniya` : `${Math.round(sec / 60)} daqiqa`}` : ''}`;

/** Faqat adminga: sahifadan chiqqanlar va xatolari bir xil juftliklar */
function Honesty({ id, rows }: { id: string; rows: LivePlace[] }) {
  const [pairs, setPairs] = useState<LivePair[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const load = useCallback(() => { setError(null); backend.study!.live.pairs(id).then(setPairs, e => setError(message(e))); }, [id]);
  useEffect(load, [load]);
  const away = rows.filter(x => x.away && x.away[0] > 0).sort((a, b) => b.away![1] - a.away![1]);
  return (
    <section className="glass mt-5 rounded-3xl p-4 sm:p-6" data-honesty>
      <h2 className="text-xl font-extrabold tracking-tight">Ko‘chirish belgilari</h2>
      <p className="mt-1 leading-relaxed">Bular isbot emas. Avval o‘quvchining o‘zi bilan gaplashing, kerak bo‘lsa bir-ikki savolni qayta yechtiring.</p>
      <h3 className="mt-5 font-bold">Bir xil xatolar</h3>
      {error ? <LoadError text={error} onRetry={load} /> : !pairs ? <RowSkeletons n={2} /> : !pairs.length ? <p className="mt-1">Shubhali juftlik topilmadi.</p> : (
        <ul className="mt-1 divide-y divide-white/10">{pairs.map((p, i) => <li key={i} className="py-3" data-pair><b className="text-ink">{p.a} va {p.b}</b><span className="block">Ikkalasi ham xato qilgan {p.both} ta savolning {p.same} tasida xato javobi aynan bir xil. Tasodifda {String(p.expected).replace('.', ',')} ta kutiladi.</span></li>)}</ul>
      )}
      <h3 className="mt-5 font-bold">Sahifadan chiqqanlar</h3>
      {!away.length ? <p className="mt-1">Hech kim chiqmagan.</p> : <ul className="mt-1 divide-y divide-white/10">{away.map((x, i) => <li key={i} className="flex min-h-11 flex-wrap items-center justify-between gap-x-4 py-2"><span className="text-ink">{x.name}</span><span className="tabular-nums">{awayText(...x.away!)}</span></li>)}</ul>}
      <p className="mt-3 text-sm text-dim">Telefon ekrani o‘chsa yoki qo‘ng‘iroq kelsa ham chiqish deb yoziladi.</p>
    </section>
  );
}

/** Yakuniy reyting. Admin panelda ham shu ko‘rinish ishlatiladi. */
export function LiveResults({ id, onBack, onTopic, onAuth, admin }: { id: string; onBack: () => void; onTopic: (slug: string) => void; onAuth: () => void; admin?: boolean }) {
  const toast = useToast();
  const [r, setR] = useState<LiveReport | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [mine, setMine] = useState<MockReport | null>(null);
  const [busy, setBusy] = useState(false);
  const load = useCallback(() => backend.study!.live.results(id).then(x => { setR(x); setError(null); }, e => setError(message(e))), [id]);
  useEffect(() => { void load(); }, [load]);
  const wait = !!r && !r.ready;
  useEffect(() => { if (!wait) return; const i = setInterval(load, 5000 + Math.random() * 2000); return () => clearInterval(i); }, [wait, load]);

  const open = async () => {
    if (!r?.attempt) return;
    setBusy(true);
    try {
      const v = await backend.mock!.review(r.attempt);
      setMine({ title: r.title, kind: 'live', refs: v.refs, answers: v.answers, grade: v.grade, blocks: v.content, seconds: v.seconds, saved: true });
      window.scrollTo({ top: 0 });
    } catch (e) { toast.error(e); } finally { setBusy(false); }
  };
  if (mine) return <MockResults report={mine} back="Reytingga qaytish" onBack={() => setMine(null)} onAuth={onAuth} onTopic={onTopic} />;
  if (error && !r) return <><Back onClick={onBack}>Orqaga</Back><LoadError text={error} onRetry={load} /></>;
  if (!r) return <RowSkeletons />;
  const me = r.rows.find(x => x.me), n = r.stats?.n ?? 0, rash = !!r.stats?.rash;
  const took = r.rows.filter(x => x.correct !== null), away = r.rows.filter(x => x.correct === null);
  const items = Object.entries(r.items).map(([k, v]) => { const [vr, p] = k.split(':') as [string, string], s = parseInt(p); return { k, p, s, topic: r.topics[`${vr}:${s === 34 || s === 35 ? 33 : s}`] ?? '', ...v }; }).sort((a, b) => a.s - b.s || a.p.localeCompare(b.p));
  const save = () => download(`${r.title.replace(/[^\p{L}\d ._-]+/gu, ' ').trim()}.csv`, csv([['O‘rin', 'Ism', 'To‘g‘ri', 'Jami', 'Rash bali', 'Daraja', 'Algebra', 'Algebra bali', 'Geometriya', 'Geometriya bali'], ...took.map(x => [x.rank ?? '', x.name, x.correct ?? '', x.total ?? '', x.score === null ? '' : ball(x.score), level(x.score, x.correct, r.stats?.min) ?? FAIL, ...(['a', 'g'] as const).flatMap(s => { const v = x.parts?.[s]; return v ? [`${v.ok}/${v.n}`, ball(v.t)] : ['', '']; })])])).catch(toast.error);
  return (
    <section className="mx-auto max-w-3xl">
      <Back onClick={onBack}>{admin ? 'Jonli mocklar' : 'Jonli mock'}</Back>
      <SectionTitle title={r.title}>{when(r.starts)}{r.ready && `, ${n} kishi qatnashdi`}</SectionTitle>
      {!r.ready ? (
        <div role="status" className="glass rounded-3xl p-7 text-center"><p className="text-lg font-bold text-ink">{Date.now() + r.skew < +new Date(r.ends) ? 'Imtihon davom etmoqda' : 'Natijalar hisoblanmoqda'}</p><p className="mt-2">{Date.now() + r.skew < +new Date(r.ends) ? 'Reyting vaqt tugagach chiqadi.' : 'Oxirgi ishlar qabul qilinmoqda, bir daqiqacha kuting. Sahifa o‘zi yangilanadi.'}</p>
          {admin && <ul className="mt-5 divide-y divide-white/10 text-left">{r.rows.map((x, i) => <li key={i} className="flex min-h-11 items-center justify-between gap-3"><span className="truncate text-ink">{x.name}</span><span className="shrink-0 text-right text-sm tabular-nums">{x.done ? 'topshirdi' : `${x.filled ?? 0} ta javob`}{x.away && x.away[0] > 0 && <span className="block text-amber-200">chiqdi: {awayText(...x.away)}</span>}</span></li>)}</ul>}
        </div>
      ) : (
        <>
          {me && me.correct !== null && (
            <div className="glass rounded-3xl p-5 sm:p-7" data-live-me>
              <div className="flex items-start justify-between gap-4"><div><p className="text-sm">{rash ? 'Rash balingiz' : 'To‘g‘ri javoblaringiz'}</p><p className="mt-1 text-5xl font-extrabold tabular-nums tracking-tight text-ink">{rash && me.score !== null ? ball(me.score) : me.correct}</p></div>{rash && me.score !== null && <div className="text-right"><p className="mb-1.5 text-sm">Daraja</p><Grade x={me} min={r.stats?.min} /></div>}</div>
              <p className="mt-3 text-[17px]">{n} kishidan {me.rank}-o‘rin, {me.total} ta javobdan {me.correct} tasi to‘g‘ri.</p>
              {rash && me.score !== null && !level(me.score, me.correct, r.stats?.min) && me.score >= 46 && <p className="mt-2">Ball chegaradan o‘tgan, lekin daraja uchun kamida {r.stats?.min} ta to‘g‘ri javob kerak.</p>}
              {me.parts && <dl className="mt-4 grid grid-cols-2 gap-3">{(['a', 'g'] as const).map(s => { const v = me.parts?.[s]; return v && <div key={s} className="rounded-2xl bg-black/25 p-3"><dt className="text-sm">{s === 'a' ? 'Algebra' : 'Geometriya'}</dt><dd className="mt-1 text-xl font-extrabold tabular-nums text-ink">{ball(v.t)}<span className="ml-2 text-sm font-medium text-dim">{v.ok} / {v.n}</span></dd></div>; })}</dl>}
              <button type="button" className="btn-cta mt-5 w-full sm:w-auto" disabled={busy || !r.attempt} onClick={open}><FileSearch size={17} />Javoblarim tahlili</button>
            </div>
          )}
          {me && me.correct === null && <p className="glass rounded-3xl p-5">Siz bu mockda birorta javob belgilamagansiz, shuning uchun reytingga kirmadingiz.</p>}
          <div className="mt-6 flex flex-wrap items-center justify-between gap-3"><h2 className="text-2xl font-extrabold tracking-tight">Reyting</h2>{admin && took.length > 0 && <button type="button" className="btn-glass" onClick={save}><Download size={17} />Excel uchun yuklab olish</button>}</div>
          {!took.length ? <p className="glass mt-4 rounded-3xl p-6 text-center">Hech kim javob bermagan.</p> : (
            <div className="glass mt-4 rounded-3xl p-2"><table className="w-full text-left" data-live-table>
              <thead className="text-sm text-dim"><tr><th className="w-12 px-2 py-2 text-center font-medium">O‘rin</th><th className="px-2 font-medium">Ism</th><th className="px-2 text-right font-medium">To‘g‘ri</th>{rash && <><th className="px-2 text-right font-medium">Rash</th><th className="px-2 text-right font-medium">Daraja</th></>}</tr></thead>
              <tbody>{took.map((x, i) => <tr key={i} className={`h-12 border-t border-white/10 ${x.me ? 'bg-cyan-400/15' : ''}`}><td className="px-2 text-center font-bold tabular-nums text-ink">{x.rank}</td><td className="break-words px-2 font-semibold leading-snug text-ink">{x.name}</td><td className="px-2 text-right tabular-nums">{x.correct}</td>{rash && <><td className="px-2 text-right font-bold tabular-nums text-ink">{x.score === null ? '–' : ball(x.score)}</td><td className="px-2 text-right"><Grade x={x} min={r.stats?.min} /></td></>}</tr>)}</tbody>
            </table></div>
          )}
          {away.length > 0 && <p className="mt-3 text-sm text-dim">Yozilgan, lekin javob bermagan: {admin ? away.map(x => x.name).join(', ') : `${away.length} kishi`}.</p>}
          {admin && took.length > 0 && <Honesty id={id} rows={r.rows} />}
          <details className="glass mt-5 rounded-3xl p-4 sm:p-5"><summary className="flex min-h-11 cursor-pointer items-center text-lg font-bold text-ink">Ball qanday hisoblandi</summary>
            <div className="space-y-3 leading-relaxed">
              {rash ? <><p>Rash modeli har savolning qiyinligini qatnashchilar javobidan topadi, so‘ng har kimning bilim darajasini (θ) hisoblaydi. Keyin u rasmiy formula bilan ballga o‘tkaziladi: T = 50 + 10 · (θ − μ) / σ. Bu yerda μ va σ shu mock qatnashchilarining o‘rtachasi va tarqoqligi, ya’ni 50 ball o‘rtacha natija degani.</p>
                <p>{GRADES.map(([m, g]) => `${g}: ${m} dan`).join(', ')}. 46 dan past ballga daraja berilmaydi, eng yuqori ball 75.</p>
                {r.stats?.min !== undefined && <p>Daraja uchun kamida {r.stats.min} ta to‘g‘ri javob ham kerak: undan kamini javoblarni tavakkal belgilab ham topish mumkin. Birorta to‘g‘ri javobi yo‘qlar o‘rtachaga qo‘shilmaydi.</p>}
                <p>Algebra va geometriya ballari ham shu shkalada, lekin savoli kam bo‘lgani uchun umumiy balldan taxminiyroq. Ular qo‘shilib umumiy ballni bermaydi.</p>
                <p>Hamma bir xil savollarni yechgani uchun to‘g‘ri javoblar soni teng bo‘lsa, ball ham teng chiqadi.</p>
                {n < 30 && <p className="rounded-2xl border border-amber-300/30 bg-amber-300/10 px-4 py-3 text-amber-100">Qatnashchi {n} kishi. Ball ularga nisbatan hisoblangan, shuning uchun rasmiy imtihondagi balldan ancha farq qilishi mumkin. Qatnashchi qancha ko‘p bo‘lsa, ball shuncha ishonchli.</p>}</>
                : <p>Rash bali kamida 5 kishi har xil natija bilan qatnashganda hisoblanadi. Bu safar reyting to‘g‘ri javoblar soni bo‘yicha tuzildi.</p>}
            </div>
          </details>
          {items.length > 0 && (
            <details className="glass mt-3 rounded-3xl p-4 sm:p-5"><summary className="flex min-h-11 cursor-pointer items-center text-lg font-bold text-ink">Savollar qiyinligi</summary>
              <p className="mb-2 leading-relaxed">Qiyinlik 0 bo‘lsa, o‘rtacha qatnashchi savolni 50% ehtimol bilan yechadi. Musbat son qiyinroq, manfiy son osonroq savol.</p>
              <table className="w-full text-left text-[15px]"><thead className="text-sm text-dim"><tr><th className="py-2 pr-2 font-medium">№</th><th className="pr-2 font-medium">Bo‘lim</th><th className="pr-2 text-right font-medium">Yechdi</th><th className="text-right font-medium">Qiyinlik</th></tr></thead>
                <tbody>{items.map(x => <tr key={x.k} className="border-t border-white/10"><td className="py-2 pr-2 font-bold tabular-nums text-ink">{x.p}</td><td className="pr-2 leading-snug">{x.topic}</td><td className="pr-2 text-right tabular-nums">{n ? Math.round((x.ok / n) * 100) : 0}%</td><td className="text-right font-semibold tabular-nums text-ink">{x.b === null ? '–' : x.b.toFixed(1).replace('.', ',').replace('-', '−')}</td></tr>)}</tbody></table>
            </details>
          )}
        </>
      )}
    </section>
  );
}
