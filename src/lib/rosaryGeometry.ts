export interface Pt {
  x: number;
  y: number;
}

export interface RosaryBeadPoint {
  index: number;
  x: number;
  y: number;
  angleDeg: number;
  isPaiNosso: boolean;
  decade: number;
  beadInDecade: number;
  sampleIndex: number;
}

export interface TailBeadPoint {
  x: number;
  y: number;
  r: number;
  angleDeg: number;
  isPaiNosso: boolean;
  sampleIndex: number;
}

export const INITIAL_ROSARY_STEPS = 8; // 0: Sinal da Cruz, 1: Oferecimento, 2: Creio, 3: Pai Nosso, 4..6: 3 Ave Marias, 7: Glória ao Pai
export const DECADE_STEPS = 12; // 1 Pai Nosso + 10 Ave Marias + 1 Glória ao Pai
export const LOOP_ROSARY_BEADS = 55;
export const LOOP_ROSARY_STEPS = 5 * DECADE_STEPS; // 60
export const CLOSING_ROSARY_STEPS = 1; // Salve Rainha
export const TOTAL_ROSARY_STEPS = INITIAL_ROSARY_STEPS + LOOP_ROSARY_STEPS + CLOSING_ROSARY_STEPS; // 69

export type RosaryPrayerType =
  | 'sinal_cruz'
  | 'oferecimento'
  | 'creio'
  | 'pai_nosso'
  | 'ave_maria'
  | 'gloria'
  | 'salve_rainha';

export interface RosaryStepInfo {
  step: number;
  totalSteps: number;
  phase: 'crucifix' | 'tail' | 'tail_gloria' | 'loop' | 'closing';
  prayerType: RosaryPrayerType;
  prayerLabel: string;
  readButtonLabel: string;
  isPaiNosso: boolean;
  /** 0..4 when in loop, null during initial/closing prayers */
  decade: number | null;
  /** 0..10 for beads in decade, 11 for decade Glória ao Pai, null outside loop */
  beadInDecade: number | null;
  /** 0..54 when on a loop bead, null otherwise */
  loopBeadIndex: number | null;
  /** Number of loop beads already passed/prayed (0..55) */
  prayedLoopBeadCount: number;
  /** 0..3 when on tail beads, null otherwise */
  tailBeadIndex: number | null;
  initialTitle: string | null;
  initialDescription: string | null;
}

export function getStepForTailBead(tailBeadIndex: number): number {
  return 6 - tailBeadIndex;
}

export function getStepForDecade(decadeIndex: number): number {
  return INITIAL_ROSARY_STEPS + decadeIndex * DECADE_STEPS;
}

export function getStepForLoopBead(loopBeadIndex: number): number {
  const decade = Math.floor(loopBeadIndex / 11);
  const beadInDecade = loopBeadIndex % 11;
  return INITIAL_ROSARY_STEPS + decade * DECADE_STEPS + beadInDecade;
}

