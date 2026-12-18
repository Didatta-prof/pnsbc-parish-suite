import React, { useEffect, useRef, useState } from 'react';
import { X, RotateCw, ExternalLink, Minimize2 } from 'lucide-react';
import { Capacitor } from '@capacitor/core';
import { StatusBar, Style } from '@capacitor/status-bar';
import { StreamItem } from '@shared/types';

declare global {
  interface Window {
    PNSBCNative?: {
      enterLandscapeFullscreen?: () => void;
      exitFullscreen?: () => void;
      isTtsAvailable?: () => boolean;
      speakTts?: (text: string, rate: number, utteranceId: string) => void;
      stopTts?: () => void;
    };
  }
}

interface FullscreenVideoModalProps {
  stream: StreamItem | null;
  onClose: () => void;
}

export function FullscreenVideoModal({ stream, onClose }: FullscreenVideoModalProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [reloadKey, setReloadKey] = useState(0);
  const [hudVisible, setHudVisible] = useState(true);

  useEffect(() => {
    if (!stream) return;

    setHudVisible(true);

    // 1. Native Android orientation + immersive fullscreen
    try {
      window.PNSBCNative?.enterLandscapeFullscreen?.();
    } catch {
      // ignore
    }

    // 2. Capacitor StatusBar hide
    if (Capacitor.isNativePlatform()) {
      StatusBar.hide().catch(() => {});
    }

    // 3. Browser fullscreen + orientation lock fallback
    const el = containerRef.current;
    if (el && typeof el.requestFullscreen === 'function' && !document.fullscreenElement) {
      el.requestFullscreen().catch(() => {});
    }
    try {
      const orientation = screen.orientation as ScreenOrientation & {
        lock?: (orientation: string) => Promise<void>;
      };
      orientation?.lock?.('landscape').catch(() => {});
    } catch {
      // ignore
    }

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);

    return () => {
      window.removeEventListener('keydown', handleKeyDown);

      try {
        window.PNSBCNative?.exitFullscreen?.();
      } catch {
        // ignore
      }

      if (Capacitor.isNativePlatform()) {
        StatusBar.show().catch(() => {});
        StatusBar.setBackgroundColor({ color: '#7D0B0E' }).catch(() => {});
        StatusBar.setStyle({ style: Style.Dark }).catch(() => {});
      }

      if (document.fullscreenElement && typeof document.exitFullscreen === 'function') {
        document.exitFullscreen().catch(() => {});
      }
      try {
        const orientation = screen.orientation as ScreenOrientation & {
          unlock?: () => void;
        };
        orientation?.unlock?.();
      } catch {
        // ignore
      }
    };
  }, [stream, onClose]);

  if (!stream) return null;

  const videoId = stream.videoId || stream.id;
  const isLive = stream.status === 'live' || Boolean(stream.isLive);

  const origin =
    typeof window !== 'undefined' && window.location?.origin?.startsWith('http')
      ? window.location.origin
      : '';

  const params = new URLSearchParams({
    autoplay: '1',
    fs: '0',
    playsinline: '1',
    rel: '0',
    modestbranding: '1',
    enablejsapi: '1',
  });
  if (origin) {
    params.set('origin', origin);
    params.set('widget_referrer', origin);
  }

  const embedSrc = `https://www.youtube.com/embed/${encodeURIComponent(videoId)}?${params.toString()}`;
  const youtubeWatchUrl = stream.link || `https://www.youtube.com/watch?v=${videoId}`;

  return (
    <div
      ref={containerRef}
      className="fixed inset-0 z-[100] bg-black flex flex-col items-center justify-center select-none"
      role="dialog"
      aria-modal="true"
      aria-label={`Player em tela cheia: ${stream.title}`}
    >
      {/* Floating Top-Right HUD (keeps top-left clear for YouTube's title overlay) */}
      <div
        className={`absolute top-3 right-3 z-20 pointer-events-none flex items-center justify-end transition-opacity duration-200 ${
          hudVisible ? 'opacity-100' : 'opacity-90'
        }`}
      >
        <div className="pointer-events-auto flex items-center gap-2 px-2 py-1.5 rounded-full bg-black/70 backdrop-blur-md border border-white/20 shadow-2xl">
          {isLive && (
            <span className="parish-pill-live inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-white text-[10px] font-bold uppercase tracking-wider flex-shrink-0">
              <span className="w-1.5 h-1.5 rounded-full bg-white animate-ping" />
              Ao Vivo
            </span>
          )}

          <button
            type="button"
            onClick={onClose}
            aria-label="Sair da tela cheia"
            className="px-3 py-1.5 rounded-full bg-white/15 hover:bg-white/25 active:scale-95 text-white text-xs font-bold flex items-center gap-1.5 border border-white/20 transition-all flex-shrink-0"
          >
            <Minimize2 size={13} strokeWidth={2.2} />
            <span>Sair da Tela Cheia</span>
          </button>

          <button
            type="button"
            onClick={() => setReloadKey((k) => k + 1)}
            title="Recarregar transmissão"
            aria-label="Recarregar transmissão"
            className="w-8 h-8 rounded-full bg-white/15 hover:bg-white/25 text-white flex items-center justify-center border border-white/20 transition-all"
          >
            <RotateCw size={14} strokeWidth={2} />
          </button>

          <a
            href={youtubeWatchUrl}
            target="_blank"
            rel="noreferrer"
            className="px-3 py-1.5 rounded-full bg-white/15 hover:bg-white/25 text-white text-xs font-semibold flex items-center gap-1.5 border border-white/20 transition-all"
          >
            <ExternalLink size={13} strokeWidth={2} />
            <span className="hidden sm:inline">Abrir no YouTube</span>
          </a>

          <button
            type="button"
            onClick={onClose}
            aria-label="Fechar player"
            className="w-8 h-8 rounded-full bg-primary hover:bg-primary-light text-white flex items-center justify-center border border-white/25 shadow-lg transition-all"
          >
            <X size={16} strokeWidth={2.2} />
          </button>
        </div>
      </div>

      {/* Fullscreen Horizontal 16:9 Stage */}
      <div className="w-full h-full flex items-center justify-center bg-black">
        <div className="w-full h-full max-h-screen aspect-video sm:aspect-auto sm:h-full">
          <iframe
            key={`${videoId}-${reloadKey}`}
            src={embedSrc}
            title={stream.title}
            className="w-full h-full border-0"
            referrerPolicy="strict-origin-when-cross-origin"
            allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
            allowFullScreen
          />
        </div>
      </div>
    </div>
  );
}
