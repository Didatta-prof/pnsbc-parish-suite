import React, { createContext, useContext, useState, useEffect, useCallback, useRef, ReactNode } from 'react';
import { Capacitor } from '@capacitor/core';
import { App as CapApp } from '@capacitor/app';
import { BingoState, ParishDatabase, UserProfile, StreamItem, IntencaoItem } from '@shared/types';
import { DEFAULT_BINGO_STATE } from '@shared/defaultData';
import {
  getApiBaseUrl,
  getCachedParishDb,
  fetchParishDb,
  getCachedYouTube,
  fetchYouTubeVideos,
  fetchBingoState,
  submitPrayerIntention,
  filterPublicParishDb,
} from '../lib/api';

const PROFILE_KEY = 'pnsbc_user_profile_v2';
const FAVORITES_KEY = 'pnsbc_favorites_v2';

const defaultProfile: UserProfile = {
  name: 'Fiel da Paróquia',
  gender: '',
  community: 'Matriz N. Sra. do Bom Conselho',
  birthDate: '',
};

interface AppContextType {
  parish: ParishDatabase;
  youtubeVideos: StreamItem[];
  isOnline: boolean;
  isRefreshing: boolean;
  refreshData: () => Promise<void>;
  profile: UserProfile;
  updateProfile: (update: Partial<UserProfile>) => void;
  favorites: string[];
  toggleFavorite: (id: string) => void;
  addIntention: (
    texto: string,
    tipo: IntencaoItem['tipo'],
    solicitante: string,
    options?: { anonimo?: boolean; duracaoDias?: number }
  ) => Promise<void>;
  fullscreenStream: StreamItem | null;
  openFullscreenStream: (stream: StreamItem) => void;
  closeFullscreenStream: () => void;
  bingoState: BingoState;
}

const AppContext = createContext<AppContextType | undefined>(undefined);

