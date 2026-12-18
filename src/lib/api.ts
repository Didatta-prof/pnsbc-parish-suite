import { Capacitor, CapacitorHttp } from '@capacitor/core';
import {
  BingoState,
  DailyWord,
  InscricaoItem,
  ParishDatabase,
  StreamItem,
  StreamStatus,
  YouTubeVideo,
} from '@shared/types';
import {
  getRecifeTodayYmd,
  buildLiturgyApiUrls,
  parseLiturgyV2Payload,
  parseLiturgyVercelPayload,
} from '@shared/dailyWord';
import { DEFAULT_PARISH_DB, FALLBACK_YOUTUBE_VIDEOS } from '@shared/defaultData';

const DB_CACHE_KEY = 'pnsbc_parish_db_v3';
const DAILY_WORD_CACHE_KEY = 'pnsbc_daily_word_v2';
const YT_CACHE_KEY = 'pnsbc_youtube_v3';
const YT_META_CACHE_KEY = 'pnsbc_yt_meta_v3';
const LEGACY_DB_CACHE_KEY = 'pnsbc_parish_db_v2';
const LEGACY_YT_CACHE_KEY = 'pnsbc_youtube_v2';
const CUSTOM_SERVER_KEY = 'pnsbc_custom_server_url';
const YT_PAST_META_TTL_MS = 6 * 60 * 60 * 1000;
const YT_WATCH_CONCURRENCY = 4;

// Clean up legacy _v2 caches once on load so apk upgrades never show stale Unsplash or 12/12 past bugs
try {
  if (typeof localStorage !== 'undefined') {
    localStorage.removeItem(LEGACY_DB_CACHE_KEY);
    localStorage.removeItem(LEGACY_YT_CACHE_KEY);
  }
} catch {
  // ignore storage errors
}

export function getApiBaseUrl(): string {
  try {
    const custom = localStorage.getItem(CUSTOM_SERVER_KEY);
    if (custom && custom.trim()) {
      return custom.trim().replace(/\/+$/, '');
    }
  } catch {
    // ignore
  }
  if (Capacitor.isNativePlatform()) {
    return (import.meta.env.VITE_API_URL || 'https://pnsbc-parish-suite.onrender.com').replace(/\/+$/, '');
  }
  return '';
}

export function setCustomApiBaseUrl(url: string) {
  if (!url.trim()) {
    localStorage.removeItem(CUSTOM_SERVER_KEY);
  } else {
    localStorage.setItem(CUSTOM_SERVER_KEY, url.trim().replace(/\/+$/, ''));
  }
}

export function resolveMediaUrl(url?: string): string {
  if (!url) return '';
  const trimmed = url.trim();
  if (!trimmed) return '';
  if (
    trimmed.startsWith('http://') ||
    trimmed.startsWith('https://') ||
    trimmed.startsWith('data:') ||
    trimmed.startsWith('blob:')
  ) {
    return trimmed;
  }

  const normalized = trimmed.startsWith('/') ? trimmed : `/${trimmed}`;

  // Bundled static photos & Vite assets must stay local relative paths (offline-safe in APK)
  if (normalized.startsWith('/parish-photos/') || normalized.startsWith('/assets/')) {
    return normalized;
  }

  // Server uploads (/uploads/...) or other API paths are prefixed with getApiBaseUrl()
  const base = getApiBaseUrl();
  return `${base}${normalized}`;
}

