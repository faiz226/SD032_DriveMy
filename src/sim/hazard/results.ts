// Hazard test results, kept on this device. The shared simulation_results table would take the row, but the Progress
// page and the readiness score read every row there as a circuit station, so the hazard test stays out of it for now.
import type { Bilingual } from './scenes';

export interface HazardRun { at: string; total: number; max: number; passed: boolean; scenes: { id: string; score: number; taps: number[] }[] }

const KEY = 'drivemy-hazard-results';
const KEEP = 20;

export function loadRuns(): HazardRun[] {
  try {
    const raw = localStorage.getItem(KEY);
    const list = raw ? (JSON.parse(raw) as HazardRun[]) : [];
    return Array.isArray(list) ? list : [];
  } catch {
    return [];
  }
}

export function saveRun(run: HazardRun): HazardRun[] {
  const list = [run, ...loadRuns()].slice(0, KEEP);
  try { localStorage.setItem(KEY, JSON.stringify(list)); } catch { /* private mode or full: the run still shows */ }
  return list;
}

/** The test's own words, in both languages (the simulator's other screens use the shared translations). */
export const COPY = {
  title: { en: 'Hazard perception test', ms: 'Ujian persepsi bahaya' },
  badge: { en: 'Practice only, not a JPJ test', ms: 'Latihan sahaja, bukan ujian JPJ' },
  intro: {
    en: 'You will watch {n} short clips from the driver\'s seat on Malaysian roads. Tap the screen, click, or press Space as soon as you see a hazard starting to develop: something that may make you slow down, stop or steer.',
    ms: 'Anda akan menonton {n} klip pendek dari tempat duduk pemandu di jalan raya Malaysia. Ketik skrin, klik, atau tekan Space sebaik anda nampak bahaya mula berkembang: sesuatu yang mungkin membuat anda perlahan, berhenti atau mengelak.',
  },
  rules: {
    en: 'The earlier you respond, the higher the score: up to 5 per clip. You may tap more than once, but tapping all the time scores 0.',
    ms: 'Lebih awal anda bertindak, lebih tinggi markahnya: sehingga 5 bagi setiap klip. Anda boleh mengetik lebih daripada sekali, tetapi mengetik tanpa henti mendapat 0.',
  },
  start: { en: 'Start the test', ms: 'Mula ujian' },
  back: { en: 'Back to the simulator', ms: 'Kembali ke simulator' },
  clip: { en: 'Clip {i} of {n}', ms: 'Klip {i} daripada {n}' },
  tap: { en: 'Tap when you see a developing hazard', ms: 'Ketik apabila anda nampak bahaya berkembang' },
  tapArea: { en: 'Respond to a hazard', ms: 'Bertindak terhadap bahaya' },
  result: { en: 'Your score', ms: 'Markah anda' },
  pass: { en: 'Pass mark reached', ms: 'Mencapai markah lulus' },
  fail: { en: 'Below the pass mark ({mark})', ms: 'Di bawah markah lulus ({mark})' },
  spam: { en: 'Tapped too often: scored 0', ms: 'Terlalu kerap mengetik: markah 0' },
  missed: { en: 'No response in the window', ms: 'Tiada tindak balas dalam tempoh' },
  review: { en: 'Watch again', ms: 'Tonton semula' },
  again: { en: 'Take the test again', ms: 'Ambil ujian semula' },
  window: { en: 'Scoring window: 5 points at the start, 1 at the end. Your taps are marked.', ms: 'Tempoh markah: 5 mata di awal, 1 di hujung. Ketikan anda ditanda.' },
  close: { en: 'Back to results', ms: 'Kembali ke keputusan' },
  saved: { en: 'Saved on this device', ms: 'Disimpan pada peranti ini' },
  menu: { en: 'Hazard perception test', ms: 'Ujian persepsi bahaya' },
  menuDesc: { en: '10 short clips: tap when a hazard develops. Scored like the UK test.', ms: '10 klip pendek: ketik apabila bahaya berkembang. Dimarkah seperti ujian UK.' },
} satisfies Record<string, Bilingual>;

export const say = (text: Bilingual, language: 'en' | 'ms', vars: Record<string, string | number> = {}) =>
  Object.entries(vars).reduce((s, [k, v]) => s.replace(`{${k}}`, String(v)), text[language]);