export function getRosaryStepInfo(rawStep: number): RosaryStepInfo {
  const normalized = Number.isNaN(rawStep) ? 0 : Math.floor(rawStep);
  const step = Math.max(0, Math.min(TOTAL_ROSARY_STEPS - 1, normalized));

  if (step === 0) {
    return {
      step,
      totalSteps: TOTAL_ROSARY_STEPS,
      phase: 'crucifix',
      prayerType: 'sinal_cruz',
      prayerLabel: 'Sinal da Cruz • Início',
      readButtonLabel: 'Ler Sinal da Cruz',
      isPaiNosso: false,
      decade: null,
      beadInDecade: null,
      loopBeadIndex: null,
      prayedLoopBeadCount: 0,
      tailBeadIndex: null,
      initialTitle: 'Orações Iniciais • Sinal da Cruz',
      initialDescription: 'Ao segurar o Crucifixo, fazemos o Sinal da Cruz para iniciar o Santo Terço.',
    };
  }

  if (step === 1) {
    return {
      step,
      totalSteps: TOTAL_ROSARY_STEPS,
      phase: 'crucifix',
      prayerType: 'oferecimento',
      prayerLabel: 'Oferecimento • Crucifixo',
      readButtonLabel: 'Ler Oferecimento',
      isPaiNosso: false,
      decade: null,
      beadInDecade: null,
      loopBeadIndex: null,
      prayedLoopBeadCount: 0,
      tailBeadIndex: null,
      initialTitle: 'Orações Iniciais • Oferecimento',
      initialDescription: 'Oferecemos o Santo Terço a Jesus e à Virgem Maria pelas nossas intenções.',
    };
  }

  if (step === 2) {
    return {
      step,
      totalSteps: TOTAL_ROSARY_STEPS,
      phase: 'crucifix',
      prayerType: 'creio',
      prayerLabel: 'Creio • Crucifixo',
      readButtonLabel: 'Ler Creio',
      isPaiNosso: false,
      decade: null,
      beadInDecade: null,
      loopBeadIndex: null,
      prayedLoopBeadCount: 0,
      tailBeadIndex: null,
      initialTitle: 'Orações Iniciais • Crucifixo',
      initialDescription: 'Profissão de Fé (Creio) no Crucifixo.',
    };
  }

  if (step === 3) {
    return {
      step,
      totalSteps: TOTAL_ROSARY_STEPS,
      phase: 'tail',
      prayerType: 'pai_nosso',
      prayerLabel: 'Pai Nosso Inicial',
      readButtonLabel: 'Ler Pai Nosso',
      isPaiNosso: true,
      decade: null,
      beadInDecade: null,
      loopBeadIndex: null,
      prayedLoopBeadCount: 0,
      tailBeadIndex: 3,
      initialTitle: 'Orações Iniciais • Pai Nosso',
      initialDescription: 'Pai Nosso pelas intenções do Santo Padre, o Papa, e de toda a Igreja.',
    };
  }

  if (step <= 6) {
    const aveIndex = step - 3; // 1..3
    const virtue =
      aveIndex === 1 ? 'pelo aumento da Fé' : aveIndex === 2 ? 'pelo aumento da Esperança' : 'pelo aumento da Caridade';
    return {
      step,
      totalSteps: TOTAL_ROSARY_STEPS,
      phase: 'tail',
      prayerType: 'ave_maria',
      prayerLabel: `Ave Maria (${aveIndex}/3)`,
      readButtonLabel: 'Ler Ave Maria',
      isPaiNosso: false,
      decade: null,
      beadInDecade: null,
      loopBeadIndex: null,
      prayedLoopBeadCount: 0,
      tailBeadIndex: 6 - step, // 2, 1, 0
      initialTitle: 'Orações Iniciais • 3 Ave Marias',
      initialDescription: `${aveIndex}ª Ave Maria ${virtue}.`,
    };
  }

  if (step === 7) {
    return {
      step,
      totalSteps: TOTAL_ROSARY_STEPS,
      phase: 'tail_gloria',
      prayerType: 'gloria',
      prayerLabel: 'Glória ao Pai • Cauda',
      readButtonLabel: 'Ler Glória ao Pai',
      isPaiNosso: false,
      decade: null,
      beadInDecade: null,
      loopBeadIndex: null,
      prayedLoopBeadCount: 0,
      tailBeadIndex: null,
      initialTitle: 'Orações Iniciais • Glória ao Pai',
      initialDescription: 'Ao fim das três Ave Marias, louvamos a Santíssima Trindade antes do 1º Mistério.',
    };
  }

  if (step === TOTAL_ROSARY_STEPS - 1) {
    return {
      step,
      totalSteps: TOTAL_ROSARY_STEPS,
      phase: 'closing',
      prayerType: 'salve_rainha',
      prayerLabel: 'Salve Rainha • Encerramento',
      readButtonLabel: 'Ler Salve Rainha',
      isPaiNosso: false,
      decade: null,
      beadInDecade: null,
      loopBeadIndex: null,
      prayedLoopBeadCount: LOOP_ROSARY_BEADS,
      tailBeadIndex: null,
      initialTitle: 'Encerramento • Salve Rainha',
      initialDescription: 'Agradecemos a Deus e nos consagramos a Nossa Senhora ao concluir o Santo Terço.',
    };
  }

  const loopStep = step - INITIAL_ROSARY_STEPS; // 0..59
  const decade = Math.floor(loopStep / DECADE_STEPS);
  const stepInDecade = loopStep % DECADE_STEPS;

  if (stepInDecade === 11) {
    return {
      step,
      totalSteps: TOTAL_ROSARY_STEPS,
      phase: 'loop',
      prayerType: 'gloria',
      prayerLabel: `Glória ao Pai • ${decade + 1}ª Dezena`,
      readButtonLabel: 'Ler Glória ao Pai',
      isPaiNosso: false,
      decade,
      beadInDecade: 11,
      loopBeadIndex: null,
      prayedLoopBeadCount: (decade + 1) * 11,
      tailBeadIndex: null,
      initialTitle: null,
      initialDescription: null,
    };
  }

  const loopBeadIndex = decade * 11 + stepInDecade; // 0..54
  const isPaiNosso = stepInDecade === 0;

  return {
    step,
    totalSteps: TOTAL_ROSARY_STEPS,
    phase: 'loop',
    prayerType: isPaiNosso ? 'pai_nosso' : 'ave_maria',
    prayerLabel: isPaiNosso ? 'Pai Nosso' : `Ave Maria (${stepInDecade}/10)`,
    readButtonLabel: isPaiNosso ? 'Ler Pai Nosso' : 'Ler Ave Maria',
    isPaiNosso,
    decade,
    beadInDecade: stepInDecade,
    loopBeadIndex,
    prayedLoopBeadCount: loopBeadIndex,
    tailBeadIndex: null,
    initialTitle: null,
    initialDescription: null,
  };
}

