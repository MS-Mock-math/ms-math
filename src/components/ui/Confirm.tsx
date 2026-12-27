import { useState } from 'react';
import { Modal } from './Modal';

/** O‘chirishdan oldingi so‘rov */
export function Confirm({ open, title, text, action, onClose, onYes }: { open: boolean; title: string; text: string; action: string; onClose: () => void; onYes: () => Promise<void> }) {
  const [busy, setBusy] = useState(false);
  return (
    <Modal open={open} onClose={onClose} title={title}>
      <p className="leading-relaxed">{text}</p>
      <div className="mt-5 grid grid-cols-2 gap-3">
        <button type="button" className="btn-glass" onClick={onClose}>Bekor qilish</button>
        <button type="button" className="btn bg-rose-600 text-white hover:bg-rose-500" disabled={busy} onClick={async () => { setBusy(true); try { await onYes(); } finally { setBusy(false); } }}>{action}</button>
      </div>
    </Modal>
  );
}
