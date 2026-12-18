import React, { useEffect, useRef } from 'react';
import { Flame } from 'lucide-react';
import { isAppActive, subscribeAppActive } from '../lib/lifecycle';

interface RealisticCandleProps {
  lit: boolean;
  activeCount: number;
  igniteKey?: number;
}

interface Ember {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  maxLife: number;
  size: number;
}

interface WaxDrip {
  x: number;
  startY: number;
  maxLen: number;
  width: number;
  progress: number;
  speed: number;
  pause: number;
}

export function RealisticCandle({ lit, activeCount, igniteKey = 0 }: RealisticCandleProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const sssRef = useRef<SVGRadialGradientElement | null>(null);
  const igniteBoostRef = useRef(0);

  useEffect(() => {
    if (igniteKey > 0 && lit) {
      igniteBoostRef.current = 1;
    }
  }, [igniteKey, lit]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const prefersReducedMotion =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

    const width = 220;
    const height = 275;
    const dpr = typeof window !== 'undefined' ? Math.min(window.devicePixelRatio || 1, 1.5) : 1;
    canvas.width = width * dpr;
    canvas.height = height * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    // Coordinates match <svg viewBox="0 0 220 275"> with <g transform="translate(0, 20)">
    const cx = 110;
    const wickTipY = 73;
    const flameBaseY = 76;
    const rimY = 88;
    const TARGET_FRAME_MS = 40; // ~25 fps: smooth flame with ~75% less CPU/GPU than 120Hz rAF

    const embers: Ember[] = [];
    const drips: WaxDrip[] = [
      { x: 84, startY: rimY + 3, maxLen: 42, width: 3.6, progress: 0.25, speed: 0.00055, pause: 0 },
      { x: 103, startY: rimY + 5, maxLen: 58, width: 4.2, progress: 0.65, speed: 0.00042, pause: 0 },
      { x: 132, startY: rimY + 2, maxLen: 34, width: 3.2, progress: 0.1, speed: 0.00062, pause: 0 },
    ];

    let rafId = 0;
    let t = 0;
    let lastDrawTime = 0;
    let lastSssRadius = '';
    let disposed = false;
    let appActive = isAppActive();
    let inViewport = true;

    const shouldAnimate = () =>
      !disposed && lit && !prefersReducedMotion && appActive && inViewport;

    const spawnEmber = (originX: number, originY: number) => {
      if (embers.length > 10) return;
      embers.push({
        x: originX + (Math.random() - 0.5) * 4,
        y: originY - 6 - Math.random() * 8,
        vx: (Math.random() - 0.5) * 0.22,
        vy: -(0.28 + Math.random() * 0.4),
        life: 0,
        maxLife: 32 + Math.random() * 38,
        size: 0.7 + Math.random() * 1.1,
      });
    };

    const drawWaxDrips = () => {
      for (const drip of drips) {
        if (lit && !prefersReducedMotion) {
          if (drip.pause > 0) {
            drip.pause -= 1;
          } else {
            drip.progress += drip.speed;
            if (drip.progress >= 1) {
              drip.progress = 0;
              drip.pause = 90; // brief pause before next slow drop forms
            }
          }
        }

        // Ease-in-out curve for viscous melted wax creeping down
        const p = drip.progress;
        const len = drip.maxLen * (0.18 + 0.82 * (p * p * (3 - 2 * p)));
        const tipY = drip.startY + len;
        const bulgeR = drip.width * (0.72 + 0.42 * Math.sin(p * Math.PI));

        ctx.save();
        // Translucent warm wax rivulet
        const dripGrad = ctx.createLinearGradient(drip.x, drip.startY, drip.x, tipY + bulgeR);
        dripGrad.addColorStop(0, lit ? 'rgba(255, 246, 220, 0.92)' : 'rgba(218, 206, 190, 0.85)');
        dripGrad.addColorStop(0.65, lit ? 'rgba(246, 225, 184, 0.9)' : 'rgba(196, 182, 165, 0.85)');
        dripGrad.addColorStop(1, lit ? 'rgba(230, 196, 142, 0.95)' : 'rgba(174, 160, 144, 0.85)');

        ctx.fillStyle = dripGrad;
        ctx.beginPath();
        ctx.moveTo(drip.x - drip.width * 0.65, drip.startY);
        ctx.bezierCurveTo(
          drip.x - drip.width * 0.45,
          drip.startY + len * 0.45,
          drip.x - bulgeR,
          tipY - bulgeR * 0.5,
          drip.x,
          tipY + bulgeR * 0.9
        );
        ctx.bezierCurveTo(
          drip.x + bulgeR,
          tipY - bulgeR * 0.5,
          drip.x + drip.width * 0.45,
          drip.startY + len * 0.45,
          drip.x + drip.width * 0.65,
          drip.startY
        );
        ctx.closePath();
        ctx.fill();

        // Specular highlight on the accumulating wax bead
        ctx.fillStyle = lit ? 'rgba(255, 255, 255, 0.55)' : 'rgba(255, 255, 255, 0.22)';
        ctx.beginPath();
        ctx.ellipse(
          drip.x - bulgeR * 0.25,
          tipY + bulgeR * 0.1,
          bulgeR * 0.24,
          bulgeR * 0.42,
          -0.2,
          0,
          Math.PI * 2
        );
        ctx.fill();
        ctx.restore();
      }
    };

    const drawFrame = (now = performance.now()) => {
      rafId = 0;
      if (disposed) return;

      if (lit && !prefersReducedMotion && lastDrawTime > 0 && now - lastDrawTime < TARGET_FRAME_MS) {
        if (shouldAnimate()) {
          rafId = requestAnimationFrame(drawFrame);
        }
        return;
      }

      const dtScale =
        lastDrawTime > 0 ? Math.min(3, Math.max(0.5, (now - lastDrawTime) / 16.67)) : 1;
      lastDrawTime = now;

      ctx.clearRect(0, 0, width, height);

      // Draw slowly melting & accumulating wax drips on the candle body
      drawWaxDrips();

      if (!lit) {
        if (!prefersReducedMotion) {
          ctx.save();
          ctx.strokeStyle = 'rgba(110, 92, 80, 0.22)';
          ctx.lineWidth = 1.8;
          ctx.lineCap = 'round';
          ctx.beginPath();
          ctx.moveTo(cx, wickTipY);
          for (let i = 1; i <= 9; i++) {
            const py = wickTipY - i * 6.5;
            const px = cx + Math.sin(t * 1.4 + i * 0.55) * (1.4 + i * 0.45);
            ctx.lineTo(px, py);
          }
          ctx.stroke();
          ctx.restore();
        }
        return;
      }

      if (!prefersReducedMotion) {
        t += 0.042 * dtScale;
      }

      if (igniteBoostRef.current > 0) {
        igniteBoostRef.current = Math.max(0, igniteBoostRef.current - 0.025);
      }

      const boost = 1 + igniteBoostRef.current * 0.25;
      const sway = prefersReducedMotion
        ? 0
        : Math.sin(t * 1.25) * 1.8 + Math.sin(t * 2.9) * 0.8 + Math.cos(t * 0.65) * 0.9;
      const stretch = prefersReducedMotion
        ? 1
        : 1 + Math.sin(t * 2.5) * 0.045 + Math.cos(t * 4.1) * 0.025;
      const flickerAlpha = prefersReducedMotion
        ? 0.96
        : 0.91 + Math.sin(t * 3.6) * 0.045 + Math.cos(t * 5.8) * 0.03;

      const flameHeight = 52 * stretch * boost;
      const flameWidth = 14.5 * (1 + (2 - stretch) * 0.08) * boost;
      const tipX = cx + sway;
      const tipY = flameBaseY - flameHeight;

      if (sssRef.current) {
        const nextRadius = `${Math.round((56 + Math.sin(t * 2.4) * 3.5) * 2) / 2}%`;
        if (nextRadius !== lastSssRadius) {
          lastSssRadius = nextRadius;
          sssRef.current.setAttribute('r', nextRadius);
        }
      }

      ctx.save();

      // 1. Soft atmospheric golden halo around the wick & top of candle
      const haloGrad = ctx.createRadialGradient(
        cx + sway * 0.25,
        flameBaseY - flameHeight * 0.42,
        2,
        cx + sway * 0.2,
        flameBaseY - flameHeight * 0.35,
        68 * boost
      );
      haloGrad.addColorStop(0, `rgba(255, 210, 102, ${0.46 * flickerAlpha})`);
      haloGrad.addColorStop(0.32, `rgba(247, 148, 42, ${0.2 * flickerAlpha})`);
      haloGrad.addColorStop(0.68, `rgba(217, 95, 24, ${0.06 * flickerAlpha})`);
      haloGrad.addColorStop(1, 'rgba(217, 95, 24, 0)');
      ctx.fillStyle = haloGrad;
      ctx.beginPath();
      ctx.arc(cx + sway * 0.2, flameBaseY - flameHeight * 0.35, 68 * boost, 0, Math.PI * 2);
      ctx.fill();

      // 2. Molten wax pool shimmer reflection at the top of the candle
      const poolGlow = ctx.createRadialGradient(cx, rimY + 1, 1, cx, rimY + 1, 22);
      poolGlow.addColorStop(0, `rgba(255, 220, 120, ${0.38 * flickerAlpha})`);
      poolGlow.addColorStop(0.6, `rgba(255, 178, 64, ${0.14 * flickerAlpha})`);
      poolGlow.addColorStop(1, 'rgba(255, 178, 64, 0)');
      ctx.fillStyle = poolGlow;
      ctx.beginPath();
      ctx.ellipse(cx, rimY + 1, 22, 5.5, 0, 0, Math.PI * 2);
      ctx.fill();

      // 3. Outer saturated amber-orange teardrop flame without expensive per-frame shadowBlur
      ctx.save();
      const outerGrad = ctx.createLinearGradient(cx, tipY, cx, flameBaseY + 2);
      outerGrad.addColorStop(0, `rgba(224, 78, 12, ${0.88 * flickerAlpha})`);
      outerGrad.addColorStop(0.42, `rgba(249, 142, 28, ${0.95 * flickerAlpha})`);
      outerGrad.addColorStop(0.8, `rgba(255, 206, 84, ${0.96 * flickerAlpha})`);
      outerGrad.addColorStop(1, `rgba(235, 110, 14, ${0.72 * flickerAlpha})`);

      ctx.fillStyle = outerGrad;
      ctx.beginPath();
      ctx.moveTo(cx, flameBaseY + 2);
      ctx.bezierCurveTo(
        cx - flameWidth * 1.12,
        flameBaseY - flameHeight * 0.14,
        cx - flameWidth * 0.78 + sway * 0.35,
        flameBaseY - flameHeight * 0.62,
        tipX,
        tipY
      );
      ctx.bezierCurveTo(
        cx + flameWidth * 0.78 + sway * 0.35,
        flameBaseY - flameHeight * 0.62,
        cx + flameWidth * 1.12,
        flameBaseY - flameHeight * 0.14,
        cx,
        flameBaseY + 2
      );
      ctx.closePath();
      ctx.fill();
      ctx.restore();

      // 4. Luminous incandescent inner core
      const coreH = flameHeight * 0.64;
      const coreW = flameWidth * 0.52;
      const coreGrad = ctx.createRadialGradient(
        cx + sway * 0.2,
        flameBaseY - coreH * 0.38,
        1,
        cx + sway * 0.2,
        flameBaseY - coreH * 0.44,
        coreH * 0.72
      );
      coreGrad.addColorStop(0, 'rgba(255, 255, 250, 0.98)');
      coreGrad.addColorStop(0.52, 'rgba(255, 242, 168, 0.92)');
      coreGrad.addColorStop(1, 'rgba(255, 180, 52, 0)');

      ctx.fillStyle = coreGrad;
      ctx.beginPath();
      ctx.moveTo(cx, flameBaseY - 1);
      ctx.bezierCurveTo(
        cx - coreW * 1.05,
        flameBaseY - coreH * 0.16,
        cx - coreW * 0.68 + sway * 0.25,
        flameBaseY - coreH * 0.65,
        cx + sway * 0.48,
        flameBaseY - coreH
      );
      ctx.bezierCurveTo(
        cx + coreW * 0.68 + sway * 0.25,
        flameBaseY - coreH * 0.65,
        cx + coreW * 1.05,
        flameBaseY - coreH * 0.16,
        cx,
        flameBaseY - 1
      );
      ctx.closePath();
      ctx.fill();

      // 5. Subtle blue combustion cup at the base of the wick
      const blueGrad = ctx.createRadialGradient(cx, wickTipY + 3, 1, cx, wickTipY + 1, 9.5);
      blueGrad.addColorStop(0, 'rgba(59, 130, 246, 0.55)');
      blueGrad.addColorStop(0.6, 'rgba(37, 99, 235, 0.22)');
      blueGrad.addColorStop(1, 'rgba(37, 99, 235, 0)');
      ctx.fillStyle = blueGrad;
      ctx.beginPath();
      ctx.ellipse(cx, wickTipY + 2, 6, 6.5, 0, 0, Math.PI * 2);
      ctx.fill();

      // 6. Subtle rising golden sparks
      if (!prefersReducedMotion) {
        if (Math.random() < 0.14) {
          spawnEmber(cx + sway * 0.35, flameBaseY - flameHeight * 0.55);
        }
        for (let i = embers.length - 1; i >= 0; i--) {
          const e = embers[i];
          e.life += 1;
          e.x += e.vx + Math.sin(t * 2 + i) * 0.1;
          e.y += e.vy;
          const progress = e.life / e.maxLife;
          if (progress >= 1) {
            embers.splice(i, 1);
            continue;
          }
          ctx.fillStyle = `rgba(234, 88, 12, ${(1 - progress) * 0.55})`;
          ctx.beginPath();
          ctx.arc(e.x, e.y, e.size * (1 - progress * 0.45), 0, Math.PI * 2);
          ctx.fill();
        }
      }

      ctx.restore();

      if (shouldAnimate()) {
        rafId = requestAnimationFrame(drawFrame);
      }
    };

    const resumeIfNeeded = () => {
      if (shouldAnimate() && !rafId) {
        lastDrawTime = 0;
        rafId = requestAnimationFrame(drawFrame);
      } else if (!shouldAnimate() && rafId) {
        cancelAnimationFrame(rafId);
        rafId = 0;
      }
    };

    const unsubscribeApp = subscribeAppActive((active) => {
      appActive = active;
      resumeIfNeeded();
    });

    let observer: IntersectionObserver | null = null;
    if (typeof IntersectionObserver !== 'undefined') {
      observer = new IntersectionObserver(
        (entries) => {
          inViewport = entries.some((entry) => entry.isIntersecting);
          resumeIfNeeded();
        },
        { threshold: 0.05 }
      );
      observer.observe(canvas);
    }

    drawFrame(performance.now());
    return () => {
      disposed = true;
      unsubscribeApp();
      observer?.disconnect();
      if (rafId) cancelAnimationFrame(rafId);
    };
  }, [lit]);

  return (
    <div className="flex flex-col items-center justify-center py-1 select-none">
      <div className="relative w-[220px] h-[275px] flex items-end justify-center">
        <canvas
          ref={canvasRef}
          width={220}
          height={275}
          className="pointer-events-none absolute inset-0 w-full h-full z-20"
          aria-hidden="true"
        />

        <svg
          viewBox="0 0 220 275"
          className="w-full h-full overflow-visible relative z-10"
          role="img"
          aria-label={
            lit
              ? `Vela acesa com ${activeCount} intenções ativas`
              : 'Vela apagada'
          }
        >
          <defs>
            <linearGradient id="waxBodyGrad" x1="0%" y1="0%" x2="100%" y2="0%">
              <stop offset="0%" stopColor={lit ? '#C8A97C' : '#A89782'} />
              <stop offset="18%" stopColor={lit ? '#F0E1C6' : '#C8BAA8'} />
              <stop offset="44%" stopColor={lit ? '#FFFDF6' : '#E2D8CA'} />
              <stop offset="74%" stopColor={lit ? '#ECDDBB' : '#C2B4A1'} />
              <stop offset="100%" stopColor={lit ? '#AD895D' : '#8F7F6B'} />
            </linearGradient>

            <radialGradient ref={sssRef} id="waxSubsurface" cx="50%" cy="6%" r="58%">
              <stop offset="0%" stopColor="#FFF5B8" stopOpacity={lit ? '0.92' : '0'} />
              <stop offset="32%" stopColor="#FFB042" stopOpacity={lit ? '0.62' : '0'} />
              <stop offset="70%" stopColor="#DC6814" stopOpacity={lit ? '0.22' : '0'} />
              <stop offset="100%" stopColor="#981618" stopOpacity="0" />
            </radialGradient>

            <radialGradient id="waxPoolGrad" cx="50%" cy="50%" r="52%">
              <stop offset="0%" stopColor={lit ? '#FFF7CC' : '#C2B4A1'} />
              <stop offset="48%" stopColor={lit ? '#FFCA68' : '#A89A87'} />
              <stop offset="86%" stopColor={lit ? '#D49A56' : '#897B68'} />
              <stop offset="100%" stopColor={lit ? '#A67238' : '#706353'} />
            </radialGradient>

            <linearGradient id="brassGrad" x1="0%" y1="0%" x2="100%" y2="0%">
              <stop offset="0%" stopColor="#5E3A08" />
              <stop offset="22%" stopColor="#B87A1E" />
              <stop offset="45%" stopColor="#F6DF8D" />
              <stop offset="62%" stopColor="#FFF6C9" />
              <stop offset="80%" stopColor="#C3823E" />
              <stop offset="100%" stopColor="#4A2B05" />
            </linearGradient>

            <linearGradient id="brassDarkGrad" x1="0%" y1="0%" x2="100%" y2="0%">
              <stop offset="0%" stopColor="#3B2204" />
              <stop offset="35%" stopColor="#8F5914" />
              <stop offset="55%" stopColor="#D6A24C" />
              <stop offset="100%" stopColor="#3A2003" />
            </linearGradient>

            <radialGradient id="floorShadow" cx="50%" cy="50%" r="50%">
              <stop offset="0%" stopColor="#2C1B14" stopOpacity="0.26" />
              <stop offset="65%" stopColor="#2C1B14" stopOpacity="0.1" />
              <stop offset="100%" stopColor="#2C1B14" stopOpacity="0" />
            </radialGradient>

            <clipPath id="candleBodyClip">
              <path d="M 78 68 C 78 62, 142 62, 142 68 L 143 184 C 143 189, 77 189, 77 184 Z" />
            </clipPath>
          </defs>

          <g transform="translate(0, 20)">
            <ellipse cx="110" cy="247" rx="64" ry="9" fill="url(#floorShadow)" />

            {/* Castiçal barroco */}
            <path
              d="M 56 242 C 56 235, 82 230, 110 230 C 138 230, 164 235, 164 242 C 164 248, 140 251, 110 251 C 80 251, 56 248, 56 242 Z"
              fill="url(#brassGrad)"
              stroke="#3E2404"
              strokeWidth="0.8"
            />
            <ellipse cx="110" cy="234" rx="40" ry="6.5" fill="url(#brassDarkGrad)" />
            <path
              d="M 78 232 C 82 220, 96 216, 110 216 C 124 216, 138 220, 142 232 Z"
              fill="url(#brassGrad)"
            />
            <path
              d="M 101 218 L 98 200 C 92 197, 92 190, 100 187 L 120 187 C 128 190, 128 197, 122 200 L 119 218 Z"
              fill="url(#brassGrad)"
            />
            <ellipse
              cx="110"
              cy="193.5"
              rx="18"
              ry="4.5"
              fill="url(#brassGrad)"
              stroke="#5E3A08"
              strokeWidth="0.6"
            />
            <ellipse cx="110" cy="186" rx="44" ry="8.5" fill="url(#brassDarkGrad)" />
            <ellipse
              cx="110"
              cy="183.5"
              rx="44"
              ry="8"
              fill="url(#brassGrad)"
              stroke="#6B4209"
              strokeWidth="0.7"
            />
            <ellipse cx="110" cy="183" rx="35" ry="5.5" fill="#4E2E06" opacity="0.5" />

            {/* Corpo de cera */}
            <g clipPath="url(#candleBodyClip)">
              <rect x="75" y="60" width="70" height="132" fill="url(#waxBodyGrad)" />
              <rect x="75" y="60" width="70" height="86" fill="url(#waxSubsurface)" />
              <rect x="94" y="72" width="6" height="114" fill="#FFFFFF" opacity={lit ? '0.2' : '0.1'} />
            </g>

            {/* Borda superior e poça de cera derretida */}
            <ellipse
              cx="110"
              cy="68"
              rx="32"
              ry="7.5"
              fill={lit ? '#F7E7C4' : '#CFC2B0'}
              stroke={lit ? '#E5C38A' : '#A49683'}
              strokeWidth="0.8"
            />
            <ellipse cx="110" cy="68.8" rx="25.5" ry="5.4" fill="url(#waxPoolGrad)" />

            {/* Pavio */}
            <path
              d="M 110 69 Q 109.2 61 110 53"
              stroke={lit ? '#2E1A12' : '#26211F'}
              strokeWidth="2.2"
              strokeLinecap="round"
              fill="none"
            />
            {!lit && <circle cx="110" cy="53" r="1.4" fill="#3A3432" />}
          </g>
        </svg>
      </div>

      {/* Indicador simples e legível */}
      <div
        className={`mt-1 inline-flex items-center gap-2 px-4 py-1.5 rounded-full text-sm font-extrabold border shadow-sm ${
          lit
            ? 'bg-amber-50 text-amber-950 border-amber-300'
            : 'bg-stone-100 text-stone-600 border-stone-300'
        }`}
      >
        <Flame size={16} className={lit ? 'text-amber-600' : 'text-stone-400'} />
        {lit
          ? `Vela Acesa • ${activeCount} ${activeCount === 1 ? 'intenção' : 'intenções'}`
          : 'Vela Apagada'}
      </div>
    </div>
  );
}
