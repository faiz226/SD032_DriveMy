// The hazard-perception test (the competitor study, recommendation 3): short scripted clips on a Malaysian road, the
// camera on rails, the learner taps when a hazard starts to develop. Scored like the DVSA's test: a window opens when the
// hazard begins to develop and is cut in fifths, 5 for a tap in the first fifth down to 1 in the last; a scene tapped
// like a drum (click-spam) scores 0. Pure data and arithmetic here, so tests can check it headlessly.
//
// Frame: metres, x along the road (the way the learner drives), y to the left, z up. Traffic keeps left, so the
// learner's lane is y = +1.75 and the oncoming lane y = -1.75; the road is 7 m wide, pavements beyond.

export type ActorKind = 'car' | 'motorcycle' | 'bus' | 'lorry' | 'pedestrian' | 'child' | 'dog' | 'ball';
/** A keyframe: at time t (s) the thing is at (x, y); h, if given, is its heading (radians, 0 = along +x). */
export interface Key { t: number; x: number; y: number; h?: number }
export interface Actor { kind: ActorKind; track: Key[]; colour?: string; brakeFrom?: number; reverseFrom?: number }
export interface Bilingual { en: string; ms: string }
export interface Scene {
  id: string;
  title: Bilingual;
  /** What the hazard was and what a good driver does: shown in the review. */
  lesson: Bilingual;
  duration: number;
  /** The learner's car: where the camera is over time (eye height and heading are fixed). */
  rail: Key[];
  actors: Actor[];
  /** Which actor is the hazard (the review points at it), and the scoring window, seconds. */
  hazard: { actor: number; from: number; to: number };
  layout: { junction?: number; zebra?: number; driveway?: number; busBay?: number; parking?: boolean };
}

export const LANE = 1.75;
export const EYE = 1.2;
export const FOV_DEG = 62;

/** Where a track is at time t: straight lines between keys, held before the first and after the last. */
export function sample(track: Key[], t: number): { x: number; y: number; h: number } {
  const i = track.findIndex((k) => k.t > t);
  if (i === 0) return { x: track[0].x, y: track[0].y, h: track[0].h ?? heading(track, 1) };
  if (i < 0) { const k = track[track.length - 1]; return { x: k.x, y: k.y, h: k.h ?? heading(track, track.length - 1) }; }
  const [a, b] = [track[i - 1], track[i]];
  const f = (t - a.t) / (b.t - a.t);
  const h = b.h !== undefined && a.h !== undefined ? a.h + (b.h - a.h) * f : (a.h ?? heading(track, i));
  return { x: a.x + (b.x - a.x) * f, y: a.y + (b.y - a.y) * f, h };
}

/** The way a track goes into key i (from the key before it), or along +x if it has not moved yet. */
function heading(track: Key[], i: number): number {
  for (let j = Math.min(i, track.length - 1); j > 0; j--) {
    const [a, b] = [track[j - 1], track[j]];
    if (Math.hypot(b.x - a.x, b.y - a.y) > 0.05) return Math.atan2(b.y - a.y, b.x - a.x);
  }
  return 0;
}

const own = (keys: [number, number][]): Key[] => keys.map(([t, x]) => ({ t, x, y: LANE, h: 0 }));
const ONCOMING = Math.PI;

