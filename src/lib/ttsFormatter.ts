const BIBLE_BOOKS: Record<string, string> = {
  // Pentateuco
  gn: 'Gênesis',
  ex: 'Êxodo',
  êx: 'Êxodo',
  lv: 'Levítico',
  nm: 'Números',
  dt: 'Deuteronômio',
  // Históricos
  js: 'Josué',
  jz: 'Juízes',
  rt: 'Rute',
  '1sm': 'Primeiro Livro de Samuel',
  '2sm': 'Segundo Livro de Samuel',
  '1rs': 'Primeiro Livro dos Reis',
  '2rs': 'Segundo Livro dos Reis',
  '1cr': 'Primeiro Livro das Crônicas',
  '2cr': 'Segundo Livro das Crônicas',
  esd: 'Esdras',
  ne: 'Neemias',
  tb: 'Tobias',
  jt: 'Judite',
  est: 'Ester',
  '1mc': 'Primeiro Livro dos Macabeus',
  '2mc': 'Segundo Livro dos Macabeus',
  // Poéticos e Sapienciais
  jó: 'Jó',
  sl: 'Salmo',
  pr: 'Provérbios',
  ec: 'Eclesiastes',
  ecl: 'Eclesiastes',
  ct: 'Cântico dos Cânticos',
  sb: 'Sabedoria',
  eclo: 'Eclesiástico',
  // Profetas
  is: 'Isaías',
  jr: 'Jeremias',
  lm: 'Lamentações',
  br: 'Baruc',
  ez: 'Ezequiel',
  dn: 'Daniel',
  os: 'Oseias',
  jl: 'Joel',
  am: 'Amós',
  ab: 'Abdias',
  jn: 'Jonas',
  mq: 'Miqueias',
  na: 'Naum',
  hc: 'Habacuc',
  sf: 'Sofonias',
  ag: 'Ageu',
  zc: 'Zacarias',
  ml: 'Malaquias',
  // Evangelhos e Atos
  mt: 'Mateus',
  mc: 'Marcos',
  lc: 'Lucas',
  jo: 'João',
  at: 'Atos dos Apóstolos',
  // Epístolas Paulinas e Hebreus
  rm: 'Carta aos Romanos',
  '1cor': 'Primeira Carta aos Coríntios',
  '2cor': 'Segunda Carta aos Coríntios',
  gl: 'Carta aos Gálatas',
  ef: 'Carta aos Efésios',
  fl: 'Carta aos Filipenses',
  cl: 'Carta aos Colossenses',
  '1ts': 'Primeira Carta aos Tessalonicenses',
  '2ts': 'Segunda Carta aos Tessalonicenses',
  '1tm': 'Primeira Carta a Timóteo',
  '2tm': 'Segunda Carta a Timóteo',
  tt: 'Carta a Tito',
  fm: 'Carta a Filêmon',
  hb: 'Carta aos Hebreus',
  // Epístolas Católicas e Apocalipse
  tg: 'Carta de São Tiago',
  '1pd': 'Primeira Carta de São Pedro',
  '2pd': 'Segunda Carta de São Pedro',
  '1jo': 'Primeira Carta de São João',
  '2jo': 'Segunda Carta de São João',
  '3jo': 'Terceira Carta de São João',
  jd: 'Carta de São Judas',
  ap: 'Apocalipse',
};

const BOOK_KEYS_PATTERN = Object.keys(BIBLE_BOOKS)
  .sort((a, b) => b.length - a.length)
  .map((k) => k.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'))
  .join('|');

const BIBLE_REF_REGEX = new RegExp(
  `\\b(${BOOK_KEYS_PATTERN})\\.?\\s+(\\d+)(?:\\(\\d+\\))?(?:\\s*[,:]\\s*([\\d\\w\\s.,;-]+?))?(?=[\\s.;!?)"'”]|$)`,
  'gi'
);

function formatVersesPart(versesRaw: string): string {
  const cleaned = versesRaw.replace(/\s+/g, '').replace(/[.;]+$/, '');
  if (!cleaned) return '';

  const segments = cleaned
    .split(/[.;]/)
    .map((s) => s.trim())
    .filter(Boolean);

  const isMultiple = segments.length > 1 || /[-–]/.test(cleaned);
  const label = isMultiple ? 'versículos' : 'versículo';

  const spokenSegments = segments.map((seg) =>
    seg.replace(/(\d+[a-z]?)[-–](\d+[a-z]?)/gi, '$1 a $2')
  );

  return `${label} ${spokenSegments.join(', ')}`;
}

export function formatTextForSpeech(raw: string): string {
  let out = raw.replace(/\bR\/\./g, 'Refrão:');

  out = out.replace(
    BIBLE_REF_REGEX,
    (match, abbr: string, chapter: string, verses?: string) => {
      const bookName = BIBLE_BOOKS[abbr.toLowerCase()];
      if (!bookName) return match;

      const isPsalm = abbr.toLowerCase() === 'sl';
      const chapterPart = isPsalm ? `${bookName} ${chapter}` : `${bookName}, capítulo ${chapter}`;

      if (verses && verses.trim()) {
        const versesSpoken = formatVersesPart(verses);
        return versesSpoken ? `${chapterPart}, ${versesSpoken}` : chapterPart;
      }

      return chapterPart;
    }
  );

  return out;
}
