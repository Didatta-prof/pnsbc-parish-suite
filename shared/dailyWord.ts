import { DailyWord, LiturgyReading } from './types';

export function getRecifeTodayYmd(now = new Date()): string {
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: 'America/Recife',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(now);
}

export function cleanVerseNumbers(raw: string): string {
  return raw
    .replace(/(^|[\s,.;:!?“"‘'″(\[])\d+(?=[A-Za-zÀ-ÿ“"‘'″’])/g, '$1')
    .replace(/[ \t]+/g, ' ')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}

export function buildExcerpt(text: string, maxLen = 180): string {
  const clean = text.replace(/\s+/g, ' ').trim();
  if (clean.length <= maxLen) return clean;
  const slice = clean.slice(0, maxLen);
  const sentenceEnd = Math.max(
    slice.lastIndexOf('. '),
    slice.lastIndexOf('! '),
    slice.lastIndexOf('? ')
  );
  if (sentenceEnd >= 60) {
    return slice.slice(0, sentenceEnd + 1).trim();
  }
  const lastSpace = slice.lastIndexOf(' ');
  return `${(lastSpace > 40 ? slice.slice(0, lastSpace) : slice).trim()}…`;
}

export function buildLiturgyApiUrls(
  ymd: string
): { primaryUrl: string; fallbackUrl: string } | null {
  const [yyyy, mm, dd] = ymd.split('-');
  if (!yyyy || !mm || !dd) return null;
  return {
    primaryUrl: `https://liturgia.up.railway.app/v2/?dia=${Number(dd)}&mes=${Number(mm)}&ano=${yyyy}`,
    fallbackUrl: `https://api-liturgia-diaria.vercel.app/?date=${yyyy}-${mm}-${dd}`,
  };
}

function parseV2Reading(item: any): LiturgyReading | undefined {
  if (!item || typeof item !== 'object') return undefined;
  const texto = typeof item.texto === 'string' ? cleanVerseNumbers(item.texto) : '';
  const referencia = typeof item.referencia === 'string' ? item.referencia.trim() : '';
  if (!texto) return undefined;
  const titulo = typeof item.titulo === 'string' ? item.titulo.trim() : undefined;
  const refrao = typeof item.refrao === 'string' ? item.refrao.trim() : undefined;
  return {
    referencia: referencia || 'Leitura',
    ...(titulo ? { titulo } : {}),
    ...(refrao ? { refrao } : {}),
    texto,
  };
}

export function parseLiturgyV2Payload(data: any): DailyWord | null {
  const evangelho = parseV2Reading(
    Array.isArray(data?.leituras?.evangelho) ? data.leituras.evangelho[0] : null
  );
  if (!evangelho) return null;

  const primeiraLeitura = parseV2Reading(
    Array.isArray(data?.leituras?.primeiraLeitura) ? data.leituras.primeiraLeitura[0] : null
  );
  const salmo = parseV2Reading(
    Array.isArray(data?.leituras?.salmo) ? data.leituras.salmo[0] : null
  );
  const segundaLeitura = parseV2Reading(
    Array.isArray(data?.leituras?.segundaLeitura) ? data.leituras.segundaLeitura[0] : null
  );

  const liturgia = typeof data?.liturgia === 'string' ? data.liturgia.trim() : '';
  const cor = typeof data?.cor === 'string' ? data.cor.trim() : '';
  const header = [liturgia, evangelho.titulo].filter(Boolean).join(' — ');

  return {
    referencia: evangelho.referencia,
    texto: buildExcerpt(evangelho.texto, 180),
    reflexao: header ? `${header}\n\n${evangelho.texto}` : evangelho.texto,
    ...(liturgia ? { liturgia } : {}),
    ...(cor ? { cor } : {}),
    ...(primeiraLeitura ? { primeiraLeitura } : {}),
    ...(salmo ? { salmo } : {}),
    ...(segundaLeitura ? { segundaLeitura } : {}),
    evangelho,
  };
}

function parseVercelReading(item: any, fallbackRef: string): LiturgyReading | undefined {
  if (!item || typeof item !== 'object') return undefined;

  let texto = '';
  if (typeof item.text === 'string') {
    texto = cleanVerseNumbers(item.text);
  } else if (Array.isArray(item.content_psalm)) {
    texto = item.content_psalm
      .map((stanza: any) =>
        Array.isArray(stanza?.text) ? stanza.text.join('\n') : typeof stanza === 'string' ? stanza : ''
      )
      .filter(Boolean)
      .join('\n\n')
      .trim();
  }
  if (!texto) return undefined;

  const start = typeof item.start === 'string' ? item.start.trim() : '';
  const refMatch = start.match(/([1-3]?\s?[A-ZÁÉÍÓÚ][a-z]+\s+\d+,\d+(?:-\d+)?)/);
  const referencia =
    (typeof item.ref === 'string' && item.ref.trim()) || refMatch?.[1] || fallbackRef;
  const titulo = start || (typeof item.title === 'string' ? item.title.trim() : undefined);
  const refrao = typeof item.response === 'string' ? item.response.trim() : undefined;

  return {
    referencia,
    ...(titulo ? { titulo } : {}),
    ...(refrao ? { refrao } : {}),
    texto,
  };
}

export function parseLiturgyVercelPayload(data: any): DailyWord | null {
  const readings = data?.celebrations?.[0]?.readings;
  if (!Array.isArray(readings)) return null;

  const gospelRaw = readings.find((r: any) => r?.type === 'gospel');
  const evangelho = parseVercelReading(
    gospelRaw,
    data?.entry_title || 'Evangelho do Dia'
  );
  if (!evangelho) return null;

  const primeiraLeitura = parseVercelReading(
    readings.find((r: any) => r?.type === 'first_reading'),
    '1ª Leitura'
  );
  const salmo = parseVercelReading(
    readings.find((r: any) => r?.type === 'psalm'),
    'Salmo'
  );
  const segundaLeitura = parseVercelReading(
    readings.find((r: any) => r?.type === 'second_reading'),
    '2ª Leitura'
  );

  const pre = typeof gospelRaw?.pre === 'string' ? gospelRaw.pre.trim() : '';
  const liturgia = typeof data?.entry_title === 'string' ? data.entry_title.trim() : '';
  const cor = typeof data?.color === 'string' ? data.color.trim() : '';
  const header = [liturgia, evangelho.titulo].filter(Boolean).join(' — ');

  return {
    referencia: evangelho.referencia,
    texto: pre || buildExcerpt(evangelho.texto, 180),
    reflexao: header ? `${header}\n\n${evangelho.texto}` : evangelho.texto,
    ...(liturgia ? { liturgia } : {}),
    ...(cor ? { cor } : {}),
    ...(primeiraLeitura ? { primeiraLeitura } : {}),
    ...(salmo ? { salmo } : {}),
    ...(segundaLeitura ? { segundaLeitura } : {}),
    evangelho,
  };
}