export interface RosaryGeometry {
  beads: RosaryBeadPoint[];
  chainPathD: string;
  interiorFillPathD: string;
  tailPathD: string;
  tailBeads: TailBeadPoint[];
  tailSamples: Pt[];
  entremeio: Pt & { angleDeg: number };
  crucifix: Pt & { angleDeg: number };
  samples: Pt[];
  startSampleIndex: number;
}

function catmullRomToCubicBezier(points: Pt[], closed = false): string {
  if (points.length < 2) return '';
  const n = points.length;
  let d = `M ${points[0].x.toFixed(2)},${points[0].y.toFixed(2)}`;
  const segCount = closed ? n : n - 1;

  for (let i = 0; i < segCount; i++) {
    const p0 = points[(i - 1 + n) % n];
    const p1 = points[i % n];
    const p2 = points[(i + 1) % n];
    const p3 = points[(i + 2) % n];

    const cp1x = p1.x + (p2.x - p0.x) / 6;
    const cp1y = p1.y + (p2.y - p0.y) / 6;
    const cp2x = p2.x - (p3.x - p1.x) / 6;
    const cp2y = p2.y - (p3.y - p1.y) / 6;

    d += ` C ${cp1x.toFixed(2)},${cp1y.toFixed(2)} ${cp2x.toFixed(2)},${cp2y.toFixed(2)} ${p2.x.toFixed(2)},${p2.y.toFixed(2)}`;
  }

  if (closed) d += ' Z';
  return d;
}

export function evalCubicBezier(p0: Pt, p1: Pt, p2: Pt, p3: Pt, t: number): Pt {
  const u = 1 - t;
  const tt = t * t;
  const uu = u * u;
  const uuu = uu * u;
  const ttt = tt * t;
  return {
    x: uuu * p0.x + 3 * uu * t * p1.x + 3 * u * tt * p2.x + ttt * p3.x,
    y: uuu * p0.y + 3 * uu * t * p1.y + 3 * u * tt * p2.y + ttt * p3.y,
  };
}

function evalCubicBezierTangent(p0: Pt, p1: Pt, p2: Pt, p3: Pt, t: number): Pt {
  const u = 1 - t;
  return {
    x: 3 * u * u * (p1.x - p0.x) + 6 * u * t * (p2.x - p1.x) + 3 * t * t * (p3.x - p2.x),
    y: 3 * u * u * (p1.y - p0.y) + 6 * u * t * (p2.y - p1.y) + 3 * t * t * (p3.y - p2.y),
  };
}

