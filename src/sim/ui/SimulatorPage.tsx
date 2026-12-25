// DriveMy v2's simulator. One world, loaded once. Assessment is the full circuit, marked and saved; practice is
// one station at a time, restarted at will and never saved; free drive (the owner, 20 Oct) is the yard for fun,
// among the traffic, which the rules never see: nothing marked, nothing saved. Picking or restarting a station
// moves the car; nothing reloads. The verdict comes from the rules session alone: no button can pass a run.
import { levelFor, levelLoops, spawnLookYaw } from '../guidance';
import { Canvas } from '@react-three/fiber';
import { Physics } from '@react-three/rapier';
import { useQueryClient } from '@tanstack/react-query';
import { ArrowsClockwise } from '@/components/ui/icons';
import { lazy, Suspense, useCallback, useEffect, useMemo, useRef, useState, useSyncExternalStore } from 'react';
import { Navigate, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { useLanguage } from '@/hooks/useLanguage';
import { ROUTES } from '@/lib/constants';
import { HAZARD_PERCEPTION_ENABLED } from '@/lib/features';
import { cn } from '@/lib/utils';
import { invalidateLearnerData } from '@/lib/queryKeys';
import { OFFLINE_QUEUED_ID, saveSimulationResult } from '@/services/results.service';
import { useAuthStore } from '@/stores/authStore';
import { useUIStore } from '@/stores/uiStore';
import type { SimEvent, StationId, VehicleSample } from '../contracts';
import { circuit, rules, swift } from '../data';
import { rad } from '../geom';
import { useDriver, useGearPref, useHead, useKeyboardControls, useSettingsPanel, useTouchPref, useTouchUi } from '../input';
import { OtherCars } from '../physics/OtherCars';
import { Traffic } from '../traffic/model';
import { TrafficView } from '../traffic/TrafficView';
import { type CarApi, SwiftCar } from '../physics/SwiftCar';
import type { MirrorId } from '../physics/mirrors';
import { TIERS, type TierPref, useQualityPref, useTier } from '../quality';
import { runRecord } from '../record';
import { TouchControls } from './TouchControls';
import { Daylight, TopDownCamera, World } from '../world/World';
import { DirectionGuide } from '../world/DirectionGuide';
import { useLevel } from '../world/walls';
import { Scenery } from '../world/Scenery';
import { Hud, HUD_PLATE } from './Hud';
import type { SettingsProps } from './Settings';
import { ModePanel, type PanelMode } from './ModePanel';
import { type Pose, spawnPose, useRun } from './run';
import { Autopilot, PERF_TOOLS } from './autopilot';
import { CameraKick, ChaseCamera, dprFor, FrameProbe, HeadDrag, RampGate, RenderScale, WhereNext } from './scene';
import { engineSound, farHornSound, hornSound, onSafetyVoiceStart, pauseSound, playFunVoiceUrl, say, startEngine, stopEngine, stopVoice, unlockSound, useNarration, useVoicePref } from './sound';
import { FunVoiceController, useFunVoicesPref } from '../voices/engine';
import type { FunVoiceTrigger } from '../voices/lines';
import { briefPlanFor, markBriefSeen } from './start';
import { Eggs, RoofNote, useEggs, useKonami, ZebraCat } from './Eggs';
import { LoadingMap } from './LoadingMap';
import { EXPLORE_CANVAS, ExploreHud, SpectatorCamera } from './Spectator';
import { type SaveStatus, VerdictView } from './Verdict';

type Phase = 'choose' | 'explore' | 'drive' | 'verdict';
const STATIONS = new Set<string>(circuit.stations.map((s) => s.id));
const isStation = (id: string | undefined): id is StationId => !!id && STATIONS.has(id);
/** /simulations/free opens free drive; a station's id, its practice; anything else, the assessment. */
/** Practice's next drill, in the circuit's order; after the last, the first. */
const ORDER = [...circuit.stations].sort((a, b) => a.order - b.order).map((st) => st.id);
const nextStation = (id: StationId): StationId => ORDER[(ORDER.indexOf(id) + 1) % ORDER.length];
const modeFor = (id: string | undefined): PanelMode => (id === 'free' ? 'free' : isStation(id) ? 'practice' : 'assessment');

const stationStart = (id: StationId): Pose => {
  const st = circuit.stations.find((s) => s.id === id)!;
  return { at: st.start.at, heading: rad(st.start.heading_deg) };
};

const zoomNow = () => useDriver.getState().zoom;
const zoomBy = (f: number) => useDriver.getState().zoomBy(f);

// Only a phone must turn sideways: the controls do not fit its portrait. A tablet in portrait (an iPad on a rotation
// lock) has room, and the wall used to cover every button there.
const portraitNow = () => window.innerHeight > window.innerWidth && window.innerWidth < 700;
const onResize = (cb: () => void) => { window.addEventListener('resize', cb); return () => window.removeEventListener('resize', cb); };

/** A duplicate key means the row is already there: this run was saved. */
const isDuplicate = (err: unknown) => (err as { code?: string } | null)?.code === '23505';

const canWebGL = () => {
  try {
    const c = document.createElement('canvas');
    return Boolean(c.getContext('webgl2') || c.getContext('webgl'));
  } catch { return false; }
};

// Guarded lazy import: Vite replaces __HAZARD_PERCEPTION_ENABLED__ at build time so HazardTest
// is completely omitted from `dist/` and `sw.js` while HAZARD_PERCEPTION_ENABLED is false.
const LazyHazardTest = __HAZARD_PERCEPTION_ENABLED__
  ? lazy(() => import('../hazard/HazardTest').then((m) => ({ default: m.HazardTest })))
  : null;

/** The 3D scene needs WebGL. Without it, or after the browser drops it, say so rather than load forever. */
export function SimulatorPage() {
  const { t } = useLanguage();
  const navigate = useNavigate();
  const supported = useMemo(() => canWebGL(), []);
  const [lost, setLost] = useState(false);
  useEffect(() => {
    const onLost = () => setLost(true);
    window.addEventListener('webglcontextlost', onLost, true);   // the event does not bubble: listen while it travels down
    return () => window.removeEventListener('webglcontextlost', onLost, true);
  }, []);
  const { id } = useParams<{ id: string }>();
  if (id === 'hazard') {
    if (!LazyHazardTest) return <Navigate to={ROUTES.SIMULATIONS} replace />;
    if (supported && !lost) {
      return (
        <Suspense fallback={null}>
          <LazyHazardTest />
        </Suspense>
      );
    }
  }
  if (supported && !lost) return <SimulatorScene />;
  return (
    <div role="alert" className="fixed inset-0 z-[70] flex flex-col items-center justify-center gap-4 bg-background p-6 text-center">
      <p className="max-w-sm text-lg font-semibold">{t(supported ? 'sim.webglLost' : 'sim.noWebgl')}</p>
      <div className="flex gap-2">
        {supported && <button type="button" className="rounded-lg bg-primary px-5 py-3 font-semibold text-primary-foreground" onClick={() => window.location.reload()}>{t('sim.reload')}</button>}
        <button type="button" className="rounded-lg border border-border bg-card px-5 py-3 font-semibold" onClick={() => navigate(ROUTES.SIMULATIONS)}>{t('common.back')}</button>
      </div>
    </div>
  );
}

function SimulatorScene() {
  const { id } = useParams<{ id: string }>();
  const [params] = useSearchParams();
  const autopilotMode = PERF_TOOLS ? params.get('autopilot') : null;
  const autopilotOn = autopilotMode === '1' || autopilotMode === 'faults';
  const probe = PERF_TOOLS && params.get('perf') === '1';
  const mirrorsOn = !(PERF_TOOLS && params.get('mirrors') === '0');   // performance runs can switch them off
  const sceneryOn = !(PERF_TOOLS && params.get('scenery') === '0');   // and the land round the yard
  const trafficOn = !(PERF_TOOLS && params.get('traffic') === '0');   // and the moving cars' drawing (they still drive)
  const navigate = useNavigate();
  const { t, language } = useLanguage();
  const user = useAuthStore((s) => s.user);
  const queryClient = useQueryClient();
  const touch = useTouchUi();
  const touchPref = useTouchPref((s) => s.pref);
  const voicePref = useVoicePref((s) => s.pref);
  const funVoicesEnabled = useFunVoicesPref((s) => s.enabled);
  const innerVoice = useFunVoicesPref((s) => s.innerVoice);
  const gearPref = useGearPref((s) => s.pref);
  const qualityPref = useQualityPref((s) => s.pref);
  const auto_ = useTier();
  const forced = PERF_TOOLS ? params.get('quality') : null;   // performance runs can force a tier
  const tier = forced === 'low' || forced === 'medium' ? forced : auto_.tier;
  const detected = auto_.detected;
  const doors = PERF_TOOLS && params.get('interior') === '0';   // performance runs: the cut list's door-mirrors-only
  const spec = useMemo(() => (doors ? { ...TIERS[tier], mirrors: { ...TIERS[tier].mirrors, ids: ['left', 'right'] as MirrorId[] } } : TIERS[tier]), [doors, tier]);
  const portrait = useSyncExternalStore(onResize, portraitNow, () => false);
  const topDown = useDriver((s) => s.topDown);
  const paused = useDriver((s) => s.paused);
  const chase = useDriver((s) => s.chase);
  const verdict = useRun((s) => s.state.verdict);
  const chaseUsed = useRun((s) => s.chaseUsed);

  const car = useRef<CarApi>(null);
  const carGroup = useCallback(() => car.current?.group() ?? null, []);
  const [phase, setPhase] = useState<Phase>('choose');
  const phaseRef = useRef<Phase>('choose');
  const [mode, setMode] = useState<PanelMode>(() => modeFor(id));
  const modeRef = useRef<PanelMode>(mode);
  useEffect(() => { modeRef.current = mode; }, [mode]);
  const free = useRef(false);   // the run under way is free drive: the rules never see it
  const [funVoices] = useState(() => new FunVoiceController({
    player: { play: playFunVoiceUrl },
  }));
  const idleS = useRef(0);
  const slowS = useRef(0);
  const driveS = useRef(0);
  const randomTried = useRef(false);
  const triggerFun = useCallback((trigger: FunVoiceTrigger, eventId?: string) => {
    const d = useDriver.getState();
    const fv = useFunVoicesPref.getState();
    void funVoices.trigger(
      trigger,
      {
        mode: modeRef.current,
        phase: phaseRef.current,
        paused: d.paused,
        starting: d.starting,
        masterVoiceOn: useVoicePref.getState().pref === 'on',
        funVoicesOn: fv.enabled,
        safetySpeaking: useNarration.getState().speaking,
        innerVoice: fv.innerVoice,
        language,
      },
      eventId,
    );
  }, [funVoices, language]);
  const eggs = useRef<Eggs | null>(null);   // free drive's surprises
  const getEggs = useCallback(() => eggs.current, []);
  const lastSample = useRef<VehicleSample | null>(null);
  const spoken = useRef(new Set<string>());   // the briefs read this visit: each once, never again on a respawn
  const starts = useRef(0);                   // the latest start: an older one stops where it is
  const [drill, setDrill] = useState<StationId>(isStation(id) ? id : 'hill-start');
  const [start] = useState<Pose>(() => (isStation(id) ? stationStart(id) : spawnPose()));
  const [ready, setReady] = useState(false);
  const [loads, setLoads] = useState(0);
  const [save, setSave] = useState<SaveStatus | null>(null);
  const savedRun = useRef<string | null>(null);
  const auto = useRef<Autopilot | null>(null);
  const drove = useRef(false);
  // the other cars: a fresh yard of them each run, stepped with the physics in onStep
  const [firstTraffic] = useState(() => new Traffic(circuit, swift));
  const traffic = useRef(firstTraffic);
  const [trafficVersion, setTrafficVersion] = useState(0);
  const getTraffic = useCallback(() => traffic.current, []);

  // the autopilot never loses focus to a person, so it never pauses for it
  const settingsOpen = useSettingsPanel((s) => s.open);
  useKeyboardControls(phase === 'drive' && !autopilotOn && !settingsOpen);   // the settings take the keys while open
  // scripts/sim-demo.mjs times its screenshots from these (development and performance builds only)
  useEffect(() => { if (PERF_TOOLS) Object.assign(window, { __simRun: useRun, __simDriver: useDriver, __simHead: useHead, __simCar: () => car.current, __simEggs: getEggs }); }, [getEggs]);
  useEffect(() => () => {
    useDriver.getState().set({ throttle: 0, brake: 0, wheel: 0, paused: false, topDown: false, indicator: 0, starting: null });
    funVoices.stop();
    stopEngine();
  }, [funVoices]);
  useEffect(() => onSafetyVoiceStart(() => funVoices.stop()), [funVoices]);
  useEffect(() => { if (portrait) useDriver.getState().set({ paused: true }); }, [portrait]);
  useEffect(() => {
    pauseSound(paused);
    if (paused) funVoices.stop();
  }, [paused, funVoices]);
  useKonami(mode === 'free' && phase === 'drive');
  // the horn, in every mode; in free drive the cars ahead flash their hazards back and honk back
  useEffect(() => useDriver.subscribe((now, before) => {
    if (phaseRef.current !== 'drive') return;
    if (now.indicator !== before.indicator && now.indicator !== 0) {
      triggerFun('pre_turn');
    }
    if (now.horn === before.horn) return;
    hornSound();
    if (!free.current) triggerFun('honk');
    const at = lastSample.current;
    if (free.current && at && traffic.current.honk(at) > 0) {
      farHornSound();
      useEggs.getState().say('sim.egg.wave');
    }
  }), [triggerFun]);
  // the instructor: each station's brief as it arms, its outcome, and the verdict
  useEffect(() => useRun.subscribe((now, before) => {
    if (phaseRef.current !== 'drive') return;
    for (const st of now.state.stations) {
      if (st.status === before.state.stations.find((s) => s.id === st.id)?.status) continue;
      const brief = `sim.tips.${st.id}`;
      if (st.status === 'armed') { if (!spoken.current.has(brief)) { spoken.current.add(brief); void say(brief, language); } }
      else if (st.status === 'cleared') {
        say('sim.voice.cleared', language);
        if (st.id === 'side-parking' || st.id === 'parallel-parking') triggerFun('parking_good', `clear:${now.runId}:${st.id}`);
        else triggerFun('pass', `pass:${now.runId}:${st.id}`);
      }
      else if (st.status === 'failed') say('sim.voice.notCleared', language);
    }
    if (now.state.faults.length > before.state.faults.length) {
      const f = now.state.faults[now.state.faults.length - 1];
      const evtKey = `fault:${now.runId}:${now.state.faults.length}`;
      if (f.kind === 'kerb') triggerFun('kerb', evtKey);
      else if (f.kind === 'rollback') triggerFun('hill_rollback', evtKey);
      else if (f.kind === 'centre_line') triggerFun('wrong_lane', evtKey);
      else if (f.kind === 'not_in_bay') triggerFun('parking_bad', evtKey);
      else if (f.kind === 'pole' || f.kind === 'cone' || f.kind === 'collision') triggerFun('near_miss', evtKey);
    }
    if (now.state.verdict && !before.state.verdict) {
      funVoices.stop();
      say(now.state.verdict.pass ? 'sim.voice.pass' : 'sim.voice.fail', language);
    }
  }), [language, triggerFun, funVoices]);

  const [recapInfo, setRecapInfo] = useState<{ exerciseId: string; voiceKey: string; recapKey: string; showRecap: boolean } | null>(null);
  const skipBriefRef = useRef<(() => void) | null>(null);
  const go = useCallback((next: Phase) => {
    phaseRef.current = next;
    // back at the menu, or looking round the yard, no level is on: its walls come down (a start puts the right ones up)
    if (next === 'choose' || next === 'explore' || next === 'verdict') {
      funVoices.stop();
    }
    if (next === 'choose' || next === 'explore') {
      useLevel.getState().set(null);
      stopVoice();
      setRecapInfo(null);
    }
    useUIStore.getState().setActiveSession(next === 'drive');
    setPhase(next);
  }, [funVoices]);
  const toChoose = useCallback(() => go('choose'), [go]);

  // Clear active session guard on unmount.
  useEffect(() => () => { useUIStore.getState().setActiveSession(false); }, []);

  const begin = useCallback((m: PanelMode, d: StationId) => {
    unlockSound();
    stopVoice();
    performance.mark('sim:start');
    const level = levelFor(m, d);
    // only the traffic that never drives through this level's walls
    traffic.current = new Traffic({ ...circuit, traffic: { ...circuit.traffic!, loops: levelLoops(circuit, level) } }, swift);
    setTrafficVersion((v) => v + 1);
    free.current = m === 'free';
    eggs.current = m === 'free' ? new Eggs() : null;
    auto.current = autopilotOn && m !== 'free' ? new Autopilot(autopilotMode === 'faults', getTraffic) : null;
    const pose = m === 'free' ? spawnPose() : useRun.getState().begin(m, d);
    const activeRunId = m === 'free' ? `free-${Date.now()}` : useRun.getState().runId;
    modeRef.current = m;
    funVoices.resetRun(activeRunId);
    idleS.current = 0;
    slowS.current = 0;
    driveS.current = 0;
    randomTried.current = false;
    useLevel.getState().set(level);   // the level's walls; none in free drive
    car.current?.teleport(pose.at, pose.heading);
    // head turned towards a first move that is out of view at the start (a turn), settling back after a moment
    const look = spawnLookYaw(circuit, pose);
    useHead.getState().set({ yaw: look, pitch: 0 });
    if (look) window.setTimeout(() => { if (useHead.getState().yaw === look) useHead.getState().set({ yaw: 0, pitch: 0 }); }, 3500);
    useDriver.getState().set({
      // every start, restart and respawn (they all come here) is in P with the handbrake on, as the RSM teaches (the owner, 1 Dec)
      throttle: 0, brake: 0, wheel: 0, gear: 'P', handbrake: true, paused: false, indicator: 0,
      ...(m !== 'free' && { rainbow: false }),   // the marked modes drive the plain red Swift
    });
    useDriver.setState({ notice: null });
    // First attempt per exercise plays the full brief (persisted across visits) with Skip + captions;
    // repeat attempts show a short optional recap with Replay without blocking the car behind full audio.
    const run = ++starts.current;
    const plan = briefPlanFor(m, d);
    const shouldPlayFull = plan.action === 'full';
    setRecapInfo({
      exerciseId: plan.exerciseId,
      voiceKey: plan.voiceKey,
      recapKey: plan.recapKey,
      showRecap: !shouldPlayFull && plan.action === 'recap',
    });
    useDriver.getState().set({ starting: shouldPlayFull ? 'brief' : 'engine' });
    const within = (p: Promise<void>, s: number) => Promise.race([p, new Promise<void>((done) => { window.setTimeout(done, s * 1000); })]);
    let skipped = false;
    const advanceToEngine = async () => {
      if (run !== starts.current) return;
      useDriver.getState().set({ starting: 'engine' });
      await within(startEngine(), 6);
      if (run === starts.current) useDriver.getState().set({ starting: null });
    };
    skipBriefRef.current = () => {
      if (skipped || run !== starts.current) return;
      skipped = true;
      stopVoice();
      void advanceToEngine();
    };
    void (async () => {
      if (shouldPlayFull) {
        spoken.current.add(plan.voiceKey);
        markBriefSeen(plan.exerciseId);
        await say(plan.voiceKey, language, { interrupt: true, mode: 'full' });
        if (skipped || run !== starts.current) return;
      }
      await advanceToEngine();
    })();
    setMode(m);
    setDrill(d);
    setSave(null);
    go('drive');
  }, [go, autopilotOn, autopilotMode, getTraffic, language]);

  /** An assessment's verdict is in: show it and save the run once, under the run's own id. */
  const finish = useCallback(() => {
    const run = useRun.getState();
    go('verdict');
    useDriver.getState().set({ throttle: 0, brake: 1, wheel: 0 });
    if (auto.current) {
      // a run the autopilot drove is never saved; it goes round again for the performance run
      savedRun.current = run.runId;
      window.setTimeout(() => begin('assessment', 'hill-start'), 3000);
      return;
    }
    if (!user || savedRun.current === run.runId) return;
    savedRun.current = run.runId;
    setSave('saving');
    const record = runRecord({ id: run.runId, userId: user.id, language, state: run.state, seconds: run.elapsed, rulesLabel: rules.label, car: swift.name });
    saveSimulationResult(record)
      .then((row) => {
        const queued = (row as { id?: string } | null)?.id === OFFLINE_QUEUED_ID;
        setSave(queued ? 'offline' : 'saved');
        if (!queued) void invalidateLearnerData(queryClient);
      })
      .catch((err: unknown) => setSave(isDuplicate(err) ? 'saved' : 'failed'));
  }, [go, begin, user, language, queryClient]);

  // every physics step: the rules see it; an assessment ends when its verdict appears
  const onStep = useCallback((sample: VehicleSample, events: SimEvent[], dt: number) => {
    if (phaseRef.current !== 'drive') return;
    if (!drove.current) { drove.current = true; performance.mark('sim:drive'); }
    const driver = useDriver.getState();
    const met = traffic.current.step(dt, sample);
    engineSound(sample.speedKmh, driver.throttle);
    lastSample.current = sample;
    if (free.current) {   // free drive: nothing is marked; the surprises watch instead
      eggs.current?.step(sample, dt);
      return;
    }
    // Practice-only Fun Voices timers: idle, slow, and once-per-run rare DJ Fadzli roll.
    if (modeRef.current === 'practice' && !driver.paused && driver.starting === null) {
      driveS.current += dt;
      const absSpeed = Math.abs(sample.speedKmh);
      if (absSpeed < 0.3) {
        idleS.current += dt;
        slowS.current = 0;
        if (idleS.current >= 14) { idleS.current = 0; triggerFun('idle'); }
      } else if (absSpeed >= 0.5 && absSpeed <= 4) {
        slowS.current += dt;
        idleS.current = 0;
        if (slowS.current >= 10) { slowS.current = 0; triggerFun('slow'); }
      } else {
        idleS.current = 0;
        slowS.current = 0;
      }
      if (!randomTried.current && driveS.current >= 25) {
        randomTried.current = true;
        triggerFun('random', `random:${useRun.getState().runId}`);
      }
    }
    const run = useRun.getState();
    run.step(sample, [...events, ...met], dt, driver.topDown, driver.chase && !driver.topDown);
    if (auto.current) useDriver.getState().set(auto.current.next(sample, dt));
    const now = useRun.getState();
    if (now.mode === 'assessment' && now.state.verdict && savedRun.current !== now.runId) finish();
  }, [finish, triggerFun]);

  const exit = () => navigate(ROUTES.SIMULATIONS);
  // the view from behind the car, in every mode, unless the top-down view is on
  const chaseOn = phase === 'drive' && chase && !topDown;

  const ready_ = () => {
    performance.mark('sim:ready');
    window.dispatchEvent(new Event('sim:ready'));   // main.tsx: the service worker may now precache
    setReady(true);
    if (autopilotOn && phaseRef.current === 'choose') window.setTimeout(() => begin('assessment', 'hill-start'), 0);
  };

  /** A new quality applies before the next run: the scene rebuilds at that tier, so wait for it again. */
  const changeQuality = (p: TierPref) => {
    if (TIERS[p === 'auto' ? detected : p] !== spec) {
      setReady(false);
      setLoads((n) => n + 1);   // a fresh loading map for the rebuild
    }
    useQualityPref.getState().setPref(p);
  };

  const settings: SettingsProps = {
    quality: qualityPref, detected, touch: touchPref, voice: voicePref, gears: gearPref,
    funVoices: funVoicesEnabled, innerVoice,
    onQuality: changeQuality, onTouch: (p) => useTouchPref.getState().setPref(p), onVoice: (p) => useVoicePref.getState().setPref(p), onGears: (p) => useGearPref.getState().setPref(p),
    onFunVoices: (enabled) => {
      if (!enabled) funVoices.stop();
      useFunVoicesPref.getState().setEnabled(enabled);
    },
    onInnerVoice: (voice) => useFunVoicesPref.getState().setInnerVoice(voice),
  };

  return (
    <div className={cn('fixed inset-0 z-[70] overflow-hidden bg-[oklch(var(--road))]', phase === 'explore' && EXPLORE_CANVAS, phase === 'drive' && '[&_canvas]:touch-none')}>
      <Canvas key={tier} dpr={dprFor(spec, 1)} shadows={spec.shadows && 'percentage'} gl={{ powerPreference: 'high-performance' }}>
        <RenderScale spec={spec} />
        {probe && <FrameProbe />}
        <Suspense fallback={null}>
          <Physics timeStep={1 / 60} paused={paused || phase !== 'drive'}>
            <World tier={tier} />
            {sceneryOn && <Scenery tier={tier} />}
            <SwiftCar ref={car} quality={spec} start={start} firstPerson={!topDown && !chaseOn} mirrors={mirrorsOn && phase !== 'explore'} onStep={onStep} onReady={ready_} />
            <OtherCars tier={tier} />
            {trafficOn && <TrafficView tier={tier} traffic={getTraffic} version={trafficVersion} />}
          </Physics>
          <Daylight shadows={spec.shadows} follow={carGroup} />
          {mode !== 'free' && <WhereNext />}
          {mode !== 'free' && phase === 'drive' && <DirectionGuide />}
          <RampGate free={mode === 'free'} />
          <ZebraCat eggs={getEggs} />
          <RoofNote />
        </Suspense>
        <TopDownCamera active={topDown} zoom={zoomNow} onZoom={zoomBy} follow={carGroup} />
        {phase === 'explore' && <SpectatorCamera from={carGroup} />}
        <ChaseCamera active={chaseOn} follow={carGroup} />
        <HeadDrag enabled={phase === 'drive' && !topDown} />
        <CameraKick />
      </Canvas>

      <LoadingMap key={loads} ready={ready} />
      {phase === 'choose' && (
        <ModePanel
          mode={mode}
          drill={drill}
          ready={ready}
          onMode={setMode}
          onDrill={setDrill}
          settings={settings}
          onStart={() => begin(mode, drill)}
          onExplore={() => go('explore')}
          onExit={exit}
          onHazard={HAZARD_PERCEPTION_ENABLED ? () => navigate(`${ROUTES.SIMULATIONS}/hazard`) : undefined}
        />
      )}
      {phase === 'explore' && <ExploreHud touch={touch} onBack={toChoose} />}
      {phase === 'drive' && (
        <>
          <Hud
            touch={touch}
            free={mode === 'free'}
            briefInfo={recapInfo}
            onSkipBrief={() => skipBriefRef.current?.()}
            onReplayBrief={() => {
              if (!recapInfo) return;
              unlockSound();
              void say(recapInfo.voiceKey, language, { interrupt: true, mode: 'full' });
            }}
            onRestart={() => begin(mode, drill)}
            onNext={() => begin('practice', nextStation(drill))}
            onStations={() => { if (mode !== 'free') setMode('practice'); go('choose'); }}
            onExit={exit}
            settings={settings}
          />
          {touch && <TouchControls />}
        </>
      )}
      {phase === 'verdict' && verdict && (
        <VerdictView
          verdict={verdict}
          chase={chaseUsed}
          save={save}
          onRetry={() => begin('assessment', drill)}
          onPractise={(st) => begin('practice', st)}
          onExit={exit}
        />
      )}
      {portrait && (
        <div className="absolute inset-0 flex items-center justify-center bg-[oklch(var(--road)/0.92)] p-6" role="alert">
          <div className={`${HUD_PLATE} flex max-w-xs flex-col items-center gap-3 p-5 text-center`}>
            <ArrowsClockwise size={40} />
            <p className="type-label-strong">{t('sim.rotate')}</p>
          </div>
        </div>
      )}
    </div>
  );
}
