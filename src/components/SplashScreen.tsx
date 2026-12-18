import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Capacitor } from '@capacitor/core';
import { SplashScreen as CapacitorSplashScreen } from '@capacitor/splash-screen';
import { ParishEmblem } from './ParishEmblem';

interface SplashScreenProps {
  visible: boolean;
  onFinish: () => void;
}

const SPLASH_VISIBLE_MS = 3500;
const SPLASH_FADE_MS = 500;

export function SplashScreen({ visible, onFinish }: SplashScreenProps) {
  const [rendered, setRendered] = useState(visible);
  const [exiting, setExiting] = useState(false);
  const [imageReady, setImageReady] = useState(false);
  const imgRef = useRef<HTMLImageElement | null>(null);
  const readyMarkedRef = useRef(false);
  const onFinishRef = useRef(onFinish);
  onFinishRef.current = onFinish;

  const markImageReady = useCallback(() => {
    if (readyMarkedRef.current) return;
    readyMarkedRef.current = true;
    setImageReady(true);
    if (Capacitor.isNativePlatform()) {
      requestAnimationFrame(() => {
        CapacitorSplashScreen.hide({ fadeOutDuration: 180 }).catch(() => {});
      });
    }
  }, []);

  const handleImageLoaded = useCallback(() => {
    const img = imgRef.current;
    if (img && typeof img.decode === 'function') {
      img
        .decode()
        .catch(() => {})
        .finally(() => {
          requestAnimationFrame(markImageReady);
        });
    } else {
      requestAnimationFrame(markImageReady);
    }
  }, [markImageReady]);

  useEffect(() => {
    const img = imgRef.current;
    if (img && img.complete && img.naturalWidth > 0) {
      handleImageLoaded();
    }
    const safetyFallback = setTimeout(markImageReady, 2500);
    return () => clearTimeout(safetyFallback);
  }, [handleImageLoaded, markImageReady]);

  useEffect(() => {
    if (!visible) {
      setExiting(true);
      const unmountTimer = setTimeout(() => setRendered(false), SPLASH_FADE_MS);
      return () => clearTimeout(unmountTimer);
    }

    setRendered(true);
    setExiting(false);
  }, [visible]);

  // Inicia os 3,5s apenas após a foto estar decodificada e visível na tela
  useEffect(() => {
    if (!visible || !imageReady) return;

    let finishTimer: ReturnType<typeof setTimeout> | undefined;
    const timer = setTimeout(() => {
      setExiting(true);
      finishTimer = setTimeout(() => onFinishRef.current(), SPLASH_FADE_MS);
    }, SPLASH_VISIBLE_MS);

    return () => {
      clearTimeout(timer);
      if (finishTimer) clearTimeout(finishTimer);
    };
  }, [visible, imageReady]);

  if (!rendered) return null;

  const handleDismiss = () => {
    if (exiting) return;
    setExiting(true);
    setTimeout(() => onFinishRef.current(), 320);
  };

  return (
    <div
      role="dialog"
      aria-label="Tela de abertura da Paróquia Nossa Senhora do Bom Conselho"
      onClick={handleDismiss}
      className={`fixed inset-0 z-[100] flex flex-col justify-between overflow-hidden select-none cursor-pointer bg-[#4F0405] text-white transition-opacity duration-500 ease-out ${
        exiting ? 'opacity-0 pointer-events-none' : 'opacity-100'
      }`}
      style={{
        paddingTop: 'max(env(safe-area-inset-top, 0px), 24px)',
        paddingBottom: 'max(env(safe-area-inset-bottom, 0px), 32px)',
      }}
    >
      {/* Arte 4 da seção Altar & Celebrações em destaque editorial */}
      <img
        ref={imgRef}
        src="/parish-photos/celebracao-missa-3.jpg"
        alt="Nossa Senhora do Bom Conselho — Arte da Galeria"
        loading="eager"
        decoding="sync"
        fetchPriority="high"
        onLoad={handleImageLoaded}
        onError={markImageReady}
        className="absolute inset-0 w-full h-full object-cover object-[22%_42%] sm:object-center"
      />

      {/* Camadas de Seda Carmesim e Vinheta Dourada (identidade do app) */}
      <div
        className="absolute inset-0 pointer-events-none"
        style={{
          background:
            'radial-gradient(circle at 50% 34%, rgba(242, 226, 148, 0.08) 0%, rgba(99, 5, 6, 0.42) 55%, rgba(79, 4, 5, 0.92) 100%), linear-gradient(180deg, rgba(79, 4, 5, 0.86) 0%, rgba(99, 5, 6, 0.18) 28%, rgba(99, 5, 6, 0.22) 56%, rgba(79, 4, 5, 0.96) 86%, #4F0405 100%)',
        }}
      />

      {/* Filete Dourado Superior */}
      <header className="relative z-10 w-full flex flex-col items-center px-6 pt-2 text-center">
        <p className="text-[10px] sm:text-[11px] font-bold uppercase tracking-[0.22em] text-gold-bright/95 drop-shadow-sm">
          Diocese de Patos • Princesa Isabel - PB
        </p>
      </header>

      {/* Assinatura Editorial Inferior */}
      <footer className="relative z-10 w-full flex flex-col items-center px-6 pb-2 text-center gap-3">
        <ParishEmblem className="w-14 h-14 shadow-[0_8px_24px_rgba(0,0,0,0.45)]" />
        <div>
          <h2 className="font-editorial text-2xl sm:text-3xl font-bold leading-tight text-white drop-shadow-md">
            Paróquia Nossa Senhora
            <span className="block text-gold-bright">do Bom Conselho</span>
          </h2>
        </div>
        <div className="w-20 h-px bg-gradient-to-r from-transparent via-gold-bright/75 to-transparent" />
        <p className="text-[11px] font-semibold uppercase tracking-[0.22em] text-white/80">
          Paz e bem
        </p>
      </footer>
    </div>
  );
}