export const SCENES: Scene[] = [
  {
    id: 'junction-pullout',
    title: { en: 'Car at a side road', ms: 'Kereta di simpang' },
    lesson: {
      en: 'A car waiting at a side road on the left creeps forward and pulls out. The hazard starts the moment its wheels move: ease off and cover the brake.',
      ms: 'Kereta yang menunggu di simpang kiri bergerak perlahan lalu keluar. Bahaya bermula sebaik rodanya bergerak: kurangkan kelajuan dan sedia menekan brek.',
    },
    duration: 19,
    rail: own([[0, 0], [8, 64], [10.5, 78], [12.5, 83], [14, 83], [17, 100], [19, 118]]),
    actors: [
      { kind: 'car', colour: '#d8d8d4', track: [{ t: 0, x: 90, y: 8.5, h: -Math.PI / 2 }, { t: 7, x: 90, y: 8.5, h: -Math.PI / 2 }, { t: 8.5, x: 90, y: 5.2, h: -Math.PI / 2 }, { t: 10, x: 92, y: 2.2, h: -0.4 }, { t: 13, x: 110, y: LANE, h: 0 }, { t: 19, x: 150, y: LANE, h: 0 }] },
      { kind: 'car', colour: '#2f4f6f', track: [{ t: 0, x: 140, y: -LANE, h: ONCOMING }, { t: 19, x: -10, y: -LANE, h: ONCOMING }] },
    ],
    hazard: { actor: 0, from: 7, to: 10 },
    layout: { junction: 90 },
  },
  {
    id: 'zebra-pedestrian',
    title: { en: 'Pedestrian at a zebra crossing', ms: 'Pejalan kaki di lintasan zebra' },
    lesson: {
      en: 'A pedestrian walks towards the zebra crossing and steps on. Slow down when someone heads for a crossing, and stop for them.',
      ms: 'Pejalan kaki berjalan ke lintasan zebra lalu melangkah masuk. Perlahan apabila seseorang menuju ke lintasan, dan berhenti untuknya.',
    },
    duration: 19,
    rail: own([[0, 0], [5, 40], [7, 52], [9, 60], [13, 60], [17, 85], [19, 100]]),
    actors: [
      { kind: 'pedestrian', colour: '#c44536', track: [{ t: 0, x: 58, y: 4.6 }, { t: 5, x: 70, y: 4.6 }, { t: 5.5, x: 70, y: 4.4 }, { t: 7, x: 70, y: 3.2 }, { t: 13, x: 70, y: -4.4 }, { t: 19, x: 76, y: -4.6 }] },
    ],
    hazard: { actor: 0, from: 5.5, to: 8 },
    layout: { zebra: 70 },
  },
  {
    id: 'bus-stop',
    title: { en: 'Stopped bus', ms: 'Bas berhenti' },
    lesson: {
      en: 'A bus has stopped and people are getting off. Someone may walk out from in front of it where you cannot see: pass slowly and give room.',
      ms: 'Bas berhenti dan penumpang sedang turun. Seseorang mungkin melintas dari hadapan bas di tempat yang anda tidak nampak: lalu perlahan dan beri ruang.',
    },
    duration: 17,
    rail: own([[0, 0], [5, 40], [7, 51], [8.8, 57], [11, 57], [15, 90], [17, 110]]),
    actors: [
      { kind: 'bus', colour: '#e3b23c', track: [{ t: 0, x: 62, y: 4.0, h: 0 }, { t: 17, x: 62, y: 4.0, h: 0 }] },
      { kind: 'pedestrian', colour: '#3a6ea5', track: [{ t: 0, x: 68.2, y: 4.6 }, { t: 6, x: 68.2, y: 4.6 }, { t: 7, x: 68.4, y: 3.0 }, { t: 9.5, x: 68.4, y: 0.4 }, { t: 13, x: 68.4, y: -4.5 }] },
      { kind: 'pedestrian', colour: '#6b6b6b', track: [{ t: 0, x: 60, y: 6.0 }, { t: 17, x: 52, y: 6.0 }] },
    ],
    hazard: { actor: 1, from: 6, to: 8.5 },
    layout: { busBay: 62 },
  },
  {
    id: 'lorry-wide',
    title: { en: 'Lorry turning left', ms: 'Lori membelok ke kiri' },
    lesson: {
      en: 'A long lorry ahead swings out to the right before it turns left into a side road. Hang back: never pass on its left while it turns.',
      ms: 'Lori panjang di hadapan menghayun ke kanan sebelum membelok ke kiri ke simpang. Jarakkan diri: jangan memotong di sebelah kirinya semasa ia membelok.',
    },
    duration: 18,
    rail: own([[0, 20], [5, 52], [7, 62], [9, 66], [12, 66], [16, 95], [18, 115]]),
    actors: [
      { kind: 'lorry', colour: '#5c6b73', track: [{ t: 0, x: 40, y: LANE, h: 0 }, { t: 5, x: 70, y: LANE, h: 0 }, { t: 6, x: 75, y: 1.1, h: -0.15 }, { t: 8, x: 81, y: -0.6, h: 0 }, { t: 10, x: 88, y: 2.6, h: 0.9 }, { t: 12, x: 91, y: 8, h: Math.PI / 2 }, { t: 15, x: 91, y: 22, h: Math.PI / 2 }] },
    ],
    hazard: { actor: 0, from: 6, to: 8.5 },
    layout: { junction: 91 },
  },
  {
    id: 'child-parked-cars',
    title: { en: 'Ball between parked cars', ms: 'Bola di celah kereta diletak' },
    lesson: {
      en: 'A ball rolls out between parked cars: a child is likely to follow it. The hazard starts with the ball, not the child.',
      ms: 'Bola bergolek keluar di celah kereta yang diletak: kanak-kanak mungkin mengejarnya. Bahaya bermula dengan bola, bukan kanak-kanak.',
    },
    duration: 17,
    rail: own([[0, 0], [5, 40], [7, 50], [8.6, 55], [12.5, 55], [16, 88], [17, 100]]),
    actors: [
      { kind: 'ball', colour: '#e4572e', track: [{ t: 0, x: 61, y: 5.4 }, { t: 6, x: 61, y: 5.4 }, { t: 8, x: 61.5, y: 0.2 }, { t: 10, x: 62, y: -3.6 }] },
      { kind: 'child', colour: '#f2c14e', track: [{ t: 0, x: 61, y: 6.2 }, { t: 7.5, x: 61, y: 6.2 }, { t: 9, x: 61, y: 3.0 }, { t: 10.5, x: 61, y: 3.0 }, { t: 12, x: 61, y: 6.2 }] },
      ...[40, 46.5, 53, 67, 73.5].map((x) => ({ kind: 'car' as const, colour: x % 2 ? '#7d8597' : '#a4161a', track: [{ t: 0, x, y: 4.4, h: 0 }] })),
    ],
    hazard: { actor: 0, from: 6, to: 8.8 },
    layout: { parking: true },
  },
  {
    id: 'dog',
    title: { en: 'Dog by the road', ms: 'Anjing di tepi jalan' },
    lesson: {
      en: 'A dog on the far pavement is loose and runs into the road. Animals move suddenly: slow down as soon as one is near the road.',
      ms: 'Anjing di kaki lima seberang terlepas dan berlari ke jalan. Haiwan bergerak secara tiba-tiba: perlahan sebaik ada haiwan berhampiran jalan.',
    },
    duration: 15,
    rail: own([[0, 0], [5, 40], [6.5, 48], [7.8, 52], [9, 52], [13, 85], [15, 105]]),
    actors: [
      { kind: 'dog', colour: '#8d6346', track: [{ t: 0, x: 70, y: -5.2, h: Math.PI }, { t: 5, x: 68, y: -5.0, h: Math.PI }, { t: 6, x: 67, y: -3.0 }, { t: 7.2, x: 64, y: 1.5 }, { t: 8.2, x: 62, y: 5.4 }, { t: 15, x: 60, y: 9 }] },
    ],
    hazard: { actor: 0, from: 5.2, to: 7.2 },
    layout: {},
  },
  {
    id: 'car-brakes',
    title: { en: 'Car braking ahead', ms: 'Kereta di hadapan membrek' },
    lesson: {
      en: 'The car in front brakes hard. Its brake lights are the first sign: keep at least a two-second gap so you can stop in time.',
      ms: 'Kereta di hadapan membrek dengan kuat. Lampu breknya tanda pertama: kekalkan jarak sekurang-kurangnya dua saat supaya sempat berhenti.',
    },
    duration: 15,
    rail: own([[0, 0], [7, 56], [8.5, 64], [9.6, 68], [11, 68], [15, 95]]),
    actors: [
      { kind: 'car', colour: '#1d3557', brakeFrom: 7, track: [{ t: 0, x: 20, y: LANE, h: 0 }, { t: 7, x: 76, y: LANE, h: 0 }, { t: 9, x: 84, y: LANE, h: 0 }, { t: 11, x: 84, y: LANE, h: 0 }, { t: 15, x: 120, y: LANE, h: 0 }] },
    ],
    hazard: { actor: 0, from: 7, to: 9 },
    layout: {},
  },
  {
    id: 'motorcycle-filter',
    title: { en: 'Motorcycle cutting in', ms: 'Motosikal mencelah' },
    lesson: {
      en: 'A motorcycle filters past along the centre line and cuts in front of you to turn left. In Malaysia, check your mirrors and expect motorcycles beside you.',
      ms: 'Motosikal mencelah di garisan tengah dan memotong di hadapan anda untuk membelok ke kiri. Di Malaysia, periksa cermin dan jangka motosikal di sisi anda.',
    },
    duration: 16,
    rail: own([[0, 0], [5, 40], [6.8, 52], [8.2, 58], [9.5, 58], [14, 95], [16, 110]]),
    actors: [
      { kind: 'motorcycle', colour: '#2a9d8f', track: [{ t: 0, x: -20, y: -0.4, h: 0 }, { t: 5, x: 45, y: -0.4, h: 0 }, { t: 6, x: 58, y: 0.2, h: 0.1 }, { t: 6.8, x: 66, y: 1.6, h: 0.1 }, { t: 7.8, x: 72, y: 2.6, h: 0.5 }, { t: 9, x: 75, y: 8, h: Math.PI / 2 }, { t: 12, x: 75, y: 25, h: Math.PI / 2 }] },
    ],
    hazard: { actor: 0, from: 4.5, to: 7 },
    layout: { junction: 75 },
  },
  {
    id: 'oncoming-overtake',
    title: { en: 'Oncoming car overtaking', ms: 'Kereta bertentangan memotong' },
    lesson: {
      en: 'A car behind an oncoming lorry pulls out to overtake, into your lane. Slow down and keep left to give it room to get back.',
      ms: 'Kereta di belakang lori bertentangan keluar untuk memotong, masuk ke lorong anda. Perlahan dan rapat ke kiri supaya ia boleh kembali ke lorongnya.',
    },
    duration: 16,
    rail: [{ t: 0, x: 0, y: LANE, h: 0 }, { t: 5, x: 40, y: LANE, h: 0 }, { t: 6.5, x: 52, y: 2.1, h: 0 }, { t: 7.6, x: 56, y: 2.4, h: 0 }, { t: 10.5, x: 56, y: 2.4, h: 0 }, { t: 14, x: 85, y: LANE, h: 0 }, { t: 16, x: 100, y: LANE, h: 0 }],
    actors: [
      { kind: 'lorry', colour: '#386641', track: [{ t: 0, x: 160, y: -LANE, h: ONCOMING }, { t: 16, x: 48, y: -LANE, h: ONCOMING }] },
      { kind: 'car', colour: '#bc4749', track: [{ t: 0, x: 170, y: -LANE, h: ONCOMING }, { t: 5, x: 125, y: -LANE, h: ONCOMING }, { t: 6.5, x: 110, y: 0.6, h: ONCOMING }, { t: 8, x: 96, y: 0.9, h: ONCOMING }, { t: 9.5, x: 82, y: -LANE, h: ONCOMING }, { t: 13, x: 40, y: -LANE, h: ONCOMING }, { t: 16, x: 5, y: -LANE, h: ONCOMING }] },
    ],
    hazard: { actor: 1, from: 5, to: 7.5 },
    layout: {},
  },
  {
    id: 'reversing-car',
    title: { en: 'Car reversing out', ms: 'Kereta mengundur keluar' },
    lesson: {
      en: 'A car reverses out of a driveway into the road; its reversing lights come on first. Slow down and be ready to stop.',
      ms: 'Kereta mengundur keluar dari laluan masuk rumah ke jalan; lampu undurnya menyala dahulu. Perlahan dan sedia untuk berhenti.',
    },
    duration: 15,
    rail: own([[0, 0], [5, 40], [7, 50], [8.5, 54], [10.5, 54], [15, 90]]),
    actors: [
      { kind: 'car', colour: '#f1faee', reverseFrom: 5, track: [{ t: 0, x: 65, y: 9.5, h: Math.PI / 2 }, { t: 5, x: 65, y: 9.5, h: Math.PI / 2 }, { t: 7, x: 65, y: 6.2, h: Math.PI / 2 }, { t: 9.5, x: 65, y: 2.4, h: Math.PI / 2 }, { t: 11, x: 66, y: 1.9, h: 0.4 }, { t: 15, x: 95, y: LANE, h: 0 }] },
    ],
    hazard: { actor: 0, from: 5, to: 8 },
    layout: { driveway: 65 },
  },
];

