// The hazard perception test (/simulations/hazard): an intro, the clips one after another (tap, click or Space when a
// hazard develops), the results, and a review that replays any clip with its scoring window and the learner's taps.
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { useLanguage } from '@/hooks/useLanguage';
import { ROUTES } from '@/lib/constants';
import { cn } from '@/lib/utils';
import { HazardScene } from './HazardScene';
import { COPY, type HazardRun, saveRun, say } from './results';
import { fifths, isSpam, passMark, type Scene, SCENES, scoreTaps } from './scenes';

type Phase = { kind: 'intro' } | { kind: 'cue'; i: number } | { kind: 'play'; i: number } | { kind: 'results' } | { kind: 'review'; i: number };

const CUE_S = 1.6;   // "Clip 3 of 10" before each clip

/** A clock for the clip on screen: seconds since it started, held at its end. */
function useClipClock(scene: Scene | null) {
  const start = useRef(performance.now());
  const restart = useCallback(() => { start.current = performance.now(); }, []);
  const time = useCallback(() => (scene ? Math.min(scene.duration, (performance.now() - start.current) / 1000) : 0), [scene]);
  return useMemo(() => ({ restart, time }), [restart, time]);
}

export function HazardTest() {
  const navigate = useNavigate();
  const { language } = useLanguage();
  const lang = language === 'ms' ? 'ms' : 'en';
  const [phase, setPhase] = useState<Phase>({ kind: 'intro' });
  const taps = useRef<number[][]>(SCENES.map(() => []));
  const [run, setRun] = useState<HazardRun | null>(null);
  const [now, setNow] = useState(0);
  const [flags, setFlags] = useState(0);

  const scene = phase.kind === 'play' || phase.kind === 'review' ? SCENES[phase.i] : null;
  const clock = useClipClock(scene);

  const finish = useCallback(() => {
    const scenes = SCENES.map((s, i) => ({ id: s.id, score: scoreTaps(taps.current[i], s.hazard), taps: taps.current[i] }));
    const total = scenes.reduce((a, s) => a + s.score, 0);
    const result: HazardRun = { at: new Date().toISOString(), total, max: SCENES.length * 5, passed: total >= passMark(SCENES.length), scenes };
    saveRun(result);
    setRun(result);
    setPhase({ kind: 'results' });
  }, []);

  // the cue, then the clip; at a clip's end, the next cue (or the results); a review just stops at the end
  useEffect(() => {
    if (phase.kind === 'cue') {
      const id = window.setTimeout(() => { clock.restart(); setFlags(0); setPhase({ kind: 'play', i: phase.i }); }, CUE_S * 1000);
      return () => window.clearTimeout(id);
    }
    if (phase.kind !== 'play' && phase.kind !== 'review') return;
    clock.restart();
    const id = window.setInterval(() => {
      const t = clock.time();
      setNow(t);
      if (phase.kind === 'play' && t >= SCENES[phase.i].duration) {
        window.clearInterval(id);
        if (phase.i + 1 < SCENES.length) setPhase({ kind: 'cue', i: phase.i + 1 });
        else finish();
      }
    }, 100);
    return () => window.clearInterval(id);
  }, [phase, clock, finish]);

  const tap = useCallback(() => {
    if (phase.kind !== 'play') return;
    taps.current[phase.i].push(clock.time());
    setFlags((f) => f + 1);
  }, [phase, clock]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => { if (e.code === 'Space' && !e.repeat) { e.preventDefault(); tap(); } };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [tap]);

  const begin = () => { taps.current = SCENES.map(() => []); setRun(null); setPhase({ kind: 'cue', i: 0 }); };
  const exit = () => navigate(`${ROUTES.SIMULATIONS}/assessment`);

  return (
    <div className="fixed inset-0 z-[70] overflow-hidden bg-[oklch(var(--road))] text-foreground">
      {scene && <div className="absolute inset-0 touch-none"><HazardScene key={`${phase.kind}:${scene.id}`} scene={scene} time={clock.time} /></div>}

      {phase.kind === 'play' && (
        <>
          <button
            type="button"
            aria-label={say(COPY.tapArea, lang)}
            onPointerDown={(e) => { e.preventDefault(); tap(); }}
            className="absolute inset-0 cursor-crosshair focus-visible:outline-none"
          />
          <div className="pointer-events-none absolute inset-x-0 top-0 flex items-center justify-between gap-3 p-3 sm:p-4">
            <span className="glass-hud rounded-full px-3.5 py-1.5 text-sm font-extrabold tabular-nums text-white">{say(COPY.clip, lang, { i: phase.i + 1, n: SCENES.length })}</span>
            <span className="glass-hud rounded-full px-3.5 py-1.5 text-xs font-bold text-white/95">{say(COPY.badge, lang)}</span>
          </div>
          <div className="pointer-events-none absolute inset-x-0 bottom-0 flex flex-col items-center gap-2 bg-gradient-to-t from-black/80 via-black/40 to-transparent p-4 pb-6">
            <div className="flex h-5 gap-1.5" aria-live="polite">
              {Array.from({ length: Math.min(flags, 12) }, (_, i) => <span key={i} className="h-5 w-3 rounded-sm bg-brand shadow-xs" />)}
            </div>
            <p className="glass-hud rounded-full px-4 py-1.5 text-sm font-bold text-white">{say(COPY.tap, lang)}</p>
          </div>
        </>
      )}

      {phase.kind === 'cue' && (
        <Centre>
          <div className="text-center py-4 space-y-2">
            <span className="pill pill-brand text-[11px] uppercase tracking-wider">{say(COPY.title, lang)}</span>
            <h2 className="font-heading text-3xl font-black tracking-tight tabular-nums text-foreground sm:text-4xl">{say(COPY.clip, lang, { i: phase.i + 1, n: SCENES.length })}</h2>
            <p className="text-xs font-semibold text-muted-foreground">{say(COPY.tap, lang)}</p>
          </div>
        </Centre>
      )}

      {phase.kind === 'intro' && (
        <Centre>
          <div className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="pill pill-brand text-[11px] uppercase tracking-wider">{say(COPY.badge, lang)}</span>
              <span className="pill pill-neutral type-figure text-xs">{SCENES.length} {lang === 'ms' ? 'klip' : 'clips'} · 0–5</span>
            </div>
            <h1 className="font-heading text-2xl font-black tracking-tight text-foreground sm:text-3xl">{say(COPY.title, lang)}</h1>
            <p className="text-sm leading-relaxed text-muted-foreground sm:text-base">{say(COPY.intro, lang, { n: SCENES.length })}</p>
            <div className="rounded-xl border border-border/80 bg-muted/40 p-3.5 text-xs leading-relaxed text-foreground sm:text-sm">
              {say(COPY.rules, lang)}
            </div>
            <div className="flex flex-wrap gap-2.5 pt-1">
              <Button variant="brand" size="lg" className="min-h-11" onClick={begin}>{say(COPY.start, lang)}</Button>
              <Button variant="outline" size="lg" className="min-h-11" onClick={exit}>{say(COPY.back, lang)}</Button>
            </div>
          </div>
        </Centre>
      )}

      {phase.kind === 'results' && run && (
        <Centre wide>
          <div className="space-y-4">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <p className="text-xs font-bold uppercase tracking-wider text-muted-foreground">{say(COPY.result, lang)}</p>
                <p className="mt-1 font-heading text-4xl font-black tracking-tight tabular-nums text-foreground">
                  {run.total} <span className="text-xl font-bold text-muted-foreground">/ {run.max}</span>
                </p>
              </div>
              <span className={cn('pill text-xs', run.passed ? 'pill-success' : 'pill-warning')}>
                {run.passed ? say(COPY.pass, lang) : say(COPY.fail, lang, { mark: passMark(SCENES.length) })}
              </span>
            </div>
            <p className="text-xs font-medium text-muted-foreground">{say(COPY.saved, lang)}</p>
            <ol className="divide-y divide-border/70 rounded-2xl border border-border/80 bg-muted/20 overflow-hidden">
              {run.scenes.map((r, i) => (
                <li key={r.id} className="flex items-center gap-3 px-3.5 py-2.5">
                  <span className="type-figure grid h-7 w-7 shrink-0 place-items-center rounded-lg bg-muted text-xs font-bold text-muted-foreground">{i + 1}</span>
                  <span className="min-w-0 flex-1 text-sm font-semibold text-foreground">
                    {SCENES[i].title[lang]}
                    {r.score === 0 && <span className="block text-xs font-normal text-muted-foreground">{isSpam(r.taps) ? say(COPY.spam, lang) : say(COPY.missed, lang)}</span>}
                  </span>
                  <span className={cn('type-figure w-10 text-right font-heading text-lg font-extrabold', r.score >= 3 ? 'text-success' : 'text-foreground')}>{r.score}/5</span>
                  <Button size="sm" variant="outline" className="min-h-10 shrink-0" onClick={() => setPhase({ kind: 'review', i })}>{say(COPY.review, lang)}</Button>
                </li>
              ))}
            </ol>
            <div className="flex flex-wrap gap-2.5 pt-1">
              <Button variant="brand" size="lg" className="min-h-11" onClick={begin}>{say(COPY.again, lang)}</Button>
              <Button variant="outline" size="lg" className="min-h-11" onClick={exit}>{say(COPY.back, lang)}</Button>
            </div>
          </div>
        </Centre>
      )}

      {phase.kind === 'review' && run && (
        <div className="absolute inset-x-3 bottom-3 sm:inset-x-6 sm:bottom-5">
          <div className="sim-surface mx-auto max-w-3xl space-y-3 rounded-3xl p-4 sm:p-5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2.5">
                <span className="pill pill-brand type-figure text-xs">{run.scenes[phase.i].score} / 5</span>
                <h2 className="font-heading text-base font-extrabold text-foreground sm:text-lg">{SCENES[phase.i].title[lang]}</h2>
              </div>
              <Button size="sm" variant="outline" className="min-h-10" onClick={() => setPhase({ kind: 'results' })}>{say(COPY.close, lang)}</Button>
            </div>
            <Timeline scene={SCENES[phase.i]} taps={run.scenes[phase.i].taps} now={now} />
            <p className="text-xs font-medium text-muted-foreground">{say(COPY.window, lang)}</p>
            <p className="text-sm leading-relaxed text-foreground">{SCENES[phase.i].lesson[lang]}</p>
          </div>
        </div>
      )}
    </div>
  );
}

