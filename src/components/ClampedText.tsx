import React, { useEffect, useRef, useState } from 'react';
import { ChevronDown } from 'lucide-react';
import { cn } from '../lib/utils';

interface ClampedTextProps {
  text: string;
  clampClass?: string;
  className?: string;
  expandLabel?: string;
  collapseLabel?: string;
  buttonClassName?: string;
  showChevron?: boolean;
}

export function ClampedText({
  text,
  clampClass = 'line-clamp-3',
  className,
  expandLabel = 'Ler completo',
  collapseLabel = 'Mostrar menos',
  buttonClassName,
  showChevron = false,
}: ClampedTextProps) {
  const [expanded, setExpanded] = useState(false);
  const [isOverflowing, setIsOverflowing] = useState(false);
  const textRef = useRef<HTMLParagraphElement>(null);

  useEffect(() => {
    const el = textRef.current;
    if (!el || expanded) return;

    const measure = () => {
      if (!textRef.current) return;
      setIsOverflowing(textRef.current.scrollHeight > textRef.current.clientHeight + 1);
    };

    measure();
    if (typeof ResizeObserver !== 'undefined') {
      const observer = new ResizeObserver(measure);
      observer.observe(el);
      return () => observer.disconnect();
    }
    window.addEventListener('resize', measure);
    return () => window.removeEventListener('resize', measure);
  }, [text, expanded, clampClass]);

  return (
    <div>
      <p
        ref={textRef}
        className={cn(
          'whitespace-pre-line break-words',
          !expanded && clampClass,
          className
        )}
      >
        {text}
      </p>
      {(isOverflowing || expanded) && (
        <button
          type="button"
          onClick={() => setExpanded((prev) => !prev)}
          aria-expanded={expanded}
          className={cn('inline-flex items-center gap-1 mt-1.5', buttonClassName)}
        >
          <span>{expanded ? collapseLabel : expandLabel}</span>
          {showChevron && (
            <ChevronDown
              size={14}
              className={cn('transition-transform duration-200', expanded && 'rotate-180')}
            />
          )}
        </button>
      )}
    </div>
  );
}