export function AppProvider({ children }: { children: ReactNode }) {
  const [parish, setParish] = useState<ParishDatabase>(() => getCachedParishDb());
  const [youtubeVideos, setYoutubeVideos] = useState<StreamItem[]>(() => getCachedYouTube());
  const [isOnline, setIsOnline] = useState<boolean>(true);
  const [isRefreshing, setIsRefreshing] = useState<boolean>(false);
  const [fullscreenStream, setFullscreenStream] = useState<StreamItem | null>(null);
  const [bingoState, setBingoState] = useState<BingoState>(() => ({
    ...DEFAULT_BINGO_STATE,
    ...(getCachedParishDb().bingo || {}),
  }));

  const [profile, setProfile] = useState<UserProfile>(() => {
    try {
      const raw = localStorage.getItem(PROFILE_KEY);
      return raw ? { ...defaultProfile, ...JSON.parse(raw) } : defaultProfile;
    } catch {
      return defaultProfile;
    }
  });

  const [favorites, setFavorites] = useState<string[]>(() => {
    try {
      const raw = localStorage.getItem(FAVORITES_KEY);
      return raw ? JSON.parse(raw) : [];
    } catch {
      return [];
    }
  });

  const lastSyncRef = useRef<number>(0);
  const parishUpdatedAtRef = useRef<string>(parish.updatedAt || '');

  const refreshData = useCallback(async () => {
    lastSyncRef.current = Date.now();
    setIsRefreshing(true);
    try {
      const [{ data, online }, videos] = await Promise.all([
        fetchParishDb(),
        fetchYouTubeVideos(),
      ]);
      const filtered = filterPublicParishDb(data);
      parishUpdatedAtRef.current = filtered.updatedAt || '';
      setParish(filtered);
      setIsOnline(online);
      setYoutubeVideos(videos);
    } finally {
      setIsRefreshing(false);
    }
  }, []);

  useEffect(() => {
    const SYNC_INTERVAL_MS = 30 * 60 * 1000;
    const OPEN_FALLBACK_MS = 45 * 1000;
    let cancelled = false;
    let parishEs: EventSource | null = null;
    let reconnectTimer: number | null = null;

    const startupTimer = setTimeout(() => {
      refreshData();
    }, 120);

    const periodicTimer = window.setInterval(() => {
      refreshData();
    }, SYNC_INTERVAL_MS);

    const openFallbackTimer = window.setInterval(() => {
      if (typeof document === 'undefined' || document.visibilityState === 'visible') {
        refreshData();
      }
    }, OPEN_FALLBACK_MS);

    const connectParishSse = () => {
      if (cancelled || typeof EventSource === 'undefined') return;
      const base = getApiBaseUrl();
      try {
        parishEs?.close();
        parishEs = new EventSource(`${base}/api/parish/stream`);
        parishEs.onmessage = (ev) => {
          try {
            const payload = JSON.parse(ev.data) as { updatedAt?: string };
            if (
              payload?.updatedAt &&
              payload.updatedAt !== parishUpdatedAtRef.current
            ) {
              refreshData();
            }
          } catch {
            // ignore parse errors
          }
        };
        parishEs.onerror = () => {
          parishEs?.close();
          parishEs = null;
          if (!cancelled && !reconnectTimer) {
            reconnectTimer = window.setTimeout(() => {
              reconnectTimer = null;
              connectParishSse();
            }, 5000);
          }
        };
      } catch {
        // fallback to polling
      }
    };

    connectParishSse();

    const appStateListener = CapApp.addListener('appStateChange', ({ isActive }) => {
      if (isActive) {
        refreshData();
        if (!parishEs) connectParishSse();
      }
    });

    return () => {
      cancelled = true;
      clearTimeout(startupTimer);
      window.clearInterval(periodicTimer);
      window.clearInterval(openFallbackTimer);
      if (reconnectTimer) window.clearTimeout(reconnectTimer);
      parishEs?.close();
      appStateListener.then((l) => l.remove()).catch(() => {});
    };
  }, [refreshData]);

  // Real-time Bingo sync (SSE + polling fallback + Android Native bridge sync)
  useEffect(() => {
    let cancelled = false;
    let es: EventSource | null = null;
    let pollTimer: number | null = null;
    let reconnectTimer: number | null = null;

    const nativeBridge = (window as any).PNSBCNative;
    if (Capacitor.isNativePlatform() && nativeBridge?.setApiBaseUrl) {
      try {
        nativeBridge.setApiBaseUrl(getApiBaseUrl());
      } catch {
        // ignore
      }
    }

    const applyBingo = (next: BingoState | null) => {
      if (cancelled || !next) return;
      setBingoState((prev) => {
        if (
          prev.active === next.active &&
          prev.updatedAt === next.updatedAt &&
          prev.lastNumber === next.lastNumber &&
          prev.calledNumbers.length === next.calledNumbers.length &&
          prev.title === next.title &&
          prev.prize === next.prize
        ) {
          return prev;
        }
        return next;
      });
      if (Capacitor.isNativePlatform() && nativeBridge?.syncBingoState) {
        try {
          nativeBridge.syncBingoState(JSON.stringify(next));
        } catch {
          // ignore
        }
      }
    };

    const pollOnce = async () => {
      const data = await fetchBingoState();
      applyBingo(data);
    };

    const connectSse = () => {
      if (cancelled || typeof EventSource === 'undefined') return;
      const base = getApiBaseUrl();
      try {
        es = new EventSource(`${base}/api/bingo/stream`);
        es.onmessage = (ev) => {
          try {
            const parsed = JSON.parse(ev.data) as BingoState;
            applyBingo(parsed);
          } catch {
            // ignore parse errors
          }
        };
        es.onerror = () => {
          es?.close();
          es = null;
          if (!cancelled && !reconnectTimer) {
            reconnectTimer = window.setTimeout(() => {
              reconnectTimer = null;
              connectSse();
            }, 5000);
          }
        };
      } catch {
        // fallback to polling
      }
    };

    pollOnce();
    connectSse();
    pollTimer = window.setInterval(pollOnce, 5000);

    return () => {
      cancelled = true;
      es?.close();
      if (pollTimer) window.clearInterval(pollTimer);
      if (reconnectTimer) window.clearTimeout(reconnectTimer);
    };
  }, []);

  const updateProfile = (update: Partial<UserProfile>) => {
    setProfile((prev) => {
      const next = { ...prev, ...update };
      localStorage.setItem(PROFILE_KEY, JSON.stringify(next));
      return next;
    });
  };

  const toggleFavorite = (id: string) => {
    setFavorites((prev) => {
      const next = prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id];
      localStorage.setItem(FAVORITES_KEY, JSON.stringify(next));
      return next;
    });
  };

  const addIntention = async (
    texto: string,
    tipo: IntencaoItem['tipo'],
    solicitante: string,
    options?: { anonimo?: boolean; duracaoDias?: number }
  ) => {
    const safeDays = Math.min(30, Math.max(1, Math.round(options?.duracaoDias ?? 7)));
    const isAnonymous = Boolean(options?.anonimo);
    const publicSolicitante = isAnonymous
      ? 'Anônimo'
      : solicitante.trim() || profile.name || 'Fiel da Paróquia';
    const today = new Date().toISOString().slice(0, 10);
    const endDate = new Date(Date.now() + safeDays * 86400000).toISOString().slice(0, 10);
    const needsApproval = Boolean(parish.settings.requireIntentionApproval);
    if (!needsApproval) {
      const optimistic: IntencaoItem = {
        id: `local-${Date.now()}`,
        texto,
        tipo,
        solicitante: publicSolicitante,
        anonimo: isAnonymous,
        duracaoDias: safeDays,
        origem: 'app',
        inicio: today,
        fim: endDate,
        aprovado: true,
        hidden: false,
      };
      setParish((prev) => ({
        ...prev,
        intencoes: [optimistic, ...prev.intencoes],
      }));
    }
    await submitPrayerIntention({
      texto,
      tipo,
      solicitante: publicSolicitante,
      anonimo: isAnonymous,
      mostrarNome: !isAnonymous,
      duracaoDias: safeDays,
    });
    refreshData();
  };

  const openFullscreenStream = useCallback((stream: StreamItem) => {
    setFullscreenStream(stream);
  }, []);

  const closeFullscreenStream = useCallback(() => {
    setFullscreenStream(null);
  }, []);

  return (
    <AppContext.Provider
      value={{
        parish,
        youtubeVideos,
        isOnline,
        isRefreshing,
        refreshData,
        profile,
        updateProfile,
        favorites,
        toggleFavorite,
        addIntention,
        fullscreenStream,
        openFullscreenStream,
        closeFullscreenStream,
        bingoState,
      }}
    >
      {children}
    </AppContext.Provider>
  );
}

export function useAppContext() {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useAppContext must be used inside AppProvider');
  return ctx;
}
