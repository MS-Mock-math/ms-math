import { useState, type FormEvent } from 'react';
import { Flag } from 'lucide-react';
import { TextArea } from '@/components/ui/Field';
import { Modal } from '@/components/ui/Modal';
import { useToast } from '@/components/ui/Toast';
import { backend } from '@/services/backend';
import { REASONS, type Reason, type Target } from '@/services/care';
import { useApp } from '@/store/AppStore';

/** «Xato bor» tugmasi: savol kitobniki yoki mockniki bo‘lishi mumkin. picked – o‘quvchi tanlagan javob matni. */
export function ReportButton({ target, picked, className = '' }: { target: Target; picked?: string; className?: string }) {
  const { profile } = useApp();
  const toast = useToast();
  const [open, setOpen] = useState(false);
  const [reason, setReason] = useState<Reason | null>(null);
  const [note, setNote] = useState('');
  const [busy, setBusy] = useState(false);
  if (!backend.care) return null;
  const send = async (e: FormEvent) => {
    e.preventDefault();
    if (!reason) return;
    setBusy(true);
    try {
      await backend.care!.report(target, reason, note, picked);
      toast.ok('Rahmat! Xabaringiz o‘qituvchiga yetdi.');
      setOpen(false);
      setReason(null);
      setNote('');
    } catch (x) { toast.error(x); } finally { setBusy(false); }
  };
  return (
    <>
      <button type="button" data-flag onClick={() => setOpen(true)} className={`inline-flex min-h-11 shrink-0 items-center gap-1.5 rounded-2xl px-2 text-sm font-semibold text-dim hover:text-ink ${className}`}><Flag size={15} aria-hidden />Xato bor</button>
      <Modal open={open} onClose={() => setOpen(false)} title="Savolda nima xato?" subtitle="O‘qituvchi ko‘rib chiqadi va tuzatadi.">
        <form onSubmit={send} className="space-y-4">
          <fieldset className="space-y-2">
            <legend className="sr-only">Xato turi</legend>
            {REASONS.map(r => (
              <label key={r.id} className={`flex min-h-12 cursor-pointer items-center gap-3 rounded-2xl border px-4 py-2 font-semibold transition-colors has-[:focus-visible]:outline has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-cyan-300 ${reason === r.id ? 'border-cyan-300/70 bg-cyan-400/15 text-ink' : 'border-white/15 bg-white/[0.06] text-body hover:text-ink'}`}>
                <input type="radio" name="sabab" className="size-4 shrink-0 accent-cyan-500" checked={reason === r.id} onChange={() => setReason(r.id)} />{r.label}
              </label>
            ))}
          </fieldset>
          {profile && <TextArea label="Izoh (ixtiyoriy)" rows={3} maxLength={500} value={note} onChange={e => setNote(e.target.value)} hint="Javob haqida yozsangiz, harfini emas, javobning o‘zini yozing: variantlar har safar aralashadi." />}
          <button type="submit" className="btn-cta h-[52px] w-full" disabled={!reason || busy}>{busy ? 'Yuborilmoqda' : 'Yuborish'}</button>
        </form>
      </Modal>
    </>
  );
}