export function filterPublicParishDb(db: ParishDatabase): ParishDatabase {
  const safeHero =
    db.settings?.heroImageUrl && !db.settings.heroImageUrl.includes('images.unsplash.com')
      ? db.settings.heroImageUrl
      : DEFAULT_PARISH_DB.settings.heroImageUrl;

  return {
    ...DEFAULT_PARISH_DB,
    ...db,
    settings: {
      ...DEFAULT_PARISH_DB.settings,
      ...(db.settings || {}),
      heroImageUrl: safeHero,
    },
    dailyWord: {
      ...DEFAULT_PARISH_DB.dailyWord,
      ...(db.dailyWord || {}),
    },
    missas: (Array.isArray(db.missas) ? db.missas : DEFAULT_PARISH_DB.missas).filter(
      (m) => m.ativo !== false && m.hidden !== true
    ),
    eventos: (Array.isArray(db.eventos) ? db.eventos : DEFAULT_PARISH_DB.eventos).filter(
      (e) => e.ativo !== false && e.hidden !== true
    ),
    avisos: (Array.isArray(db.avisos) ? db.avisos : DEFAULT_PARISH_DB.avisos).filter(
      (a) => a.ativo !== false && a.hidden !== true
    ),
    intencoes: (Array.isArray(db.intencoes) ? db.intencoes : DEFAULT_PARISH_DB.intencoes).filter(
      (i) => i.aprovado !== false && i.hidden !== true
    ),
    galeria: (Array.isArray(db.galeria) ? db.galeria : DEFAULT_PARISH_DB.galeria)
      .filter((g) => g.ativo !== false && g.hidden !== true)
      .map((g) => ({
        ...g,
        fotos: (g.fotos || []).filter((f) => f.hidden !== true),
      })),
    catequese: (Array.isArray(db.catequese) ? db.catequese : DEFAULT_PARISH_DB.catequese).filter(
      (c) => c.ativo !== false && c.hidden !== true
    ),
    pastorais: (Array.isArray(db.pastorais) ? db.pastorais : DEFAULT_PARISH_DB.pastorais).filter(
      (p) => p.ativo !== false && p.hidden !== true
    ),
    streams: (Array.isArray(db.streams) ? db.streams : []).filter((s) => s.hidden !== true),
  };
}

function getCachedTodayDailyWord(): DailyWord | null {
  try {
    const raw = localStorage.getItem(DAILY_WORD_CACHE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as { date?: string; word?: DailyWord };
    if (parsed?.date === getRecifeTodayYmd() && parsed?.word?.texto && parsed?.word?.referencia) {
      return parsed.word;
    }
  } catch {
    // ignore
  }
  return null;
}

async function fetchExternalJson(url: string): Promise<any | null> {
  if (Capacitor.isNativePlatform()) {
    const res = await CapacitorHttp.get({
      url,
      connectTimeout: 5000,
      readTimeout: 5000,
    });
    if (res.status >= 200 && res.status < 300) {
      if (typeof res.data === 'string') {
        return JSON.parse(res.data);
      }
      return res.data;
    }
    return null;
  }

  const res = await fetch(url, { signal: AbortSignal.timeout(5000) });
  if (!res.ok) return null;
  return res.json();
}

export async function fetchSyncedDailyWord(): Promise<DailyWord | null> {
  const cached = getCachedTodayDailyWord();
  if (cached) return cached;

  const ymd = getRecifeTodayYmd();
  const urls = buildLiturgyApiUrls(ymd);
  if (!urls) return null;

  let word: DailyWord | null = null;
  try {
    const primary = await fetchExternalJson(urls.primaryUrl);
    if (primary) word = parseLiturgyV2Payload(primary);
  } catch {
    // try fallback
  }

  if (!word) {
    try {
      const fallback = await fetchExternalJson(urls.fallbackUrl);
      if (fallback) word = parseLiturgyVercelPayload(fallback);
    } catch {
      // ignore
    }
  }

  if (word) {
    try {
      localStorage.setItem(DAILY_WORD_CACHE_KEY, JSON.stringify({ date: ymd, word }));
    } catch {
      // ignore storage errors
    }
  }
  return word;
}

export function getCachedParishDb(): ParishDatabase {
  const todayWord = getCachedTodayDailyWord();
  try {
    const raw = localStorage.getItem(DB_CACHE_KEY);
    if (!raw) {
      const base = filterPublicParishDb(DEFAULT_PARISH_DB);
      return todayWord ? { ...base, dailyWord: todayWord } : base;
    }
    if (raw.includes('images.unsplash.com')) {
      localStorage.removeItem(DB_CACHE_KEY);
      const base = filterPublicParishDb(DEFAULT_PARISH_DB);
      return todayWord ? { ...base, dailyWord: todayWord } : base;
    }
    const parsed = JSON.parse(raw) as Partial<ParishDatabase>;
    return filterPublicParishDb({
      ...DEFAULT_PARISH_DB,
      ...parsed,
      settings: { ...DEFAULT_PARISH_DB.settings, ...(parsed.settings || {}) },
      dailyWord: todayWord || { ...DEFAULT_PARISH_DB.dailyWord, ...(parsed.dailyWord || {}) },
    } as ParishDatabase);
  } catch {
    const base = filterPublicParishDb(DEFAULT_PARISH_DB);
    return todayWord ? { ...base, dailyWord: todayWord } : base;
  }
}

export async function fetchParishDb(): Promise<{ data: ParishDatabase; online: boolean }> {
  const base = getApiBaseUrl();
  const [parishRes, syncedWord] = await Promise.all([
    fetch(`${base}/api/parish`, { signal: AbortSignal.timeout(5000) })
      .then(async (res) => {
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        return (await res.json()) as ParishDatabase;
      })
      .catch(() => null),
    fetchSyncedDailyWord().catch(() => null),
  ]);

  if (parishRes) {
    const merged = syncedWord ? { ...parishRes, dailyWord: syncedWord } : parishRes;
    const filtered = filterPublicParishDb(merged);
    localStorage.setItem(DB_CACHE_KEY, JSON.stringify(filtered));
    return { data: filtered, online: true };
  }

  const cached = getCachedParishDb();
  return {
    data: syncedWord ? { ...cached, dailyWord: syncedWord } : cached,
    online: Boolean(syncedWord),
  };
}

export async function submitPrayerIntention(payload: {
  texto: string;
  tipo: string;
  solicitante: string;
  anonimo?: boolean;
  mostrarNome?: boolean;
  duracaoDias?: number;
}): Promise<{ ok: boolean; offline?: boolean }> {
  const base = getApiBaseUrl();
  try {
    const res = await fetch(`${base}/api/intentions`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
      signal: AbortSignal.timeout(5000),
    });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    return { ok: true };
  } catch {
    return { ok: false, offline: true };
  }
}

