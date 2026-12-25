// While the circuit loads: the yard's own map, its route painting itself as the files arrive, a car riding the
// front of the paint, each station's number lighting as it is reached, a progress road bar, station preview strip,
// and a rotating driving tip so the loading screen feels purposeful and complete (F10). Every part has a fixed
// height (the owner, 1 Dec: it jumped up and down as the station text and the tip changed length).
import { useProgress } from '@react-three/drei';
import { useEffect, useRef, useState } from 'react';
import { useLanguage } from '@/hooks/useLanguage';
import type { TranslationKey } from '@/lib/translations';
import { cn } from '@/lib/utils';
import { circuit } from '../data';
import { GRASS, H, KERB, LINE, PAVEMENT, STATIONS, toMap, W } from './Minimap';
import { Steps } from './Steps';
import { stationName } from './Verdict';

const SAMPLES = circuit.route.samples;
const TOTAL = SAMPLES[SAMPLES.length - 1][0];
const EASE_S = 0.35;      // how quickly the paint catches up with the files
const LINGER_MS = 600;    // the finished lap stays this long before the map fades
const FADE_MS = 340;      // ui-motion-craft exit/transition <= 400ms

const reducedMotion = () => typeof window !== 'undefined' && !!window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

const PIECES = (() => {
  const out: { d: string; s0: number; s1: number }[] = [];
  SAMPLES.forEach((q, i) => {
    const [x, y] = toMap([q[1], q[2]]);
    const jump = i === 0 || Math.hypot(q[1] - SAMPLES[i - 1][1], q[2] - SAMPLES[i - 1][2]) > 1;
    if (jump) out.push({ d: `M${x.toFixed(2)} ${y.toFixed(2)}`, s0: q[0], s1: q[0] });
    else { out[out.length - 1].d += `L${x.toFixed(2)} ${y.toFixed(2)}`; out[out.length - 1].s1 = q[0]; }
  });
  return out;
})();

/** The car at `s` metres along the route: where, and which way it faces on the map (degrees). */
function carAt(s: number): [number, number, number] {
  let lo = 0;
  let hi = SAMPLES.length - 1;
  while (hi - lo > 1) { const mid = (lo + hi) >> 1; if (SAMPLES[mid][0] <= s) lo = mid; else hi = mid; }
  const a = SAMPLES[lo];
  const b = SAMPLES[Math.min(lo + 1, SAMPLES.length - 1)];
  const f = b[0] > a[0] ? Math.min(1, Math.max(0, (s - a[0]) / (b[0] - a[0]))) : 0;
  const [x, y] = toMap([a[1] + (b[1] - a[1]) * f, a[2] + (b[2] - a[2]) * f]);
  return [x, y, (Math.atan2(-(b[2] - a[2]), b[1] - a[1]) * 180) / Math.PI];
}

