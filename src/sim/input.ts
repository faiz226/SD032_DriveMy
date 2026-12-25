// The driver's inputs, from the keyboard or the touch controls. The physics reads them every step;
// the screens subscribe for the gear, the handbrake and notices.
import { useEffect, useMemo, useSyncExternalStore } from 'react';
import { create } from 'zustand';
import type { Controls } from './physics/vehicle';

export interface DriverState extends Controls {
  paused: boolean;
  topDown: boolean;
  /** The indicators: 1 left, -1 right (the wheel's sign), 0 off. They cancel themselves as the wheel comes back. */
  indicator: -1 | 0 | 1;
  headlights: boolean;
  /** The view from behind the car. */
  chase: boolean;
  /** When the horn last sounded (performance.now()); the page plays it and the traffic hears it. */
  horn: number;
  /** Free drive's secret: the Swift's paint in rainbow. */
  rainbow: boolean;
  /** A run starting (the owner, 21 Oct): the brief being read, then the engine starting; the car is held till then. */
  starting: 'brief' | 'engine' | null;
  /** The top-down view's zoom: 1 shows the whole yard; above 1 it follows the car. */
  zoom: number;
  speedKmh: number;                                   // written by the car each step, for the gear rule
  notice: { key: 'stopFirst' | 'pressAgain'; at: number } | null;    // shown by the screens as a toast
  hinted: boolean;                                    // the "press S again" hint has been shown this visit
  set(p: Partial<Controls & { paused: boolean; topDown: boolean; indicator: -1 | 0 | 1; headlights: boolean; chase: boolean; horn: number; rainbow: boolean; starting: 'brief' | 'engine' | null }>): void;
  /** That side's indicator on, or off if it is on already. */
  toggleIndicator(side: -1 | 1): void;
  /** D <-> R, only when stopped. Otherwise a "Stop first" notice. */
  toggleGear(): void;
  toggleHandbrake(): void;
  zoomBy(factor: number): void;
  /** Focus lost: every held input is released, and the run pauses. */
  release(): void;
}

const STOPPED_KMH = 1;   // R can only be selected below this (WP3)
// With the automatic gears, a car this slow the way its gear drives still counts as stopped for a fresh press of
// W or S: the creep that begins when the brake is let go (2.4 km/h a second) has not yet made it a moving car.
const CREEP_KMH = 2;
export const ZOOM_MAX = 8;
export const ZOOM_STEP = 1.5;   // one press of a zoom button or key

export const useDriver = create<DriverState>((set, get) => ({
  throttle: 0, brake: 0, handbrake: true, gear: 'P', wheel: 0,
  paused: false, topDown: false, indicator: 0, headlights: false, chase: false, horn: 0, rainbow: false, starting: null, zoom: 1, speedKmh: 0, notice: null, hinted: false,
  set: (p) => set(p),
  toggleIndicator: (side) => set({ indicator: get().indicator === side ? 0 : side }),
  zoomBy: (f) => set({ zoom: Math.min(ZOOM_MAX, Math.max(1, get().zoom * f)) }),
  toggleGear: () => {
    if (Math.abs(get().speedKmh) >= STOPPED_KMH) set({ notice: { key: 'stopFirst', at: performance.now() } });
    else set({ gear: get().gear === 'D' ? 'R' : 'D' });   // P goes to D first; then D and R in turn
  },
  toggleHandbrake: () => set({ handbrake: !get().handbrake }),
  release: () => set({ throttle: 0, brake: 0, wheel: 0, paused: true }),
}));

/** How far a head turns, radians: left is positive yaw, up is positive pitch. */
export const HEAD = { yaw: 1.92, pitchUp: 0.35, pitchDown: -0.8 };
// Q: over the left shoulder, into the blind spot. E: down out of the driver's window (the only side where
// any road near the car can be seen), to where the hill's yellow band meets the kerb, beside the door mirror.
const GLANCE = { left: { yaw: 1.75, pitch: -0.1 }, right: { yaw: -0.9, pitch: -0.45 } };
// In the view from behind the car (V) the keys swap: the camera swings round to the side the key names, so Q shows
// the car's left side and E its right. The camera orbits the other way to the head, hence the swapped sign.
const ORBIT_YAW = 1.3;

