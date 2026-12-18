import React, { useEffect, useRef, useState } from 'react';
import { ArrowLeft, BookOpen, Quote, Share2 } from 'lucide-react';
import { AnimatePresence, motion } from 'framer-motion';
import { Share } from '@capacitor/share';
import { DailyWord, LiturgyReading } from '@shared/types';
import { cleanVerseNumbers, getRecifeTodayYmd } from '@shared/dailyWord';
import { format } from 'date-fns';
import { ptBR } from 'date-fns/locale';
import { TextAudioPlayer } from './TextAudioPlayer';

interface DailyWordScreenProps {
  open: boolean;
  onClose: () => void;
  dailyWord: DailyWord;
  parishName: string;
}

function ReadingCard({
  label,
  reading,
}: {
  label: string;
  reading: LiturgyReading;
}) {
  const cleanedTexto = cleanVerseNumbers(reading.texto);
  const stanzas = reading.refrao
    ? cleanedTexto
        .split(/\n+/)
        .map((s) => s.trim())
        .filter(Boolean)
    : [];

  const fullReadingText = reading.refrao
    ? [
        label,
        reading.referencia,
        reading.titulo || '',
        `Refrão: ${reading.refrao}`,
        ...stanzas.flatMap((stanza) => [stanza, `Refrão: ${reading.refrao}`]),
      ]
        .filter(Boolean)
        .join('. ')
    : [
        label,
        reading.referencia,
        reading.titulo || '',
        cleanedTexto,
      ]
        .filter(Boolean)
        .join('. ');

  return (
    <article className="parish-card parish-frame-gold rounded-[26px] p-6 sm:p-7 space-y-4 w-full shrink-0 snap-center">
      <div className="border-b border-gold/20 pb-3 text-center">
        <div className="flex flex-wrap items-center justify-center gap-2 mb-1.5">
          <p className="text-[11px] font-extrabold uppercase tracking-[0.14em] text-gold">
            {label}
          </p>
          <span className="inline-flex items-center px-2.5 py-0.5 rounded-full bg-primary/10 text-primary text-xs font-bold">
            {reading.referencia}
          </span>
        </div>
        {reading.titulo && (
          <h2 className="font-editorial text-lg sm:text-xl font-bold text-primary leading-snug text-center">
            {reading.titulo}
          </h2>
        )}
      </div>

      <TextAudioPlayer text={fullReadingText} title={`Ouvir ${label}`} />

      {reading.refrao && (
        <div className="rounded-[16px] bg-primary/6 border border-gold/25 px-4 py-3 text-center">
          <p className="text-[11px] font-extrabold uppercase tracking-[0.12em] text-gold mb-1">
            Refrão
          </p>
          <p className="font-editorial text-base sm:text-lg font-semibold italic text-primary leading-snug text-center">
            R/. {reading.refrao}
          </p>
        </div>
      )}

      {reading.refrao && stanzas.length > 0 ? (
        <div className="space-y-4">
          {stanzas.map((stanza, idx) => (
            <div key={idx} className="space-y-2.5">
              <p className="text-[15px] sm:text-base text-stone-800 leading-[1.85] font-normal text-justify hyphens-auto">
                {stanza}
              </p>
              <p className="font-editorial text-sm sm:text-[15px] font-semibold italic text-primary text-center bg-primary/5 border border-gold/20 rounded-xl px-3 py-2">
                R/. {reading.refrao}
              </p>
            </div>
          ))}
        </div>
      ) : (
        <div className="text-[15px] sm:text-base text-stone-800 leading-[1.85] whitespace-pre-line font-normal text-justify hyphens-auto">
          {cleanedTexto}
        </div>
      )}
    </article>
  );
}

function getLiturgicalCardStyle(cor?: string): React.CSSProperties | undefined {
  const normalized = (cor || '').trim().toLowerCase();
  if (normalized.includes('roxo')) {
    return {
      background: 'linear-gradient(135deg, #3B0764 0%, #6D28D9 54%, #4C1D95 100%)',
    };
  }
  if (normalized.includes('verde')) {
    return {
      background: 'linear-gradient(135deg, #052E16 0%, #15803D 54%, #14532D 100%)',
    };
  }
  if (normalized.includes('branco')) {
    return {
      background: 'linear-gradient(135deg, #78350F 0%, #B45309 54%, #451A03 100%)',
    };
  }
  if (normalized.includes('rosa')) {
    return {
      background: 'linear-gradient(135deg, #500724 0%, #BE185D 54%, #831843 100%)',
    };
  }
  if (normalized.includes('vermelho')) {
    return {
      background: 'linear-gradient(135deg, #4F0405 0%, #981618 54%, #630506 100%)',
    };
  }
  return undefined;
}

