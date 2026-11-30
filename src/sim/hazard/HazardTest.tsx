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
            <span className="rounded-full bg-black/55 px-3 py-1.5 text-sm font-semibold text-white">{say(COPY.clip, lang, { i: phase.i + 1, n: SCENES.length })}</span>
            <span className="rounded-full bg-black/55 px-3 py-1.5 text-xs font-medium text-white/90">{say(COPY.badge, lang)}</span>
          </div>
          <div className="pointer-events-none absolute inset-x-0 bottom-0 flex flex-col items-center gap-2 bg-gradient-to-t from-black/70 to-transparent p-4 pb-6">
            <div className="flex h-5 gap-1.5" aria-live="polite">
              {Array.from({ length: Math.min(flags, 12) }, (_, i) => <span key={i} className="h-5 w-3 rounded-sm bg-[#f2b705]" />)}
            </div>
            <p className="text-sm font-semibold text-white">{say(COPY.tap, lang)}</p>
          </div>
        </>
      )}

      {phase.kind === 'cue' && (
        <Centre>
          <p className="text-sm font-semibold uppercase tracking-wide text-muted-foreground">{say(COPY.title, lang)}</p>
          <h2 className="mt-1 font-heading text-3xl font-extrabold">{say(COPY.clip, lang, { i: phase.i + 1, n: SCENES.length })}</h2>
        </Centre>
      )}

      {phase.kind === 'intro' && (
        <Centre>
          <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">{say(COPY.badge, lang)}</p>
          <h1 className="mt-1 font-heading text-2xl font-extrabold sm:text-3xl">{say(COPY.title, lang)}</h1>
          <p className="mt-3 text-sm leading-relaxed text-muted-foreground sm:text-base">{say(COPY.intro, lang, { n: SCENES.length })}</p>
          <p className="mt-2 text-sm leading-relaxed text-muted-foreground sm:text-base">{say(COPY.rules, lang)}</p>
          <div className="mt-5 flex flex-wrap gap-2">
            <Button variant="brand" onClick={begin}>{say(COPY.start, lang)}</Button>
            <Button variant="secondary" className="border border-border/80" onClick={exit}>{say(COPY.back, lang)}</Button>
          </div>
        </Centre>
      )}

      {phase.kind === 'results' && run && (
        <Centre wide>
          <h1 className="font-heading text-2xl font-extrabold">{say(COPY.result, lang)}</h1>
          <p className="mt-1 font-heading text-4xl font-extrabold tabular-nums">{run.total} <span className="text-xl text-muted-foreground">/ {run.max}</span></p>
          <p className={cn('mt-1 text-sm font-semibold', run.passed ? 'text-success' : 'text-muted-foreground')}>
            {run.passed ? say(COPY.pass, lang) : say(COPY.fail, lang, { mark: passMark(SCENES.length) })} · {say(COPY.saved, lang)}
          </p>
          <ol className="mt-4 divide-y divide-border/70 rounded-xl border border-border/80">
            {run.scenes.map((r, i) => (
              <li key={r.id} className="flex items-center gap-3 px-3 py-2.5">
                <span className="w-6 text-sm tabular-nums text-muted-foreground">{i + 1}</span>
                <span className="flex-1 text-sm font-semibold">
                  {SCENES[i].title[lang]}
                  {r.score === 0 && <span className="block text-xs font-normal text-muted-foreground">{isSpam(r.taps) ? say(COPY.spam, lang) : say(COPY.missed, lang)}</span>}
                </span>
                <span className="w-8 text-right font-heading text-lg font-extrabold tabular-nums">{r.score}</span>
                <Button size="sm" variant="outline" onClick={() => setPhase({ kind: 'review', i })}>{say(COPY.review, lang)}</Button>
              </li>
            ))}
          </ol>
          <div className="mt-4 flex flex-wrap gap-2">
            <Button variant="brand" onClick={begin}>{say(COPY.again, lang)}</Button>
            <Button variant="secondary" className="border border-border/80" onClick={exit}>{say(COPY.back, lang)}</Button>
          </div>
        </Centre>
      )}

      {phase.kind === 'review' && run && (
        <div className="absolute inset-x-0 bottom-0 space-y-3 bg-gradient-to-t from-black/85 via-black/70 to-transparent p-4 pt-10 text-white sm:p-6">
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <h2 className="font-heading text-lg font-extrabold">{SCENES[phase.i].title[lang]} · {run.scenes[phase.i].score} / 5</h2>
            <Button size="sm" variant="secondary" onClick={() => setPhase({ kind: 'results' })}>{say(COPY.close, lang)}</Button>
          </div>
          <Timeline scene={SCENES[phase.i]} taps={run.scenes[phase.i].taps} now={now} />
          <p className="text-xs text-white/80">{say(COPY.window, lang)}</p>
          <p className="max-w-3xl text-sm leading-relaxed">{SCENES[phase.i].lesson[lang]}</p>
        </div>
      )}
    </div>
  );
}

function Centre({ children, wide = false }: { children: React.ReactNode; wide?: boolean }) {
  return (
    <div className="absolute inset-0 flex items-center justify-center overflow-y-auto p-4">
      <div className={cn('w-full rounded-2xl border border-border/80 bg-card p-5 shadow-xl sm:p-7', wide ? 'max-w-2xl' : 'max-w-lg')}>{children}</div>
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
