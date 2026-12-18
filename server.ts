import express, { Request, Response, NextFunction, Express } from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import fs from 'fs';
import path from 'path';
import multer from 'multer';
import { parseStringPromise } from 'xml2js';
import { DEFAULT_BINGO_STATE, DEFAULT_PARISH_DB, FALLBACK_YOUTUBE_VIDEOS } from './shared/defaultData';
import {
  BingoState,
  ParishDatabase,
  DailyWord,
  IntencaoItem,
  InscricaoItem,
  StreamItem,
  StreamStatus,
  StreamStatusOverride,
  GaleriaFoto,
} from './shared/types';
import {
  getRecifeTodayYmd,
  buildLiturgyApiUrls,
  parseLiturgyV2Payload,
  parseLiturgyVercelPayload,
} from './shared/dailyWord';
export { getRecifeTodayYmd };

dotenv.config();

const DEFAULT_CHANNEL_ID = 'UC3UPKgteAHiUPCd7x72YlWA';
const YT_CACHE_MS = 60 * 1000;
const YT_PAST_META_TTL_MS = 6 * 60 * 60 * 1000;
const YT_WATCH_CONCURRENCY = 4;

const ALLOWED_COLLECTIONS = new Set([
  'missas',
  'avisos',
  'eventos',
  'intencoes',
  'galeria',
  'catequese',
  'pastorais',
  'inscricoes',
] as const);

type CollectionName =
  | 'missas'
  | 'avisos'
  | 'eventos'
  | 'intencoes'
  | 'galeria'
  | 'catequese'
  | 'pastorais'
  | 'inscricoes';

interface CachedPastMeta {
  status: StreamStatus;
  title?: string;
  scheduledDate?: string;
  scheduledTime?: string;
  pubDate?: string;
  cachedAt: number;
}

const YT_VIDEO_META_CACHE = new Map<string, CachedPastMeta>();

const DAILY_WORD_CACHE = new Map<string, DailyWord>();
const DAILY_WORD_IN_FLIGHT = new Map<string, Promise<DailyWord | null>>();

export async function fetchDailyWordFromLiturgyApis(
  ymd: string
): Promise<DailyWord | null> {
  const urls = buildLiturgyApiUrls(ymd);
  if (!urls) return null;

  // 1) Primary: Liturgia Diária API v2
  try {
    const res = await fetch(urls.primaryUrl, { signal: AbortSignal.timeout(4500) });
    if (res.ok) {
      const parsed = parseLiturgyV2Payload(await res.json());
      if (parsed) return parsed;
    }
  } catch {
    // try fallback
  }

  // 2) Fallback: API Liturgia Diária Vercel (CNBB)
  try {
    const res = await fetch(urls.fallbackUrl, { signal: AbortSignal.timeout(4500) });
    if (res.ok) {
      const parsed = parseLiturgyVercelPayload(await res.json());
      if (parsed) return parsed;
    }
  } catch {
    // fallback to static db.dailyWord
  }

  return null;
}

async function getSyncedDailyWord(fallback: DailyWord): Promise<DailyWord> {
  if (process.env.NODE_ENV === 'test') {
    return fallback;
  }

  const ymd = getRecifeTodayYmd();
  const cached = DAILY_WORD_CACHE.get(ymd);
  if (cached) return cached;

  let pending = DAILY_WORD_IN_FLIGHT.get(ymd);
  if (!pending) {
    pending = fetchDailyWordFromLiturgyApis(ymd).finally(() => {
      DAILY_WORD_IN_FLIGHT.delete(ymd);
    });
    DAILY_WORD_IN_FLIGHT.set(ymd, pending);
  }

  const fetched = await pending;
  if (fetched) {
    DAILY_WORD_CACHE.clear();
    DAILY_WORD_CACHE.set(ymd, fetched);
    return fetched;
  }

  return fallback;
}