export async function submitInscricao(payload: {
  nome: string;
  sobrenome: string;
  telefone: string;
  origem: InscricaoItem['origem'];
  referenciaId?: string;
  referenciaTitulo: string;
  observacao?: string;
}): Promise<{ ok: boolean; error?: string; offline?: boolean }> {
  const base = getApiBaseUrl();
  try {
    const res = await fetch(`${base}/api/inscricoes`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
      signal: AbortSignal.timeout(7000),
    });
    if (!res.ok) {
      const errData = await res.json().catch(() => null);
      return { ok: false, error: errData?.error || `Erro ${res.status} ao enviar inscrição.` };
    }
    return { ok: true };
  } catch {
    return { ok: false, offline: true, error: 'Sem conexão com o servidor da paróquia.' };
  }
}

export function getStreamStatus(v: Partial<YouTubeVideo>): StreamStatus {
  if (v.status === 'live' || v.status === 'upcoming' || v.status === 'past') {
    return v.status;
  }
  if (v.isLive) return 'live';
  if (v.isUpcoming) return 'upcoming';
  const parsed = parseDateFromTitle(v.title || '');
  if (parsed.scheduledDate && parsed.scheduledDate >= getRecifeTodayYmd()) {
    return 'upcoming';
  }
  return 'past';
}

export function normalizeYouTubeVideo(v: Partial<YouTubeVideo>): StreamItem {
  const videoId = String(v.videoId || v.id || '').trim();
  const status = getStreamStatus(v);
  const titleParsed = parseDateFromTitle(v.title || '');
  return {
    id: String(v.id || videoId),
    videoId,
    title: String(v.title || 'Transmissão Paroquial'),
    description: v.description,
    thumbnail: v.thumbnail || (videoId ? `https://i.ytimg.com/vi/${videoId}/hqdefault.jpg` : ''),
    link: v.link || (videoId ? `https://www.youtube.com/watch?v=${videoId}` : ''),
    pubDate: v.pubDate || new Date().toISOString(),
    status,
    statusOverride: v.statusOverride || 'auto',
    scheduledDate: v.scheduledDate || titleParsed.scheduledDate,
    scheduledTime: v.scheduledTime || titleParsed.scheduledTime,
    isLive: status === 'live',
    isUpcoming: status === 'upcoming',
    hidden: Boolean(v.hidden),
    manual: Boolean(v.manual),
    source: v.source || 'youtube',
  };
}