/**
 * Where the driver's head points, for blind spots and lines the bonnet hides. A glance key or a drag sets it;
 * the camera eases toward it and back to the road when let go. Looking is free: nothing marks it.
 */
export const useHead = create<{ yaw: number; pitch: number; set(p: Partial<{ yaw: number; pitch: number }>): void }>((set) => ({
  yaw: 0,
  pitch: 0,
  set: (p) => set({
    ...(p.yaw !== undefined && { yaw: Math.max(-HEAD.yaw, Math.min(HEAD.yaw, p.yaw)) }),
    ...(p.pitch !== undefined && { pitch: Math.max(HEAD.pitchDown, Math.min(HEAD.pitchUp, p.pitch)) }),
  }),
}));

export type GearPref = 'on' | 'off';
const GEAR_KEY = 'drivemy.sim.gears';

function savedGearPref(): GearPref {
  try {
    return localStorage.getItem(GEAR_KEY) === 'on' ? 'on' : 'off';
  } catch {
    return 'off';
  }
}

/** The simulator settings' realistic gears: on keeps the R key, with S only a brake; off (the default) lets S and W change gear. */
export const useGearPref = create<{ pref: GearPref; setPref(p: GearPref): void }>((set) => ({
  pref: savedGearPref(),
  setPref: (pref) => {
    try { localStorage.setItem(GEAR_KEY, pref); } catch { /* storage blocked: the choice lasts this visit */ }
    set({ pref });
  },
}));

export type TouchPref = 'auto' | 'on' | 'off';
const TOUCH_KEY = 'drivemy.sim.touch';

function savedTouchPref(): TouchPref {
  try {
    const v = localStorage.getItem(TOUCH_KEY);
    return v === 'on' || v === 'off' ? v : 'auto';
  } catch {
    return 'auto';
  }
}

/** The simulator settings' override for the touch controls; 'auto' follows the device. */
export const useTouchPref = create<{ pref: TouchPref; setPref(p: TouchPref): void }>((set) => ({
  pref: savedTouchPref(),
  setPref: (pref) => {
    try { localStorage.setItem(TOUCH_KEY, pref); } catch { /* storage blocked: the choice lasts this visit */ }
    set({ pref });
  },
}));

const COARSE = '(pointer: coarse)';
/**
 * iPadOS Safari calls itself a Mac. It is told apart by its touch points: a real Mac has none. An iPad with a keyboard
 * or trackpad attached reports a fine pointer as its main one, so the coarse-pointer test alone would take it for a desktop.
 */
export const isIPad = (nav: { userAgent: string; platform?: string; maxTouchPoints?: number } = navigator) =>
  /iPad/.test(nav.userAgent) || (/Mac/.test(nav.platform ?? nav.userAgent) && (nav.maxTouchPoints ?? 0) > 1);
const touchDevice = () => typeof window !== 'undefined' && navigator.maxTouchPoints > 0 && (isIPad() || !!window.matchMedia?.(COARSE).matches);
const watchPointer = (changed: () => void) => {
  const mq = window.matchMedia?.(COARSE);
  mq?.addEventListener('change', changed);
  return () => mq?.removeEventListener('change', changed);
};

/** Whether the touch controls show: a device with touch and a coarse pointer, unless overridden. Never screen width. */
export function useTouchUi(): boolean {
  const pref = useTouchPref((s) => s.pref);
  const device = useSyncExternalStore(watchPointer, touchDevice, () => false);
  return pref === 'on' || (pref === 'auto' && device);
}

type Pedal = 'go' | 'back';

