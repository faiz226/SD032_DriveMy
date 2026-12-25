// Approved v2 Fun Voices line table (31 unique lines / 62 static clips including inner voice M/F).
// Every line stores performance text AND captions for both spoken languages. BM has restrained
// [sigh]/[chuckle]/[break] cues for Fish Audio; EN uses the natural English adaptation. Captions stay tag-free.
export type FunVoiceLanguage = "ms" | "en";

export type FunVoiceCharacter =
  | "inner_m"
  | "inner_f"
  | "examiner"
  | "cikgu_lim"
  | "makcik_kiah"
  | "uncle_myvi"
  | "boss_mamak"
  | "dj_fadzli";

export type FunVoiceTrigger =
  | "idle"
  | "pre_turn"
  | "wrong_lane"
  | "stall"
  | "hill_rollback"
  | "near_miss"
  | "honk"
  | "kerb"
  | "slow"
  | "parking_good"
  | "parking_bad"
  | "pass"
  | "random";

export interface FunVoiceLine {
  id: string;
  character: FunVoiceCharacter;
  trigger: FunVoiceTrigger;
  performanceText: Record<FunVoiceLanguage, string>;
  caption: Record<FunVoiceLanguage, string>;
  file: Record<FunVoiceLanguage, string>;
}

const clip = (
  id: string,
  character: FunVoiceCharacter,
  trigger: FunVoiceTrigger,
  performanceText: string,
  ms: string,
  en: string,
): FunVoiceLine => ({
  id,
  character,
  trigger,
  performanceText: { ms: performanceText, en },
  caption: { ms, en },
  file: {
    ms: `/audio/sim/${id}.mp3`,
    en: `/audio/sim/${id}.en.mp3`,
  },
});