export function DailyWordScreen({
  open,
  onClose,
  dailyWord,
  parishName,
}: DailyWordScreenProps) {
  const [activeReadingIdx, setActiveReadingIdx] = useState(0);
  const carouselRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!open) return;
    setActiveReadingIdx(0);
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);

    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [open, onClose]);

  const formattedDate = (() => {
    try {
      const ymd = getRecifeTodayYmd();
      const d = new Date(`${ymd}T12:00:00`);
      return format(d, "EEEE, dd 'de' MMMM 'de' yyyy", { locale: ptBR });
    } catch {
      return '';
    }
  })();

  const [headerLine, ...bodyParts] = (dailyWord.reflexao || '').split('\n\n');
  const fallbackBody = bodyParts.length > 0 ? bodyParts.join('\n\n') : headerLine;
  const fallbackHeader = bodyParts.length > 0 ? headerLine : '';

  const gospelReading: LiturgyReading | undefined =
    dailyWord.evangelho ||
    (fallbackBody
      ? {
          referencia: dailyWord.referencia,
          titulo: fallbackHeader || undefined,
          texto: fallbackBody,
        }
      : undefined);

  const readingsToRender: { label: string; reading: LiturgyReading }[] = [
    ...(dailyWord.primeiraLeitura
      ? [{ label: '1ª Leitura', reading: dailyWord.primeiraLeitura }]
      : []),
    ...(dailyWord.salmo
      ? [{ label: 'Salmo Responsorial', reading: dailyWord.salmo }]
      : []),
    ...(dailyWord.segundaLeitura
      ? [{ label: '2ª Leitura', reading: dailyWord.segundaLeitura }]
      : []),
    ...(gospelReading
      ? [{ label: 'Evangelho do Dia', reading: gospelReading }]
      : []),
  ];

  const handleShare = async () => {
    const sections = readingsToRender.map(({ label, reading }) => {
      const parts = [`${label} (${reading.referencia})`];
      if (reading.refrao) parts.push(`R/. ${reading.refrao}`);
      parts.push(reading.texto);
      return parts.join('\n');
    });

    const shareText = [
      `Palavra do Dia • ${dailyWord.referencia}`,
      dailyWord.liturgia ? dailyWord.liturgia : '',
      `“${dailyWord.texto}”`,
      ...sections,
      `— ${parishName}`,
    ]
      .filter(Boolean)
      .join('\n\n');

    try {
      await Share.share({
        title: `Liturgia Diária • ${dailyWord.referencia}`,
        text: shareText,
        dialogTitle: 'Compartilhar Liturgia Diária',
      });
    } catch {
      if (navigator.share) {
        navigator
          .share({
            title: `Liturgia Diária • ${dailyWord.referencia}`,
            text: shareText,
          })
          .catch(() => {});
      }
    }
  };

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          initial={{ opacity: 0, y: 24 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: 24 }}
          transition={{ duration: 0.22, ease: 'easeOut' }}
          role="dialog"
          aria-modal="true"
          aria-label="Palavra do Dia"
          className="fixed inset-0 z-50 bg-[#FAF6EE] flex flex-col overflow-hidden"
        >
          {/* Header Sacro */}
          <header
            className="parish-card-crimson text-white shrink-0 shadow-[0_6px_24px_rgba(79,4,5,0.22)]"
            style={{ paddingTop: 'env(safe-area-inset-top, 0px)' }}
          >
            <div className="max-w-3xl mx-auto px-4 py-3.5 flex items-center justify-between gap-3">
              <button
                type="button"
                onClick={onClose}
                aria-label="Voltar"
                className="w-10 h-10 rounded-full bg-white/12 hover:bg-white/20 flex items-center justify-center transition-colors shrink-0"
              >
                <ArrowLeft size={20} />
              </button>

              <div className="min-w-0 flex-1 text-center">
                <p className="text-[10px] font-extrabold uppercase tracking-[0.18em] text-gold-bright truncate">
                  {dailyWord.liturgia || 'Liturgia Diária'}
                </p>
                <h1 className="font-editorial text-lg sm:text-xl font-bold truncate">
                  Palavra do Dia
                </h1>
              </div>

              <button
                type="button"
                onClick={handleShare}
                aria-label="Compartilhar Palavra do Dia"
                className="w-10 h-10 rounded-full bg-white/12 hover:bg-white/20 flex items-center justify-center transition-colors shrink-0"
              >
                <Share2 size={18} />
              </button>
            </div>
          </header>

          {/* Conteúdo Editorial */}
          <main
            className="flex-1 overflow-y-auto px-4 sm:px-6 py-6"
            style={{ paddingBottom: 'calc(env(safe-area-inset-bottom, 0px) + 28px)' }}
          >
            <div className="max-w-2xl mx-auto space-y-5">
              {/* Cartão Destaque da Palavra */}
              <div
                className="parish-card-crimson rounded-[26px] p-6 text-white relative overflow-hidden space-y-4"
                style={getLiturgicalCardStyle(dailyWord.cor)}
              >
                <Quote
                  size={84}
                  strokeWidth={1.2}
                  className="absolute -right-2 -bottom-2 text-white/10 pointer-events-none"
                />
                <div className="flex flex-wrap items-center justify-center gap-2">
                  <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/15 text-gold-bright text-xs font-extrabold uppercase tracking-[0.12em]">
                    <BookOpen size={13} />
                    {dailyWord.referencia}
                  </span>
                  {formattedDate && (
                    <span className="text-xs font-medium text-white/75 capitalize">
                      {formattedDate}
                    </span>
                  )}
                </div>
                <p className="font-editorial text-2xl sm:text-[26px] font-semibold leading-snug italic relative z-10 text-justify hyphens-auto">
                  “{dailyWord.texto}”
                </p>
                <div className="relative z-10">
                  <TextAudioPlayer
                    text={`${dailyWord.referencia}. ${dailyWord.texto}`}
                    title="Ouvir Palavra do Dia"
                    variant="crimson"
                  />
                </div>
              </div>

              {/* Leituras do Dia: Categorias horizontais com deslizamento lateral */}
              {readingsToRender.length > 0 && (
                <section className="space-y-3">
                  <div className="flex gap-2 overflow-x-auto hide-scrollbar pb-1 justify-start sm:justify-center">
                    {readingsToRender.map(({ label }, idx) => {
                      const active = activeReadingIdx === idx;
                      return (
                        <button
                          key={label}
                          type="button"
                          onClick={() => {
                            setActiveReadingIdx(idx);
                            const el = carouselRef.current?.children[idx] as HTMLElement | undefined;
                            el?.scrollIntoView({ behavior: 'smooth', inline: 'center', block: 'nearest' });
                          }}
                          className={
                            active
                              ? 'parish-btn-primary px-4 py-1.5 rounded-full text-xs font-extrabold whitespace-nowrap shadow-sm'
                              : 'bg-white/90 text-stone-700 hover:bg-primary-soft hover:text-primary border border-gold/30 px-4 py-1.5 rounded-full text-xs font-bold whitespace-nowrap transition-colors'
                          }
                        >
                          {label}
                        </button>
                      );
                    })}
                  </div>

                  <div
                    ref={carouselRef}
                    onScroll={() => {
                      const container = carouselRef.current;
                      if (!container || container.clientWidth === 0) return;
                      const idx = Math.round(container.scrollLeft / container.clientWidth);
                      if (idx !== activeReadingIdx && idx >= 0 && idx < readingsToRender.length) {
                        setActiveReadingIdx(idx);
                      }
                    }}
                    className="flex overflow-x-auto snap-x snap-mandatory gap-4 hide-scrollbar items-start"
                  >
                    {readingsToRender.map(({ label, reading }) => (
                      <ReadingCard key={label} label={label} reading={reading} />
                    ))}
                  </div>
                </section>
              )}

              <button
                type="button"
                onClick={onClose}
                className="w-full py-3.5 rounded-[18px] bg-primary text-white font-bold text-sm hover:bg-primary/90 transition-colors shadow-sm"
              >
                Voltar ao Início
              </button>
            </div>
          </main>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