/** What the keys do: each action on one key, which the learner can change in Settings (the owner, 2 Nov). */
export const ACTIONS = ['go', 'back', 'left', 'right', 'handbrake', 'gear', 'indicatorLeft', 'indicatorRight', 'lookLeft', 'lookRight',
  'headlights', 'horn', 'chase', 'topDown', 'zoomIn', 'zoomOut', 'pause'] as const;
export type Action = (typeof ACTIONS)[number];
export const DEFAULT_KEYS: Record<Action, string> = {
  go: 'KeyW', back: 'KeyS', left: 'KeyA', right: 'KeyD', handbrake: 'Space', gear: 'KeyR', indicatorLeft: 'KeyZ',
  indicatorRight: 'KeyC', lookLeft: 'KeyQ', lookRight: 'KeyE', headlights: 'KeyL', horn: 'KeyH', chase: 'KeyV',
  topDown: 'KeyT', zoomIn: 'Equal', zoomOut: 'Minus', pause: 'KeyP',
};
/** Keys that always do the same whatever the learner sets, so no one is locked out: the arrows drive, Esc pauses. */
const FIXED: Record<string, Action> = {
  ArrowUp: 'go', ArrowDown: 'back', ArrowLeft: 'left', ArrowRight: 'right', Escape: 'pause', NumpadAdd: 'zoomIn', NumpadSubtract: 'zoomOut',
};
const HELD = new Set<Action>(['go', 'back', 'left', 'right', 'lookLeft', 'lookRight']);   // these act while held, the rest once a press
const KEYS_KEY = 'drivemy.sim.keys';

/** A key the learner may give an action: not a fixed one, nor Shift (it turns steering into looking), Tab or the system's. */
export const bindable = (code: string) => !(code in FIXED) && !/^(Shift|Control|Alt|Meta|OS)|^(Tab|CapsLock|ContextMenu)$/.test(code);

/** The saved keys, or the default ones if what was saved is not a full set of different, usable keys. */
function savedKeys(): Record<Action, string> {
  const keys = { ...DEFAULT_KEYS };
  try {
    const saved = JSON.parse(localStorage.getItem(KEYS_KEY) ?? '{}') as Partial<Record<Action, unknown>>;
    for (const a of ACTIONS) {
      const code = saved[a];
      if (typeof code === 'string' && bindable(code)) keys[a] = code;
    }
  } catch { /* storage blocked or unreadable: the default keys */ }
  return new Set(Object.values(keys)).size === ACTIONS.length ? keys : { ...DEFAULT_KEYS };
}

function saveKeys(keys: Record<Action, string>) {
  try { localStorage.setItem(KEYS_KEY, JSON.stringify(keys)); } catch { /* storage blocked: the keys last this visit */ }
}

/** The learner's keys (Settings). Giving an action a key another one has swaps the two, so every action keeps a key. */
export const useKeys = create<{ keys: Record<Action, string>; bind(a: Action, code: string): void; reset(): void }>((set, get) => ({
  keys: savedKeys(),
  bind: (a, code) => {
    if (!bindable(code)) return;
    const keys = { ...get().keys };
    const other = ACTIONS.find((b) => keys[b] === code);
    if (other) keys[other] = keys[a];
    keys[a] = code;
    saveKeys(keys);
    set({ keys });
  },
  reset: () => {
    saveKeys(DEFAULT_KEYS);
    set({ keys: { ...DEFAULT_KEYS } });
  },
}));

const NAMED: Record<string, string> = {
  Space: 'Space', Equal: '=', Minus: '-', BracketLeft: '[', BracketRight: ']', Semicolon: ';', Quote: "'", Comma: ',',
  Period: '.', Slash: '/', Backslash: '\\', Backquote: '`', Enter: 'Enter', Backspace: 'Backspace',
};
/** A key's name, as printed on it. */
export const keyLabel = (code: string) => NAMED[code] ?? code.replace(/^(Key|Digit)/, '').replace(/^Numpad/, 'Num ');