export function getCachedYouTube(): StreamItem[] {
  try {
    const raw = localStorage.getItem(YT_CACHE_KEY);
    if (!raw) return FALLBACK_YOUTUBE_VIDEOS;
    const rawList = JSON.parse(raw);
    if (!Array.isArray(rawList)) return FALLBACK_YOUTUBE_VIDEOS;
    return rawList
      .filter((v) => v && v.id && !String(v.id).startsWith('live-fallback') && v.hidden !== true)
      .map(normalizeYouTubeVideo);
  } catch {
    return FALLBACK_YOUTUBE_VIDEOS;
  }
}

function formatRecifeDateTime(date: Date): { date: string; time: string } {
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'America/Recife',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  }).formatToParts(date);
  const map: Record<string, string> = {};
  for (const p of parts) {
    if (p.type !== 'literal') map[p.type] = p.value;
  }
  return {
    date: `${map.year}-${map.month}-${map.day}`,
    time: `${map.hour === '24' ? '00' : map.hour}:${map.minute}`,
  };
}

export function parseDateFromTitle(
  title: string,
  now = new Date()
): { scheduledDate?: string; scheduledTime?: string } {
  if (!title) return {};
  const todayYmd = getRecifeTodayYmd(now);
  const currentYear = Number(todayYmd.slice(0, 4));
  const todayUtcMs = Date.UTC(
    Number(todayYmd.slice(0, 4)),
    Number(todayYmd.slice(5, 7)) - 1,
    Number(todayYmd.slice(8, 10))
  );

  let scheduledDate: string | undefined;
  const dateMatch = title.match(/\b(\d{1,2})\/(\d{1,2})(?:\/(\d{4}))?\b/);
  if (dateMatch) {
    const day = Number(dateMatch[1]);
    const month = Number(dateMatch[2]);
    let year = dateMatch[3] ? Number(dateMatch[3]) : currentYear;

    if (month >= 1 && month <= 12 && day >= 1 && day <= 31) {
      if (!dateMatch[3]) {
        const candidateMs = Date.UTC(year, month - 1, day);
        const daysInPast = (todayUtcMs - candidateMs) / (24 * 60 * 60 * 1000);
        if (daysInPast > 180) {
          year += 1;
        }
      }
      const verify = new Date(Date.UTC(year, month - 1, day));
      if (
        verify.getUTCFullYear() === year &&
        verify.getUTCMonth() === month - 1 &&
        verify.getUTCDate() === day
      ) {
        scheduledDate = `${String(year).padStart(4, '0')}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
      }
    }
  }

  let scheduledTime: string | undefined;
  const timeMatch = title.match(/(?:^|[\s•\-|às])(\d{1,2})(?::(\d{2})|h(\d{2})?)\b/i);
  if (timeMatch) {
    const hh = Number(timeMatch[1]);
    const mm = Number(timeMatch[2] || timeMatch[3] || '0');
    if (hh >= 0 && hh <= 23 && mm >= 0 && mm <= 59) {
      scheduledTime = `${String(hh).padStart(2, '0')}:${String(mm).padStart(2, '0')}`;
    }
  }

  return { scheduledDate, scheduledTime };
}

function extractJsonAfterMarker(html: string, marker: string): any | null {
  const idx = html.indexOf(marker);
  if (idx === -1) return null;
  const startBrace = html.indexOf('{', idx);
  if (startBrace === -1) return null;

  let depth = 0;
  let inString = false;
  let escaped = false;
  for (let i = startBrace; i < html.length; i++) {
    const ch = html[i];
    if (inString) {
      if (escaped) {
        escaped = false;
      } else if (ch === '\\') {
        escaped = true;
      } else if (ch === '"') {
        inString = false;
      }
      continue;
    }
    if (ch === '"') {
      inString = true;
    } else if (ch === '{') {
      depth++;
    } else if (ch === '}') {
      depth--;
      if (depth === 0) {
        try {
          return JSON.parse(html.slice(startBrace, i + 1));
        } catch {
          return null;
        }
      }
    }
  }
  return null;
}

interface NativePastMeta {
  status: StreamStatus;
  title?: string;
  scheduledDate?: string;
  scheduledTime?: string;
  pubDate?: string;
  cachedAt: number;
}

function readNativeMetaCache(): Record<string, NativePastMeta> {
  try {
    const raw = localStorage.getItem(YT_META_CACHE_KEY);
    return raw ? (JSON.parse(raw) as Record<string, NativePastMeta>) : {};
  } catch {
    return {};
  }
}

function writeNativeMetaCache(cache: Record<string, NativePastMeta>) {
  try {
    localStorage.setItem(YT_META_CACHE_KEY, JSON.stringify(cache));
  } catch {
    // ignore quota errors
  }
}

async function runWithConcurrency<T, R>(
  items: T[],
  batchSize: number,
  worker: (item: T) => Promise<R>
): Promise<R[]> {
  const results: R[] = [];
  for (let i = 0; i < items.length; i += batchSize) {
    const batch = items.slice(i, i + batchSize);
    const batchResults = await Promise.all(batch.map(worker));
    results.push(...batchResults);
  }
  return results;
}

async function classifyWatchNative(
  entry: { videoId: string; title: string; pubDate: string; thumbnail: string; link: string },
  activeLiveId: string | undefined,
  metaCache: Record<string, NativePastMeta>
): Promise<StreamItem> {
  const cached = metaCache[entry.videoId];
  if (
    cached &&
    cached.status === 'past' &&
    Date.now() - cached.cachedAt < YT_PAST_META_TTL_MS &&
    activeLiveId !== entry.videoId
  ) {
    return normalizeYouTubeVideo({
      ...entry,
      title: cached.title || entry.title,
      scheduledDate: cached.scheduledDate,
      scheduledTime: cached.scheduledTime,
      status: 'past',
    });
  }

  try {
    const watchRes = await CapacitorHttp.get({
      url: `https://www.youtube.com/watch?v=${encodeURIComponent(entry.videoId)}`,
      headers: {
        Cookie: 'SOCS=CAI;',
        'Accept-Language': 'pt-BR,pt;q=0.9',
        'User-Agent':
          'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Safari/537.36',
      },
      connectTimeout: 4500,
      readTimeout: 4500,
    });

    if (watchRes.status >= 200 && watchRes.status < 300 && typeof watchRes.data === 'string') {
      const html = watchRes.data;
      const playerResponse = extractJsonAfterMarker(html, 'ytInitialPlayerResponse');
      if (playerResponse) {
        const videoDetails = playerResponse.videoDetails || {};
        const playabilityStatus = playerResponse.playabilityStatus || {};
        const liveBroadcastDetails =
          playerResponse.microformat?.playerMicroformatRenderer?.liveBroadcastDetails || {};

        const title: string =
          (typeof videoDetails.title === 'string' && videoDetails.title.trim()) || entry.title;
        const titleParsed = parseDateFromTitle(title);
        let scheduledDate = titleParsed.scheduledDate;
        let scheduledTime = titleParsed.scheduledTime;

        const rawStart = liveBroadcastDetails.startTimestamp || videoDetails.scheduledStartTime;
        if (rawStart) {
          const parsedStart =
            typeof rawStart === 'number' || /^\d+$/.test(String(rawStart))
              ? new Date(Number(rawStart) * 1000)
              : new Date(String(rawStart));
          if (!isNaN(parsedStart.getTime())) {
            const recife = formatRecifeDateTime(parsedStart);
            scheduledDate = recife.date;
            scheduledTime = scheduledTime || recife.time;
          }
        }

        const lengthSeconds = Number(videoDetails.lengthSeconds || 0);
        const isLive =
          videoDetails.isLive === true ||
          liveBroadcastDetails.isLiveNow === true ||
          activeLiveId === entry.videoId;

        const isUpcoming =
          !isLive &&
          (playabilityStatus.status === 'LIVE_STREAM_OFFLINE' ||
            videoDetails.isUpcoming === true ||
            (videoDetails.isLiveContent === true &&
              lengthSeconds === 0 &&
              !liveBroadcastDetails.endTimestamp));

        const confirmedPast =
          !isLive &&
          !isUpcoming &&
          playabilityStatus.status === 'OK' &&
          (lengthSeconds > 0 || Boolean(liveBroadcastDetails.endTimestamp));

        let status: StreamStatus = isLive
          ? 'live'
          : isUpcoming
            ? 'upcoming'
            : !confirmedPast && scheduledDate && scheduledDate >= getRecifeTodayYmd()
              ? 'upcoming'
              : 'past';

        if (confirmedPast && status === 'past') {
          metaCache[entry.videoId] = {
            status: 'past',
            title,
            scheduledDate,
            scheduledTime,
            pubDate: entry.pubDate,
            cachedAt: Date.now(),
          };
        }

        return normalizeYouTubeVideo({
          ...entry,
          title,
          scheduledDate,
          scheduledTime,
          status,
        });
      }

      const isLiveHtml =
        /"isLive"\s*:\s*true/.test(html) ||
        /"isLiveNow"\s*:\s*true/.test(html) ||
        activeLiveId === entry.videoId;
      const isUpcomingHtml =
        /"status"\s*:\s*"LIVE_STREAM_OFFLINE"/.test(html) || /"isUpcoming"\s*:\s*true/.test(html);
      const titleInfo = parseDateFromTitle(entry.title);
      const status: StreamStatus = isLiveHtml
        ? 'live'
        : isUpcomingHtml ||
            (titleInfo.scheduledDate && titleInfo.scheduledDate >= getRecifeTodayYmd())
          ? 'upcoming'
          : 'past';

      return normalizeYouTubeVideo({
        ...entry,
        scheduledDate: titleInfo.scheduledDate,
        scheduledTime: titleInfo.scheduledTime,
        status,
      });
    }
  } catch {
    // Fall through to title safety net
  }

  const titleInfo = parseDateFromTitle(entry.title);
  const status: StreamStatus =
    activeLiveId === entry.videoId
      ? 'live'
      : titleInfo.scheduledDate && titleInfo.scheduledDate >= getRecifeTodayYmd()
        ? 'upcoming'
        : 'past';

  return normalizeYouTubeVideo({
    ...entry,
    scheduledDate: titleInfo.scheduledDate,
    scheduledTime: titleInfo.scheduledTime,
    status,
  });
}

