import { App as CapApp } from '@capacitor/app';
import { Capacitor } from '@capacitor/core';

type VisibilityListener = (isActive: boolean) => void;

const listeners = new Set<VisibilityListener>();
let appActive = typeof document === 'undefined' ? true : !document.hidden;
let initialized = false;

export function isAppActive(): boolean {
  return appActive;
}

export function subscribeAppActive(listener: VisibilityListener): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export function pauseAllEmbeddedMedia(): void {
  if (typeof document === 'undefined') return;

  document.querySelectorAll('video, audio').forEach((media) => {
    try {
      const el = media as HTMLMediaElement;
      if (!el.paused) el.pause();
    } catch {
      // ignore media pause errors
    }
  });

  document.querySelectorAll('iframe').forEach((frame) => {
    try {
      const src = frame.getAttribute('src') || '';
      if (src.includes('youtube.com/embed') && frame.contentWindow) {
        frame.contentWindow.postMessage(
          JSON.stringify({ event: 'command', func: 'pauseVideo', args: '' }),
          '*'
        );
      }
    } catch {
      // ignore cross-origin postMessage errors
    }
  });
}

function setAppActive(nextActive: boolean): void {
  if (appActive === nextActive) return;
  appActive = nextActive;

  if (typeof document !== 'undefined') {
    document.documentElement.classList.toggle('app-backgrounded', !nextActive);
  }

  if (!nextActive) {
    pauseAllEmbeddedMedia();
  }

  listeners.forEach((listener) => {
    try {
      listener(nextActive);
    } catch {
      // ignore listener errors
    }
  });
}

export function initAppLifecycle(): () => void {
  if (initialized || typeof document === 'undefined') {
    return () => {};
  }
  initialized = true;

  setAppActive(!document.hidden);

  const handleVisibilityChange = () => {
    setAppActive(!document.hidden);
  };

  const handlePageHide = () => {
    setAppActive(false);
  };

  document.addEventListener('visibilitychange', handleVisibilityChange);
  window.addEventListener('pagehide', handlePageHide);

  let capHandle: Promise<{ remove: () => Promise<void> }> | null = null;
  if (Capacitor.isNativePlatform()) {
    capHandle = CapApp.addListener('appStateChange', ({ isActive }) => {
      setAppActive(isActive && !document.hidden);
    });
  }

  return () => {
    initialized = false;
    document.removeEventListener('visibilitychange', handleVisibilityChange);
    window.removeEventListener('pagehide', handlePageHide);
    capHandle?.then((h) => h.remove()).catch(() => {});
  };
}
