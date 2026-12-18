import { EventoItem } from '@shared/types';

export type LiturgicalColorKey = 'verde' | 'roxo' | 'vermelho' | 'branco' | 'rosa';

export interface LiturgicalColorMeta {
  key: LiturgicalColorKey;
  label: string;
  meaning: string;
  hex: string;
  dotClass: string;
  badgeClass: string;
  dayBgClass: string;
  dayTextClass: string;
  ringClass: string;
}

export const LITURGICAL_COLORS: Record<LiturgicalColorKey, LiturgicalColorMeta> = {
  verde: {
    key: 'verde',
    label: 'Verde',
    meaning: 'Tempo Comum • Esperança, vida e crescimento na fé',
    hex: '#15803D',
    dotClass: 'bg-emerald-600',
    badgeClass: 'bg-emerald-100 text-emerald-900 border-emerald-300',
    dayBgClass: 'bg-emerald-50 hover:bg-emerald-100 border-emerald-200',
    dayTextClass: 'text-emerald-950',
    ringClass: 'ring-emerald-600',
  },
  roxo: {
    key: 'roxo',
    label: 'Roxo',
    meaning: 'Advento e Quaresma • Conversão, oração e penitência',
    hex: '#6D28D9',
    dotClass: 'bg-purple-700',
    badgeClass: 'bg-purple-100 text-purple-900 border-purple-300',
    dayBgClass: 'bg-purple-50 hover:bg-purple-100 border-purple-200',
    dayTextClass: 'text-purple-950',
    ringClass: 'ring-purple-700',
  },
  vermelho: {
    key: 'vermelho',
    label: 'Vermelho',
    meaning: 'Paixão, Espírito Santo, Mártires e Festa da Padroeira',
    hex: '#B91C1C',
    dotClass: 'bg-red-700',
    badgeClass: 'bg-red-100 text-red-900 border-red-300',
    dayBgClass: 'bg-red-50 hover:bg-red-100 border-red-200',
    dayTextClass: 'text-red-950',
    ringClass: 'ring-red-700',
  },
  branco: {
    key: 'branco',
    label: 'Branco',
    meaning: 'Natal, Páscoa e Solenidades • Alegria, luz e pureza',
    hex: '#D4AF37',
    dotClass: 'bg-amber-400 border border-amber-600',
    badgeClass: 'bg-amber-50 text-amber-950 border-amber-300',
    dayBgClass: 'bg-amber-50/90 hover:bg-amber-100/90 border-amber-300',
    dayTextClass: 'text-stone-900',
    ringClass: 'ring-amber-500',
  },
  rosa: {
    key: 'rosa',
    label: 'Rosa',
    meaning: 'Domingos Gaudete e Laetare • Alegria pela proximidade do Senhor',
    hex: '#DB2777',
    dotClass: 'bg-pink-600',
    badgeClass: 'bg-pink-100 text-pink-900 border-pink-300',
    dayBgClass: 'bg-pink-50 hover:bg-pink-100 border-pink-200',
    dayTextClass: 'text-pink-950',
    ringClass: 'ring-pink-600',
  },
};

export interface LiturgicalDayInfo {
  ymd: string;
  color: LiturgicalColorMeta;
  season: string;
  celebration: string;
  isPatronSaintDay?: boolean;
  isHolyWeek?: boolean;
}

