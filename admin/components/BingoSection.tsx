import React, { useState, useEffect } from 'react';
import {
  Play,
  Square,
  Undo2,
  Trash2,
  Shuffle,
  Send,
  Radio,
  Trophy,
  Loader2,
} from 'lucide-react';
import type { BingoState } from '@shared/types';
import {
  adminBingoStart,
  adminBingoUpdate,
  adminBingoCall,
  adminBingoUndo,
  adminBingoReset,
  adminBingoStop,
} from './api';

interface BingoSectionProps {
  pin: string;
  bingo?: BingoState;
  onChange: (next: BingoState) => void;
  onToast: (msg: string, isError?: boolean) => void;
}

export function getBingoLetter(n: number): string {
  if (n >= 1 && n <= 15) return 'B';
  if (n >= 16 && n <= 30) return 'I';
  if (n >= 31 && n <= 45) return 'N';
  if (n >= 46 && n <= 60) return 'G';
  if (n >= 61 && n <= 75) return 'O';
  return '';
}

export function BingoSection({ pin, bingo, onChange, onToast }: BingoSectionProps) {
  const current: BingoState = bingo || {
    active: false,
    title: 'Bingo Paroquial',
    prize: '',
    calledNumbers: [],
    lastNumber: null,
    updatedAt: '',
  };

  const [title, setTitle] = useState(current.title);
  const [prize, setPrize] = useState(current.prize || '');
  const [manualNumber, setManualNumber] = useState('');
  const [maxBall, setMaxBall] = useState<75 | 90>(75);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    setTitle(current.title);
    setPrize(current.prize || '');
  }, [current.title, current.prize]);

  const runAction = async (fn: () => Promise<BingoState>, successMsg?: string) => {
    setBusy(true);
    try {
      const updated = await fn();
      onChange(updated);
      if (successMsg) onToast(successMsg);
    } catch (err: any) {
      onToast(err?.message || 'Erro ao atualizar bingo.', true);
    } finally {
      setBusy(false);
    }
  };

  const handleCallNumber = (num: number) => {
    if (!Number.isInteger(num) || num < 1 || num > maxBall) {
      onToast(`Informe um número entre 1 e ${maxBall}.`, true);
      return;
    }
    if (current.calledNumbers.includes(num)) {
      onToast(`A bola ${num} já foi chamada.`, true);
      return;
    }
    setManualNumber('');
    runAction(() => adminBingoCall(pin, num));
  };

  const handleDrawRandom = () => {
    const remaining: number[] = [];
    for (let i = 1; i <= maxBall; i++) {
      if (!current.calledNumbers.includes(i)) remaining.push(i);
    }
    if (remaining.length === 0) {
      onToast('Todas as bolas já foram sorteadas!', true);
      return;
    }
    const picked = remaining[Math.floor(Math.random() * remaining.length)];
    runAction(() => adminBingoCall(pin, picked), `Bola ${picked} sorteada!`);
  };

  const handleManualSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const num = Number(manualNumber.trim());
    handleCallNumber(num);
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <div className="flex items-center gap-2.5">
            <h2 className="text-xl font-black text-[#4F0405]">Bingo Paroquial ao Vivo</h2>
            {current.active ? (
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[11px] font-black bg-emerald-600 text-white shadow-sm">
                <span className="w-2 h-2 rounded-full bg-white animate-pulse" />
                AO VIVO NO APP
              </span>
            ) : (
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[11px] font-black bg-stone-200 text-stone-700">
                Encerrado
              </span>
            )}
          </div>
          <p className="text-xs text-[#7A081A]/80 font-medium mt-1">
            Ao iniciar ou chamar uma bola, todos os celulares com o app aberto veem o pop-up obrigatório, e quem está com o app fechado recebe a notificação ao vivo com as bolinhas.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {!current.active ? (
            <button
              type="button"
              disabled={busy}
              onClick={() =>
                runAction(
                  () => adminBingoStart(pin, { title, prize, reset: false }),
                  'Bingo iniciado ao vivo!'
                )
              }
              className="px-4 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-black flex items-center gap-1.5 shadow-md transition-colors disabled:opacity-50"
            >
              {busy ? <Loader2 size={14} className="animate-spin" /> : <Play size={14} />}
              Iniciar Bingo ao Vivo
            </button>
          ) : (
            <button
              type="button"
              disabled={busy}
              onClick={() =>
                runAction(() => adminBingoStop(pin), 'Bingo encerrado. Pop-up e notificações removidos.')
              }
              className="px-4 py-2.5 rounded-xl bg-[#9E0B22] hover:bg-[#7A081A] text-white text-xs font-black flex items-center gap-1.5 shadow-md transition-colors disabled:opacity-50"
            >
              {busy ? <Loader2 size={14} className="animate-spin" /> : <Square size={14} />}
              Encerrar Bingo
            </button>
          )}
        </div>
      </div>

      {/* Config Row */}
      <div className="grid grid-cols-1 md:grid-cols-12 gap-3 bg-[#FFF8EB] border border-[#C8102E]/15 rounded-2xl p-4">
        <div className="md:col-span-5">
          <label className="block text-[11px] font-black uppercase tracking-wider text-[#7A081A] mb-1">
            Título da Rodada
          </label>
          <input
            type="text"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Ex: Bingo da Festa da Padroeira"
            className="w-full px-3.5 py-2.5 rounded-xl border border-[#C8102E]/20 bg-white text-sm font-bold text-[#4F0405] focus:outline-none focus:border-[#C8102E]"
          />
        </div>
        <div className="md:col-span-5">
          <label className="block text-[11px] font-black uppercase tracking-wider text-[#7A081A] mb-1">
            Prêmio (opcional)
          </label>
          <div className="relative">
            <Trophy size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-[#B8860B]" />
            <input
              type="text"
              value={prize}
              onChange={(e) => setPrize(e.target.value)}
              placeholder="Ex: 1º Prêmio — R$ 500,00"
              className="w-full pl-9 pr-3.5 py-2.5 rounded-xl border border-[#C8102E]/20 bg-white text-sm font-bold text-[#4F0405] focus:outline-none focus:border-[#C8102E]"
            />
          </div>
        </div>
        <div className="md:col-span-2 flex items-end">
          <button
            type="button"
            disabled={busy}
            onClick={() => runAction(() => adminBingoUpdate(pin, { title, prize }), 'Dados do bingo atualizados!')}
            className="w-full px-3 py-2.5 rounded-xl bg-[#4F0405] hover:bg-[#7A081A] text-white text-xs font-black transition-colors disabled:opacity-50"
          >
            Atualizar Info
          </button>
        </div>
      </div>

      {/* Live Display + Controls */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* Left: Last Ball & Quick Call */}
        <div className="lg:col-span-5 space-y-4 bg-gradient-to-br from-[#4F0405] to-[#7A081A] text-white rounded-3xl p-5 shadow-lg">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-black uppercase tracking-widest text-[#F4CC6A] flex items-center gap-1.5">
              <Radio size={14} /> Última Bola Chamada
            </span>
            <span className="text-xs font-bold text-white/80">
              {current.calledNumbers.length} / {maxBall} bolas
            </span>
          </div>

          <div className="flex items-center justify-center py-3">
            {current.lastNumber !== null ? (
              <div className="w-28 h-28 rounded-full bg-gradient-to-br from-[#FFFDF7] via-[#F9E7B2] to-[#D4A017] text-[#4F0405] shadow-2xl border-4 border-white/80 flex flex-col items-center justify-center">
                {maxBall === 75 && (
                  <span className="text-xs font-black tracking-widest text-[#9E0B22] -mb-1">
                    {getBingoLetter(current.lastNumber)}
                  </span>
                )}
                <span className="text-4xl font-black leading-none">{current.lastNumber}</span>
              </div>
            ) : (
              <div className="w-28 h-28 rounded-full border-2 border-dashed border-white/30 flex items-center justify-center text-xs font-bold text-white/60 text-center px-3">
                Nenhuma bola chamada
              </div>
            )}
          </div>

          <form onSubmit={handleManualSubmit} className="flex gap-2">
            <input
              type="number"
              min={1}
              max={maxBall}
              value={manualNumber}
              onChange={(e) => setManualNumber(e.target.value)}
              placeholder={`Nº (1-${maxBall})`}
              className="flex-1 px-3.5 py-2.5 rounded-xl bg-white text-[#4F0405] font-black text-sm focus:outline-none"
            />
            <button
              type="submit"
              disabled={busy}
              className="px-4 py-2.5 rounded-xl bg-[#F4CC6A] hover:bg-[#eab842] text-[#4F0405] font-black text-xs flex items-center gap-1.5 transition-colors disabled:opacity-50"
            >
              <Send size={14} /> Chamar
            </button>
          </form>

          <div className="grid grid-cols-3 gap-2">
            <button
              type="button"
              disabled={busy}
              onClick={handleDrawRandom}
              className="px-2.5 py-2 rounded-xl bg-white/15 hover:bg-white/25 text-white text-[11px] font-black flex items-center justify-center gap-1 transition-colors disabled:opacity-50"
            >
              <Shuffle size={13} /> Aleatória
            </button>
            <button
              type="button"
              disabled={busy || current.calledNumbers.length === 0}
              onClick={() => runAction(() => adminBingoUndo(pin), 'Última bola removida.')}
              className="px-2.5 py-2 rounded-xl bg-white/15 hover:bg-white/25 text-white text-[11px] font-black flex items-center justify-center gap-1 transition-colors disabled:opacity-40"
            >
              <Undo2 size={13} /> Desfazer
            </button>
            <button
              type="button"
              disabled={busy || current.calledNumbers.length === 0}
              onClick={() =>
                runAction(() => adminBingoReset(pin, current.active), 'Bolas limpas!')
              }
              className="px-2.5 py-2 rounded-xl bg-white/15 hover:bg-red-500/40 text-white text-[11px] font-black flex items-center justify-center gap-1 transition-colors disabled:opacity-40"
            >
              <Trash2 size={13} /> Limpar
            </button>
          </div>
        </div>

        {/* Right: Called History */}
        <div className="lg:col-span-7 bg-[#FFF8EB] border border-[#C8102E]/15 rounded-3xl p-5 flex flex-col">
          <div className="flex items-center justify-between mb-3">
            <h3 className="text-sm font-black text-[#4F0405]">
              Bolas Chamadas em Ordem ({current.calledNumbers.length})
            </h3>
            <div className="flex items-center gap-1 bg-white rounded-xl p-1 border border-[#C8102E]/15">
              <button
                type="button"
                onClick={() => setMaxBall(75)}
                className={`px-2.5 py-1 rounded-lg text-[11px] font-black transition-colors ${
                  maxBall === 75 ? 'bg-[#7A081A] text-white' : 'text-[#7A081A]'
                }`}
              >
                75 bolas
              </button>
              <button
                type="button"
                onClick={() => setMaxBall(90)}
                className={`px-2.5 py-1 rounded-lg text-[11px] font-black transition-colors ${
                  maxBall === 90 ? 'bg-[#7A081A] text-white' : 'text-[#7A081A]'
                }`}
              >
                90 bolas
              </button>
            </div>
          </div>

          {current.calledNumbers.length === 0 ? (
            <div className="flex-1 flex items-center justify-center py-8 text-xs font-bold text-[#7A081A]/60 text-center">
              Nenhuma bola foi chamada ainda. Clique em qualquer número abaixo ou sorteie uma bola.
            </div>
          ) : (
            <div className="flex flex-wrap gap-2 content-start max-h-56 overflow-y-auto pr-1">
              {current.calledNumbers.map((num, idx) => {
                const isLast = idx === current.calledNumbers.length - 1;
                return (
                  <div
                    key={num}
                    className={`w-10 h-10 rounded-full flex items-center justify-center text-xs font-black shadow-sm border transition-transform ${
                      isLast
                        ? 'bg-gradient-to-br from-[#F4CC6A] to-[#D4A017] text-[#4F0405] border-[#4F0405] scale-110 ring-2 ring-[#C8102E]/30'
                        : 'bg-white text-[#4F0405] border-[#C8102E]/25'
                    }`}
                  >
                    {num}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>

      {/* Interactive Number Board */}
      <div className="bg-white border border-[#C8102E]/15 rounded-3xl p-4 sm:p-5">
        <h3 className="text-sm font-black text-[#4F0405] mb-3">
          Painel Rápido — Clique na bola para chamar (1 a {maxBall})
        </h3>
        <div className="grid grid-cols-5 sm:grid-cols-10 lg:grid-cols-15 gap-1.5">
          {Array.from({ length: maxBall }, (_, i) => i + 1).map((num) => {
            const called = current.calledNumbers.includes(num);
            const isLast = current.lastNumber === num;
            return (
              <button
                key={num}
                type="button"
                disabled={busy || called}
                onClick={() => handleCallNumber(num)}
                className={`h-10 rounded-full text-xs font-black transition-all flex items-center justify-center border ${
                  isLast
                    ? 'bg-gradient-to-br from-[#F4CC6A] to-[#D4A017] text-[#4F0405] border-[#4F0405] shadow-md scale-105'
                    : called
                    ? 'bg-[#7A081A] text-white border-[#7A081A] opacity-85 cursor-not-allowed'
                    : 'bg-[#FFF8EB] hover:bg-[#FBE9BC] text-[#4F0405] border-[#C8102E]/20 cursor-pointer'
                }`}
              >
                {num}
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}
