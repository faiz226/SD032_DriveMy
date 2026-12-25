// Before driving: assessment (the full circuit, marked and saved), practice (one station, restarted at will,
// never saved) or free drive (anywhere in the yard, for fun: nothing marked or saved). The world is already
// loading behind it, once, for all three.
import { motion, useReducedMotion } from 'motion/react';
import { Button } from '@/components/ui/button';
import { RoadTip } from '@/components/shared/RoadTip';
import { useLanguage } from '@/hooks/useLanguage';
import { HAZARD_PERCEPTION_ENABLED } from '@/lib/features';
import { REDUCED_TRANSITION, SPRING_SMOOTH } from '@/lib/motion';
import { cn } from '@/lib/utils';
import type { Mode, StationId } from '../contracts';
import { circuit } from '../data';
import { useKeyNames } from '../input';
import { type SettingsProps, SimSettings } from './Settings';
import { stationName } from './Verdict';

/** What the panel offers: the rules' two modes, and free drive, which the rules never see. */
export type PanelMode = Mode | 'free';

interface Props {
  mode: PanelMode;
  drill: StationId;
  ready: boolean;
  onMode(m: PanelMode): void;
  onDrill(id: StationId): void;
  onStart(): void;
  /** A free camera over the circuit first: nothing marked. */
  onExplore(): void;
  onExit(): void;
  /** Open the hazard perception test when HAZARD_PERCEPTION_ENABLED is true. */
  onHazard?(): void;
  /** The simulator's own settings (Settings.tsx): the same panel the settings button opens while driving. */
  settings: SettingsProps;
}