export function extractYouTubeId(input?: string): string {
  if (!input) return '';
  const trimmed = input.trim();
  if (/^[a-zA-Z0-9_-]{11}$/.test(trimmed)) return trimmed;
  const match =
    trimmed.match(/[?&]v=([a-zA-Z0-9_-]{11})/) ||
    trimmed.match(/youtu\.be\/([a-zA-Z0-9_-]{11})/) ||
    trimmed.match(/youtube\.com\/(?:embed|live|shorts)\/([a-zA-Z0-9_-]{11})/);
  return match?.[1] || '';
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

export function classifyPlayerResponse(
  playerResponse: any,
  fallbackTitle: string,
  activeLiveId?: string,
  videoId?: string,
  now = new Date()
): {
  status: StreamStatus;
  title?: string;
  scheduledDate?: string;
  scheduledTime?: string;
  confirmedPast?: boolean;
} {
  const videoDetails = playerResponse?.videoDetails || {};
  const playabilityStatus = playerResponse?.playabilityStatus || {};
  const liveBroadcastDetails =
    playerResponse?.microformat?.playerMicroformatRenderer?.liveBroadcastDetails || {};

  const title: string =
    (typeof videoDetails.title === 'string' && videoDetails.title.trim()) || fallbackTitle;
  const titleParsed = parseDateFromTitle(title, now);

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
    Boolean(activeLiveId && videoId && activeLiveId === videoId);

  if (isLive) {
    return { status: 'live', title, scheduledDate, scheduledTime };
  }

  const isUpcoming =
    playabilityStatus.status === 'LIVE_STREAM_OFFLINE' ||
    videoDetails.isUpcoming === true ||
    (videoDetails.isLiveContent === true &&
      lengthSeconds === 0 &&
      !liveBroadcastDetails.endTimestamp);

  if (isUpcoming) {
    return { status: 'upcoming', title, scheduledDate, scheduledTime };
  }

  const confirmedPast =
    playabilityStatus.status === 'OK' &&
    (lengthSeconds > 0 || Boolean(liveBroadcastDetails.endTimestamp));

  if (!confirmedPast && scheduledDate && scheduledDate >= getRecifeTodayYmd(now)) {
    return { status: 'upcoming', title, scheduledDate, scheduledTime };
  }

  return {
    status: 'past',
    title,
    scheduledDate,
    scheduledTime,
    confirmedPast,
  };
}

export async function classifyYouTubeVideo(
  videoId: string,
  rssEntry: { title: string; pubDate: string; link: string; thumbnail: string },
  activeLiveId?: string
): Promise<StreamItem> {
  const cached = YT_VIDEO_META_CACHE.get(videoId);
  if (
    cached &&
    cached.status === 'past' &&
    Date.now() - cached.cachedAt < YT_PAST_META_TTL_MS &&
    activeLiveId !== videoId
  ) {
    return {
      id: videoId,
      videoId,
      title: cached.title || rssEntry.title,
      thumbnail: rssEntry.thumbnail,
      link: rssEntry.link,
      pubDate: cached.pubDate || rssEntry.pubDate,
      status: 'past',
      statusOverride: 'auto',
      scheduledDate: cached.scheduledDate,
      scheduledTime: cached.scheduledTime,
      isLive: false,
      isUpcoming: false,
      source: 'youtube',
    };
  }

  try {
    const res = await fetch(`https://www.youtube.com/watch?v=${encodeURIComponent(videoId)}`, {
      signal: AbortSignal.timeout(4500),
      headers: {
        Cookie: 'SOCS=CAI;',
        'Accept-Language': 'pt-BR,pt;q=0.9',
        'User-Agent':
          'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Safari/537.36',
      },
    });
    if (!res.ok) throw new Error(`watch HTTP ${res.status}`);
    const html = await res.text();
    const playerResponse = extractJsonAfterMarker(html, 'ytInitialPlayerResponse');

    if (playerResponse) {
      const classified = classifyPlayerResponse(
        playerResponse,
        rssEntry.title,
        activeLiveId,
        videoId
      );
      if (classified.confirmedPast && classified.status === 'past') {
        YT_VIDEO_META_CACHE.set(videoId, {
          status: 'past',
          title: classified.title,
          scheduledDate: classified.scheduledDate,
          scheduledTime: classified.scheduledTime,
          pubDate: rssEntry.pubDate,
          cachedAt: Date.now(),
        });
      }
      return {
        id: videoId,
        videoId,
        title: classified.title || rssEntry.title,
        thumbnail: rssEntry.thumbnail,
        link: rssEntry.link,
        pubDate: rssEntry.pubDate,
        status: classified.status,
        statusOverride: 'auto',
        scheduledDate: classified.scheduledDate,
        scheduledTime: classified.scheduledTime,
        isLive: classified.status === 'live',
        isUpcoming: classified.status === 'upcoming',
        source: 'youtube',
      };
    }

    // Fallback regex checks if JSON extraction didn't yield an object
    const isLiveHtml =
      /"isLive"\s*:\s*true/.test(html) ||
      /"isLiveNow"\s*:\s*true/.test(html) ||
      activeLiveId === videoId;
    const isUpcomingHtml =
      /"status"\s*:\s*"LIVE_STREAM_OFFLINE"/.test(html) || /"isUpcoming"\s*:\s*true/.test(html);
    const titleInfo = parseDateFromTitle(rssEntry.title);
    const status: StreamStatus = isLiveHtml
      ? 'live'
      : isUpcomingHtml ||
          (titleInfo.scheduledDate && titleInfo.scheduledDate >= getRecifeTodayYmd())
        ? 'upcoming'
        : 'past';
    return {
      id: videoId,
      videoId,
      title: rssEntry.title,
      thumbnail: rssEntry.thumbnail,
      link: rssEntry.link,
      pubDate: rssEntry.pubDate,
      status,
      statusOverride: 'auto',
      scheduledDate: titleInfo.scheduledDate,
      scheduledTime: titleInfo.scheduledTime,
      isLive: status === 'live',
      isUpcoming: status === 'upcoming',
      source: 'youtube',
    };
  } catch {
    // Safety net: if watch fetch fails/times out, check title date before defaulting to past
    const titleInfo = parseDateFromTitle(rssEntry.title);
    const status: StreamStatus =
      activeLiveId === videoId
        ? 'live'
        : titleInfo.scheduledDate && titleInfo.scheduledDate >= getRecifeTodayYmd()
          ? 'upcoming'
          : 'past';
    return {
      id: videoId,
      videoId,
      title: rssEntry.title,
      thumbnail: rssEntry.thumbnail,
      link: rssEntry.link,
      pubDate: rssEntry.pubDate,
      status,
      statusOverride: 'auto',
      scheduledDate: titleInfo.scheduledDate,
      scheduledTime: titleInfo.scheduledTime,
      isLive: status === 'live',
      isUpcoming: status === 'upcoming',
      source: 'youtube',
    };
  }
}

async function detectActiveYouTubeLive(channelId: string): Promise<StreamItem | null> {
  try {
    const res = await fetch(
      `https://www.youtube.com/channel/${encodeURIComponent(channelId)}/live`,
      {
        signal: AbortSignal.timeout(5000),
        headers: {
          Cookie: 'SOCS=CAI;',
          'User-Agent':
            'Mozilla/5.0 (Linux; Android 13) AppleWebKit/537.36 Chrome/126.0.0.0 Mobile Safari/537.36',
          'Accept-Language': 'pt-BR,pt;q=0.9',
        },
      }
    );
    if (!res.ok) return null;
    const html = await res.text();
    const isLive = /"isLive"\s*:\s*true/.test(html);
    if (!isLive) return null;
    const vidMatch = html.match(/"videoId"\s*:\s*"([a-zA-Z0-9_-]{11})"/);
    if (!vidMatch) return null;
    const videoId = vidMatch[1];
    const titleMatch = html.match(/<title>(.*?)<\/title>/i);
    const rawTitle =
      titleMatch?.[1]?.replace(/\s*-\s*YouTube\s*$/i, '').trim() ||
      'Transmissão Ao Vivo — Paróquia N. Sra. do Bom Conselho';
    const titleInfo = parseDateFromTitle(rawTitle);
    return {
      id: videoId,
      videoId,
      title: rawTitle,
      pubDate: new Date().toISOString(),
      thumbnail: `https://i.ytimg.com/vi/${videoId}/hqdefault.jpg`,
      link: `https://www.youtube.com/watch?v=${videoId}`,
      status: 'live',
      statusOverride: 'auto',
      scheduledDate: titleInfo.scheduledDate || getRecifeTodayYmd(),
      scheduledTime: titleInfo.scheduledTime,
      isLive: true,
      isUpcoming: false,
      source: 'youtube',
    };
  } catch {
    return null;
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

function normalizeBingo(raw?: Partial<BingoState>): BingoState {
  const seen = new Set<number>();
  const calledNumbers: number[] = [];
  if (Array.isArray(raw?.calledNumbers)) {
    for (const n of raw.calledNumbers) {
      const num = Number(n);
      if (Number.isInteger(num) && num >= 1 && num <= 90 && !seen.has(num)) {
        seen.add(num);
        calledNumbers.push(num);
      }
    }
  }
  const lastNumber =
    calledNumbers.length > 0 ? calledNumbers[calledNumbers.length - 1] : null;
  return {
    active: Boolean(raw?.active),
    title:
      typeof raw?.title === 'string' && raw.title.trim()
        ? raw.title.trim()
        : DEFAULT_BINGO_STATE.title,
    prize: typeof raw?.prize === 'string' ? raw.prize.trim() : '',
    calledNumbers,
    lastNumber,
    startedAt: typeof raw?.startedAt === 'string' ? raw.startedAt : undefined,
    updatedAt: typeof raw?.updatedAt === 'string' ? raw.updatedAt : '',
  };
}

function normalizeDb(parsed: Partial<ParishDatabase>): ParishDatabase {
  return {
    ...DEFAULT_PARISH_DB,
    ...parsed,
    settings: { ...DEFAULT_PARISH_DB.settings, ...(parsed.settings || {}) },
    dailyWord: { ...DEFAULT_PARISH_DB.dailyWord, ...(parsed.dailyWord || {}) },
    missas: Array.isArray(parsed.missas) ? parsed.missas : DEFAULT_PARISH_DB.missas,
    eventos: Array.isArray(parsed.eventos) ? parsed.eventos : DEFAULT_PARISH_DB.eventos,
    avisos: Array.isArray(parsed.avisos) ? parsed.avisos : DEFAULT_PARISH_DB.avisos,
    intencoes: Array.isArray(parsed.intencoes) ? parsed.intencoes : DEFAULT_PARISH_DB.intencoes,
    galeria: Array.isArray(parsed.galeria) ? parsed.galeria : DEFAULT_PARISH_DB.galeria,
    catequese: Array.isArray(parsed.catequese) ? parsed.catequese : DEFAULT_PARISH_DB.catequese,
    pastorais: Array.isArray(parsed.pastorais) ? parsed.pastorais : DEFAULT_PARISH_DB.pastorais,
    streams: Array.isArray(parsed.streams) ? parsed.streams : [],
    inscricoes: Array.isArray(parsed.inscricoes) ? parsed.inscricoes : [],
    bingo: normalizeBingo(parsed.bingo),
  };
}

function filterPublicDb(db: ParishDatabase): ParishDatabase {
  return {
    ...db,
    missas: db.missas.filter((m) => m.ativo !== false && m.hidden !== true),
    eventos: db.eventos.filter((e) => e.ativo !== false && e.hidden !== true),
    avisos: db.avisos.filter((a) => a.ativo !== false && a.hidden !== true),
    intencoes: db.intencoes.filter((i) => i.aprovado !== false && i.hidden !== true),
    galeria: db.galeria
      .filter((g) => g.ativo !== false && g.hidden !== true)
      .map((g) => ({
        ...g,
        fotos: (g.fotos || []).filter((f) => f.hidden !== true),
      })),
    catequese: db.catequese.filter((c) => c.ativo !== false && c.hidden !== true),
    pastorais: db.pastorais.filter((p) => p.ativo !== false && p.hidden !== true),
    streams: (db.streams || []).filter((s) => s.hidden !== true),
    inscricoes: [],
  };
}

function isPlainObject(val: unknown): val is Record<string, any> {
  return typeof val === 'object' && val !== null && !Array.isArray(val);
}

function mergeStreamsWithOverrides(
  rawItems: StreamItem[],
  db: ParishDatabase,
  includeHidden: boolean
): { live: StreamItem[]; upcoming: StreamItem[]; past: StreamItem[]; items: StreamItem[] } {
  const dbStreams = Array.isArray(db.streams) ? db.streams : [];
  const overrideMap = new Map<string, StreamItem>();
  for (const s of dbStreams) {
    if (s.videoId) overrideMap.set(s.videoId, s);
    if (s.id) overrideMap.set(s.id, s);
  }

  const liveVideoId = extractYouTubeId(db.settings.liveVideoUrl);
  const mergedMap = new Map<string, StreamItem>();

  for (const raw of rawItems) {
    const key = raw.videoId || raw.id;
    const override = overrideMap.get(raw.videoId) || overrideMap.get(raw.id);

    let effectiveStatus: StreamStatus = raw.status || 'past';
    if (override?.statusOverride && override.statusOverride !== 'auto') {
      effectiveStatus = override.statusOverride;
    } else if (liveVideoId && key === liveVideoId) {
      effectiveStatus = 'live';
    }

    const item: StreamItem = {
      ...raw,
      title: override?.title?.trim() ? override.title.trim() : raw.title,
      description:
        override?.description !== undefined ? override.description : raw.description,
      thumbnail: override?.thumbnail?.trim() ? override.thumbnail.trim() : raw.thumbnail,
      scheduledDate: override?.scheduledDate?.trim()
        ? override.scheduledDate.trim()
        : raw.scheduledDate,
      scheduledTime: override?.scheduledTime?.trim()
        ? override.scheduledTime.trim()
        : raw.scheduledTime,
      statusOverride: override?.statusOverride || raw.statusOverride || 'auto',
      status: effectiveStatus,
      isLive: effectiveStatus === 'live',
      isUpcoming: effectiveStatus === 'upcoming',
      hidden: Boolean(override?.hidden),
      manual: Boolean(override?.manual),
      source: override?.manual ? 'manual' : raw.source || 'youtube',
    };

    mergedMap.set(key, item);
  }

  // If liveVideoUrl points to a video not yet in rawItems, synthesize it
  if (liveVideoId && !mergedMap.has(liveVideoId)) {
    const override = overrideMap.get(liveVideoId);
    const effectiveStatus: StreamStatus =
      override?.statusOverride && override.statusOverride !== 'auto'
        ? override.statusOverride
        : 'live';
    mergedMap.set(liveVideoId, {
      id: liveVideoId,
      videoId: liveVideoId,
      title: override?.title?.trim() || 'Transmissão Ao Vivo — Igreja Matriz',
      description: override?.description,
      thumbnail:
        override?.thumbnail?.trim() || `https://i.ytimg.com/vi/${liveVideoId}/hqdefault.jpg`,
      link: `https://www.youtube.com/watch?v=${liveVideoId}`,
      pubDate: override?.pubDate || new Date().toISOString(),
      status: effectiveStatus,
      statusOverride: override?.statusOverride || 'live',
      scheduledDate: override?.scheduledDate || getRecifeTodayYmd(),
      scheduledTime: override?.scheduledTime,
      isLive: effectiveStatus === 'live',
      isUpcoming: effectiveStatus === 'upcoming',
      hidden: Boolean(override?.hidden),
      manual: Boolean(override?.manual),
      source: override?.manual ? 'manual' : 'youtube',
    });
  }

  // Merge manual / admin-added db.streams entries not already in rawItems
  for (const s of dbStreams) {
    const key = s.videoId || s.id;
    if (!key || mergedMap.has(key)) continue;
    const effectiveStatus: StreamStatus =
      s.statusOverride && s.statusOverride !== 'auto'
        ? s.statusOverride
        : s.status || 'upcoming';
    const vid = s.videoId || extractYouTubeId(s.link) || s.id;
    mergedMap.set(key, {
      ...s,
      id: s.id || key,
      videoId: vid,
      thumbnail: s.thumbnail || (vid ? `https://i.ytimg.com/vi/${vid}/hqdefault.jpg` : ''),
      link: s.link || (vid ? `https://www.youtube.com/watch?v=${vid}` : ''),
      pubDate: s.pubDate || new Date().toISOString(),
      status: effectiveStatus,
      statusOverride: s.statusOverride || 'auto',
      isLive: effectiveStatus === 'live',
      isUpcoming: effectiveStatus === 'upcoming',
      hidden: Boolean(s.hidden),
      manual: s.manual ?? true,
      source: s.source || (s.manual ? 'manual' : 'youtube'),
    });
  }

  const all = Array.from(mergedMap.values()).filter((item) =>
    includeHidden ? true : item.hidden !== true
  );

  const live = all.filter((i) => i.status === 'live');
  const upcoming = all
    .filter((i) => i.status === 'upcoming')
    .sort((a, b) => {
      const da = a.scheduledDate || a.pubDate || '';
      const dbStr = b.scheduledDate || b.pubDate || '';
      return da.localeCompare(dbStr);
    });
  const past = all
    .filter((i) => i.status === 'past')
    .sort((a, b) => (b.pubDate || '').localeCompare(a.pubDate || ''));

  return {
    live,
    upcoming,
    past,
    items: [...live, ...upcoming, ...past],
  };
}

export interface CreateAppOptions {
  dataDir?: string;
  uploadsDir?: string;
  adminPin?: string;
}

export function createApp(options?: CreateAppOptions): Express {
  const dataDir =
    options?.dataDir || process.env.PNSBC_DATA_DIR || path.join(process.cwd(), 'data');
  const uploadsDir =
    options?.uploadsDir || process.env.PNSBC_UPLOADS_DIR || path.join(process.cwd(), 'uploads');
  const adminPin = options?.adminPin || process.env.ADMIN_PIN || 'pnsbc2026';
  const dbPath = path.join(dataDir, 'parish-db.json');

  let ytCache: { channelId: string; rawItems: StreamItem[]; fetchedAt: number } | null = null;
  const bingoSseClients = new Set<Response>();
  const parishSseClients = new Set<Response>();

  function broadcastBingo(bingo: BingoState) {
    const payload = `data: ${JSON.stringify(bingo)}\n\n`;
    for (const client of bingoSseClients) {
      try {
        client.write(payload);
      } catch {
        bingoSseClients.delete(client);
      }
    }
  }

  function broadcastParishUpdate(updatedAt: string) {
    const payload = `data: ${JSON.stringify({ updatedAt })}\n\n`;
    for (const client of parishSseClients) {
      try {
        client.write(payload);
      } catch {
        parishSseClients.delete(client);
      }
    }
  }

  function ensureDirs() {
    if (!fs.existsSync(dataDir)) fs.mkdirSync(dataDir, { recursive: true });
    if (!fs.existsSync(uploadsDir)) fs.mkdirSync(uploadsDir, { recursive: true });
  }

  function readDb(): ParishDatabase {
    ensureDirs();
    if (!fs.existsSync(dbPath)) {
      const initial = normalizeDb(DEFAULT_PARISH_DB);
      writeDb(initial);
      return initial;
    }
    try {
      const raw = fs.readFileSync(dbPath, 'utf-8');
      const parsed = JSON.parse(raw) as Partial<ParishDatabase>;
      return normalizeDb(parsed);
    } catch (err) {
      console.error('Error reading parish-db.json, falling back to default:', err);
      return normalizeDb(DEFAULT_PARISH_DB);
    }
  }

  function writeDb(db: ParishDatabase): ParishDatabase {
    ensureDirs();
    const updated: ParishDatabase = {
      ...normalizeDb(db),
      updatedAt: new Date().toISOString(),
    };
    const tmpPath = `${dbPath}.tmp-${process.pid}-${Math.random().toString(36).slice(2, 7)}`;
    fs.writeFileSync(tmpPath, JSON.stringify(updated, null, 2), 'utf-8');
    fs.renameSync(tmpPath, dbPath);
    broadcastParishUpdate(updated.updatedAt);
    return updated;
  }

  function invalidateYtCache() {
    ytCache = null;
  }

  async function discoverRawYouTube(
    channelId: string,
    forceRefresh = false
  ): Promise<{ rawItems: StreamItem[]; fallback?: boolean }> {
    if (
      !forceRefresh &&
      ytCache &&
      ytCache.channelId === channelId &&
      Date.now() - ytCache.fetchedAt < YT_CACHE_MS
    ) {
      return { rawItems: ytCache.rawItems };
    }

    try {
      const [liveDetected, rssEntries] = await Promise.all([
        detectActiveYouTubeLive(channelId),
        fetch(
          `https://www.youtube.com/feeds/videos.xml?channel_id=${encodeURIComponent(channelId)}`,
          { signal: AbortSignal.timeout(6000) }
        ).then(async (response) => {
          if (!response.ok) throw new Error(`YouTube RSS HTTP ${response.status}`);
          const xml = await response.text();
          const parsed = await parseStringPromise(xml);
          const entries = parsed?.feed?.entry || [];
          return entries.slice(0, 15).map((entry: any) => {
            const videoId = String(entry['yt:videoId']?.[0] || '').trim();
            return {
              videoId,
              title: String(entry.title?.[0] || 'Transmissão Paroquial'),
              pubDate: String(entry.published?.[0] || new Date().toISOString()),
              thumbnail: `https://i.ytimg.com/vi/${videoId}/hqdefault.jpg`,
              link: `https://www.youtube.com/watch?v=${videoId}`,
            };
          });
        }),
      ]);

      const validEntries = rssEntries.filter((e: any) => Boolean(e.videoId));
      const classifiedRss = await runWithConcurrency(
        validEntries,
        YT_WATCH_CONCURRENCY,
        (entry: any) => classifyYouTubeVideo(entry.videoId, entry, liveDetected?.videoId)
      );

      const rawItems: StreamItem[] = [];
      const seen = new Set<string>();

      if (liveDetected && !seen.has(liveDetected.videoId)) {
        seen.add(liveDetected.videoId);
        rawItems.push(liveDetected);
      }

      for (const item of classifiedRss) {
        if (item.videoId && !seen.has(item.videoId)) {
          seen.add(item.videoId);
          rawItems.push(item);
        }
      }

      ytCache = { channelId, rawItems, fetchedAt: Date.now() };
      return { rawItems };
    } catch (err) {
      console.warn(
        'YouTube feed unavailable, returning cached/fallback videos:',
        (err as Error).message
      );
      return {
        rawItems: ytCache?.rawItems?.length ? ytCache.rawItems : FALLBACK_YOUTUBE_VIDEOS,
        fallback: true,
      };
    }
  }

  ensureDirs();
  readDb();

  const ALLOWED_IMAGE_MIME_TYPES = new Set([
    'image/jpeg',
    'image/png',
    'image/webp',
    'image/gif',
  ]);
  const ALLOWED_IMAGE_EXTS = new Set(['.jpg', '.jpeg', '.png', '.webp', '.gif']);

  const storage = multer.diskStorage({
    destination: (_req, _file, cb) => {
      ensureDirs();
      cb(null, uploadsDir);
    },
    filename: (_req, file, cb) => {
      const ext = path.extname(file.originalname || '').toLowerCase();
      const safeExt = ALLOWED_IMAGE_EXTS.has(ext) ? ext : '.jpg';
      const safeName = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}${safeExt}`;
      cb(null, safeName);
    },
  });

  const upload = multer({
    storage,
    limits: { fileSize: 8 * 1024 * 1024 },
    fileFilter: (_req, file, cb) => {
      const mime = (file.mimetype || '').toLowerCase();
      const ext = path.extname(file.originalname || '').toLowerCase();
      if (!ALLOWED_IMAGE_MIME_TYPES.has(mime) || !ALLOWED_IMAGE_EXTS.has(ext)) {
        return cb(
          new Error('Formato de imagem inválido. Envie apenas JPG, PNG, WEBP ou GIF.')
        );
      }
      cb(null, true);
    },
  });
  const uploadSingle = upload.single('image');

  function requireAdmin(req: Request, res: Response, next: NextFunction) {
    const pin = req.headers['x-admin-pin'];
    if (!pin || pin !== adminPin) {
      return res.status(401).json({ error: 'Senha administrativa inválida.' });
    }
    next();
  }

  const app = express();
  app.use(cors());
  app.use(express.json({ limit: '5mb' }));
  app.use('/uploads', express.static(uploadsDir));
  app.use('/parish-photos', express.static(path.join(process.cwd(), 'public', 'parish-photos')));

  // Public Health
  app.get('/api/health', (_req, res) => {
    const db = readDb();
    res.json({ ok: true, updatedAt: db.updatedAt });
  });

  // Public daily word (synchronized by server date in America/Recife)
  app.get('/api/daily-word', async (_req, res) => {
    const db = readDb();
    const ymd = getRecifeTodayYmd();
    const dailyWord = await getSyncedDailyWord(db.dailyWord);
    res.json({ date: ymd, ...dailyWord });
  });

  // Public parish data (all hidden/inactive items filtered out)
  app.get('/api/parish', async (_req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    const db = readDb();
    const dailyWord = await getSyncedDailyWord(db.dailyWord);
    res.json(filterPublicDb({ ...db, dailyWord }));
  });

  // Real-time SSE stream for parish data updates while app is open
  app.get('/api/parish/stream', (req, res) => {
    res.setHeader('Content-Type', 'text/event-stream; charset=utf-8');
    res.setHeader('Cache-Control', 'no-cache, no-transform');
    res.setHeader('Connection', 'keep-alive');
    res.flushHeaders?.();

    const db = readDb();
    res.write(`data: ${JSON.stringify({ updatedAt: db.updatedAt })}\n\n`);

    parishSseClients.add(res);
    const keepAlive = setInterval(() => {
      try {
        res.write(': ping\n\n');
      } catch {
        clearInterval(keepAlive);
        parishSseClients.delete(res);
      }
    }, 20000);

    req.on('close', () => {
      clearInterval(keepAlive);
      parishSseClients.delete(res);
    });
  });

  // Public prayer intention submission
  app.post('/api/intentions', (req, res) => {
    const { texto, tipo, solicitante, anonimo, mostrarNome, duracaoDias } = req.body || {};
    if (!texto || typeof texto !== 'string' || !texto.trim()) {
      return res.status(400).json({ error: 'Informe o texto da intenção.' });
    }
    const parsedDays = Number(duracaoDias);
    const safeDays = Number.isFinite(parsedDays)
      ? Math.min(30, Math.max(1, Math.round(parsedDays)))
      : 7;

    const isAnonymous = anonimo === true || mostrarNome === false;
    const cleanName = typeof solicitante === 'string' ? solicitante.trim() : '';
    const publicSolicitante = isAnonymous
      ? 'Anônimo'
      : cleanName || 'Fiel da Paróquia';

    const db = readDb();
    const today = new Date();
    const endDate = new Date(today.getTime() + safeDays * 24 * 60 * 60 * 1000);
    const newItem: IntencaoItem = {
      id: `i-${Date.now()}`,
      texto: texto.trim(),
      tipo: tipo || 'Geral',
      solicitante: publicSolicitante,
      anonimo: isAnonymous,
      duracaoDias: safeDays,
      origem: 'app',
      inicio: today.toISOString().slice(0, 10),
      fim: endDate.toISOString().slice(0, 10),
      aprovado: db.settings.requireIntentionApproval ? false : true,
      hidden: false,
    };
    db.intencoes = [newItem, ...db.intencoes];
    writeDb(db);
    res.status(201).json(newItem);
  });

  // Public registration submission (Catequese, Cursos, Avisos, Eventos, Pastorais)
  app.post('/api/inscricoes', (req, res) => {
    const {
      nome,
      sobrenome,
      telefone,
      origem,
      referenciaId,
      referenciaTitulo,
      observacao,
    } = req.body || {};

    const cleanNome = typeof nome === 'string' ? nome.trim() : '';
    const cleanSobrenome = typeof sobrenome === 'string' ? sobrenome.trim() : '';
    const cleanTelefone = typeof telefone === 'string' ? telefone.trim() : '';
    const phoneDigits = cleanTelefone.replace(/\D/g, '');

    if (!cleanNome) {
      return res.status(400).json({ error: 'Informe o seu nome.' });
    }
    if (!cleanSobrenome) {
      return res.status(400).json({ error: 'Informe o seu sobrenome.' });
    }
    if (phoneDigits.length < 8) {
      return res.status(400).json({ error: 'Informe um número de telefone válido.' });
    }

    const validOrigens = new Set([
      'Catequese',
      'Curso',
      'Aviso',
      'Evento',
      'Pastoral',
      'Outro',
    ]);
    const safeOrigem = validOrigens.has(origem) ? origem : 'Outro';
    const cleanRefTitulo =
      typeof referenciaTitulo === 'string' && referenciaTitulo.trim()
        ? referenciaTitulo.trim()
        : safeOrigem;

    const db = readDb();
    const newItem: InscricaoItem = {
      id: `ins-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      nome: cleanNome,
      sobrenome: cleanSobrenome,
      telefone: cleanTelefone,
      origem: safeOrigem,
      referenciaId: typeof referenciaId === 'string' ? referenciaId.trim() : undefined,
      referenciaTitulo: cleanRefTitulo,
      observacao: typeof observacao === 'string' && observacao.trim() ? observacao.trim() : undefined,
      status: 'pendente',
      criadoEm: new Date().toISOString(),
    };

    db.inscricoes = [newItem, ...(db.inscricoes || [])];
    writeDb(db);
    res.status(201).json(newItem);
  });

  // Public YouTube discovery + dynamic admin overrides/manual streams
  app.get('/api/youtube', async (_req, res) => {
    const db = readDb();
    const channelId = db.settings.youtubeChannelId || DEFAULT_CHANNEL_ID;
    const { rawItems, fallback } = await discoverRawYouTube(channelId, false);
    const merged = mergeStreamsWithOverrides(rawItems, db, false);
    res.json({
      channelId,
      live: merged.live,
      upcoming: merged.upcoming,
      past: merged.past,
      items: merged.items,
      ...(fallback ? { fallback: true } : {}),
    });
  });

  // Admin Login
  app.post('/api/admin/login', (req, res) => {
    const { pin } = req.body || {};
    if (pin === adminPin) {
      return res.json({ ok: true });
    }
    return res.status(401).json({ error: 'Senha incorreta.' });
  });

  // Admin full DB read (strips author name from app-submitted intentions)
  app.get('/api/admin/parish', requireAdmin, (_req, res) => {
    const db = readDb();
    res.json({
      ...db,
      intencoes: db.intencoes.map((item) => {
        if (item.origem === 'app') {
          const { solicitante: _omit, ...rest } = item;
          return rest;
        }
        return item;
      }),
    });
  });

  // Admin full/partial DB update with payload validation
  app.put('/api/admin/parish', requireAdmin, (req, res) => {
    const payload = req.body;
    if (!isPlainObject(payload)) {
      return res.status(400).json({ error: 'Payload inválido: esperado objeto JSON.' });
    }

    const arrayFields = [
      'missas',
      'eventos',
      'avisos',
      'intencoes',
      'galeria',
      'catequese',
      'pastorais',
      'streams',
    ] as const;

    for (const field of arrayFields) {
      if (payload[field] !== undefined && !Array.isArray(payload[field])) {
        return res.status(400).json({ error: `Campo '${field}' deve ser um array.` });
      }
    }

    if (payload.settings !== undefined && !isPlainObject(payload.settings)) {
      return res.status(400).json({ error: "Campo 'settings' deve ser um objeto." });
    }
    if (payload.dailyWord !== undefined && !isPlainObject(payload.dailyWord)) {
      return res.status(400).json({ error: "Campo 'dailyWord' deve ser um objeto." });
    }

    const current = readDb();
    const nextSettings = payload.settings
      ? { ...current.settings, ...payload.settings }
      : current.settings;

    if (
      nextSettings.youtubeChannelId !== current.settings.youtubeChannelId ||
      nextSettings.liveVideoUrl !== current.settings.liveVideoUrl
    ) {
      invalidateYtCache();
    }

    const nextDb: ParishDatabase = {
      ...current,
      ...payload,
      settings: nextSettings,
      dailyWord: payload.dailyWord
        ? { ...current.dailyWord, ...payload.dailyWord }
        : current.dailyWord,
      streams: payload.streams !== undefined ? payload.streams : current.streams,
    };

    const saved = writeDb(nextDb);
    res.json(saved);
  });

  // Admin reset to defaults
  app.post('/api/admin/reset', requireAdmin, (_req, res) => {
    invalidateYtCache();
    const saved = writeDb(DEFAULT_PARISH_DB);
    res.json(saved);
  });

  // Admin image upload
  app.post('/api/admin/upload', requireAdmin, (req, res) => {
    uploadSingle(req, res, (err: any) => {
      if (err) {
        if (err instanceof multer.MulterError && err.code === 'LIMIT_FILE_SIZE') {
          return res.status(413).json({ error: 'Arquivo excede o limite máximo de 8 MB.' });
        }
        return res.status(400).json({ error: err?.message || 'Erro no envio da imagem.' });
      }
      if (!req.file) {
        return res.status(400).json({ error: 'Nenhum arquivo enviado.' });
      }
      return res.json({ url: `/uploads/${req.file.filename}` });
    });
  });

  // Admin list available local photos (/parish-photos/* and /uploads/*)
  app.get('/api/admin/local-photos', requireAdmin, (_req, res) => {
    const parishPhotosDir = path.join(process.cwd(), 'public', 'parish-photos');
    const parishPhotos = fs.existsSync(parishPhotosDir)
      ? fs
          .readdirSync(parishPhotosDir)
          .filter((f) => /\.(jpe?g|png|webp|gif)$/i.test(f))
          .sort()
          .map((f) => `/parish-photos/${f}`)
      : [];

    const uploads = fs.existsSync(uploadsDir)
      ? fs
          .readdirSync(uploadsDir)
          .filter((f) => /\.(jpe?g|png|webp|gif)$/i.test(f))
          .sort()
          .map((f) => `/uploads/${f}`)
      : [];

    res.json({
      parishPhotos,
      uploads,
      photos: [...parishPhotos, ...uploads],
    });
  });

  // Admin YouTube list (including hidden streams + override metadata)
  app.get('/api/admin/youtube', requireAdmin, async (_req, res) => {
    const db = readDb();
    const channelId = db.settings.youtubeChannelId || DEFAULT_CHANNEL_ID;
    const { rawItems, fallback } = await discoverRawYouTube(channelId, false);
    const merged = mergeStreamsWithOverrides(rawItems, db, true);
    res.json({
      channelId,
      live: merged.live,
      upcoming: merged.upcoming,
      past: merged.past,
      items: merged.items,
      ...(fallback ? { fallback: true } : {}),
    });
  });

  // Admin force YouTube sync
  app.post('/api/admin/youtube/sync', requireAdmin, async (_req, res) => {
    const db = readDb();
    const channelId = db.settings.youtubeChannelId || DEFAULT_CHANNEL_ID;
    invalidateYtCache();
    YT_VIDEO_META_CACHE.clear();
    const { rawItems, fallback } = await discoverRawYouTube(channelId, true);
    const merged = mergeStreamsWithOverrides(rawItems, db, true);
    res.json({
      channelId,
      live: merged.live,
      upcoming: merged.upcoming,
      past: merged.past,
      items: merged.items,
      ...(fallback ? { fallback: true } : {}),
    });
  });

  // Admin Streams CRUD
  app.post('/api/admin/streams', requireAdmin, (req, res) => {
    const body = req.body;
    if (!isPlainObject(body)) {
      return res.status(400).json({ error: 'Payload inválido.' });
    }
    const rawLinkOrId = String(body.videoId || body.link || body.url || body.id || '').trim();
    const extractedId = extractYouTubeId(rawLinkOrId);
    const videoId = extractedId || rawLinkOrId;
    if (!videoId) {
      return res.status(400).json({ error: 'Informe um ID ou link do YouTube válido.' });
    }

    const db = readDb();
    const streams = Array.isArray(db.streams) ? [...db.streams] : [];
    const statusOverride: StreamStatusOverride = body.statusOverride || body.status || 'upcoming';
    const effectiveStatus: StreamStatus =
      statusOverride === 'auto' ? body.status || 'upcoming' : statusOverride;
    const title = String(body.title || 'Transmissão Paroquial').trim();
    const titleParsed = parseDateFromTitle(title);

    const newItem: StreamItem = {
      id: String(body.id || videoId),
      videoId,
      title,
      description: typeof body.description === 'string' ? body.description : undefined,
      thumbnail:
        typeof body.thumbnail === 'string' && body.thumbnail.trim()
          ? body.thumbnail.trim()
          : `https://i.ytimg.com/vi/${videoId}/hqdefault.jpg`,
      link:
        typeof body.link === 'string' && body.link.trim()
          ? body.link.trim()
          : `https://www.youtube.com/watch?v=${videoId}`,
      pubDate: body.pubDate || new Date().toISOString(),
      status: effectiveStatus,
      statusOverride,
      scheduledDate: body.scheduledDate || titleParsed.scheduledDate,
      scheduledTime: body.scheduledTime || titleParsed.scheduledTime,
      isLive: effectiveStatus === 'live',
      isUpcoming: effectiveStatus === 'upcoming',
      hidden: Boolean(body.hidden),
      manual: body.manual ?? true,
      source: body.source || 'manual',
    };

    const existingIdx = streams.findIndex((s) => s.id === newItem.id || s.videoId === videoId);
    if (existingIdx >= 0) {
      streams[existingIdx] = { ...streams[existingIdx], ...newItem };
    } else {
      streams.unshift(newItem);
    }

    db.streams = streams;
    writeDb(db);
    res.status(201).json(newItem);
  });

  app.put('/api/admin/streams/:id', requireAdmin, (req, res) => {
    const body = req.body;
    if (!isPlainObject(body)) {
      return res.status(400).json({ error: 'Payload inválido.' });
    }
    const targetId = req.params.id;
    const db = readDb();
    const streams = Array.isArray(db.streams) ? [...db.streams] : [];
    const idx = streams.findIndex((s) => s.id === targetId || s.videoId === targetId);
    const existing = idx >= 0 ? streams[idx] : undefined;

    const videoId =
      extractYouTubeId(body.videoId || body.link) || existing?.videoId || targetId;
    const statusOverride: StreamStatusOverride =
      body.statusOverride !== undefined
        ? body.statusOverride
        : existing?.statusOverride || 'auto';
    const effectiveStatus: StreamStatus =
      statusOverride !== 'auto'
        ? statusOverride
        : body.status || existing?.status || 'past';

    const isManual =
      body.manual !== undefined ? Boolean(body.manual) : Boolean(existing?.manual);
    const resolvedTitle =
      body.title !== undefined
        ? String(body.title).trim()
        : existing?.title ?? (isManual ? 'Transmissão Paroquial' : '');

    const updated: StreamItem = {
      id: existing?.id || targetId,
      videoId,
      title: resolvedTitle,
      description:
        body.description !== undefined ? body.description : existing?.description,
      thumbnail:
        body.thumbnail !== undefined
          ? body.thumbnail
          : existing?.thumbnail || `https://i.ytimg.com/vi/${videoId}/hqdefault.jpg`,
      link:
        body.link !== undefined
          ? body.link
          : existing?.link || `https://www.youtube.com/watch?v=${videoId}`,
      pubDate: body.pubDate || existing?.pubDate || new Date().toISOString(),
      status: effectiveStatus,
      statusOverride,
      scheduledDate:
        body.scheduledDate !== undefined ? body.scheduledDate : existing?.scheduledDate,
      scheduledTime:
        body.scheduledTime !== undefined ? body.scheduledTime : existing?.scheduledTime,
      isLive: effectiveStatus === 'live',
      isUpcoming: effectiveStatus === 'upcoming',
      hidden: body.hidden !== undefined ? Boolean(body.hidden) : Boolean(existing?.hidden),
      manual: isManual,
      source: body.source || existing?.source || 'youtube',
    };

    if (idx >= 0) {
      streams[idx] = updated;
    } else {
      streams.unshift(updated);
    }

    db.streams = streams;
    writeDb(db);
    res.json(updated);
  });

  app.delete('/api/admin/streams/:id', requireAdmin, (req, res) => {
    const targetId = req.params.id;
    const db = readDb();
    const streams = Array.isArray(db.streams) ? db.streams : [];
    const next = streams.filter((s) => s.id !== targetId && s.videoId !== targetId);
    if (next.length === streams.length) {
      return res.status(404).json({ error: 'Transmissão não encontrada.' });
    }
    db.streams = next;
    writeDb(db);
    res.json({ ok: true, id: targetId });
  });

  // Admin Galeria nested Fotos CRUD
  app.post('/api/admin/galeria/:albumId/fotos', requireAdmin, (req, res) => {
    const body = req.body;
    if (!isPlainObject(body) || !body.url || typeof body.url !== 'string' || !body.url.trim()) {
      return res.status(400).json({ error: 'Informe a URL da foto.' });
    }
    const db = readDb();
    const albumIdx = db.galeria.findIndex((a) => a.id === req.params.albumId);
    if (albumIdx === -1) {
      return res.status(404).json({ error: 'Álbum não encontrado.' });
    }

    const newFoto: GaleriaFoto = {
      id: body.id || `f-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      url: body.url.trim(),
      legenda: typeof body.legenda === 'string' ? body.legenda.trim() : '',
      hidden: Boolean(body.hidden),
    };

    const album = { ...db.galeria[albumIdx] };
    album.fotos = [...(album.fotos || []), newFoto];
    if (!album.capa) album.capa = newFoto.url;
    db.galeria[albumIdx] = album;
    writeDb(db);
    res.status(201).json(newFoto);
  });

  app.put('/api/admin/galeria/:albumId/fotos/:fotoId', requireAdmin, (req, res) => {
    const body = req.body;
    if (!isPlainObject(body)) {
      return res.status(400).json({ error: 'Payload inválido.' });
    }
    const db = readDb();
    const albumIdx = db.galeria.findIndex((a) => a.id === req.params.albumId);
    if (albumIdx === -1) {
      return res.status(404).json({ error: 'Álbum não encontrado.' });
    }
    const album = { ...db.galeria[albumIdx] };
    const fotos = [...(album.fotos || [])];
    const fotoIdx = fotos.findIndex((f) => f.id === req.params.fotoId);
    if (fotoIdx === -1) {
      return res.status(404).json({ error: 'Foto não encontrada.' });
    }

    const updatedFoto: GaleriaFoto = {
      ...fotos[fotoIdx],
      ...body,
      id: req.params.fotoId,
    };
    fotos[fotoIdx] = updatedFoto;
    album.fotos = fotos;
    db.galeria[albumIdx] = album;
    writeDb(db);
    res.json(updatedFoto);
  });

  app.delete('/api/admin/galeria/:albumId/fotos/:fotoId', requireAdmin, (req, res) => {
    const db = readDb();
    const albumIdx = db.galeria.findIndex((a) => a.id === req.params.albumId);
    if (albumIdx === -1) {
      return res.status(404).json({ error: 'Álbum não encontrado.' });
    }
    const album = { ...db.galeria[albumIdx] };
    const fotos = album.fotos || [];
    const nextFotos = fotos.filter((f) => f.id !== req.params.fotoId);
    if (nextFotos.length === fotos.length) {
      return res.status(404).json({ error: 'Foto não encontrada.' });
    }
    album.fotos = nextFotos;
    db.galeria[albumIdx] = album;
    writeDb(db);
    res.json({ ok: true, id: req.params.fotoId });
  });

  // Admin generic resource collection CRUD
  app.post('/api/admin/:collection', requireAdmin, (req, res, next) => {
    const col = req.params.collection as CollectionName;
    if (!ALLOWED_COLLECTIONS.has(col)) return next();
    const body = req.body;
    if (!isPlainObject(body)) {
      return res.status(400).json({ error: 'Payload inválido.' });
    }

    const db = readDb();
    const list = [...(db[col] as any[])];
    const idPrefix = col.slice(0, 1);
    const id = String(
      body.id || `${idPrefix}-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`
    );

    const defaults: Record<string, any> =
      col === 'intencoes'
        ? { aprovado: body.aprovado ?? true, hidden: Boolean(body.hidden) }
        : col === 'galeria'
          ? { ativo: body.ativo ?? true, hidden: Boolean(body.hidden), fotos: body.fotos || [] }
          : { ativo: body.ativo ?? true, hidden: Boolean(body.hidden) };

    const created = {
      ...defaults,
      ...body,
      id,
    };

    db[col] = [...list, created] as any;
    writeDb(db);
    res.status(201).json(created);
  });

  app.put('/api/admin/:collection/:id', requireAdmin, (req, res, next) => {
    const col = req.params.collection as CollectionName;
    if (!ALLOWED_COLLECTIONS.has(col)) return next();
    const body = req.body;
    if (!isPlainObject(body)) {
      return res.status(400).json({ error: 'Payload inválido.' });
    }

    const db = readDb();
    const list = [...(db[col] as any[])];
    const idx = list.findIndex((item) => item.id === req.params.id);
    if (idx === -1) {
      return res.status(404).json({ error: 'Item não encontrado.' });
    }

    const updated = {
      ...list[idx],
      ...body,
      id: req.params.id,
      ...(col === 'intencoes' && list[idx]?.origem === 'app'
        ? {
            origem: 'app',
            solicitante: list[idx].solicitante,
          }
        : {}),
    };
    list[idx] = updated;
    db[col] = list as any;
    writeDb(db);
    if (col === 'intencoes' && updated.origem === 'app') {
      const { solicitante: _omit, ...sanitized } = updated;
      return res.json(sanitized);
    }
    res.json(updated);
  });

  app.delete('/api/admin/:collection/:id', requireAdmin, (req, res, next) => {
    const col = req.params.collection as CollectionName;
    if (!ALLOWED_COLLECTIONS.has(col)) return next();

    const db = readDb();
    const list = db[col] as any[];
    const nextList = list.filter((item) => item.id !== req.params.id);
    if (nextList.length === list.length) {
      return res.status(404).json({ error: 'Item não encontrado.' });
    }

    db[col] = nextList as any;
    writeDb(db);
    res.json({ ok: true, id: req.params.id });
  });

  // Public Bingo state & SSE stream
  app.get('/api/bingo', (_req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    const db = readDb();
    res.json(normalizeBingo(db.bingo));
  });

  app.get('/api/bingo/stream', (req, res) => {
    res.setHeader('Content-Type', 'text/event-stream; charset=utf-8');
    res.setHeader('Cache-Control', 'no-cache, no-transform');
    res.setHeader('Connection', 'keep-alive');
    res.flushHeaders?.();

    const db = readDb();
    const initial = normalizeBingo(db.bingo);
    res.write(`data: ${JSON.stringify(initial)}\n\n`);

    bingoSseClients.add(res);
    const keepAlive = setInterval(() => {
      try {
        res.write(': ping\n\n');
      } catch {
        clearInterval(keepAlive);
        bingoSseClients.delete(res);
      }
    }, 20000);

    req.on('close', () => {
      clearInterval(keepAlive);
      bingoSseClients.delete(res);
    });
  });

  // Admin Bingo controls
  app.post('/api/admin/bingo/start', requireAdmin, (req, res) => {
    const db = readDb();
    const current = normalizeBingo(db.bingo);
    const now = new Date().toISOString();
    const shouldReset = Boolean(req.body?.reset);
    const title =
      typeof req.body?.title === 'string' && req.body.title.trim()
        ? req.body.title.trim()
        : current.title;
    const prize =
      typeof req.body?.prize === 'string' ? req.body.prize.trim() : current.prize || '';

    const nextBingo: BingoState = {
      active: true,
      title,
      prize,
      calledNumbers: shouldReset ? [] : current.calledNumbers,
      lastNumber: shouldReset ? null : current.lastNumber,
      startedAt: shouldReset || !current.startedAt ? now : current.startedAt,
      updatedAt: now,
    };

    writeDb({ ...db, bingo: nextBingo });
    broadcastBingo(nextBingo);
    res.json(nextBingo);
  });

  app.put('/api/admin/bingo', requireAdmin, (req, res) => {
    const db = readDb();
    const current = normalizeBingo(db.bingo);
    const now = new Date().toISOString();
    const nextBingo: BingoState = {
      ...current,
      title:
        typeof req.body?.title === 'string' && req.body.title.trim()
          ? req.body.title.trim()
          : current.title,
      prize:
        typeof req.body?.prize === 'string' ? req.body.prize.trim() : current.prize || '',
      updatedAt: now,
    };
    writeDb({ ...db, bingo: nextBingo });
    broadcastBingo(nextBingo);
    res.json(nextBingo);
  });

  app.post('/api/admin/bingo/call', requireAdmin, (req, res) => {
    const num = Number(req.body?.number);
    if (!Number.isInteger(num) || num < 1 || num > 90) {
      return res.status(400).json({ error: 'Número inválido. Informe uma bola entre 1 e 90.' });
    }
    const db = readDb();
    const current = normalizeBingo(db.bingo);
    if (current.calledNumbers.includes(num)) {
      return res.status(400).json({ error: `A bola ${num} já foi chamada nesta rodada.` });
    }
    const now = new Date().toISOString();
    const calledNumbers = [...current.calledNumbers, num];
    const nextBingo: BingoState = {
      ...current,
      active: true,
      startedAt: current.startedAt || now,
      calledNumbers,
      lastNumber: num,
      updatedAt: now,
    };
    writeDb({ ...db, bingo: nextBingo });
    broadcastBingo(nextBingo);
    res.json(nextBingo);
  });

  app.post('/api/admin/bingo/undo', requireAdmin, (_req, res) => {
    const db = readDb();
    const current = normalizeBingo(db.bingo);
    if (current.calledNumbers.length === 0) {
      return res.json(current);
    }
    const calledNumbers = current.calledNumbers.slice(0, -1);
    const nextBingo: BingoState = {
      ...current,
      calledNumbers,
      lastNumber: calledNumbers.length > 0 ? calledNumbers[calledNumbers.length - 1] : null,
      updatedAt: new Date().toISOString(),
    };
    writeDb({ ...db, bingo: nextBingo });
    broadcastBingo(nextBingo);
    res.json(nextBingo);
  });

  app.post('/api/admin/bingo/reset', requireAdmin, (req, res) => {
    const db = readDb();
    const current = normalizeBingo(db.bingo);
    const keepActive = req.body?.active !== undefined ? Boolean(req.body.active) : current.active;
    const now = new Date().toISOString();
    const nextBingo: BingoState = {
      ...current,
      active: keepActive,
      calledNumbers: [],
      lastNumber: null,
      startedAt: keepActive ? now : undefined,
      updatedAt: now,
    };
    writeDb({ ...db, bingo: nextBingo });
    broadcastBingo(nextBingo);
    res.json(nextBingo);
  });

  app.post('/api/admin/bingo/stop', requireAdmin, (_req, res) => {
    const db = readDb();
    const current = normalizeBingo(db.bingo);
    const nextBingo: BingoState = {
      ...current,
      active: false,
      updatedAt: new Date().toISOString(),
    };
    writeDb({ ...db, bingo: nextBingo });
    broadcastBingo(nextBingo);
    res.json(nextBingo);
  });

  return app;
}

export async function startServer() {
  const PORT = Number(process.env.PORT || 3000);
  const app = createApp();

  // Serve frontend (Vite in dev, dist/public in prod)
  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'custom',
    });
    app.use(vite.middlewares);

    app.get('/admin', async (req, res, next) => {
      try {
        const htmlPath = path.resolve(process.cwd(), 'admin.html');
        const template = fs.readFileSync(htmlPath, 'utf-8');
        const html = await vite.transformIndexHtml(req.originalUrl, template);
        res.status(200).set({ 'Content-Type': 'text/html' }).end(html);
      } catch (e) {
        next(e);
      }
    });

    app.get('*', async (req, res, next) => {
      if (req.path.startsWith('/api/')) return next();
      try {
        const htmlPath = path.resolve(process.cwd(), 'index.html');
        const template = fs.readFileSync(htmlPath, 'utf-8');
        const html = await vite.transformIndexHtml(req.originalUrl, template);
        res.status(200).set({ 'Content-Type': 'text/html' }).end(html);
      } catch (e) {
        next(e);
      }
    });
  } else {
    const distPath = path.join(process.cwd(), 'dist', 'public');
    app.use(express.static(distPath));
    app.get('/admin', (_req, res) => {
      res.sendFile(path.join(distPath, 'admin.html'));
    });
    app.get('*', (req, res, next) => {
      if (req.path.startsWith('/api/')) return next();
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  return app.listen(PORT, '0.0.0.0', () => {
    console.log(`PNSBC Server running on http://localhost:${PORT}`);
    console.log(`Admin Panel: http://localhost:${PORT}/admin`);
  });
}

const isTestEnv = process.env.NODE_ENV === 'test' || process.env.PNSBC_NO_LISTEN === '1';
const isMainEntry =
  (typeof require !== 'undefined' && typeof module !== 'undefined' && require.main === module) ||
  (typeof process !== 'undefined' &&
    Boolean(process.argv[1]) &&
    /[\\/]server\.(ts|js|cjs|mjs)$/i.test(process.argv[1]));

if (!isTestEnv && isMainEntry) {
  startServer();
}