/** Every action's key, by name, for the strings that name one ("press {{back}} again to reverse"). */
export function useKeyNames(): Record<Action, string> {
  const keys = useKeys((s) => s.keys);
  return useMemo(() => Object.fromEntries(ACTIONS.map((a) => [a, keyLabel(keys[a])])) as Record<Action, string>, [keys]);
}

/** The settings while driving: open or not. The drive pauses while they are open, and is left as it was after. */
export const useSettingsPanel = create<{ open: boolean; wasPaused: boolean; show(): void; hide(): void }>((set, get) => ({
  open: false,
  wasPaused: false,
  show: () => {
    set({ open: true, wasPaused: useDriver.getState().paused });
    useDriver.getState().set({ paused: true });
  },
  hide: () => {
    set({ open: false });
    useDriver.getState().set({ paused: get().wasPaused });
  },
}));

/**
 * Keyboard: the learner's keys (`useKeys`; by default W go, S brake, A and D steer, R gear when stopped, Space
 * handbrake, P pause, T top-down, = and - its zoom, Q over the left shoulder, E down out of the driver's window, Z
 * and C the indicators, L the headlamps, H the horn, V the view from behind the car), with the arrows, Esc and the
 * keypad's + and - always theirs. Shift turns the steering keys into looks as well.
 *
 * Realistic gears (settings): the go key is only the throttle and the back key only the brake, and the gear key is the
 * one way to change gear. Otherwise the keys change gear too, by what each press means, settled as the key goes down
 * and kept while it is held. The key for the way the gear drives drives. The key for the other way (back in D, go in
 * R) brakes a car that is moving, and holds it stopped for as long as that same press lasts; a fresh press, once the
 * key has been let go, while the car is stopped (or only creeping) selects the other gear and drives. Both together
 * only brake. Holding the back key on a slope or at a line therefore never reverses; the gear is always the real one.
 */
/** Interactive controls keep normal keyboard activation via Space/Enter when focused. */
function isInteractiveElement(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) return false;
  return Boolean(
    target.closest(
      'button, a[href], input, select, textarea, summary, [role="button"], [role="radio"], [role="switch"], [role="menuitem"], [contenteditable="true"]',
    ),
  );
}

