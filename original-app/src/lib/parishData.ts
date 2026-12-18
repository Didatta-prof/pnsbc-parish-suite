import { format } from 'date-fns';

export interface Aviso {
  id: string;
  categoria: string;
  titulo: string;
  descricao: string;
  inicio: Date;
  fim: Date;
  ativo: boolean;
  destaque: boolean;
  [key: string]: any;
}

export interface Missa {
  id: string;
  data: Date;
  horario: string;
  local: string;
  parroco: string;
  [key: string]: any;
}

export interface Evento {
  id: string;
  categoria: string;
  titulo: string;
  descricao: string;
  data: Date;
  horario: string;
  local: string;
  imagem: string;
  [key: string]: any;
}

export interface Intencao {
  id: string;
  texto: string;
  inicio: Date;
  fim: Date;
  [key: string]: any;
}

const CACHE_KEY = 'parishDataCache';
const CACHE_DURATION_MS = 5 * 60 * 1000;

interface CacheEntry<T> {
  data: T[];
  timestamp: number;
}

function getCache<T>(tabName: string): T[] | null {
  try {
    const rawCache = localStorage.getItem(`${CACHE_KEY}_${tabName}`);
    if (!rawCache) return null;
    const entry: CacheEntry<T> = JSON.parse(rawCache);
    if (Date.now() - entry.timestamp > CACHE_DURATION_MS) {
      return null;
    }
    // Reconstruct dates if any
    const data = entry.data.map((item: any) => {
      const parsedItem: any = { ...item };
      ['inicio', 'fim', 'data'].forEach(key => {
        if (parsedItem[key]) {
          parsedItem[key] = new Date(parsedItem[key]);
        }
      });
      return parsedItem;
    });
    return data as T[];
  } catch (e) {
    return null;
  }
}

function setCache<T>(tabName: string, data: T[]) {
  try {
    const entry: CacheEntry<T> = { data, timestamp: Date.now() };
    localStorage.setItem(`${CACHE_KEY}_${tabName}`, JSON.stringify(entry));
  } catch (e) {
    console.warn('Failed to save to cache:', e);
  }
}

function parseDate(dateStr: any): Date {
  if (!dateStr) return new Date(0);
  
  if (typeof dateStr !== 'string') {
    if (Array.isArray(dateStr)) dateStr = dateStr[0];
    if (typeof dateStr !== 'string') {
       const asDate = new Date(dateStr);
       return isNaN(asDate.getTime()) ? new Date(0) : asDate;
    }
  }

  // check for DD/MM/YYYY
  const brMatch = dateStr.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})$/);
  if (brMatch) {
    const [_, d, m, y] = brMatch;
    return new Date(parseInt(y), parseInt(m) - 1, parseInt(d));
  }
  
  const isoMatch = dateStr.match(/^(\d{4})-(\d{1,2})-(\d{1,2})$/);
  if (isoMatch) {
    const [_, y, m, d] = isoMatch;
    return new Date(parseInt(y), parseInt(m) - 1, parseInt(d));
  }
  
  const parsed = new Date(dateStr);
  return isNaN(parsed.getTime()) ? new Date(0) : parsed;
}

function parseBoolean(boolStr: string | boolean): boolean {
  if (typeof boolStr === 'boolean') return boolStr;
  if (!boolStr) return false;
  const lower = boolStr.toString().toLowerCase().trim();
  return lower === 'true' || lower === 'v' || lower === 's' || lower === 'sim' || lower === '1' || lower === 'yes' || lower === 'y';
}

async function fetchAirtableTable(tabName: string): Promise<any[] | null> {
  try {
    const res = await fetch(`/api/airtable/${encodeURIComponent(tabName)}`);
    if (res.ok) {
      const data = await res.json();
      return data.values || [];
    }
  } catch (error) {
    console.log(`Backend API failed for ${tabName}, falling back to direct API...`);
  }
  
  // Fallback to direct client-side Airtable fetch if backend proxy is missing (e.g. static hosting)
  try {
    // Note: requires exposing VITE_AIRTABLE_API_KEY and VITE_AIRTABLE_BASE_ID in production
    const apiKey = import.meta.env.VITE_AIRTABLE_API_KEY;
    const baseId = import.meta.env.VITE_AIRTABLE_BASE_ID;
    if (!apiKey || !baseId) {
      console.warn('VITE_AIRTABLE_API_KEY and VITE_AIRTABLE_BASE_ID missing for fallback');
      return [];
    }
    const res = await fetch(`https://api.airtable.com/v0/${baseId}/${encodeURIComponent(tabName)}`, {
      headers: {
        Authorization: `Bearer ${apiKey}`
      }
    });
    if (!res.ok) throw new Error(`Direct fetch failed: ${res.status}`);
    const data = await res.json();
    return data.records.map((record: any) => {
      const normalizedFields: any = {};
      for (const [key, value] of Object.entries(record.fields)) {
        const normalizedKey = key.toString().toLowerCase().trim().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/\s+/g, "");
        normalizedFields[normalizedKey] = value;
      }
      return { id: record.id, ...normalizedFields };
    });
  } catch (error) {
    console.error(`Error fetching tab ${tabName} directly:`, error);
    return null;
  }
}

