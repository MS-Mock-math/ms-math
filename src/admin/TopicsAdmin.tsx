import { useDeferredValue, useRef, useState, type FormEvent } from 'react';
import { Eye, EyeOff, Pencil, Plus, QrCode, Trash2 } from 'lucide-react';
import { QRCodeCanvas, QRCodeSVG } from 'qrcode.react';
import { Confirm } from '@/components/ui/Confirm';
import { Field, Select } from '@/components/ui/Field';
import { LoadError } from '@/components/ui/LoadError';
import { Formula, MathText } from '@/components/ui/MathText';
import { Modal } from '@/components/ui/Modal';
import { Segmented } from '@/components/ui/Segmented';
import { RowSkeletons } from '@/components/ui/Skeleton';
import { useToast } from '@/components/ui/Toast';
import { download } from '@/lib/download';
import { topicUrl } from '@/lib/links';
import { fold, slugify } from '@/lib/text';
import { backend } from '@/services/backend';
import { useApp } from '@/store/AppStore';
import type { Subject, Topic, TopicInput } from '@/types';

export function TopicsAdmin() {
  const { topics, topicsError, loadTopics } = useApp();
  const toast = useToast();
  const [query, setQuery] = useState('');
  const [edit, setEdit] = useState<Topic | 'new' | null>(null);
  const [qr, setQr] = useState<Topic | null>(null);
  const [drop, setDrop] = useState<Topic | null>(null);
  const q = fold(useDeferredValue(query).trim());
  if (topicsError && !topics) return <LoadError text={topicsError} onRetry={loadTopics} />;
  const list = (topics ?? []).filter(t => !q || fold(`${t.no} ${t.title} ${t.slug} ${t.section ?? ''}`).includes(q));

  const toggle = async (t: Topic) => {
    try {
      await backend.admin.saveTopic({ ...t, published: !t.published }, t.id);
      await loadTopics();
      toast.ok(t.published ? 'Mavzu yashirildi' : 'Mavzu e’lon qilindi');
    } catch (e) {
      toast.error(e);
    }
  };
  return (
    <>
      <div className="mb-3 grid gap-3 sm:grid-cols-[1fr_auto]">
        <input value={query} onChange={e => setQuery(e.target.value)} className="field" placeholder="Mavzu nomi, raqami yoki manzili" aria-label="Mavzularni qidirish" />
        <button type="button" className="btn-cta" onClick={() => setEdit('new')}><Plus size={18} />Yangi mavzu</button>
      </div>
      <div className="glass rounded-3xl p-2">
        {!topics ? <RowSkeletons h="h-16" /> : !list.length ? <p className="p-8 text-center">Mavzu topilmadi.</p> : (
          <ul className="divide-y divide-white/10">
            {list.map(t => (
              <li key={t.id} className="flex flex-wrap items-center gap-x-3 gap-y-2 px-2 py-3 sm:px-3" data-admin-topic={t.slug}>
                <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-white/10 text-sm font-bold tabular-nums text-ink">{t.no}</span>
                <div className="min-w-0 flex-1 basis-52">
                  <p className={`truncate font-semibold ${t.published ? 'text-ink' : 'text-dim'}`}><MathText>{t.title}</MathText></p>
                  <p className="truncate text-sm text-dim">{t.subject}, {t.count} ta savol{!t.published && ', yashirin'} · /{t.slug}</p>
                </div>
                <div className="flex gap-1.5">
                  <button type="button" className="btn-icon" onClick={() => setQr(t)} aria-label={`${t.title}: QR-kod`} title="QR-kod"><QrCode size={18} /></button>
                  <button type="button" className="btn-icon" onClick={() => toggle(t)} aria-label={t.published ? `${t.title}: yashirish` : `${t.title}: e’lon qilish`} title={t.published ? 'Yashirish' : 'E’lon qilish'}>{t.published ? <Eye size={18} /> : <EyeOff size={18} className="text-amber-200" />}</button>
                  <button type="button" className="btn-icon" onClick={() => setEdit(t)} aria-label={`${t.title}: tahrirlash`} title="Tahrirlash"><Pencil size={18} /></button>
                  <button type="button" className="btn-icon text-rose-300" onClick={() => setDrop(t)} aria-label={`${t.title}: o‘chirish`} title="O‘chirish"><Trash2 size={18} /></button>
                </div>
              </li>
            ))}
          </ul>
        )}
      </div>
      <Modal open={!!edit} onClose={() => setEdit(null)} title={edit === 'new' ? 'Yangi mavzu' : 'Mavzuni tahrirlash'} wide>{edit && <TopicForm topic={edit === 'new' ? null : edit} onDone={() => setEdit(null)} />}</Modal>
      <Modal open={!!qr} onClose={() => setQr(null)} title={qr ? `${qr.no}-mavzu QR-kodi` : ''} subtitle={qr?.title}>{qr && <QrDownload topic={qr} />}</Modal>
      <Confirm open={!!drop} title="Mavzuni o‘chirasizmi?" action="O‘chirish" onClose={() => setDrop(null)}
        text={drop ? `«${drop.title}» va undagi ${drop.count} ta savol butunlay o‘chadi, kitobdagi QR-kodi ishlamay qoladi. Vaqtincha berkitish uchun «Yashirish» ni bosing.` : ''}
        onYes={async () => {
          try {
            await backend.admin.deleteTopic(drop!.id);
            await loadTopics();
            toast.ok('Mavzu o‘chirildi');
            setDrop(null);
          } catch (e) {
            toast.error(e);
          }
        }} />
    </>
  );
}