function toYmd(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function addDays(date: Date, days: number): Date {
  const copy = new Date(date.getFullYear(), date.getMonth(), date.getDate(), 12, 0, 0);
  copy.setDate(copy.getDate() + days);
  return copy;
}

/**
 * Anonymous Gregorian Easter algorithm (Computus).
 */
export function getEasterSunday(year: number): Date {
  const a = year % 19;
  const b = Math.floor(year / 100);
  const c = year % 100;
  const d = Math.floor(b / 4);
  const e = b % 4;
  const f = Math.floor((b + 8) / 25);
  const g = Math.floor((b - f + 1) / 3);
  const h = (19 * a + b - d - g + 15) % 30;
  const i = Math.floor(c / 4);
  const k = c % 4;
  const l = (32 + 2 * e + 2 * i - h - k) % 7;
  const m = Math.floor((a + 11 * h + 22 * l) / 451);
  const month = Math.floor((h + l - 7 * m + 114) / 31); // 3 = March, 4 = April
  const day = ((h + l - 7 * m + 114) % 31) + 1;
  return new Date(year, month - 1, day, 12, 0, 0);
}

/**
 * First Sunday of Advent: Sunday closest to Nov 30 (4th Sunday before Dec 25).
 */
export function getFirstSundayOfAdvent(year: number): Date {
  const christmas = new Date(year, 11, 25, 12, 0, 0);
  const dayOfWeek = christmas.getDay(); // 0=Sun..6=Sat
  const daysToFourthSundayBefore = dayOfWeek === 0 ? 28 : dayOfWeek + 21;
  return addDays(christmas, -daysToFourthSundayBefore);
}

/**
 * Baptism of the Lord (end of Christmas season in Brazil: Sunday after Jan 6).
 */
export function getBaptismOfTheLord(year: number): Date {
  const jan6 = new Date(year, 0, 6, 12, 0, 0);
  const dow = jan6.getDay();
  const daysUntilSunday = dow === 0 ? 7 : 7 - dow;
  return addDays(jan6, daysUntilSunday);
}

export function getLiturgicalDayInfo(
  date: Date,
  parishEvents: EventoItem[] = []
): LiturgicalDayInfo {
  const year = date.getFullYear();
  const month = date.getMonth() + 1;
  const day = date.getDate();
  const mmdd = `${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
  const ymd = toYmd(date);

  const easter = getEasterSunday(year);
  const ashWednesday = addDays(easter, -46);
  const laetareSunday = addDays(easter, -21);
  const palmSunday = addDays(easter, -7);
  const holyThursday = addDays(easter, -3);
  const goodFriday = addDays(easter, -2);
  const holySaturday = addDays(easter, -1);
  const pentecost = addDays(easter, 49);
  const trinitySunday = addDays(easter, 56);
  const corpusChristi = addDays(easter, 60);
  const sacredHeart = addDays(easter, 68);

  const firstAdvent = getFirstSundayOfAdvent(year);
  const gaudeteSunday = addDays(firstAdvent, 14);
  const christTheKing = addDays(firstAdvent, -7);
  const baptismOfLord = getBaptismOfTheLord(year);

  const patronEventToday = parishEvents.find(
    (ev) =>
      ev.data === ymd &&
      /padroeira|bom conselho/i.test(`${ev.titulo} ${ev.categoria} ${ev.descricao}`)
  );

  // 1. Festa da Padroeira (Nossa Senhora do Bom Conselho: 26/04 ou evento da Padroeira) -> Vermelho
  if (mmdd === '04-26' || patronEventToday) {
    return {
      ymd,
      color: LITURGICAL_COLORS.vermelho,
      season: 'Festa da Padroeira',
      celebration: patronEventToday
        ? patronEventToday.titulo
        : 'Festa de Nossa Senhora do Bom Conselho (Padroeira)',
      isPatronSaintDay: true,
    };
  }

  // 2. Semana Santa & Tríduo Pascal (cores próprias exatas)
  if (ymd === toYmd(palmSunday)) {
    return {
      ymd,
      color: LITURGICAL_COLORS.vermelho,
      season: 'Semana Santa',
      celebration: 'Domingo de Ramos da Paixão do Senhor',
      isHolyWeek: true,
    };
  }
  if (date > palmSunday && date < holyThursday) {
    const holyWeekDays: Record<number, string> = {
      1: 'Segunda-feira Santa',
      2: 'Terça-feira Santa',
      3: 'Quarta-feira Santa',
    };
    return {
      ymd,
      color: LITURGICAL_COLORS.roxo,
      season: 'Semana Santa',
      celebration: holyWeekDays[date.getDay()] || 'Semana Santa',
      isHolyWeek: true,
    };
  }
  if (ymd === toYmd(holyThursday)) {
    return {
      ymd,
      color: LITURGICAL_COLORS.branco,
      season: 'Tríduo Pascal • Semana Santa',
      celebration: 'Quinta-feira Santa (Missa da Ceia do Senhor)',
      isHolyWeek: true,
    };
  }
  if (ymd === toYmd(goodFriday)) {
    return {
      ymd,
      color: LITURGICAL_COLORS.vermelho,
      season: 'Tríduo Pascal • Semana Santa',
      celebration: 'Sexta-feira da Paixão do Senhor',
      isHolyWeek: true,
    };
  }
  if (ymd === toYmd(holySaturday)) {
    return {
      ymd,
      color: LITURGICAL_COLORS.branco,
      season: 'Tríduo Pascal • Semana Santa',
      celebration: 'Sábado Santo (Vigília Pascal à noite)',
      isHolyWeek: true,
    };
  }

  // 3. Solenidades móveis e dias especiais
  if (ymd === toYmd(easter)) {
    return {
      ymd,
      color: LITURGICAL_COLORS.branco,
      season: 'Tempo Pascal',
      celebration: 'Domingo da Páscoa na Ressurreição do Senhor',
    };
  }
  if (ymd === toYmd(pentecost)) {
    return {
      ymd,
      color: LITURGICAL_COLORS.vermelho,
      season: 'Tempo Pascal',
      celebration: 'Domingo de Pentecostes',
    };
  }
  if (ymd === toYmd(trinitySunday)) {
    return {
      ymd,
      color: LITURGICAL_COLORS.branco,
      season: 'Tempo Comum',
      celebration: 'Solenidade da Santíssima Trindade',
    };
  }
  if (ymd === toYmd(corpusChristi)) {
    return {
      ymd,
      color: LITURGICAL_COLORS.branco,
      season: 'Tempo Comum',
      celebration: 'Solenidade de Corpus Christi',
    };
  }
  if (ymd === toYmd(sacredHeart)) {
    return {
      ymd,
      color: LITURGICAL_COLORS.branco,
      season: 'Tempo Comum',
      celebration: 'Solenidade do Sagrado Coração de Jesus',
    };
  }
  if (ymd === toYmd(christTheKing)) {
    return {
      ymd,
      color: LITURGICAL_COLORS.branco,
      season: 'Tempo Comum',
      celebration: 'Solenidade de Nosso Senhor Jesus Cristo, Rei do Universo',
    };
  }
  if (ymd === toYmd(laetareSunday)) {
    return {
      ymd,
      color: LITURGICAL_COLORS.rosa,
      season: 'Quaresma',
      celebration: '4º Domingo da Quaresma (Domingo Laetare)',
    };
  }
  if (ymd === toYmd(gaudeteSunday)) {
    return {
      ymd,
      color: LITURGICAL_COLORS.rosa,
      season: 'Advento',
      celebration: '3º Domingo do Advento (Domingo Gaudete)',
    };
  }

  // 4. Solenidades e Mártires fixos principais
  const fixedRed: Record<string, string> = {
    '01-20': 'São Sebastião, Mártir',
    '04-25': 'São Marcos, Evangelista',
    '05-03': 'São Filipe e São Tiago, Apóstolos',
    '05-14': 'São Matias, Apóstolo',
    '06-29': 'São Pedro e São Paulo, Apóstolos',
    '07-03': 'São Tomé, Apóstolo',
    '07-25': 'São Tiago, Apóstolo',
    '08-10': 'São Lourenço, Diácono e Mártir',
    '08-24': 'São Bartolomeu, Apóstolo',
    '09-14': 'Exaltação da Santa Cruz',
    '09-21': 'São Mateus, Apóstolo e Evangelista',
    '10-28': 'São Simão e São Judas, Apóstolos',
    '11-30': 'Santo André, Apóstolo',
    '12-26': 'Santo Estêvão, Primeiro Mártir',
    '12-28': 'Santos Inocentes, Mártires',
  };
  if (fixedRed[mmdd]) {
    return {
      ymd,
      color: LITURGICAL_COLORS.vermelho,
      season: getBaseSeason(date, ashWednesday, easter, pentecost, firstAdvent, baptismOfLord),
      celebration: fixedRed[mmdd],
    };
  }

  const fixedWhite: Record<string, string> = {
    '01-01': 'Solenidade de Santa Maria, Mãe de Deus',
    '01-06': 'Epifania do Senhor',
    '03-19': 'Solenidade de São José',
    '03-25': 'Solenidade da Anunciação do Senhor',
    '06-24': 'Natividade de São João Batista',
    '08-06': 'Transfiguração do Senhor',
    '08-15': 'Solenidade da Assunção de Nossa Senhora',
    '10-12': 'Nossa Senhora Aparecida, Padroeira do Brasil',
    '11-01': 'Solenidade de Todos os Santos',
    '12-08': 'Solenidade da Imaculada Conceição',
    '12-25': 'Natal de Nosso Senhor Jesus Cristo',
  };
  if (fixedWhite[mmdd]) {
    return {
      ymd,
      color: LITURGICAL_COLORS.branco,
      season: getBaseSeason(date, ashWednesday, easter, pentecost, firstAdvent, baptismOfLord),
      celebration: fixedWhite[mmdd],
    };
  }

  // 5. Tempos Litúrgicos gerais
  if (date >= ashWednesday && date < palmSunday) {
    return {
      ymd,
      color: LITURGICAL_COLORS.roxo,
      season: 'Quaresma',
      celebration:
        ymd === toYmd(ashWednesday)
          ? 'Quarta-feira de Cinzas'
          : date.getDay() === 0
            ? 'Domingo da Quaresma'
            : 'Dia da Quaresma',
    };
  }

  if (date > easter && date < pentecost) {
    return {
      ymd,
      color: LITURGICAL_COLORS.branco,
      season: 'Tempo Pascal',
      celebration: date.getDay() === 0 ? 'Domingo da Páscoa' : 'Dia do Tempo Pascal',
    };
  }

  if (date >= firstAdvent && month === 12 ? day <= 24 : date >= firstAdvent) {
    return {
      ymd,
      color: LITURGICAL_COLORS.roxo,
      season: 'Advento',
      celebration: date.getDay() === 0 ? 'Domingo do Advento' : 'Dia do Advento',
    };
  }

  if ((month === 12 && day >= 25) || (month === 1 && date <= baptismOfLord)) {
    return {
      ymd,
      color: LITURGICAL_COLORS.branco,
      season: 'Tempo do Natal',
      celebration:
        ymd === toYmd(baptismOfLord)
          ? 'Festa do Batismo do Senhor'
          : 'Oitava e Tempo do Natal',
    };
  }

  return {
    ymd,
    color: LITURGICAL_COLORS.verde,
    season: 'Tempo Comum',
    celebration: date.getDay() === 0 ? 'Domingo do Tempo Comum' : 'Féria do Tempo Comum',
  };
}

function getBaseSeason(
  date: Date,
  ashWednesday: Date,
  easter: Date,
  pentecost: Date,
  firstAdvent: Date,
  baptismOfLord: Date
): string {
  const month = date.getMonth() + 1;
  const day = date.getDate();
  if ((month === 12 && day >= 25) || (month === 1 && date <= baptismOfLord)) {
    return 'Tempo do Natal';
  }
  if (date >= firstAdvent) return 'Advento';
  if (date >= ashWednesday && date < easter) return 'Quaresma';
  if (date >= easter && date <= pentecost) return 'Tempo Pascal';
  return 'Tempo Comum';
}