export function ModePanel({ mode, drill, ready, onMode, onDrill, onStart, onExplore, onExit, onHazard, settings }: Props) {
  const { t, language } = useLanguage();
  const reduced = useReducedMotion() ?? false;
  const names = useKeyNames();
  const ms = language === 'ms';
  const choice = (selected: boolean) => cn('tile text-left', selected ? 'tile-selected' : 'tile-open');

  // Structured Key -> Action list replacing the old dense paragraph (F13).
  const keyRows: { keys: string; action: string }[] = [
    { keys: names.go, action: settings.gears === 'on' ? (ms ? 'Memecut' : 'Accelerate') : (ms ? 'Maju' : 'Forward') },
    { keys: names.back, action: settings.gears === 'on' ? (ms ? 'Brek' : 'Brake') : (ms ? 'Brek / Undur' : 'Brake / Reverse') },
    { keys: `${names.left} / ${names.right}`, action: ms ? 'Pusing stereng' : 'Steer' },
    { keys: names.handbrake, action: ms ? 'Brek tangan' : 'Handbrake' },
    { keys: names.gear, action: ms ? 'Tukar gear D / R' : 'Gear D / R' },
    { keys: 'Esc', action: ms ? 'Jeda' : 'Pause' },
  ];

  return (
    <div className="absolute inset-0 flex items-center justify-center bg-[oklch(var(--road)/0.64)] p-2 sm:p-5">
      {/* Constrained modal height with internal scroll + sticky action footer on calm high-contrast surface (F03 / F05). */}
      <motion.section
        initial={{ opacity: 0, y: reduced ? 0 : 12, scale: reduced ? 1 : 0.985 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        transition={reduced ? REDUCED_TRANSITION : SPRING_SMOOTH}
        className="sim-surface flex h-[min(calc(100%-0.5rem),740px)] w-full max-w-xl flex-col overflow-hidden rounded-3xl"
        aria-labelledby="sim-mode-title"
      >
        {/* Pinned compact header */}
        <header className="shrink-0 space-y-0.5 border-b border-border/80 px-4 py-2.5 sm:px-6 sm:py-4">
          <h1 id="sim-mode-title" className="font-heading text-lg font-extrabold tracking-tight text-card-foreground sm:text-2xl">
            {t('sim.mode.title')}
          </h1>
          <p className="text-xs text-muted-foreground sm:text-sm">{t('sim.label')}</p>
        </header>

        {/* Independently scrollable body */}
        <div className="scroll-stable min-h-0 flex-1 space-y-3.5 overflow-y-auto px-4 py-3 sm:space-y-4 sm:px-6 sm:py-4">
          <div role="radiogroup" aria-label={t('sim.mode.title')} className="grid gap-2.5 sm:grid-cols-3">
            {(['assessment', 'practice', 'free'] as const).map((m) => (
              <button
                key={m}
                type="button"
                role="radio"
                aria-checked={mode === m}
                onClick={() => onMode(m)}
                className={cn(choice(mode === m), 'min-h-11 flex flex-col items-start gap-1 p-3')}
              >
                <span className="font-heading text-sm font-extrabold text-foreground sm:text-base">{t(`sim.mode.${m}`)}</span>
                <span className="text-xs leading-snug text-muted-foreground sm:text-[0.8125rem]">{t(`sim.mode.${m}Desc`)}</span>
              </button>
            ))}
          </div>
          {HAZARD_PERCEPTION_ENABLED && onHazard && (
            <button
              type="button"
              onClick={onHazard}
              className={cn(choice(false), 'min-h-11 flex w-full flex-col items-start gap-1 p-3 text-left')}
            >
              <span className="font-heading text-sm font-extrabold text-foreground sm:text-base">
                {ms ? 'Ujian persepsi bahaya' : 'Hazard perception test'} →
              </span>
              <span className="text-xs leading-snug text-muted-foreground sm:text-[0.8125rem]">
                {ms
                  ? '10 klip pendek: ketik apabila bahaya berkembang. Dimarkah seperti ujian UK.'
                  : '10 short clips: tap when a hazard develops. Scored like the UK test.'}
              </span>
            </button>
          )}
          {mode === 'practice' && (
            <div className="space-y-2">
              <h2 className="font-heading text-sm font-bold text-card-foreground sm:text-base">{t('sim.hud.drills')}</h2>
              <div role="radiogroup" aria-label={t('sim.hud.drills')} className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                {circuit.stations.map((st) => (
                  <button
                    key={st.id}
                    type="button"
                    role="radio"
                    aria-checked={drill === st.id}
                    onClick={() => onDrill(st.id)}
                    className={cn(choice(drill === st.id), 'type-label-strong min-h-11 flex items-center px-3 py-2 text-sm')}
                  >
                    {st.order}. {stationName(t, st.id)}
                  </button>
                ))}
              </div>
            </div>
          )}

          <RoadTip className="p-3.5 sm:p-4" />

          {/* Clean Key -> Action reference table (F13 — zero paragraphs) */}
          <div className="rounded-2xl border border-border/80 bg-muted/45 p-3">
            <p className="mb-2 text-xs font-bold uppercase tracking-wider text-muted-foreground">
              {t('sim.settings.controls')}
            </p>
            <dl className="grid grid-cols-2 gap-x-3 gap-y-1.5 text-xs">
              {keyRows.map((row) => (
                <div key={row.action} className="flex items-center justify-between gap-2">
                  <dt className="text-muted-foreground">{row.action}</dt>
                  <dd>
                    <kbd className="rounded-md border border-border bg-card px-1.5 py-0.5 font-mono text-[0.7rem] font-bold text-foreground">
                      {row.keys}
                    </kbd>
                  </dd>
                </div>
              ))}
            </dl>
          </div>

          <details className="space-y-3 border-t border-border/80 pt-2.5">
            <summary className="type-label-strong min-h-11 inline-flex cursor-pointer items-center rounded-lg px-1 text-card-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring">
              {t('sim.settings.title')}
            </summary>
            <SimSettings settings={settings} />
          </details>
        </div>

        {/* Sticky action footer: primary Start, secondary Explore, proper tertiary Exit button */}
        <footer className="shrink-0 flex flex-wrap items-center gap-2 border-t border-border/80 bg-card/98 px-4 py-2.5 sm:px-6 sm:py-3.5">
          <Button variant="brand" disabled={!ready} onClick={onStart} className="flex-1 sm:flex-none">
            {mode === 'assessment' ? t('sim.mode.startAssessment') : mode === 'free' ? t('sim.mode.startFree') : t('sim.mode.startPractice', { station: stationName(t, drill) })}
          </Button>
          <Button variant="outline" disabled={!ready} onClick={onExplore}>{t('sim.explore.start')}</Button>
          <Button variant="secondary" className="border border-border/80" onClick={onExit}>{t('sim.hud.exit')}</Button>
        </footer>
      </motion.section>
    </div>
  );
}
