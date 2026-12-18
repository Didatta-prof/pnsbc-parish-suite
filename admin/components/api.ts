import type {
  BingoState,
  ParishDatabase,
  StreamItem,
  GaleriaFoto,
} from '@shared/types';

export type AdminCollection =
  | 'missas'
  | 'avisos'
  | 'eventos'
  | 'intencoes'
  | 'galeria'
  | 'catequese'
  | 'pastorais'
  | 'inscricoes';

export interface YouTubeAdminResponse {
  channelId: string;
  live: StreamItem[];
  upcoming: StreamItem[];
  past: StreamItem[];
  items: StreamItem[];
  fallback?: boolean;
}

export interface LocalPhotosResponse {
  parishPhotos: string[];
  uploads: string[];
  photos: string[];
}

export class AdminApiError extends Error {
  status: number;
  constructor(message: string, status: number) {
    super(message);
    this.status = status;
  }
}

async function parseJsonOrThrow<T>(res: Response): Promise<T> {
  if (!res.ok) {
    let msg = `Erro HTTP ${res.status}`;
    try {
      const data = await res.json();
      if (data?.error) msg = String(data.error);
    } catch {
      // ignore parse errors
    }
    throw new AdminApiError(msg, res.status);
  }
  return (await res.json()) as T;
}

export async function loginAdmin(pin: string): Promise<boolean> {
  const res = await fetch('/api/admin/login', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ pin }),
  });
  return res.ok;
}

export async function fetchAdminParish(pin: string): Promise<ParishDatabase> {
  const res = await fetch('/api/admin/parish', {
    headers: { 'x-admin-pin': pin },
  });
  return parseJsonOrThrow<ParishDatabase>(res);
}

export async function saveAdminParish(
  pin: string,
  payload: Partial<ParishDatabase>
): Promise<ParishDatabase> {
  const res = await fetch('/api/admin/parish', {
    method: 'PUT',
    headers: {
      'Content-Type': 'application/json',
      'x-admin-pin': pin,
    },
    body: JSON.stringify(payload),
  });
  return parseJsonOrThrow<ParishDatabase>(res);
}

export async function resetAdminParish(pin: string): Promise<ParishDatabase> {
  const res = await fetch('/api/admin/reset', {
    method: 'POST',
    headers: { 'x-admin-pin': pin },
  });
  return parseJsonOrThrow<ParishDatabase>(res);
}

export async function adminBingoStart(
  pin: string,
  payload: { title?: string; prize?: string; reset?: boolean }
): Promise<BingoState> {
  const res = await fetch('/api/admin/bingo/start', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'x-admin-pin': pin },
    body: JSON.stringify(payload),
  });
  return parseJsonOrThrow<BingoState>(res);
}

export async function adminBingoUpdate(
  pin: string,
  payload: { title?: string; prize?: string }
): Promise<BingoState> {
  const res = await fetch('/api/admin/bingo', {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json', 'x-admin-pin': pin },
    body: JSON.stringify(payload),
  });
  return parseJsonOrThrow<BingoState>(res);
}

export async function adminBingoCall(pin: string, number: number): Promise<BingoState> {
  const res = await fetch('/api/admin/bingo/call', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'x-admin-pin': pin },
    body: JSON.stringify({ number }),
  });
  return parseJsonOrThrow<BingoState>(res);
}

export async function adminBingoUndo(pin: string): Promise<BingoState> {
  const res = await fetch('/api/admin/bingo/undo', {
    method: 'POST',
    headers: { 'x-admin-pin': pin },
  });
  return parseJsonOrThrow<BingoState>(res);
}

export async function adminBingoReset(pin: string, active?: boolean): Promise<BingoState> {
  const res = await fetch('/api/admin/bingo/reset', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'x-admin-pin': pin },
    body: JSON.stringify({ active }),
  });
  return parseJsonOrThrow<BingoState>(res);
}

export async function adminBingoStop(pin: string): Promise<BingoState> {
  const res = await fetch('/api/admin/bingo/stop', {
    method: 'POST',
    headers: { 'x-admin-pin': pin },
  });
  return parseJsonOrThrow<BingoState>(res);
}

export async function uploadAdminImage(pin: string, file: File): Promise<string> {
  const formData = new FormData();
  formData.append('image', file);
  const res = await fetch('/api/admin/upload', {
    method: 'POST',
    headers: { 'x-admin-pin': pin },
    body: formData,
  });
  const data = await parseJsonOrThrow<{ url: string }>(res);
  return data.url;
}

export async function fetchLocalPhotos(pin: string): Promise<LocalPhotosResponse> {
  const res = await fetch('/api/admin/local-photos', {
    headers: { 'x-admin-pin': pin },
  });
  return parseJsonOrThrow<LocalPhotosResponse>(res);
}

