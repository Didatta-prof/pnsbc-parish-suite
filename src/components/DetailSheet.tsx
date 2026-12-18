import React, { useEffect, useId, useRef } from 'react';
import { X } from 'lucide-react';
import { AnimatePresence, motion } from 'framer-motion';

interface DetailSheetProps {
  open: boolean;
  onClose: () => void;
  title: string;
  badge?: React.ReactNode;
  subtitle?: React.ReactNode;
  media?: React.ReactNode;
  meta?: React.ReactNode;
  footer?: React.ReactNode;
  children: React.ReactNode;
}

export function DetailSheet({
  open,
  onClose,
  title,
  badge,
  subtitle,
  media,
  meta,
  footer,
  children,
}: DetailSheetProps) {
  const titleId = useId();
  const dialogRef = useRef<HTMLDivElement>(null);
  const previousFocusRef = useRef<HTMLElement | null>(null);

  useEffect(() => {
    if (!open) return;
    previousFocusRef.current = document.activeElement as HTMLElement | null;

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    window.addEventListener('keydown', handleKeyDown);

    const rafId = window.requestAnimationFrame(() => {
      dialogRef.current?.focus();
    });

    return () => {
      window.cancelAnimationFrame(rafId);
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', handleKeyDown);
      previousFocusRef.current?.focus?.();
    };
  }, [open, onClose]);

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.2 }}
          onClick={onClose}
          className="fixed inset-0 z-50 bg-stone-950/55 backdrop-blur-sm flex items-end sm:items-center justify-center sm:p-4"
        >
          <motion.div
            ref={dialogRef}
            tabIndex={-1}
            role="dialog"
            aria-modal="true"
            aria-labelledby={titleId}
            initial={{ y: 36, opacity: 0, scale: 0.98 }}
            animate={{ y: 0, opacity: 1, scale: 1 }}
            exit={{ y: 24, opacity: 0, scale: 0.98 }}
            transition={{ type: 'spring', stiffness: 360, damping: 32 }}
            onClick={(e) => e.stopPropagation()}
            className="w-full sm:max-w-lg bg-[#FFFDF9] border border-gold/25 rounded-t-[28px] sm:rounded-[28px] shadow-[0_24px_60px_rgba(28,25,23,0.28)] max-h-[88vh] flex flex-col overflow-hidden focus:outline-none"
            style={{ paddingBottom: 'env(safe-area-inset-bottom, 0px)' }}
          >
            {/* Mobile sheet handle */}
            <div className="sm:hidden flex justify-center pt-3 pb-1 shrink-0">
              <span className="w-10 h-1 rounded-full bg-stone-300/80" />
            </div>

            {media && (
              <div className="shrink-0 overflow-hidden border-b border-gold/15">{media}</div>
            )}

            {/* Header */}
            <div className="px-6 pt-4 sm:pt-6 pb-4 border-b border-gold/15 flex items-start justify-between gap-4 shrink-0">
              <div className="min-w-0 flex-1">
                {badge && <div className="flex flex-wrap items-center gap-2 mb-2.5">{badge}</div>}
                <h2
                  id={titleId}
                  className="font-editorial text-[25px] sm:text-[28px] font-bold text-stone-900 leading-[1.15] tracking-tight break-words"
                >
                  {title}
                </h2>
                {subtitle && (
                  <p className="text-xs font-semibold text-stone-500 mt-1.5 break-words">
                    {subtitle}
                  </p>
                )}
              </div>

              <button
                type="button"
                onClick={onClose}
                aria-label="Fechar"
                className="w-9 h-9 rounded-full bg-stone-100 hover:bg-stone-200/80 active:scale-95 text-stone-600 flex items-center justify-center shrink-0 transition-all"
              >
                <X size={18} strokeWidth={2} />
              </button>
            </div>

            {/* Scrollable body */}
            <div className="px-6 py-5 overflow-y-auto flex-1 space-y-5">
              {meta && (
                <div className="bg-background/90 border border-gold/20 rounded-2xl p-4 space-y-2 text-xs font-medium text-stone-700">
                  {meta}
                </div>
              )}

              <div className="text-[15px] text-stone-700 leading-[1.72] whitespace-pre-line break-words">
                {children}
              </div>
            </div>

            {/* Footer */}
            {footer && (
              <div className="px-6 py-4 border-t border-gold/15 bg-background/60 flex items-center gap-3 shrink-0">
                {footer}
              </div>
            )}
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