async function fetchYouTubeDirectNative(channelId: string): Promise<StreamItem[]> {
  let liveDetected: StreamItem | null = null;

  try {
    const liveRes = await CapacitorHttp.get({
      url: `https://www.youtube.com/channel/${encodeURIComponent(channelId)}/live`,
      headers: {
        Cookie: 'SOCS=CAI;',
        'User-Agent':
          'Mozilla/5.0 (Linux; Android 13) AppleWebKit/537.36 Chrome/126.0.0.0 Mobile Safari/537.36',
        'Accept-Language': 'pt-BR,pt;q=0.9',
      },
      connectTimeout: 5000,
      readTimeout: 5000,
    });
    if (liveRes.status >= 200 && liveRes.status < 300 && typeof liveRes.data === 'string') {
      const html = liveRes.data;
      if (/"isLive"\s*:\s*true/.test(html)) {
        const vidMatch = html.match(/"videoId"\s*:\s*"([a-zA-Z0-9_-]{11})"/);
        if (vidMatch) {
          const videoId = vidMatch[1];
          const titleMatch = html.match(/<title>(.*?)<\/title>/i);
          const rawTitle =
            titleMatch?.[1]?.replace(/\s*-\s*YouTube\s*$/i, '').trim() ||
            'Transmissão Ao Vivo — Paróquia N. Sra. do Bom Conselho';
          liveDetected = normalizeYouTubeVideo({
            id: videoId,
            videoId,
            title: rawTitle,
            pubDate: new Date().toISOString(),
            thumbnail: `https://i.ytimg.com/vi/${videoId}/hqdefault.jpg`,
            link: `https://www.youtube.com/watch?v=${videoId}`,
            status: 'live',
            scheduledDate: getRecifeTodayYmd(),
          });
        }
      }
    }
  } catch {
    // ignore live check failure
  }

  const rssEntries: {
    videoId: string;
    title: string;
    pubDate: string;
    thumbnail: string;
    link: string;
  }[] = [];

  const rssRes = await CapacitorHttp.get({
    url: `https://www.youtube.com/feeds/videos.xml?channel_id=${encodeURIComponent(channelId)}`,
    connectTimeout: 6000,
    readTimeout: 6000,
  });

  if (rssRes.status >= 200 && rssRes.status < 300 && typeof rssRes.data === 'string') {
    const doc = new DOMParser().parseFromString(rssRes.data, 'text/xml');
    const entries = Array.from(doc.getElementsByTagName('entry'));
    for (const entry of entries.slice(0, 15)) {
      const idEl =
        entry.getElementsByTagName('yt:videoId')[0] ||
        entry.getElementsByTagNameNS('*', 'videoId')[0];
      const videoId = idEl?.textContent?.trim() || '';
      if (!videoId) continue;
      const title =
        entry.getElementsByTagName('title')[0]?.textContent?.trim() || 'Transmissão Paroquial';
      const pubDate =
        entry.getElementsByTagName('published')[0]?.textContent?.trim() ||
        new Date().toISOString();
      rssEntries.push({
        videoId,
        title,
        pubDate,
        thumbnail: `https://i.ytimg.com/vi/${videoId}/hqdefault.jpg`,
        link: `https://www.youtube.com/watch?v=${videoId}`,
      });
    }
  }

  const metaCache = readNativeMetaCache();
  const classified = await runWithConcurrency(rssEntries, YT_WATCH_CONCURRENCY, (entry) =>
    classifyWatchNative(entry, liveDetected?.videoId, metaCache)
  );
  writeNativeMetaCache(metaCache);

  const merged: StreamItem[] = [];
  const seen = new Set<string>();
  if (liveDetected && !seen.has(liveDetected.videoId)) {
    seen.add(liveDetected.videoId);
    merged.push(liveDetected);
  }
  for (const item of classified) {
    if (item.videoId && !seen.has(item.videoId)) {
      seen.add(item.videoId);
      merged.push(item);
    }
  }

  const live = merged.filter((i) => i.status === 'live');
  const upcoming = merged
    .filter((i) => i.status === 'upcoming')
    .sort((a, b) => (a.scheduledDate || a.pubDate).localeCompare(b.scheduledDate || b.pubDate));
  const past = merged
    .filter((i) => i.status === 'past')
    .sort((a, b) => (b.pubDate || '').localeCompare(a.pubDate || ''));

  return [...live, ...upcoming, ...past];
}