export async function createCollectionItem<T extends { id?: string }>(
  pin: string,
  collection: AdminCollection,
  item: T
): Promise<T & { id: string }> {
  const res = await fetch(`/api/admin/${collection}`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'x-admin-pin': pin,
    },
    body: JSON.stringify(item),
  });
  return parseJsonOrThrow<T & { id: string }>(res);
}

export async function updateCollectionItem<T extends { id: string }>(
  pin: string,
  collection: AdminCollection,
  id: string,
  patch: Partial<T>
): Promise<T> {
  const res = await fetch(`/api/admin/${collection}/${encodeURIComponent(id)}`, {
    method: 'PUT',
    headers: {
      'Content-Type': 'application/json',
      'x-admin-pin': pin,
    },
    body: JSON.stringify(patch),
  });
  return parseJsonOrThrow<T>(res);
}

export async function deleteCollectionItem(
  pin: string,
  collection: AdminCollection,
  id: string
): Promise<void> {
  const res = await fetch(`/api/admin/${collection}/${encodeURIComponent(id)}`, {
    method: 'DELETE',
    headers: { 'x-admin-pin': pin },
  });
  await parseJsonOrThrow<{ ok: boolean; id: string }>(res);
}

export async function addAlbumPhoto(
  pin: string,
  albumId: string,
  foto: { url: string; legenda?: string; hidden?: boolean }
): Promise<GaleriaFoto> {
  const res = await fetch(`/api/admin/galeria/${encodeURIComponent(albumId)}/fotos`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'x-admin-pin': pin,
    },
    body: JSON.stringify(foto),
  });
  return parseJsonOrThrow<GaleriaFoto>(res);
}

export async function updateAlbumPhoto(
  pin: string,
  albumId: string,
  fotoId: string,
  patch: Partial<GaleriaFoto>
): Promise<GaleriaFoto> {
  const res = await fetch(
    `/api/admin/galeria/${encodeURIComponent(albumId)}/fotos/${encodeURIComponent(fotoId)}`,
    {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        'x-admin-pin': pin,
      },
      body: JSON.stringify(patch),
    }
  );
  return parseJsonOrThrow<GaleriaFoto>(res);
}

export async function deleteAlbumPhoto(
  pin: string,
  albumId: string,
  fotoId: string
): Promise<void> {
  const res = await fetch(
    `/api/admin/galeria/${encodeURIComponent(albumId)}/fotos/${encodeURIComponent(fotoId)}`,
    {
      method: 'DELETE',
      headers: { 'x-admin-pin': pin },
    }
  );
  await parseJsonOrThrow<{ ok: boolean; id: string }>(res);
}

export async function fetchAdminYouTube(pin: string): Promise<YouTubeAdminResponse> {
  const res = await fetch('/api/admin/youtube', {
    headers: { 'x-admin-pin': pin },
  });
  return parseJsonOrThrow<YouTubeAdminResponse>(res);
}

export async function syncAdminYouTube(pin: string): Promise<YouTubeAdminResponse> {
  const res = await fetch('/api/admin/youtube/sync', {
    method: 'POST',
    headers: { 'x-admin-pin': pin },
  });
  return parseJsonOrThrow<YouTubeAdminResponse>(res);
}

export async function createStream(
  pin: string,
  payload: Partial<StreamItem> & { url?: string }
): Promise<StreamItem> {
  const res = await fetch('/api/admin/streams', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'x-admin-pin': pin,
    },
    body: JSON.stringify(payload),
  });
  return parseJsonOrThrow<StreamItem>(res);
}

export async function updateStream(
  pin: string,
  id: string,
  patch: Partial<StreamItem>
): Promise<StreamItem> {
  const res = await fetch(`/api/admin/streams/${encodeURIComponent(id)}`, {
    method: 'PUT',
    headers: {
      'Content-Type': 'application/json',
      'x-admin-pin': pin,
    },
    body: JSON.stringify(patch),
  });
  return parseJsonOrThrow<StreamItem>(res);
}

export async function deleteStream(pin: string, id: string): Promise<void> {
  const res = await fetch(`/api/admin/streams/${encodeURIComponent(id)}`, {
    method: 'DELETE',
    headers: { 'x-admin-pin': pin },
  });
  await parseJsonOrThrow<{ ok: boolean; id: string }>(res);
}

export function extractYouTubeIdClient(input?: string): string {
  if (!input) return '';
  const trimmed = input.trim();
  if (/^[a-zA-Z0-9_-]{11}$/.test(trimmed)) return trimmed;
  const match =
    trimmed.match(/[?&]v=([a-zA-Z0-9_-]{11})/) ||
    trimmed.match(/youtu\.be\/([a-zA-Z0-9_-]{11})/) ||
    trimmed.match(/youtube\.com\/(?:embed|live|shorts)\/([a-zA-Z0-9_-]{11})/);
  return match?.[1] || '';
}
