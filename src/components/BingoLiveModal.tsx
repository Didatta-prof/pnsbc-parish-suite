import React, { useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Radio, Trophy } from 'lucide-react';
import { Haptics, ImpactStyle } from '@capacitor/haptics';
import { Capacitor } from '@capacitor/core';
import type { BingoState } from '@shared/types';
import { ParishEmblem } from './ParishEmblem';

interface BingoLiveModalProps {
  bingo: BingoState;
}

function getBingoLetter(n: number): string {
  if (n >= 1 && n <= 15) return 'B';
  if (n >= 16 && n <= 30) return 'I';
  if (n >= 31 && n <= 45) return 'N';
  if (n >= 46 && n <= 60) return 'G';
  if (n >= 61 && n <= 75) return 'O';
  return '';
}

export function BingoLiveModal({ bingo }: BingoLiveModalProps) {
  const prevLastRef = useRef<number | null>(bingo.lastNumber);

  useEffect(() => {
    if (
      bingo.active &&
      bingo.lastNumber !== null &&
      bingo.lastNumber !== prevLastRef.current
    ) {
      prevLastRef.current = bingo.lastNumber;
      if (Capacitor.isNativePlatform()) {
        Haptics.impact({ style: ImpactStyle.Medium }).catch(() => {});
      }
    } else if (!bingo.active) {
      prevLastRef.current = null;
    }
  }, [bingo.active, bingo.lastNumber]);

  if (!bingo.active) return null;

  const reversedBalls = [...bingo.calledNumbers].reverse();
  const hasMaxAbove75 = bingo.calledNumbers.some((n) => n > 75);

  return (
    <AnimatePresence>
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        className="fixed inset-0 z-[999] bg-black/80 backdrop-blur-md flex items-center justify-center p-3 sm:p-5"
        role="dialog"
        aria-modal="true"
        aria-label="Bingo Paroquial ao Vivo"
      >
        <motion.div
          initial={{ scale: 0.94, y: 16 }}
          animate={{ scale: 1, y: 0 }}
          className="w-full max-w-md max-h-[90vh] flex flex-col rounded-3xl overflow-hidden shadow-2xl border-2 border-[#F4CC6A]/70 bg-[#FFFDF7]"
        >
          {/* Top Crimson Header */}
          <div className="bg-gradient-to-br from-[#4F0405] via-[#7A081A] to-[#9E0B22] text-white px-5 py-4 shrink-0">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2.5 min-w-0">
                <ParishEmblem className="w-9 h-9 shrink-0" />
                <div className="min-w-0">
                  <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-emerald-500 text-white text-[10px] font-black uppercase tracking-wider shadow">
                    <Radio size={11} className="animate-pulse" />
                    Bingo ao Vivo
                  </div>
                  <h2 className="text-base font-black leading-tight truncate mt-1">
                    {bingo.title || 'Bingo Paroquial'}
                  </h2>
                </div>
              </div>
              <div className="text-right shrink-0">
                <span className="block text-[10px] uppercase tracking-widest text-[#F4CC6A] font-black">
                  Bolas
                </span>
                <span className="text-lg font-black leading-none">
                  {bingo.calledNumbers.length}
                </span>
              </div>
            </div>

            {bingo.prize && (
              <div className="mt-2.5 px-3 py-1.5 rounded-xl bg-black/25 border border-[#F4CC6A]/30 flex items-center gap-2 text-xs font-bold text-[#FBE9BC]">
                <Trophy size={14} className="text-[#F4CC6A] shrink-0" />
                <span className="truncate">{bingo.prize}</span>
              </div>
            )}
          </div>

          {/* Latest Ball Showcase */}
          <div className="bg-gradient-to-b from-[#7A081A]/10 to-transparent px-5 py-5 flex flex-col items-center justify-center shrink-0 border-b border-[#C8102E]/10">
            <span className="text-[11px] font-black uppercase tracking-widest text-[#7A081A] mb-2">
              {bingo.lastNumber !== null ? 'Última Bola Chamada' : 'Aguardando Primeira Bola'}
            </span>
            {bingo.lastNumber !== null ? (
              <motion.div
                key={bingo.lastNumber}
                initial={{ scale: 0.65, rotate: -12 }}
                animate={{ scale: 1, rotate: 0 }}
                transition={{ type: 'spring', stiffness: 320, damping: 18 }}
                className="w-28 h-28 rounded-full bg-gradient-to-br from-[#FFFDF7] via-[#F9E7B2] to-[#D4A017] text-[#4F0405] shadow-xl border-4 border-[#7A081A] flex flex-col items-center justify-center"
              >
                {!hasMaxAbove75 && (
                  <span className="text-xs font-black tracking-widest text-[#9E0B22] -mb-1">
                    {getBingoLetter(bingo.lastNumber)}
                  </span>
                )}
                <span className="text-4xl font-black leading-none">{bingo.lastNumber}</span>
              </motion.div>
            ) : (
              <div className="w-24 h-24 rounded-full border-2 border-dashed border-[#7A081A]/30 flex items-center justify-center text-xs font-bold text-[#7A081A]/60 text-center px-3">
                Em breve...
              </div>
            )}
          </div>

          {/* Called Balls Grid */}
          <div className="p-4 sm:p-5 overflow-y-auto flex-1">
            <div className="flex items-center justify-between mb-3">
              <h3 className="text-xs font-black uppercase tracking-wider text-[#4F0405]">
                Bolas já chamadas
              </h3>
              <span className="text-[11px] font-bold text-[#7A081A]/75">
                Mais recente primeiro
              </span>
            </div>

            {reversedBalls.length === 0 ? (
              <p className="text-xs font-semibold text-center text-[#7A081A]/65 py-6">
                Nenhuma bola foi sorteada ainda. Fique atento, as bolas aparecerão aqui automaticamente!
              </p>
            ) : (
              <div className="flex flex-wrap gap-2 justify-center">
                {reversedBalls.map((num, idx) => {
                  const isLatest = idx === 0;
                  return (
                    <motion.div
                      key={num}
                      initial={isLatest ? { scale: 0.7, opacity: 0 } : false}
                      animate={{ scale: 1, opacity: 1 }}
                      className={`w-11 h-11 rounded-full flex flex-col items-center justify-center font-black shadow-sm border-2 ${
                        isLatest
                          ? 'bg-gradient-to-br from-[#F4CC6A] to-[#D4A017] text-[#4F0405] border-[#7A081A] ring-2 ring-[#C8102E]/25'
                          : 'bg-white text-[#4F0405] border-[#C8102E]/25'
                      }`}
                    >
                      {!hasMaxAbove75 && (
                        <span className="text-[8px] leading-none text-[#9E0B22] font-black">
                          {getBingoLetter(num)}
                        </span>
                      )}
                      <span className="text-sm leading-tight">{num}</span>
                    </motion.div>
                  );
                })}
              </div>
            )}
          </div>

          {/* Footer Note */}
          <div className="px-4 py-2.5 bg-[#FFF8EB] border-t border-[#C8102E]/10 text-center shrink-0">
            <p className="text-[11px] font-bold text-[#7A081A]">
              Esta tela acompanha o sorteio ao vivo e fecha automaticamente ao fim do bingo.
            </p>
          </div>
        </motion.div>
      </motion.div>
    </AnimatePresence>
  );
}