export function LoadingMap({ ready }: { ready: boolean }) {
  const { t, language } = useLanguage();
  const files = useProgress((p) => p.progress);
  const goal = ready ? 100 : Math.min(97, files);
  const [shown, setShown] = useState(0);
  const [phase, setPhase] = useState<'loading' | 'fading' | 'gone'>('loading');
  const [tipIndex, setTipIndex] = useState(0);
  const now = useRef(0);

  const tips = [t('dashboard.tip.1'), t('dashboard.tip.2'), t('dashboard.tip.3')];

  useEffect(() => {
    if (reducedMotion()) return;
    const id = window.setInterval(() => setTipIndex((i) => (i + 1) % 3), 4500);
    return () => window.clearInterval(id);
  }, []);

  useEffect(() => {
    if (reducedMotion()) { now.current = goal; setShown(goal); return; }
    let raf = 0;
    let last = performance.now();
    const step = (time: number) => {
      const dt = Math.min(0.1, (time - last) / 1000);
      last = time;
      const v = now.current + (goal - now.current) * (1 - Math.exp(-dt / EASE_S));
      now.current = Math.abs(goal - v) < 0.05 ? goal : v;
      setShown(now.current);
      if (now.current !== goal) raf = requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
  }, [goal]);

  useEffect(() => {
    if (!ready || shown < 100) return;
    if (reducedMotion()) { setPhase('gone'); return; }
    const fade = window.setTimeout(() => setPhase('fading'), LINGER_MS);
    const gone = window.setTimeout(() => setPhase('gone'), LINGER_MS + FADE_MS);
    return () => { window.clearTimeout(fade); window.clearTimeout(gone); };
  }, [ready, shown]);

  if (phase === 'gone') return null;
  const s = (shown / 100) * TOTAL;
  const [cx, cy, heading] = carAt(s);
  const next = STATIONS.find((st) => st.s > s) ?? STATIONS[STATIONS.length - 1] ?? null;
  const pct = Math.round(shown);
  const dot = Math.max(W, H) * 0.022;

  return (
    <div
      className={cn(
        'absolute inset-0 z-20 flex items-start justify-center overflow-y-auto bg-[oklch(var(--road))] p-3.5 sm:items-center sm:p-6 transition-[opacity,transform] ease-out motion-reduce:transition-none',
        phase === 'fading' && 'pointer-events-none scale-[1.015] opacity-0',
      )}
      style={{ transitionDuration: `${FADE_MS}ms` }}
      role="progressbar"
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={pct}
      aria-label={t('sim.loading', { pct })}
    >
      <div className="flex w-full max-w-3xl flex-col gap-3 sm:gap-4">
        {/* Progress road header (F10) */}
        <div className="space-y-2 rounded-2xl border border-white/12 bg-white/[0.04] px-4 py-3 sm:px-5 sm:py-3.5">
          <div className="flex items-baseline justify-between gap-3">
            <p className="font-heading text-base font-extrabold text-[oklch(var(--paint))] sm:text-lg">
              {t('sim.loading', { pct })}
            </p>
            <span className="type-figure text-xs font-bold text-brand">{pct}%</span>
          </div>
          {/* Styled tarmac progress road bar */}
          <div aria-hidden="true" className="relative h-5 overflow-hidden rounded-full bg-[#10100E] border border-white/15 sm:h-6">
            <div className="absolute inset-x-3 top-1/2 h-[2px] -translate-y-1/2 border-t-2 border-dashed border-white/25" />
            <div
              className="absolute inset-y-0 left-0 rounded-full bg-brand/30 border-r-2 border-brand"
              style={{ width: `${Math.max(4, pct)}%` }}
            />
            <span
              className="absolute top-1/2 h-3 w-5 -translate-x-1/2 -translate-y-1/2 rounded-[3px] bg-brand shadow-[0_0_10px_rgba(243,184,29,0.65)]"
              style={{ left: `${Math.max(4, Math.min(96, pct))}%` }}
            />
          </div>
        </div>

        {/* Circuit map (preserved intact, framed cleanly) */}
        <div className="overflow-hidden rounded-2xl border border-white/15 bg-[#10100E] p-1.5 sm:p-2">
          <svg viewBox={`0 0 ${W.toFixed(1)} ${H.toFixed(1)}`} className="max-h-[34dvh] w-full rounded-xl sm:max-h-[42dvh]" aria-hidden>
            <rect width={W} height={H} fill={GRASS} />
            <path d={PAVEMENT} fillRule="evenodd" fill="#E4E3DE" stroke={KERB} strokeWidth={0.6} />
            {PIECES.map((p, i) => (
              <path key={`r${i}`} d={p.d} fill="none" stroke={LINE} strokeWidth={0.5} strokeDasharray="1.2 1.2" opacity={0.35} />
            ))}
            {PIECES.map((p, i) => {
              const f = p.s1 > p.s0 ? Math.min(1, Math.max(0, (s - p.s0) / (p.s1 - p.s0))) : s >= p.s0 ? 1 : 0;
              return f > 0 && (
                <path key={`p${i}`} d={p.d} fill="none" stroke={LINE} strokeWidth={1} strokeLinejoin="round" strokeLinecap="round"
                  pathLength={1} strokeDasharray="1 1" strokeDashoffset={1 - f} />
              );
            })}
            {STATIONS.map((st) => {
              const [x, y] = toMap(st.at);
              const reached = s >= st.s;
              return (
                <g key={st.id} transform={`translate(${x} ${y})`}>
                  <circle r={dot} fill={reached ? 'oklch(var(--road))' : 'oklch(var(--paint))'} stroke="oklch(var(--road))" strokeWidth={dot * 0.15} />
                  <text textAnchor="middle" dominantBaseline="central" fontSize={dot * 1.2} fontWeight={700}
                    fill={reached ? 'oklch(var(--paint))' : 'oklch(var(--road))'}>{st.n}</text>
                </g>
              );
            })}
            <g transform={`translate(${cx} ${cy}) rotate(${heading})`}>
              <rect x={-3} y={-1.45} width={6} height={2.9} rx={0.9} fill="oklch(var(--road))" stroke="oklch(var(--paint))" strokeWidth={0.35} />
              <rect x={0.55} y={-1.05} width={1.25} height={2.1} rx={0.3} fill="oklch(var(--paint))" opacity={0.9} />
              <rect x={-2.25} y={-1} width={0.85} height={2} rx={0.25} fill="oklch(var(--paint))" opacity={0.6} />
            </g>
          </svg>
        </div>

        {/* Bottom 2-card info strip: active station brief + 7-station preview & rotating driving tip (F10) */}
        <div className="grid gap-3 sm:grid-cols-[1.15fr_1fr]">
          <div className="h-[8.5rem] space-y-1.5 overflow-hidden rounded-2xl border border-white/12 bg-white/[0.04] p-4 text-[oklch(var(--paint))] [mask-image:linear-gradient(to_bottom,black_82%,transparent)] sm:h-[15.5rem]" aria-live="off">
            {next && (
              <>
                <p className="text-xs font-bold uppercase tracking-wider text-brand">
                  {t('sim.hud.next')} · #{next.n}
                </p>
                <p className="font-heading text-base font-extrabold leading-snug">
                  {stationName(t, next.id)}
                </p>
                <p className="text-xs leading-relaxed opacity-85 line-clamp-2">{t(`sim.tips.${next.id}` as TranslationKey)}</p>
                <Steps id={next.id} className="hidden text-xs opacity-80 sm:block" />
              </>
            )}
          </div>

          <div className="flex h-[12rem] flex-col justify-between gap-3 overflow-hidden rounded-2xl border border-white/12 bg-white/[0.04] p-4 text-[oklch(var(--paint))] sm:h-[15.5rem]">
            <div className="space-y-1.5">
              <p className="text-xs font-bold uppercase tracking-wider text-white/65">
                {language === 'ms' ? 'Stesen litar' : 'Circuit stations'}
              </p>
              <div className="flex flex-wrap gap-1.5">
                {STATIONS.map((st) => {
                  const reached = s >= st.s;
                  const isCurrent = next?.id === st.id;
                  return (
                    <span
                      key={st.id}
                      className={cn(
                        'inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[0.7rem] font-bold',
                        isCurrent
                          ? 'bg-brand text-brand-foreground'
                          : reached
                            ? 'bg-white/20 text-white'
                            : 'bg-white/8 text-white/65',
                      )}
                    >
                      <span className="type-figure">{st.n}</span>
                      <span className="max-w-[7rem] truncate">{stationName(t, st.id)}</span>
                    </span>
                  );
                })}
              </div>
            </div>
            <p className="h-[3.6rem] shrink-0 overflow-hidden border-t border-white/10 pt-2.5 text-xs leading-snug text-white/80 line-clamp-3">
              <span className="font-bold text-brand">{t('dashboard.tip.title')}: </span>
              {tips[tipIndex]}
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