function TopicForm({ topic, onDone }: { topic: Topic | null; onDone: () => void }) {
  const { topics, loadTopics } = useApp();
  const toast = useToast();
  const nextNo = (s: Subject) => Math.max(0, ...(topics ?? []).filter(t => t.subject === s).map(t => t.no)) + 1;
  const [v, setV] = useState<TopicInput>(topic ?? { slug: '', no: nextNo('Algebra'), title: '', subject: 'Algebra', section: null, description: '', formula: '', published: true });
  const [ownSlug, setOwnSlug] = useState(!!topic);
  const [errors, setErrors] = useState<Partial<Record<'title' | 'slug' | 'no', string>>>({});
  const [busy, setBusy] = useState(false);
  const set = (p: Partial<TopicInput>) => setV(x => ({ ...x, ...p }));
  const sections = [...new Set((topics ?? []).map(t => t.section).filter((s): s is string => !!s))];

  const save = async (e: FormEvent) => {
    e.preventDefault();
    const slug = slugify(v.slug), err: typeof errors = {};
    if (!v.title.trim()) err.title = 'Mavzu nomini yozing';
    if (!slug) err.slug = 'Lotin harflari va raqamlar bilan yozing';
    if (!Number.isInteger(v.no) || v.no < 0) err.no = 'Butun son yozing';
    setErrors(err);
    if (Object.keys(err).length) return;
    setBusy(true);
    try {
      await backend.admin.saveTopic({ ...v, slug, title: v.title.trim(), section: v.section?.trim() || null }, topic?.id);
      await loadTopics();
      toast.ok('Mavzu saqlandi');
      onDone();
    } catch (x) {
      toast.error(x);
    } finally {
      setBusy(false);
    }
  };
  return (
    <form noValidate onSubmit={save} className="space-y-4">
      <Field label="Mavzu nomi" value={v.title} error={errors.title} maxLength={160} onChange={e => set({ title: e.target.value, ...(ownSlug ? {} : { slug: slugify(e.target.value) }) })} placeholder="Kvadrat tenglamalar" />
      <div className="grid gap-4 sm:grid-cols-[1fr_120px]">
        <Segmented<Subject> label="Fan" value={v.subject} onChange={s => set({ subject: s, ...(topic ? {} : { no: nextNo(s) }) })} options={[{ value: 'Algebra', label: 'Algebra' }, { value: 'Geometriya', label: 'Geometriya' }]} />
        <Field label="Raqami" inputMode="numeric" value={String(v.no)} error={errors.no} onChange={e => set({ no: Number(e.target.value.replace(/\D/g, '')) })} />
      </div>
      <Field label="Manzil (slug)" value={v.slug} error={errors.slug} onChange={e => { setOwnSlug(true); set({ slug: e.target.value }); }} hint={topic && v.slug !== topic.slug ? <span className="text-amber-200">Diqqat: eski manzil bilan bosilgan QR-kodlar ishlamay qoladi.</span> : <span className="break-all">{topicUrl(slugify(v.slug) || 'mavzu')}</span>} />
      <Field label="Bo‘lim" list="sections" value={v.section ?? ''} onChange={e => set({ section: e.target.value })} placeholder="V. Tenglamalar" hint="Ro‘yxatda mavzular shu nom bo‘yicha guruhlanadi." />
      <datalist id="sections">{sections.map(s => <option key={s} value={s} />)}</datalist>
      <Field label="Qisqa tavsif" value={v.description} maxLength={300} onChange={e => set({ description: e.target.value })} />
      <Field label="Kartadagi formula (LaTeX, $ belgisiz)" value={v.formula} onChange={e => set({ formula: e.target.value })} placeholder="x=\frac{-b\pm\sqrt{D}}{2a}" />
      {v.formula && <Formula tex={v.formula} className="rounded-2xl bg-black/25 px-4 py-3 text-lg text-ink" />}
      <Select label="Holati" value={v.published ? '1' : '0'} onChange={x => set({ published: x === '1' })}><option value="1">E’lon qilingan</option><option value="0">Yashirin (faqat admin ko‘radi)</option></Select>
      <button type="submit" className="btn-cta h-[52px] w-full" disabled={busy}>Saqlash</button>
    </form>
  );
}

function QrDownload({ topic }: { topic: Topic }) {
  const toast = useToast();
  const box = useRef<HTMLDivElement>(null);
  const url = topicUrl(topic.slug), name = `QR-${String(topic.no).padStart(3, '0')}-${topic.slug}`;
  const save = async (kind: 'png' | 'svg') => {
    try {
      let data: Blob;
      if (kind === 'svg') data = new Blob(['<?xml version="1.0" encoding="UTF-8"?>\n' + new XMLSerializer().serializeToString(box.current!.querySelector('svg')!)], { type: 'image/svg+xml' });
      else data = await new Promise<Blob>((ok, no) => box.current!.querySelector('canvas')!.toBlob(b => (b ? ok(b) : no(new Error('png'))), 'image/png'));
      await download(`${name}.${kind}`, data);
      toast.ok('QR-kod yuklab olindi');
    } catch {
      toast.error('QR-kod saqlanmadi. Qayta urinib ko‘ring.');
    }
  };
  return (
    <div ref={box}>
      <div className="mx-auto w-fit rounded-3xl bg-paper p-4"><QRCodeSVG value={url} size={208} level="M" marginSize={2} /></div>
      <QRCodeCanvas value={url} size={1200} level="M" marginSize={4} className="!hidden" />
      <p className="mt-3 break-all text-center text-sm text-dim">{url}</p>
      <p className="mt-4 text-sm font-semibold text-ink">QR-kodni yuklab olish</p>
      <div className="mt-2 grid grid-cols-2 gap-3"><button type="button" className="btn-cta" onClick={() => save('png')}>PNG</button><button type="button" className="btn-glass" onClick={() => save('svg')}>SVG (bosma uchun)</button></div>
    </div>
  );
}
