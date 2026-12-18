import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Play, Pause, SkipBack, SkipForward } from 'lucide-react';
import { cn } from '../lib/utils';
import { formatTextForSpeech } from '../lib/ttsFormatter';

interface TextAudioPlayerProps {
  text: string;
  title?: string;
  variant?: 'light' | 'crimson';
  className?: string;
}

function splitIntoChunks(raw: string): string[] {
  const cleaned = formatTextForSpeech(raw).replace(/\s+/g, ' ').trim();
  if (!cleaned) return [];
  const parts = cleaned
    .split(/(?<=[.!?…;:])\s+/)
    .map((p) => p.trim())
    .filter(Boolean);
  return parts.length > 0 ? parts : [cleaned];
}

export function TextAudioPlayer({
  text,
  variant = 'light',
  className,
}: TextAudioPlayerProps) {
  const chunks = useMemo(() => splitIntoChunks(text), [text]);
  const [isPlaying, setIsPlaying] = useState(false);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [unsupported, setUnsupported] = useState(false);

  const isPlayingRef = useRef(false);
  const currentIndexRef = useRef(0);
  const rateRef = useRef(1);
  const activeUtteranceIdRef = useRef<string>('');
  const instancePrefix = useMemo(() => `tts-${Math.random().toString(36).slice(2, 8)}`, []);
  const isCrimson = variant === 'crimson';

  const hasNativeTts = () =>
    typeof window !== 'undefined' && typeof window.PNSBCNative?.speakTts === 'function';

  const hasWebSpeech = () =>
    typeof window !== 'undefined' && 'speechSynthesis' in window;

  const stopSpeech = () => {
    activeUtteranceIdRef.current = '';
    if (typeof window !== 'undefined' && typeof window.PNSBCNative?.stopTts === 'function') {
      window.PNSBCNative.stopTts();
    }
    if (hasWebSpeech()) {
      window.speechSynthesis.cancel();
    }
  };

  useEffect(() => {
    setIsPlaying(false);
    isPlayingRef.current = false;
    setCurrentIndex(0);
    currentIndexRef.current = 0;
    stopSpeech();
  }, [text]);

  useEffect(() => {
    const onNativeDone = (e: Event) => {
      const detail = (e as CustomEvent<{ id?: string }>).detail;
      if (!detail?.id || detail.id !== activeUtteranceIdRef.current) return;
      if (!isPlayingRef.current) return;

      const next = currentIndexRef.current + 1;
      if (next < chunks.length) {
        currentIndexRef.current = next;
        setCurrentIndex(next);
        speakChunk(next);
      } else {
        isPlayingRef.current = false;
        setIsPlaying(false);
        currentIndexRef.current = 0;
        setCurrentIndex(0);
        activeUtteranceIdRef.current = '';
      }
    };

    const onNativeError = (e: Event) => {
      const detail = (e as CustomEvent<{ id?: string }>).detail;
      if (!detail?.id || detail.id !== activeUtteranceIdRef.current) return;
      isPlayingRef.current = false;
      setIsPlaying(false);
      activeUtteranceIdRef.current = '';
    };

    window.addEventListener('pnsbc-tts-done', onNativeDone);
    window.addEventListener('pnsbc-tts-error', onNativeError);
    return () => {
      window.removeEventListener('pnsbc-tts-done', onNativeDone);
      window.removeEventListener('pnsbc-tts-error', onNativeError);
    };
  }, [chunks]);

  useEffect(() => {
    return () => {
      isPlayingRef.current = false;
      stopSpeech();
    };
  }, []);

  const speakChunk = (index: number) => {
    if (index < 0 || index >= chunks.length) {
      setIsPlaying(false);
      isPlayingRef.current = false;
      setCurrentIndex(0);
      currentIndexRef.current = 0;
      return;
    }

    if (hasNativeTts()) {
      const uttId = `${instancePrefix}-${index}-${Date.now()}`;
      activeUtteranceIdRef.current = uttId;
      window.PNSBCNative!.speakTts!(chunks[index], rateRef.current, uttId);
      return;
    }

    if (!hasWebSpeech()) {
      setUnsupported(true);
      setIsPlaying(false);
      isPlayingRef.current = false;
      return;
    }

    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(chunks[index]);
    utterance.lang = 'pt-BR';
    utterance.rate = rateRef.current;

    const voices = window.speechSynthesis.getVoices();
    const ptVoice =
      voices.find((v) => v.lang.toLowerCase() === 'pt-br') ||
      voices.find((v) => v.lang.toLowerCase().startsWith('pt'));
    if (ptVoice) utterance.voice = ptVoice;

    utterance.onend = () => {
      if (!isPlayingRef.current) return;
      const next = index + 1;
      if (next < chunks.length) {
        currentIndexRef.current = next;
        setCurrentIndex(next);
        speakChunk(next);
      } else {
        isPlayingRef.current = false;
        setIsPlaying(false);
        currentIndexRef.current = 0;
        setCurrentIndex(0);
      }
    };

    utterance.onerror = () => {
      isPlayingRef.current = false;
      setIsPlaying(false);
    };

    window.speechSynthesis.speak(utterance);
  };

  const handleTogglePlay = () => {
    if (chunks.length === 0) return;
    if (!hasNativeTts() && !hasWebSpeech()) {
      setUnsupported(true);
      return;
    }

    setUnsupported(false);
    if (isPlaying) {
      isPlayingRef.current = false;
      setIsPlaying(false);
      stopSpeech();
    } else {
      isPlayingRef.current = true;
      setIsPlaying(true);
      speakChunk(currentIndexRef.current);
    }
  };

  const handlePrev = () => {
    if (chunks.length === 0) return;
    const prev = Math.max(0, currentIndexRef.current - 1);
    currentIndexRef.current = prev;
    setCurrentIndex(prev);
    if (isPlayingRef.current) {
      speakChunk(prev);
    }
  };

  const handleNext = () => {
    if (chunks.length === 0) return;
    const next = Math.min(chunks.length - 1, currentIndexRef.current + 1);
    currentIndexRef.current = next;
    setCurrentIndex(next);
    if (isPlayingRef.current) {
      speakChunk(next);
    }
  };

  return (
    <div
      className={cn(
        'rounded-2xl px-3.5 py-2 border flex items-center justify-center gap-3 transition-all',
        isCrimson
          ? 'bg-black/20 border-white/20 text-white'
          : 'bg-primary/5 border-gold/30 text-stone-800',
        className
      )}
    >
      <button
        type="button"
        onClick={handlePrev}
        disabled={currentIndex === 0}
        aria-label="Voltar trecho"
        className={cn(
          'w-9 h-9 rounded-full flex items-center justify-center transition-all active:scale-92 disabled:opacity-35',
          isCrimson
            ? 'bg-white/12 hover:bg-white/22 text-white'
            : 'bg-white hover:bg-primary-soft text-primary border border-primary/15'
        )}
      >
        <SkipBack size={16} />
      </button>

      <button
        type="button"
        onClick={handleTogglePlay}
        aria-label={isPlaying ? 'Pausar áudio' : 'Reproduzir áudio'}
        className={cn(
          'w-10 h-10 rounded-full flex items-center justify-center transition-all active:scale-92 shadow-sm',
          isCrimson
            ? 'bg-gold-bright text-primary-dark hover:bg-white'
            : 'parish-btn-primary'
        )}
      >
        {isPlaying ? <Pause size={18} /> : <Play size={18} className="ml-0.5" />}
      </button>

      <button
        type="button"
        onClick={handleNext}
        disabled={currentIndex >= chunks.length - 1}
        aria-label="Adiantar trecho"
        className={cn(
          'w-9 h-9 rounded-full flex items-center justify-center transition-all active:scale-92 disabled:opacity-35',
          isCrimson
            ? 'bg-white/12 hover:bg-white/22 text-white'
            : 'bg-white hover:bg-primary-soft text-primary border border-primary/15'
        )}
      >
        <SkipForward size={16} />
      </button>

      {unsupported && (
        <p className="text-[11px] font-medium text-amber-600">
          Voz indisponível.
        </p>
      )}
    </div>
  );
}
