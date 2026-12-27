import { useEffect, useState } from 'react';
import { Check, Copy } from 'lucide-react';
import { QRCodeSVG } from 'qrcode.react';
import { Modal } from '@/components/ui/Modal';
import { topicUrl } from '@/lib/links';
import type { Topic } from '@/types';

export function QRModal({ topic, onClose }: { topic: Topic | null; onClose: () => void }) {
  return (
    <Modal open={!!topic} onClose={onClose} title={topic ? `${topic.no}-mavzu uchun QR-kod` : ''} subtitle={topic?.title}>
      {topic && <Body topic={topic} />}
    </Modal>
  );
}

function Body({ topic }: { topic: Topic }) {
  const url = topicUrl(topic.slug);
  const [state, setState] = useState<'idle' | 'ok' | 'fail'>('idle');
  useEffect(() => {
    if (state !== 'ok') return;
    const t = setTimeout(() => setState('idle'), 2000);
    return () => clearTimeout(t);
  }, [state]);
  return (
    <>
      <div className="mx-auto w-fit rounded-3xl bg-paper p-4"><QRCodeSVG value={url} size={208} level="M" marginSize={1} title={`${topic.title} testi`} /></div>
      <p className="mt-4 text-center text-[15px]">Kamerani QR-kodga tuting: shu mavzuning testi ochiladi.</p>
      <div className="mt-4 flex gap-2">
        <input readOnly value={url} aria-label="Mavzu havolasi" className="field text-sm" onFocus={e => e.target.select()} />
        <button type="button" className="btn-cta h-12 shrink-0" onClick={() => navigator.clipboard.writeText(url).then(() => setState('ok'), () => setState('fail'))}>
          {state === 'ok' ? <Check size={17} /> : <Copy size={17} />}{state === 'ok' ? 'Nusxalandi' : 'Nusxalash'}
        </button>
      </div>
      <p role="status" className="mt-2 min-h-5 text-sm text-dim">{state === 'fail' && 'Brauzer nusxalashga ruxsat bermadi. Havolani belgilab, qo‘lda nusxalang.'}</p>
    </>
  );
}