// ------------------------------------------------------------------------------------------------------------------
// Scoring

/** Click-spam, as the DVSA treats it: too many taps in a clip, a burst of taps, or taps at a steady beat. */
export const SPAM = { maxTaps: 12, burst: 5, burstS: 2, beatTaps: 6, beatJitterS: 0.15 } as const;

export function isSpam(taps: number[]): boolean {
  const t = [...taps].sort((a, b) => a - b);
  if (t.length > SPAM.maxTaps) return true;
  for (let i = 0; i + SPAM.burst - 1 < t.length; i++) if (t[i + SPAM.burst - 1] - t[i] <= SPAM.burstS) return true;
  if (t.length >= SPAM.beatTaps) {
    const gaps = t.slice(1).map((v, i) => v - t[i]);
    const mean = gaps.reduce((a, b) => a + b, 0) / gaps.length;
    const sd = Math.sqrt(gaps.reduce((a, g) => a + (g - mean) ** 2, 0) / gaps.length);
    if (sd <= SPAM.beatJitterS) return true;
  }
  return false;
}

/** 5 for the first fifth of the window, down to 1 for the last; 0 if no tap falls in it, or the clip was spammed. */
export function scoreTaps(taps: number[], window: { from: number; to: number }): number {
  if (isSpam(taps)) return 0;
  const hit = [...taps].sort((a, b) => a - b).find((t) => t >= window.from && t <= window.to);
  if (hit === undefined) return 0;
  const fifth = (window.to - window.from) / 5;
  return Math.max(1, 5 - Math.floor((hit - window.from) / fifth));
}

/** The five fifths of a window, for drawing: [from, to, points]. */
export const fifths = (w: { from: number; to: number }) =>
  [0, 1, 2, 3, 4].map((i) => [w.from + ((w.to - w.from) * i) / 5, w.from + ((w.to - w.from) * (i + 1)) / 5, 5 - i] as const);

/** The DVSA's pass mark, 44 of 75 (59 %), applied to however many clips the test has. */
export const passMark = (clips: number) => Math.ceil(clips * 5 * (44 / 75));