export async function fetchYouTubeVideos(): Promise<StreamItem[]> {
  const base = getApiBaseUrl();
  try {
    const res = await fetch(`${base}/api/youtube`, { signal: AbortSignal.timeout(4500) });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const json = await res.json();
    if (Array.isArray(json.items)) {
      const items = (json.items as Partial<YouTubeVideo>[])
        .filter((v) => v && v.hidden !== true)
        .map(normalizeYouTubeVideo);
      localStorage.setItem(YT_CACHE_KEY, JSON.stringify(items));
      return items;
    }
  } catch {
    if (Capacitor.isNativePlatform()) {
      try {
        const channelId =
          getCachedParishDb().settings.youtubeChannelId || 'UC3UPKgteAHiUPCd7x72YlWA';
        const directItems = await fetchYouTubeDirectNative(channelId);
        if (directItems.length > 0) {
          localStorage.setItem(YT_CACHE_KEY, JSON.stringify(directItems));
          return directItems;
        }
      } catch {
        // ignore and fall back to cache
      }
    }
  }
  return getCachedYouTube();
}

export async function fetchBingoState(): Promise<BingoState | null> {
  const base = getApiBaseUrl();
  const url = `${base}/api/bingo`;
  try {
    if (Capacitor.isNativePlatform()) {
      const res = await CapacitorHttp.get({
        url,
        connectTimeout: 4000,
        readTimeout: 4000,
      });
      if (res.status >= 200 && res.status < 300 && res.data) {
        return res.data as BingoState;
      }
      return null;
    }
    const res = await fetch(url, { cache: 'no-store', signal: AbortSignal.timeout(4000) });
    if (!res.ok) return null;
    return (await res.json()) as BingoState;
  } catch {
    return null;
  }
}
