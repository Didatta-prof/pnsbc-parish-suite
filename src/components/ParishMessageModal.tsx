import React from 'react';
import { X } from 'lucide-react';
import nossaSenhoraAltar from '../assets/nossa-senhora-altar.jpg';

interface ParishMessageModalProps {
  open: boolean;
  onClose: () => void;
  eyebrow?: string;
  title: string;
  message: string;
  actionLabel?: string;
}

export function ParishMessageModal({
  open,
  onClose,
  eyebrow = 'Paróquia N. Sra. do Bom Conselho',
  title,
  message,
  actionLabel = 'Amém',
}: ParishMessageModalProps) {
  if (!open) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={title}
      onClick={onClose}
      className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-sm rounded-[28px] overflow-hidden parish-frame-gold bg-gradient-to-b from-[#FFFBF2] to-[#FBF2E1] shadow-[0_24px_60px_rgba(99,5,6,0.45)] animate-in fade-in zoom-in-95 duration-200"
      >
        {/* Banner compacto com foto de Nossa Senhora */}
        <div className="relative h-36 w-full overflow-hidden bg-primary-dark">
          <img
            src={nossaSenhoraAltar}
            alt="Nossa Senhora do Bom Conselho"
            className="w-full h-full object-cover object-[50%_22%]"
          />
          <div
            className="absolute inset-0 pointer-events-none"
            style={{
              background:
                'linear-gradient(180deg, rgba(79,4,5,0.22) 0%, rgba(99,5,6,0.12) 45%, rgba(99,5,6,0.88) 100%)',
            }}
          />
          <button
            type="button"
            onClick={onClose}
            aria-label="Fechar mensagem"
            className="absolute top-3 right-3 w-8 h-8 rounded-full bg-black/35 hover:bg-black/55 text-white flex items-center justify-center backdrop-blur-md border border-white/25 transition-colors"
          >
            <X size={16} />
          </button>
          <div className="absolute bottom-2.5 left-4 right-4">
            <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-gold-bright drop-shadow-sm">
              {eyebrow}
            </p>
          </div>
        </div>

        {/* Conteúdo em Pergaminho Creme e Detalhes Dourados */}
        <div className="px-6 pt-5 pb-6 text-center space-y-3">
          <h3 className="font-editorial text-2xl font-bold text-primary-dark leading-tight">
            {title}
          </h3>
          <div className="w-14 h-px mx-auto bg-gradient-to-r from-transparent via-gold to-transparent" />
          <p className="text-sm text-text-main leading-relaxed font-medium">
            {message}
          </p>
          <div className="pt-2">
            <button
              type="button"
              onClick={onClose}
              className="parish-btn-primary w-full py-3 rounded-2xl text-sm font-bold tracking-wide"
            >
              {actionLabel}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