export function buildPrayedChainPath(samples: Pt[], startSampleIndex: number, endSampleIndex: number): string {
  if (endSampleIndex <= startSampleIndex || samples.length < 2) return '';
  const clampedStart = Math.max(0, Math.min(samples.length - 1, startSampleIndex));
  const clampedEnd = Math.max(clampedStart, Math.min(samples.length - 1, endSampleIndex));
  const slice = samples.slice(clampedStart, clampedEnd + 1);
  if (slice.length < 2) return '';
  let d = `M ${slice[0].x.toFixed(2)},${slice[0].y.toFixed(2)}`;
  for (let i = 1; i < slice.length; i++) {
    d += ` L ${slice[i].x.toFixed(2)},${slice[i].y.toFixed(2)}`;
  }
  return d;
}

/**
 * Gera uma silhueta orgânica assimétrica de terço pousado sobre a mesa
 * (não perfeitamente circular/simétrico), usando curvas Cubic Bézier contínuas,
 * distribuindo as 55 contas em 5 dezenas naturais com elos dourados e cauda curva.
 */
export function buildOrganicRosaryGeometry(): RosaryGeometry {
  // Âncoras assimétricas simulando um terço real pousado sobre a mesa
  // com chegada em "V" suave ao entremeio e dobras naturais ao redor da imagem
  const anchors: Pt[] = [
    { x: 222, y: 362 }, // Entremeio (base central)
    { x: 172, y: 332 }, // Saída em ângulo natural à esquerda do entremeio
    { x: 104, y: 306 }, // Curva ampla inferior esquerda
    { x: 48, y: 256 },
    { x: 26, y: 188 },  // Bojo lateral esquerdo mais solto na mesa
    { x: 38, y: 114 },
    { x: 84, y: 66 },   // Leve acomodação interna ("amassado") no ombro esquerdo
    { x: 146, y: 36 },
    { x: 216, y: 20 },  // Topo levemente inclinado
    { x: 298, y: 20 },
    { x: 372, y: 52 },  // Ombro superior direito mais aberto
    { x: 422, y: 112 },
    { x: 422, y: 184 }, // Bojo lateral direito
    { x: 376, y: 242 }, // Dobra/amassado natural pronunciado na direita
    { x: 344, y: 294 }, // Acomodação inferior direita
    { x: 274, y: 330 }, // Retorno em ângulo natural à direita do entremeio
  ];

  const chainPathD = catmullRomToCubicBezier(anchors, true);
  const interiorFillPathD = chainPathD;

  // Amostragem de alta resolução ao longo dos segmentos cúbicos
  const samples: Pt[] = [];
  const n = anchors.length;
  for (let i = 0; i < n; i++) {
    const p0 = anchors[(i - 1 + n) % n];
    const p1 = anchors[i % n];
    const p2 = anchors[(i + 1) % n];
    const p3 = anchors[(i + 2) % n];
    const cp1 = { x: p1.x + (p2.x - p0.x) / 6, y: p1.y + (p2.y - p0.y) / 6 };
    const cp2 = { x: p2.x - (p3.x - p1.x) / 6, y: p2.y - (p3.y - p1.y) / 6 };
    const steps = 18;
    for (let s = 0; s < steps; s++) {
      samples.push(evalCubicBezier(p1, cp1, cp2, p2, s / steps));
    }
  }

  const cumLen: number[] = [0];
  for (let i = 1; i < samples.length; i++) {
    const dx = samples[i].x - samples[i - 1].x;
    const dy = samples[i].y - samples[i - 1].y;
    cumLen.push(cumLen[i - 1] + Math.hypot(dx, dy));
  }
  const totalLen = cumLen[cumLen.length - 1];

  const sampleAtDist = (target: number): { pt: Pt; angleDeg: number; sampleIndex: number } => {
    const clamped = Math.max(0, Math.min(totalLen, target));
    for (let i = 1; i < cumLen.length; i++) {
      if (cumLen[i] >= clamped) {
        const span = cumLen[i] - cumLen[i - 1] || 1;
        const alpha = (clamped - cumLen[i - 1]) / span;
        const pt = {
          x: samples[i - 1].x + (samples[i].x - samples[i - 1].x) * alpha,
          y: samples[i - 1].y + (samples[i].y - samples[i - 1].y) * alpha,
        };
        const dx = samples[i].x - samples[i - 1].x;
        const dy = samples[i].y - samples[i - 1].y;
        const angleDeg = (Math.atan2(dy, dx) * 180) / Math.PI;
        return { pt, angleDeg, sampleIndex: i };
      }
    }
    const last = samples.length - 1;
    const dx = samples[last].x - samples[last - 1].x;
    const dy = samples[last].y - samples[last - 1].y;
    return {
      pt: samples[last],
      angleDeg: (Math.atan2(dy, dx) * 180) / Math.PI,
      sampleIndex: last,
    };
  };

  // Margens claras saindo/voltando do entremeio + separação real entre contas e dezenas
  const startMargin = totalLen * 0.058;
  const usableLen = totalLen - startMargin * 2;
  const weights: number[] = [];
  for (let i = 0; i < 55; i++) {
    const beadInDecade = i % 11;
    // Espaçamento maior antes/depois do Pai Nosso para destacar claramente as 5 dezenas
    const w = beadInDecade === 0 ? 1.88 : beadInDecade === 1 || beadInDecade === 10 ? 1.52 : 1.0;
    weights.push(w);
  }
  const weightSum = weights.reduce((acc, w) => acc + w, 0);

  const beads: RosaryBeadPoint[] = [];
  let accW = 0;
  for (let i = 0; i < 55; i++) {
    if (i > 0) accW += weights[i - 1];
    const centerFrac = (accW + weights[i] * 0.5) / weightSum;
    const { pt, angleDeg, sampleIndex } = sampleAtDist(startMargin + centerFrac * usableLen);
    beads.push({
      index: i,
      x: pt.x,
      y: pt.y,
      angleDeg,
      isPaiNosso: i % 11 === 0,
      decade: Math.floor(i / 11),
      beadInDecade: i % 11,
      sampleIndex,
    });
  }

  const startSampleIndex = beads[0]?.sampleIndex ?? 0;

  // Cauda convencional pousada na mesa, curvando suavemente para a esquerda:
  // Entremeio -> corrente -> 3 Ave Marias -> corrente -> 1 Pai Nosso -> corrente -> Crucifixo
  const tailP0 = { x: 222, y: 382 };
  const tailP1 = { x: 234, y: 416 };
  const tailP2 = { x: 182, y: 436 };
  const tailP3 = { x: 164, y: 468 };
  const tailPathD = `M ${tailP0.x},${tailP0.y} C ${tailP1.x},${tailP1.y} ${tailP2.x},${tailP2.y} ${tailP3.x},${tailP3.y}`;

  const tailSpecs = [
    { t: 0.24, r: 4.5, isPaiNosso: false },
    { t: 0.38, r: 4.5, isPaiNosso: false },
    { t: 0.52, r: 4.5, isPaiNosso: false },
    { t: 0.74, r: 6.8, isPaiNosso: true },
  ];

  const tailSteps = 40;
  const tailSamples: Pt[] = [];
  for (let k = 0; k <= tailSteps; k++) {
    // Amostragem do Crucifixo (t=1) até o Entremeio (t=0) na ordem da oração
    const t = 1 - k / tailSteps;
    tailSamples.push(evalCubicBezier(tailP0, tailP1, tailP2, tailP3, t));
  }

  const tailBeads: TailBeadPoint[] = tailSpecs.map(({ t, r, isPaiNosso }) => {
    const pt = evalCubicBezier(tailP0, tailP1, tailP2, tailP3, t);
    const tan = evalCubicBezierTangent(tailP0, tailP1, tailP2, tailP3, t);
    return {
      x: pt.x,
      y: pt.y,
      r,
      angleDeg: (Math.atan2(tan.y, tan.x) * 180) / Math.PI,
      isPaiNosso,
      sampleIndex: Math.round((1 - t) * tailSteps),
    };
  });

  const endTan = evalCubicBezierTangent(tailP0, tailP1, tailP2, tailP3, 1);
  // Ângulo relativo à vertical (0, 1) para inclinar o crucifixo naturalmente na mesa
  const crucifixAngleDeg = -((Math.atan2(endTan.x, endTan.y) * 180) / Math.PI);

  return {
    beads,
    chainPathD,
    interiorFillPathD,
    tailPathD,
    tailBeads,
    tailSamples,
    entremeio: { x: 222, y: 362, angleDeg: 4 },
    crucifix: { x: tailP3.x, y: tailP3.y, angleDeg: crucifixAngleDeg },
    samples,
    startSampleIndex,
  };
}
