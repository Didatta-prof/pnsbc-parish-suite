import { EventoItem, MissaItem } from '@shared/types';

const WEEKDAY_MAP: Record<string, number> = {
  domingo: 0,
  segunda: 1,
  'segunda-feira': 1,
  terca: 2,
  'terca-feira': 2,
  quarta: 3,
  'quarta-feira': 3,
  quinta: 4,
  'quinta-feira': 4,
  sexta: 5,
  'sexta-feira': 5,
  sabado: 6,
};

function normalizeDay(day: string): number | null {
  const clean = day
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim();

  if (clean in WEEKDAY_MAP) return WEEKDAY_MAP[clean];
  for (const [key, val] of Object.entries(WEEKDAY_MAP)) {
    if (clean.includes(key)) return val;
  }
  return null;
}

function parseMinutes(horario: string): number {
  const match = horario.match(/(\d{1,2})\s*[:h]\s*(\d{2})?/);
  if (!match) return 12 * 60;
  const h = Number(match[1]);
  const m = Number(match[2] || '0');
  return h * 60 + m;
}

/**
 * Retorna a próxima celebração (preferencialmente Missa) com base no dia da semana e horário atual.
 */
export function getNextMissa(missas: MissaItem[], now = new Date()): MissaItem | undefined {
  const active = missas.filter((m) => m.ativo !== false && m.hidden !== true);
  if (active.length === 0) return undefined;

  const onlyMissas = active.filter((m) => m.tipo === 'Missa');
  const pool = onlyMissas.length > 0 ? onlyMissas : active;

  const currentDay = now.getDay();
  const currentMins = now.getHours() * 60 + now.getMinutes();

  let best: MissaItem | undefined;
  let bestDelta = Infinity;

  for (const item of pool) {
    const targetDay = normalizeDay(item.diaSemana);
    const targetMins = parseMinutes(item.horario);

    if (targetDay === null) {
      if (!best) best = item;
      continue;
    }

    let dayDiff = (targetDay - currentDay + 7) % 7;
    if (dayDiff === 0 && targetMins <= currentMins) {
      dayDiff = 7;
    }
    const delta = dayDiff * 24 * 60 + (targetMins - currentMins);
    if (delta < bestDelta) {
      bestDelta = delta;
      best = item;
    }
  }

  return best || pool[0];
}

/**
 * Retorna o próximo evento futuro (ou destaque mais próximo) em relação à data de hoje.
 */
export function getNextUpcomingEvent(eventos: EventoItem[], todayYmd?: string): EventoItem | undefined {
  const active = eventos.filter((e) => e.ativo !== false && e.hidden !== true);
  if (active.length === 0) return undefined;

  const today = todayYmd || new Date().toISOString().slice(0, 10);
  const upcoming = active
    .filter((e) => !e.data || e.data >= today)
    .sort((a, b) => (a.data || '').localeCompare(b.data || ''));

  if (upcoming.length > 0) {
    return upcoming.find((e) => e.destaque) || upcoming[0];
  }
  return active[0];
}

/**
 * Verifica se um telefone/WhatsApp ou conta bancária ainda está com valor genérico de exemplo.
 */
export function isPlaceholderPhone(val?: string): boolean {
  if (!val) return true;
  const digits = val.replace(/\D/g, '');
  return !digits || /^55?83?9{8,9}$/.test(digits) || digits.endsWith('0000') && digits.includes('34570000');
}

export function isPlaceholderBank(agency?: string, account?: string): boolean {
  const a = (agency || '').trim();
  const c = (account || '').trim();
  return (!a && !c) || a === '1234-5' || c === '54321-0';
}
