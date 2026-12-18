import React, { useState, useEffect, useRef } from 'react';
import { Play, RotateCw, Radio, Maximize2 } from 'lucide-react';
import { subscribeAppActive } from '../lib/lifecycle';

interface VideoPlayerProps {
  videoId: string;
  title: string;
  thumbnail?: string;
  isLive?: boolean;
  autoPlay?: boolean;
  onRequestFullscreen?: () => void;
}

export function VideoPlayer({
  videoId,
  title,
  thumbnail,
  isLive = false,
  autoPlay = false,
  onRequestFullscreen,
}: VideoPlayerProps) {
  const [playing, setPlaying] = useState(autoPlay && !isLive);
  const [reloadKey, setReloadKey] = useState(0);
  const [thumbFailed, setThumbFailed] = useState(false);
  const iframeRef = useRef<HTMLIFrameElement>(null);

  useEffect(() => {
    // Live streams must NOT auto-play inline when we have a fullscreen launcher; user taps to launch horizontal fullscreen
    setPlaying(autoPlay && !isLive);
    setThumbFailed(false);
  }, [videoId, autoPlay, isLive]);

  useEffect(() => {
    if (!playing) return;
    return subscribeAppActive((active) => {
      if (!active && iframeRef.current?.contentWindow) {
        iframeRef.current.contentWindow.postMessage(
          JSON.stringify({ event: 'command', func: isLive ? 'stopVideo' : 'pauseVideo', args: '' }),
          '*'
        );
      }
    });
  }, [playing, isLive]);

  const isValidId = Boolean(videoId && !videoId.startsWith('live-fallback'));

  if (!isValidId) {
    return (
      <div className="w-full h-full bg-gradient-to-br from-primary-dark via-primary to-primary-light flex flex-col items-center justify-center text-white p-6 text-center">
        <Radio size={28} strokeWidth={1.6} className="text-gold-light mb-2.5 opacity-90" />
        <p className="font-semibold text-sm leading-snug max-w-xs">{title}</p>
        <p className="text-[11px] text-white/80 mt-1">
          Aguardando sinal da transmissão paroquial.
        </p>
      </div>
    );
  }

  const handlePlayClick = () => {
    if ((isLive || autoPlay) && onRequestFullscreen) {
      onRequestFullscreen();
      return;
    }
    if (isLive && onRequestFullscreen) {
      onRequestFullscreen();
      return;
    }
    setPlaying(true);
  };

  if (!playing) {
    const thumbSrc = thumbnail || `https://i.ytimg.com/vi/${videoId}/hqdefault.jpg`;
    return (
      <button
        type="button"
        onClick={handlePlayClick}
        aria-label={isLive ? `Assistir ao vivo em tela cheia: ${title}` : `Reproduzir ${title}`}
        className="group relative w-full h-full bg-gradient-to-br from-primary-dark via-stone-950 to-primary/80 overflow-hidden flex items-center justify-center focus:outline-none"
      >
        {!thumbFailed && (
          <img
            src={thumbSrc}
            alt={title}
            onError={() => setThumbFailed(true)}
            className="absolute inset-0 w-full h-full object-cover opacity-88 group-hover:scale-[1.03] transition-transform duration-300"
          />
        )}
        <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/25 to-black/35" />

        {isLive && (
          <span className="parish-pill-live absolute top-3 left-3 inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-white text-[10px] font-bold uppercase tracking-wider">
            <span className="w-1.5 h-1.5 rounded-full bg-white animate-ping" />
            Ao Vivo Agora
          </span>
        )}

        {onRequestFullscreen && (
          <span className="absolute top-3 right-3 px-2.5 py-1 rounded-full bg-black/60 backdrop-blur-md border border-white/25 text-white text-[10px] font-semibold flex items-center gap-1">
            <Maximize2 size={11} /> Tela Cheia
          </span>
        )}

        <div className="relative z-10 w-16 h-16 rounded-full parish-btn-primary flex items-center justify-center text-white shadow-2xl group-hover:scale-105 group-active:scale-95 transition-transform">
          <Play size={26} fill="currentColor" className="ml-0.5" />
        </div>

        <div className="absolute bottom-3 left-3.5 right-3.5 text-left flex items-center justify-between gap-2">
          <p className="text-white text-xs font-semibold line-clamp-1 drop-shadow">
            {isLive
              ? 'Toque para abrir Ao Vivo em tela cheia horizontal'
              : 'Toque para assistir aqui no app'}
          </p>
        </div>
      </button>
    );
  }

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

  return (
    <div className="relative w-full h-full bg-black">
      <iframe
        ref={iframeRef}
        key={`${videoId}-${reloadKey}`}
        src={embedSrc}
        title={title}
        className="w-full h-full border-0"
        referrerPolicy="strict-origin-when-cross-origin"
        allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
        allowFullScreen
      />
      <div className="absolute top-2.5 right-2.5 flex items-center gap-1.5">
        {onRequestFullscreen && (
          <button
            type="button"
            onClick={onRequestFullscreen}
            title="Abrir em tela cheia horizontal"
            aria-label="Abrir em tela cheia horizontal"
            className="px-2.5 h-8 rounded-full bg-primary/90 hover:bg-primary text-white text-[11px] font-bold flex items-center gap-1 backdrop-blur-sm border border-white/25 shadow-md transition-colors"
          >
            <Maximize2 size={13} strokeWidth={2.2} />
            <span>Tela Cheia</span>
          </button>
        )}
        <button
          type="button"
          onClick={() => setReloadKey((k) => k + 1)}
          title="Recarregar transmissão"
          aria-label="Recarregar transmissão"
          className="w-8 h-8 rounded-full bg-black/60 hover:bg-black/80 text-white/90 flex items-center justify-center backdrop-blur-sm border border-white/20 transition-colors"
        >
          <RotateCw size={14} strokeWidth={2} />
        </button>
      </div>
    </div>
  );
}