export const FUN_VOICE_LINES: FunVoiceLine[] = [
  // 1. Inner voice (Male) — 4 clips
  clip("inner_m_rollback", "inner_m", "hill_rollback", "Eh, undur— [break] handbrake, handbrake.", "Eh, undur… handbrake, handbrake.", "Rolling back— handbrake, handbrake."),
  clip("inner_m_stall", "inner_m", "stall", "[sigh] Okay. Takpe. Start balik.", "Okay. Takpe. Start balik.", "Okay. It's fine. Restart."),
  clip("inner_m_preturn", "inner_m", "pre_turn", "Signal. [break] Jangan lupa signal.", "Signal. Jangan lupa signal.", "Signal. Don't forget the signal."),
  clip("inner_m_kerb", "inner_m", "kerb", "Alamak… bunyi tayar tu.", "Alamak… bunyi tayar tu.", "Oh no… that tyre sound."),

  // 2. Inner voice (Female) — 4 clips
  clip("inner_f_rollback", "inner_f", "hill_rollback", "Eh, undur— [break] handbrake, handbrake.", "Eh, undur… handbrake, handbrake.", "Rolling back— handbrake, handbrake."),
  clip("inner_f_stall", "inner_f", "stall", "[sigh] Okay. Takpe. Start balik.", "Okay. Takpe. Start balik.", "Okay. It's fine. Restart."),
  clip("inner_f_preturn", "inner_f", "pre_turn", "Signal. [break] Jangan lupa signal.", "Signal. Jangan lupa signal.", "Signal. Don't forget the signal."),
  clip("inner_f_kerb", "inner_f", "kerb", "Alamak… bunyi tayar tu.", "Alamak… bunyi tayar tu.", "Oh no… that tyre sound."),

  // 3. Encik Examiner (JPJ) — 5 clips
  clip("exam_stall", "examiner", "stall", "Enjin mati. [break] Hidupkan semula.", "Enjin mati. Hidupkan semula.", "Engine stalled. Start it again."),
  clip("exam_kerb", "examiner", "kerb", "Itu kerb. [break] Bukan garisan.", "Itu kerb. Bukan garisan.", "That's the kerb. Not the line."),
  clip("exam_nearmiss", "examiner", "near_miss", "[sigh] Perlahan sikit.", "Perlahan sikit.", "Slow down a little."),
  clip("exam_park_good", "examiner", "parking_good", "Hmm. [break] Boleh.", "Hmm. Boleh.", "Hmm. That works."),
  clip("exam_pass", "examiner", "pass", "Lulus. [break] Bawa balik elok-elok.", "Lulus. Bawa balik elok-elok.", "Pass. Drive home safely."),

  // 4. Cikgu Lim (instructor) — 4 clips
  clip("lim_nearmiss", "cikgu_lim", "near_miss", "Eh eh eh— brake sikit. [break] Okay, okay.", "Eh eh eh— brake sikit. Okay, okay.", "Whoa, easy— brake a bit. Okay, okay."),
  clip("lim_rollback", "cikgu_lim", "hill_rollback", "Handbrake dulu, jangan panic. [break] Slowly.", "Handbrake dulu, jangan panic. Slowly.", "Handbrake first, don't panic. Slowly."),
  clip("lim_lane", "cikgu_lim", "wrong_lane", "Kiri sikit. [break] Kita kat Malaysia.", "Kiri sikit. Kita kat Malaysia.", "Keep left. We're in Malaysia."),
  clip("lim_park_good", "cikgu_lim", "parking_good", "[chuckle] Haa, cantik. Macam tu.", "Haa, cantik. Macam tu.", "Yeah, clean. Just like that."),

  // 5. Makcik Kiah (roadside) — 4 clips
  clip("kiah_idle", "makcik_kiah", "idle", "Eh, nak jalan ke belum tu? Makcik tunggu ni.", "Eh, nak jalan ke belum tu? Makcik tunggu ni.", "Hey, moving yet? I'm waiting here."),
  clip("kiah_slow", "makcik_kiah", "slow", "Perlahan betul… kereta baru keluar kedai ke?", "Perlahan betul… kereta baru keluar kedai ke?", "So slow… brand new car from the showroom?"),
  clip("kiah_kerb", "makcik_kiah", "kerb", "Oii, kesian tayar tu.", "Oii, kesian tayar tu.", "Oi, poor tyre."),
  clip("kiah_park_good", "makcik_kiah", "parking_good", "Elok jugak parking budak ni.", "Elok jugak parking budak ni.", "Not bad at all, this kid's parking."),

  // 6. Uncle Myvi (honk reply) — 3 clips
  clip("myvi_honk_1", "uncle_myvi", "honk", "Apa hon-hon. Lampu belum hijau.", "Apa hon-hon. Lampu belum hijau.", "Why honk? Light's not green yet."),
  clip("myvi_honk_2", "uncle_myvi", "honk", "Sabar sikit tak boleh ke?", "Sabar sikit tak boleh ke?", "Can't wait two seconds?"),
  clip("myvi_honk_3", "uncle_myvi", "honk", "Oh, student. [break] Okay, okay.", "Oh, student. Okay, okay.", "Oh, a learner. Alright, alright."),

  // 7. Boss Mamak (parking bays) — 4 clips
  clip("mamak_park_good", "boss_mamak", "parking_good", "Ngam, boss. [break] Teh tarik satu?", "Ngam, boss. Teh tarik satu?", "Nice spot, boss. Teh tarik?"),
  clip("mamak_park_bad", "boss_mamak", "parking_bad", "Senget sikit tu, boss. [chuckle] Undur balik.", "Senget sikit tu, boss. Undur balik.", "Bit crooked, boss. Back it out."),
  clip("mamak_idle", "boss_mamak", "idle", "Lama tu… [break] nak order apa, boss?", "Lama tu… nak order apa, boss?", "Taking a while there… what are you ordering, boss?"),
  clip("mamak_pass", "boss_mamak", "pass", "Lulus sudah! [break] Malam ni singgah.", "Lulus sudah! Malam ni singgah.", "Passed already! Drop by tonight."),

  // 8. DJ Fadzli (rare — ~1 in 15 runs) — 3 clips
  clip("dj_1", "dj_fadzli", "random", "Trafik pagi ni okay je… [break] cuma perlahan sikit kat laluan bukit, ada calon tengah berlatih.", "Trafik pagi ni okay je… cuma perlahan sikit kat laluan bukit, ada calon tengah berlatih.", "Traffic's smooth this morning… just a bit slow by the hill lane, learner's practising."),
  clip("dj_2", "dj_fadzli", "random", "Kalau anda nampak kereta depan bagi signal lambat, tak apa. Bagi ruang.", "Kalau anda nampak kereta depan bagi signal lambat, tak apa. Bagi ruang.", "If the car ahead signals a bit late, it's alright. Give them space."),
  clip("dj_3", "dj_fadzli", "random", "Cuaca baik petang ni. Sesuai untuk lulus ujian memandu.", "Cuaca baik petang ni. Sesuai untuk lulus ujian memandu.", "Clear skies this afternoon. Good weather to pass a driving test."),
];
