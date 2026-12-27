import { ChevronLeft, ChevronRight } from 'lucide-react';
import { fmt } from '@/lib/quiz';
import { PAGE } from '@/services/backend';

export function Pager({ page, total, onPage }: { page: number; total: number; onPage: (p: number) => void }) {
  const pages = Math.ceil(total / PAGE);
  if (pages < 2) return null;
  return (
    <div className="mt-3 flex items-center justify-between gap-3">
      <p className="text-sm tabular-nums text-dim">{fmt(page * PAGE + 1)}–{fmt(Math.min(total, (page + 1) * PAGE))} / {fmt(total)}</p>
      <div className="flex gap-2">
        <button type="button" className="btn-icon disabled:opacity-40" disabled={!page} onClick={() => onPage(page - 1)} aria-label="Oldingi sahifa"><ChevronLeft size={19} /></button>
        <button type="button" className="btn-icon disabled:opacity-40" disabled={page >= pages - 1} onClick={() => onPage(page + 1)} aria-label="Keyingi sahifa"><ChevronRight size={19} /></button>
      </div>
    </div>
  );
}
