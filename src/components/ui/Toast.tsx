import { createContext, useCallback, useContext, useMemo, useRef, useState, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { CircleAlert, CircleCheck, X } from 'lucide-react';
import { message } from '@/services/backend';
import { spring } from '@/lib/motion';

interface Item { id: number; text: string; bad: boolean }
interface Api { ok: (text: string) => void; error: (e: unknown) => void }
const Ctx = createContext<Api | null>(null);

export function ToastProvider({ children }: { children: ReactNode }) {
  const [items, setItems] = useState<Item[]>([]);
  const next = useRef(1);
  const drop = useCallback((id: number) => setItems(l => l.filter(x => x.id !== id)), []);
  const add = useCallback((text: string, bad: boolean) => {
    const id = next.current++;
    setItems(l => [...l.filter(x => x.text !== text).slice(-2), { id, text, bad }]);
    setTimeout(() => drop(id), bad ? 7000 : 3500);
  }, [drop]);
  const api = useMemo<Api>(() => ({ ok: t => add(t, false), error: e => add(typeof e === 'string' ? e : message(e), true) }), [add]);
  return (
    <Ctx.Provider value={api}>
      {children}
      {createPortal(
        <div aria-live="polite" className="pointer-events-none fixed inset-x-3 bottom-[5.5rem] z-[60] flex flex-col items-center gap-2 lg:bottom-6">
          <AnimatePresence>
            {items.map(t => (
              <motion.div key={t.id} layout initial={{ opacity: 0, y: 24, scale: 0.96 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0, scale: 0.96, transition: { duration: 0.15 } }} transition={spring} role={t.bad ? 'alert' : 'status'} className="glass-strong pointer-events-auto flex w-full max-w-md items-center gap-3 rounded-[20px] py-1.5 pl-4 pr-1.5 text-[15px] font-semibold text-ink">
                {t.bad ? <CircleAlert size={20} className="shrink-0 text-rose-300" aria-hidden /> : <CircleCheck size={20} className="shrink-0 text-emerald-300" aria-hidden />}
                <span className="min-w-0 flex-1 py-1.5">{t.text}</span>
                <button type="button" onClick={() => drop(t.id)} aria-label="Xabarni yopish" className="grid size-11 shrink-0 place-items-center rounded-2xl text-dim hover:text-ink"><X size={17} /></button>
              </motion.div>
            ))}
          </AnimatePresence>
        </div>,
        document.body,
      )}
    </Ctx.Provider>
  );
}

export function useToast() {
  const v = useContext(Ctx);
  if (!v) throw new Error('useToast ToastProvider ichida ishlatiladi');
  return v;
}