function Centre({ children, wide = false }: { children: React.ReactNode; wide?: boolean }) {
  return (
    <div className="absolute inset-0 flex items-center justify-center overflow-y-auto p-4 sm:p-6">
      <div className={cn('sim-surface my-auto w-full rounded-3xl p-5 sm:p-7 animate-content-in', wide ? 'max-w-2xl' : 'max-w-lg')}>{children}</div>
    </div>
  );
}

/** The clip's timeline: the scoring window in its five fifths (brightest is worth 5), the learner's taps, the playhead. */
export function Timeline({ scene, taps, now }: { scene: Scene; taps: number[]; now: number }) {
  const at = (t: number) => `${(t / scene.duration) * 100}%`;
  return (
    <div className="relative h-7 w-full rounded-md bg-white/15" role="img" aria-label={`${scene.hazard.from.toFixed(1)}–${scene.hazard.to.toFixed(1)} s`}>
      {fifths(scene.hazard).map(([a, b, points]) => (
        <div key={points} className="absolute inset-y-0 flex items-center justify-center text-[0.65rem] font-bold text-black" style={{ left: at(a), width: `calc(${at(b)} - ${at(a)})`, background: `rgba(242,183,5,${0.35 + points * 0.13})` }}>
          {points}
        </div>
      ))}
      {taps.map((t, i) => <span key={i} className="absolute -top-1 bottom-[-0.25rem] w-0.5 bg-white" style={{ left: at(t) }} />)}
      <span className="absolute inset-y-0 w-0.5 bg-[#ff4d4d]" style={{ left: at(Math.min(now, scene.duration)) }} />
    </div>
  );
}
