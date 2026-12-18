import React from 'react';
import { ChevronLeft } from 'lucide-react';

interface PageHeaderProps {
  title: string;
  subtitle?: string;
  onBack?: () => void;
  rightSlot?: React.ReactNode;
}

export function PageHeader({ title, subtitle, onBack, rightSlot }: PageHeaderProps) {
  return (
    <header
      className="sticky top-0 z-20 glass-crimson text-white border-b border-gold-bright/35 shadow-[0_6px_22px_rgba(99,5,6,0.26)] flex-shrink-0"
      style={{ paddingTop: 'max(env(safe-area-inset-top, 0px), 12px)' }}
    >
      <div className="max-w-7xl mx-auto px-4 md:px-6 lg:px-8 pb-3.5 pt-1 flex items-center justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0">
          {onBack && (
            <button
              onClick={onBack}
              aria-label="Voltar"
              className="w-9 h-9 rounded-full bg-white/15 hover:bg-white/25 active:scale-92 flex items-center justify-center transition-all flex-shrink-0 border border-white/25 shadow-xs"
            >
              <ChevronLeft size={20} strokeWidth={2.2} />
            </button>
          )}
          <div className="min-w-0">
            <h1 className="text-[18px] md:text-[21px] font-bold tracking-[-0.015em] truncate leading-tight">
              {title}
            </h1>
            {subtitle && (
              <p className="text-[11px] md:text-xs font-medium text-gold-light truncate mt-0.5">
                {subtitle}
              </p>
            )}
          </div>
        </div>
        {rightSlot && <div className="flex-shrink-0">{rightSlot}</div>}
      </div>
    </header>
  );
}
