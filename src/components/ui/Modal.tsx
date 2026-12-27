import { useEffect, useId, useRef, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { X } from 'lucide-react';
import { smooth, spring } from '@/lib/motion';

interface Props {
  open: boolean;
  onClose: () => void;
  title: string;
  subtitle?: string;
  children: ReactNode;
  wide?: boolean;
}

const FOCUSABLE = 'button:not([disabled]),a[href],input:not([disabled]),[tabindex]:not([tabindex="-1"])';
let locks = 0;

export function Modal({ open, ...rest }: Props) {
  return createPortal(<AnimatePresence>{open && <Dialog {...rest} />}</AnimatePresence>, document.body);
}

function Dialog({ onClose, title, subtitle, children, wide }: Omit<Props, 'open'>) {
  const box = useRef<HTMLDivElement>(null);
  const close = useRef(onClose);
  close.current = onClose;
  const id = useId();

  useEffect(() => {
    const before = document.activeElement as HTMLElement | null;
    const page = document.documentElement;
    if (locks++ === 0) {
      // scroll chizig‘i yo‘qolganda sahifa siljimasin
      page.style.paddingRight = `${window.innerWidth - page.clientWidth}px`;
      page.style.overflow = 'hidden';
    }
    box.current?.focus({ preventScroll: true });

    const onKey = (e: KeyboardEvent) => {
      if (!box.current) return;
      if (e.key === 'Escape') {
        e.stopPropagation();
        close.current();
      } else if (e.key === 'Tab') {
        const items = [...box.current.querySelectorAll<HTMLElement>(FOCUSABLE)];
        const first = items[0], last = items[items.length - 1];
        if (!first || !last) return;
        const at = document.activeElement;
        if (e.shiftKey && (at === first || at === box.current)) {
          e.preventDefault();
          last.focus();
        } else if (!e.shiftKey && at === last) {
          e.preventDefault();
          first.focus();
        }
      }
    };
    document.addEventListener('keydown', onKey, true);
    return () => {
      document.removeEventListener('keydown', onKey, true);
      if (--locks === 0) page.style.overflow = page.style.paddingRight = '';
      before?.focus?.({ preventScroll: true });
    };
  }, []);

  return (
    <motion.div className="fixed inset-0 z-50 overflow-y-auto overscroll-contain bg-[#04060D]/60 backdrop-blur-sm" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0, transition: { duration: 0.2 } }} transition={smooth} onMouseDown={e => e.target === e.currentTarget && onClose()}>
      <div className="flex min-h-full items-end justify-center p-3 sm:items-center sm:p-6" onMouseDown={e => e.target === e.currentTarget && onClose()}>
        <motion.div
          ref={box}
          role="dialog"
          aria-modal="true"
          aria-labelledby={id}
          tabIndex={-1}
          className={`glass-strong w-full rounded-[28px] p-5 outline-none sm:p-7 ${wide ? 'max-w-2xl' : 'max-w-md'}`}
          initial={{ opacity: 0, y: 28, scale: 0.97 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={{ opacity: 0, y: 16, scale: 0.98, transition: { duration: 0.18 } }}
          transition={spring}
        >
          <div className="mb-5 flex items-start justify-between gap-4">
            <div className="min-w-0 pt-1.5">
              <h2 id={id} className="text-xl font-bold leading-snug">{title}</h2>
              {subtitle && <p className="mt-1 text-[15px] text-body">{subtitle}</p>}
            </div>
            <button type="button" className="btn-icon" onClick={onClose} aria-label="Yopish"><X size={18} /></button>
          </div>
          {children}
        </motion.div>
      </div>
    </motion.div>
  );
}