export async function loadAvisos(): Promise<Aviso[]> {
  const tabName = 'Avisos';
  
  let mapped = await fetchAirtableTable(tabName);
  if (!mapped) {
    const cached = getCache<Aviso>(tabName);
    if (cached) return cached;
    return [];
  }
  
  // Transform and parse fields
  const avisos = mapped
    .filter((obj: any) => obj.titulo && obj.categoria)
    .map((obj: any) => ({
      ...obj,
      inicio: parseDate(obj.inicio || obj.datadeinicio),
      fim: parseDate(obj.fim || obj.datadetermino),
      ativo: parseBoolean(obj.ativo),
      destaque: parseBoolean(obj.destaque),
    })) as Aviso[];

  setCache(tabName, avisos);
  
  const today = new Date();

  const filtered = avisos.filter(a => {
    if (!a.ativo) return false;
    
    const start = new Date(a.inicio); start.setHours(0, 0, 0, 0);
    const end = new Date(a.fim); end.setHours(23, 59, 59, 999);
    
    return today.getTime() >= start.getTime() && today.getTime() <= end.getTime();
  });

  filtered.sort((a, b) => {
    if (a.destaque && !b.destaque) return -1;
    if (!a.destaque && b.destaque) return 1;
    return b.inicio.getTime() - a.inicio.getTime(); // newest start date first
  });

  return filtered;
}

export async function loadMissas(): Promise<Missa[]> {
  const tabName = 'Missas';
  
  let mapped = await fetchAirtableTable(tabName);
  if (!mapped) {
    const cached = getCache<Missa>(tabName);
    if (cached) return cached;
    return [];
  }
  
  const missas = mapped
    .filter((obj: any) => obj.data && obj.local)
    .map((obj: any) => ({
      ...obj,
      data: parseDate(obj.data),
    })) as Missa[];

  missas.sort((a, b) => a.data.getTime() - b.data.getTime());

  setCache(tabName, missas);
  return missas;
}

export async function loadEventos(): Promise<Evento[]> {
  const tabName = 'Eventos';
  
  let mapped = await fetchAirtableTable(tabName);
  if (!mapped) {
    const cached = getCache<Evento>(tabName);
    if (cached) return cached;
    return [];
  }
  
  const eventos = mapped
    .filter((obj: any) => obj.titulo && obj.data)
    .map((obj: any) => ({
      ...obj,
      data: parseDate(obj.data),
    })) as Evento[];

  eventos.sort((a, b) => a.data.getTime() - b.data.getTime());

  setCache(tabName, eventos);
  return eventos;
}

export async function loadIntencoes(): Promise<Intencao[]> {
  const tabName = 'Intenções da Semana';
  
  let mapped = await fetchAirtableTable(tabName);
  if (!mapped) {
    const cached = getCache<Intencao>(tabName);
    if (cached) return cached;
    return [];
  }
  
  const intencoes = mapped
    .filter((obj: any) => obj.texto)
    .map((obj: any) => ({
      ...obj,
      inicio: parseDate(obj.inicio || obj.datadeinicio),
      fim: parseDate(obj.fim || obj.datadetermino),
    })) as Intencao[];

  const today = new Date();
  
  const filtered = intencoes.filter(a => {
    const start = new Date(a.inicio); start.setHours(0, 0, 0, 0);
    const end = new Date(a.fim); end.setHours(23, 59, 59, 999);
    return today.getTime() >= start.getTime() && today.getTime() <= end.getTime();
  });

  filtered.sort((a, b) => a.inicio.getTime() - b.inicio.getTime());

  setCache(tabName, filtered);
  return filtered;
}