export function useKeyboardControls(enabled = true) {
  useEffect(() => {
    if (!enabled) return;
    const held = new Set<string>();
    const meant: Partial<Record<Pedal, 'drive' | 'brake'>> = {};   // what each held pedal key meant when it went down
    let glancing = false;
    /** What a key does now: its fixed action, or the one the learner gave it. */
    const actionOf = (code: string): Action | undefined => {
      const keys = useKeys.getState().keys;
      return FIXED[code] ?? ACTIONS.find((a) => keys[a] === code);
    };
    const on = (a: Action) => [...held].some((c) => actionOf(c) === a);
    /** A fresh press of the go or back key with the automatic gears. */
    const press = (p: Pedal) => {
      const d = useDriver.getState();
      const want = p === 'go' ? 'D' : 'R';
      const along = d.gear === 'D' ? d.speedKmh : -d.speedKmh;   // the car's speed the way its gear drives; negative: rolling the other way
      if (want === d.gear) meant[p] = 'drive';
      else if (along < CREEP_KMH && along > -STOPPED_KMH && !on(p === 'go' ? 'back' : 'go')) { meant[p] = 'drive'; d.set({ gear: want }); }
      else meant[p] = 'brake';
    };
    const apply = () => {
      const left = on('left');
      const right = on('right');
      const go = on('go');
      const back = on('back');
      let throttle = go;
      let brake = back;
      if (useGearPref.getState().pref === 'off') {
        brake = (go && back) || (go && meant.go === 'brake') || (back && meant.back === 'brake');
        throttle = !brake && ((go && meant.go === 'drive') || (back && meant.back === 'drive'));
      }
      useDriver.getState().set({ throttle: throttle ? 1 : 0, brake: brake ? 1 : 0, wheel: (left ? 1 : 0) - (right ? 1 : 0) });
      // the look keys, or the steering keys with Shift (they steer all the same): over the left shoulder, down out of the window
      const shift = held.has('ShiftLeft') || held.has('ShiftRight');
      const glance = (on('lookLeft') || (shift && left) ? 1 : 0) - (on('lookRight') || (shift && right) ? 1 : 0);
      const view = useDriver.getState();
      if (glance !== 0) useHead.getState().set(view.chase && !view.topDown ? { yaw: glance > 0 ? -ORBIT_YAW : ORBIT_YAW, pitch: 0 } : glance > 0 ? GLANCE.left : GLANCE.right);
      else if (glancing) useHead.getState().set({ yaw: 0, pitch: 0 });
      glancing = glance !== 0;
    };
    // the first time the back key holds the car stopped, say how to reverse
    const hint = useDriver.subscribe((now, was) => {
      if (now.speedKmh !== was.speedKmh && !now.hinted && Math.abs(now.speedKmh) < STOPPED_KMH && on('back') && meant.back === 'brake') {
        useDriver.setState({ notice: { key: 'pressAgain', at: performance.now() }, hinted: true });
      }
    });
    const down = (e: KeyboardEvent) => {
      if (e.ctrlKey || e.metaKey || e.altKey) return;   // the browser's own shortcuts
      if (e.code === 'ShiftLeft' || e.code === 'ShiftRight') { held.add(e.code); apply(); return; }
      const action = actionOf(e.code);
      if (!action) return;
      // Preserve normal Space/Enter activation when the user explicitly focuses an interactive control.
      if (action === 'handbrake' && (e.code === 'Space' || e.code === 'Enter') && isInteractiveElement(e.target)) {
        return;
      }
      if (e.repeat && !HELD.has(action)) {
        if (action === 'handbrake') e.preventDefault();   // prevent held Space from scrolling the page
        return;
      }
      const d = useDriver.getState();
      switch (action) {
        case 'gear': d.toggleGear(); break;
        case 'handbrake': d.toggleHandbrake(); e.preventDefault(); break;
        case 'pause': d.set({ paused: !d.paused }); break;
        case 'topDown': d.set({ topDown: !d.topDown }); break;
        case 'indicatorLeft': d.toggleIndicator(1); break;
        case 'indicatorRight': d.toggleIndicator(-1); break;
        case 'headlights': d.set({ headlights: !d.headlights }); break;
        case 'chase': d.set({ chase: !d.chase }); break;
        case 'horn': d.set({ horn: performance.now() }); break;
        case 'zoomIn': d.zoomBy(ZOOM_STEP); break;
        case 'zoomOut': d.zoomBy(1 / ZOOM_STEP); break;
        default:   // held: the pedals, the steering and the looks
          if ((action === 'go' || action === 'back') && !on(action) && useGearPref.getState().pref === 'off') press(action);
          held.add(e.code);
          e.preventDefault();   // an arrow or Space would scroll the page
          apply();
      }
    };
    const up = (e: KeyboardEvent) => { held.delete(e.code); apply(); };
    const lost = () => { held.clear(); useDriver.getState().release(); useHead.getState().set({ yaw: 0, pitch: 0 }); };
    const hidden = () => { if (document.visibilityState === 'hidden') lost(); };
    window.addEventListener('keydown', down);
    window.addEventListener('keyup', up);
    window.addEventListener('blur', lost);
    window.addEventListener('pagehide', lost);
    document.addEventListener('visibilitychange', hidden);
    return () => {
      hint();
      window.removeEventListener('keydown', down);
      window.removeEventListener('keyup', up);
      window.removeEventListener('blur', lost);
      window.removeEventListener('pagehide', lost);
      document.removeEventListener('visibilitychange', hidden);
    };
  }, [enabled]);
}
