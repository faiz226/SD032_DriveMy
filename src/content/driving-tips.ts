import type { Language } from "@/lib/constants";
import type { StationId } from "@/sim/contracts";
import type { TipSourceId } from "./tip-sources";

type Text = Record<Language, string>;

/** Where a tip belongs. `circuit` tips are for the JPJ yard; the rest are for real roads and the test day. */
export type TipCategory = "circuit" | "road" | "culture" | "test-day";

/**
 * How sure we are. `high`: an official or several independent sources agree. `medium`: one reputable source or
 * consistent instructor advice. `low`: forum or blog reference points that vary between yards and cars; show these
 * as "a common reference point", never as a rule.
 */
export type TipConfidence = "high" | "medium" | "low";

export interface DrivingTip {
  id: string;
  category: TipCategory;
  /** Set when the tip suits an in-simulator hint for this station. */
  simStation?: StationId;
  /** The tip itself: one short line. */
  text: Text;
  /** Why it works: one line. */
  why: Text;
  sources: TipSourceId[];
  confidence: TipConfidence;
}

/**
 * Practical tips that the KPP textbook does not spell out, gathered from public Malaysian sources (JPJ, PDRM, MIROS,
 * news, driving-school blogs and learner forums) and paraphrased. Nothing here replaces the instructor or the KPP book:
 * yard reference points differ between institutes and cars, so circuit tips marked `low` are starting points to try
 * with an instructor. Unsafe or illegal "tricks" were left out.
 */
export const DRIVING_TIPS: DrivingTip[] = [
  // ── Circuit: hill start (mula bukit) ─────────────────────────────────────────────────────────────────────────────
  {
    id: "hill-hold-before-release",
    category: "circuit",
    simStation: "hill-start",
    text: {
      en: "On the slope, hold the car on the handbrake and find the clutch's biting point (the bonnet lifts slightly) before you release the handbrake.",
      ms: "Di cerun, tahan kereta dengan brek tangan dan cari titik geseran klac (bonet terangkat sedikit) sebelum melepaskan brek tangan.",
    },
    why: {
      en: "Rolling back is one of the most common hill-start fails; the car only pulls forward once the clutch is already holding it.",
      ms: "Kereta berundur ialah antara punca gagal ujian bukit yang paling biasa; kereta hanya bergerak ke depan apabila klac sudah menahannya.",
    },
    sources: ["dsClutch", "saysHillFail"],
    confidence: "high",
  },
  {
    id: "hill-auto-gas-then-release",
    category: "circuit",
    simStation: "hill-start",
    text: {
      en: "In an automatic, keep the handbrake on, press the accelerator gently until you feel the car pull, then release the handbrake.",
      ms: "Bagi kereta automatik, kekalkan brek tangan, tekan pedal minyak perlahan sehingga terasa kereta menarik, kemudian lepaskan brek tangan.",
    },
    why: {
      en: "An automatic can still roll back on a steep slope if you lift off the brake before the engine is pulling.",
      ms: "Kereta automatik masih boleh berundur di cerun curam jika brek dilepaskan sebelum enjin mula menarik.",
    },
    sources: ["saysHillFail", "dsClutch"],
    confidence: "medium",
  },
  {
    id: "hill-stop-at-yellow",
    category: "circuit",
    simStation: "hill-start",
    text: {
      en: "Judge the stop by your front tyre, not the bonnet: the tyre should stop on or just at the yellow line.",
      ms: "Ukur tempat berhenti dengan tayar depan, bukan bonet: tayar patut berhenti di atas atau tepat pada garisan kuning.",
    },
    why: {
      en: "The bonnet hides the line; instructors teach learners to check where the tyre is instead.",
      ms: "Bonet menutup garisan; jurulatih mengajar pelajar menyemak kedudukan tayar sebagai ganti.",
    },
    sources: ["dsNotFail"],
    confidence: "medium",
  },
  {
    id: "hill-creep-slowly",
    category: "circuit",
    simStation: "hill-start",
    text: {
      en: "Climb at walking pace. You only need enough speed to reach the line, not momentum to carry you past it.",
      ms: "Daki secepat orang berjalan. Anda hanya perlukan kelajuan untuk sampai ke garisan, bukan momentum yang melepasinya.",
    },
    why: {
      en: "A slow approach makes the stop on the line easy; rushing usually means overshooting and braking hard.",
      ms: "Pendekatan perlahan memudahkan berhenti tepat pada garisan; tergesa-gesa biasanya terlajak dan brek mengejut.",
    },
    sources: ["dsNotFail", "saysHillFail"],
    confidence: "medium",
  },

  // ── Circuit: side parking (parkir sisi) ──────────────────────────────────────────────────────────────────────────
  {
    id: "side-clutch-crawl-drill",
    category: "circuit",
    simStation: "side-parking",
    text: {
      en: "Before learning side parking, practise crawling forward and back in first and reverse without touching the accelerator.",
      ms: "Sebelum belajar parkir sisi, latih kereta merangkak ke depan dan belakang dalam gear 1 dan undur tanpa menekan minyak.",
    },
    why: {
      en: "Parking is mostly speed control: if the car jerks or rolls, the steering reference points stop working.",
      ms: "Parkir kebanyakannya kawalan kelajuan: jika kereta terhentak atau tergolek, titik rujukan stereng tidak lagi tepat.",
    },
    sources: ["dsClutch"],
    confidence: "high",
  },
  {
    id: "side-first-pole-in-mirror",
    category: "circuit",
    simStation: "side-parking",
    text: {
      en: "A common reference point: drive past about a metre from the poles and stop when the first pole sits in the middle of your left mirror.",
      ms: "Titik rujukan biasa: pandu melepasi tiang kira-kira satu meter darinya dan berhenti apabila tiang pertama berada di tengah cermin kiri.",
    },
    why: {
      en: "Starting from the same spot every time makes the full-lock reverse land in the same place.",
      ms: "Bermula di tempat yang sama setiap kali menjadikan undur dengan stereng penuh berakhir di tempat yang sama.",
    },
    sources: ["blogSidePark", "lowyatSide"],
    confidence: "low",
  },
  {
    id: "side-full-lock-slow",
    category: "circuit",
    simStation: "side-parking",
    text: {
      en: "Turn the wheel to full lock while stopped, then reverse very slowly, watching the mirror on the side you are turning towards.",
      ms: "Pusing stereng penuh semasa kereta berhenti, kemudian undur sangat perlahan sambil melihat cermin di sebelah arah pusingan.",
    },
    why: {
      en: "Steering while stopped gives the tightest, most repeatable arc; reversing slowly gives you time to correct.",
      ms: "Memusing stereng ketika berhenti memberi lengkungan paling ketat dan konsisten; undur perlahan memberi masa untuk membetulkan.",
    },
    sources: ["blogSidePark", "ciciImkeda"],
    confidence: "medium",
  },
  {
    id: "side-check-tyre-not-body",
    category: "circuit",
    simStation: "side-parking",
    text: {
      en: "Check the tyre against the painted line, not the car body: lean out briefly if the examiner allows it.",
      ms: "Semak tayar dengan garisan cat, bukan badan kereta: jengah keluar sebentar jika pemeriksa membenarkan.",
    },
    why: {
      en: "The body overhangs the wheels, so it can look inside the box while a tyre is still on the line.",
      ms: "Badan kereta terkeluar melepasi tayar, jadi ia nampak di dalam petak walaupun tayar masih di atas garisan.",
    },
    sources: ["lowyatSide", "blogSidePark"],
    confidence: "medium",
  },
  {
    id: "side-mirrors-inside-box",
    category: "circuit",
    simStation: "side-parking",
    text: {
      en: "The whole car counts, including the side mirrors. Make sure nothing sticks out of the box before you say you are done.",
      ms: "Seluruh kereta dikira, termasuk cermin sisi. Pastikan tiada bahagian terkeluar dari petak sebelum menyatakan selesai.",
    },
    why: {
      en: "Learners have failed with the wheels inside but a mirror outside the line.",
      ms: "Ada pelajar gagal kerana tayar di dalam tetapi cermin sisi terkeluar dari garisan.",
    },
    sources: ["lowyatSide"],
    confidence: "medium",
  },
  {
    id: "side-never-touch-pole",
    category: "circuit",
    simStation: "side-parking",
    text: {
      en: "Treat the poles as solid walls. Touching one counts even if it only wobbles and does not fall.",
      ms: "Anggap tiang sebagai dinding keras. Menyentuh tiang tetap dikira walaupun ia hanya bergoyang dan tidak jatuh.",
    },
    why: {
      en: "E-testing sensors and examiners record contact, not whether the pole fell.",
      ms: "Sensor e-ujian dan pemeriksa merekod sentuhan, bukan sama ada tiang jatuh.",
    },
    sources: ["blogSidePark", "soyaEtesting"],
    confidence: "high",
  },
  {
    id: "side-redo-if-crooked",
    category: "circuit",
    simStation: "side-parking",
    text: {
      en: "If the car ends up crooked, pull forward and straighten it calmly. A correction is better than leaving it on the line.",
      ms: "Jika kereta senget, gerak ke depan dan luruskan dengan tenang. Membetulkan lebih baik daripada membiarkannya di atas garisan.",
    },
    why: {
      en: "Learners report some time to correct within the manoeuvre; a tyre left on the line is a sure fault.",
      ms: "Pelajar melaporkan ada sedikit masa untuk membetulkan dalam manuver; tayar yang tertinggal di garisan pasti dikira salah.",
    },
    sources: ["ciciImkeda"],
    confidence: "low",
  },

  // ── Circuit: parallel parking (parkir selari) ────────────────────────────────────────────────────────────────────
  {
    id: "parallel-same-start",
    category: "circuit",
    simStation: "parallel-parking",
    text: {
      en: "Stop parallel to the bay at the same distance every time; a consistent start makes every later reference point work.",
      ms: "Berhenti selari dengan petak pada jarak yang sama setiap kali; permulaan yang konsisten menjadikan setiap titik rujukan seterusnya tepat.",
    },
    why: {
      en: "Reference points only repeat when the car starts from the same place.",
      ms: "Titik rujukan hanya berulang apabila kereta bermula dari tempat yang sama.",
    },
    sources: ["passmefastRefs", "ciciImkeda"],
    confidence: "medium",
  },
  {
    id: "parallel-yard-not-street",
    category: "circuit",
    simStation: "parallel-parking",
    text: {
      en: "Yard markers are not real parking bays. Learn the steps, then practise in a real street spot with an instructor too.",
      ms: "Penanda di litar bukan petak parkir sebenar. Pelajari langkahnya, kemudian latih juga di petak jalan sebenar bersama jurulatih.",
    },
    why: {
      en: "Instructors warn that yard formulas need adapting to real kerbs and cars.",
      ms: "Jurulatih mengingatkan bahawa formula litar perlu disesuaikan dengan bahu jalan dan kenderaan sebenar.",
    },
    sources: ["dsClutch"],
    confidence: "medium",
  },
  {
    id: "parallel-both-mirrors",
    category: "circuit",
    simStation: "parallel-parking",
    text: {
      en: "While reversing in, glance between both side mirrors: one shows the kerb or line, the other the bay's far corner.",
      ms: "Ketika mengundur masuk, lihat silih berganti kedua-dua cermin sisi: satu menunjukkan bahu jalan atau garisan, satu lagi bucu petak.",
    },
    why: {
      en: "Each mirror watches a different edge of the bay, so you notice drift early.",
      ms: "Setiap cermin memantau sisi petak yang berbeza, jadi anda cepat sedar jika kereta tersasar.",
    },
    sources: ["passmefastRefs"],
    confidence: "medium",
  },

  // ── Circuit: S and Z curves (selekoh S dan Z) ────────────────────────────────────────────────────────────────────
  {
    id: "curve-rear-wheels-cut-in",
    category: "circuit",
    simStation: "s-curve",
    text: {
      en: "Your rear wheels take a tighter path than the front ones. Before a tight bend, stay slightly towards the outside and turn a little later.",
      ms: "Tayar belakang mengikut laluan yang lebih ketat daripada tayar depan. Sebelum selekoh tajam, kekal sedikit ke arah luar dan pusing sedikit lewat.",
    },
    why: {
      en: "Starting wider or turning later gives the inside rear wheel room, so it does not climb the kerb.",
      ms: "Bermula lebih ke luar atau pusing lebih lewat memberi ruang kepada tayar belakang sebelah dalam supaya tidak naik ke bahu jalan.",
    },
    sources: ["ontarioTurns", "trucknetCorners"],
    confidence: "high",
  },
  {
    id: "zcurve-turn-at-corner",
    category: "circuit",
    simStation: "z-curve",
    text: {
      en: "In the Z curve, start steering when your shoulder (not the bonnet) reaches the corner, then wind the wheel smoothly.",
      ms: "Di selekoh Z, mula memusing stereng apabila bahu anda (bukan bonet) sampai di bucu, kemudian pusing stereng dengan lancar.",
    },
    why: {
      en: "Turning when the bonnet reaches the corner is too early in a right-angle bend; the rear cuts the inside kerb.",
      ms: "Memusing apabila bonet sampai di bucu terlalu awal bagi selekoh tegak; bahagian belakang akan memotong bahu jalan di dalam.",
    },
    sources: ["ontarioTurns", "ciciImkeda"],
    confidence: "low",
  },
  {
    id: "curve-steady-crawl",
    category: "circuit",
    simStation: "s-curve",
    text: {
      en: "Keep a steady crawl through the curves; stopping and starting on a curve makes the steering harder to judge.",
      ms: "Kekalkan kelajuan merangkak yang sekata di selekoh; berhenti dan bergerak di selekoh menyukarkan anggaran stereng.",
    },
    why: {
      en: "At a constant slow speed the car follows the wheel predictably, so you can correct small errors.",
      ms: "Pada kelajuan perlahan yang tetap, kereta mengikut stereng dengan konsisten, jadi kesilapan kecil mudah dibetulkan.",
    },
    sources: ["dsClutch", "soyaEtesting"],
    confidence: "medium",
  },
  {
    id: "curve-look-ahead",
    category: "circuit",
    simStation: "z-curve",
    text: {
      en: "Look through the bend to where you want to go, not at the kerb right next to the wheel.",
      ms: "Pandang ke hujung selekoh ke arah yang hendak dituju, bukan ke bahu jalan di sebelah tayar.",
    },
    why: {
      en: "Your hands follow your eyes; staring at the kerb pulls the car towards it.",
      ms: "Tangan mengikut arah mata; merenung bahu jalan menarik kereta ke arahnya.",
    },
    sources: ["saysDefensive"],
    confidence: "medium",
  },
  {
    id: "curve-no-crossed-hands",
    category: "circuit",
    simStation: "s-curve",
    text: {
      en: "Use push-pull steering and avoid crossing your arms; keep both hands on the wheel throughout.",
      ms: "Gunakan teknik tolak-tarik stereng dan elak menyilang tangan; kekalkan kedua-dua tangan pada stereng sepanjang masa.",
    },
    why: {
      en: "Driving with one hand except to change gear is treated as dangerous driving in the test.",
      ms: "Memandu dengan sebelah tangan kecuali ketika menukar gear dianggap pemanduan berbahaya dalam ujian.",
    },
    sources: ["dsPass10", "passmefastRefs"],
    confidence: "high",
  },

  // ── Circuit: ramp (titi / tanjakan) ──────────────────────────────────────────────────────────────────────────────
  {
    id: "ramp-straight-before",
    category: "circuit",
    simStation: "ramp-test",
    text: {
      en: "Line the car up straight well before the ramp; you cannot fix the line once the wheels are on it.",
      ms: "Luruskan kereta jauh sebelum titi; kedudukan tidak boleh dibetulkan setelah tayar berada di atasnya.",
    },
    why: {
      en: "A narrow ramp leaves no room to steer, so the approach decides the result.",
      ms: "Titi yang sempit tidak memberi ruang untuk membelok, jadi pendekatan menentukan keputusan.",
    },
    sources: ["soyaEtesting"],
    confidence: "medium",
  },
  {
    id: "ramp-look-far",
    category: "circuit",
    simStation: "ramp-test",
    text: {
      en: "Look at the far end of the ramp, keep the wheel still and creep across at an even speed.",
      ms: "Pandang hujung titi, kekalkan stereng dan merangkak menyeberang pada kelajuan sekata.",
    },
    why: {
      en: "Small steering movements over a short distance are what push a wheel off the edge.",
      ms: "Pergerakan stereng kecil dalam jarak pendek itulah yang menyebabkan tayar terkeluar dari tepi.",
    },
    sources: ["saysDefensive"],
    confidence: "medium",
  },

  // ── Circuit: road merging and the 3-point turn ───────────────────────────────────────────────────────────────────
  {
    id: "merge-head-check",
    category: "circuit",
    simStation: "road-merging",
    text: {
      en: "Mirror, signal, then a clear turn of the head over your shoulder before you merge. Make the head check visible to the examiner.",
      ms: "Cermin, isyarat, kemudian toleh bahu dengan jelas sebelum mencantum lorong. Pastikan pemeriksa nampak anda menoleh.",
    },
    why: {
      en: "Mirrors do not show the blind spot, and examiners cannot mark a check they did not see.",
      ms: "Cermin tidak menunjukkan titik buta, dan pemeriksa tidak boleh memberi markah untuk semakan yang tidak dilihat.",
    },
    sources: ["wob16Rules", "mkjrMoto"],
    confidence: "high",
  },
  {
    id: "merge-keep-rolling",
    category: "circuit",
    simStation: "road-merging",
    text: {
      en: "When the way is clear, build speed as you join rather than stopping at the end of the merge lane.",
      ms: "Apabila laluan selamat, tingkatkan kelajuan semasa mencantum dan bukannya berhenti di hujung lorong cantuman.",
    },
    why: {
      en: "A slow or stopped merge forces traffic behind to brake and invites rear-end crashes.",
      ms: "Cantuman yang perlahan atau berhenti memaksa kenderaan di belakang membrek dan mengundang perlanggaran dari belakang.",
    },
    sources: ["wob16Rules"],
    confidence: "medium",
  },
  {
    id: "threepoint-three-stops",
    category: "circuit",
    text: {
      en: "The 3-point turn has three stops. Steer quickly while the car is barely moving, and stop fully before each change of direction.",
      ms: "Pusingan tiga penjuru ada tiga hentian. Pusing stereng dengan cepat ketika kereta hampir tidak bergerak, dan berhenti sepenuhnya sebelum setiap tukar arah.",
    },
    why: {
      en: "Quick steering at low speed uses the full width of the road without touching either line.",
      ms: "Stereng pantas pada kelajuan rendah menggunakan seluruh lebar jalan tanpa menyentuh garisan.",
    },
    sources: ["ciciImkeda", "dsFail5"],
    confidence: "medium",
  },
  {
    id: "threepoint-start-right",
    category: "circuit",
    text: {
      en: "For the 3-point turn, start slightly right of the marker so the front has room when you reverse.",
      ms: "Bagi pusingan tiga penjuru, mulakan sedikit ke kanan penanda supaya bahagian depan ada ruang ketika mengundur.",
    },
    why: {
      en: "Starting tight to the left line leaves the bonnet no space on the reverse leg.",
      ms: "Bermula terlalu rapat dengan garisan kiri tidak memberi ruang kepada bonet ketika mengundur.",
    },
    sources: ["ciciImkeda"],
    confidence: "low",
  },

  // ── Test day ─────────────────────────────────────────────────────────────────────────────────────────────────────
  {
    id: "day-practise-test-car",
    category: "test-day",
    text: {
      en: "Ask your institute to let you practise in the same model of car you will be tested in.",
      ms: "Minta institut membenarkan anda berlatih dengan model kereta yang sama seperti kereta ujian.",
    },
    why: {
      en: "Instructors say learners often fail because the test car's clutch, size and mirrors differ from their training car.",
      ms: "Jurulatih menyatakan pelajar sering gagal kerana klac, saiz dan cermin kereta ujian berbeza daripada kereta latihan.",
    },
    sources: ["dsFail5", "lowyatSide"],
    confidence: "medium",
  },
  {
    id: "day-eat-and-arrive-early",
    category: "test-day",
    text: {
      en: "Eat before the test and arrive early enough to watch a few candidates and settle your nerves.",
      ms: "Makan sebelum ujian dan datang awal supaya sempat memerhati beberapa calon dan menenangkan diri.",
    },
    why: {
      en: "Test-day nerves feel different from practice; being hungry or rushed makes them worse.",
      ms: "Gementar hari ujian berbeza daripada latihan; lapar atau tergesa-gesa memburukkannya.",
    },
    sources: ["dsFail5"],
    confidence: "medium",
  },
  {
    id: "day-answer-when-called",
    category: "test-day",
    text: {
      en: "Stay close and respond as soon as your name or number is called; examiners see many candidates in a day.",
      ms: "Tunggu berdekatan dan sahut sebaik nama atau nombor dipanggil; pemeriksa menguji ramai calon sehari.",
    },
    why: {
      en: "Being called repeatedly makes a poor first impression and adds pressure.",
      ms: "Dipanggil berulang kali memberi tanggapan pertama yang kurang baik dan menambah tekanan.",
    },
    sources: ["dsNotFail"],
    confidence: "medium",
  },
  {
    id: "day-dress-neat-hair-back",
    category: "test-day",
    text: {
      en: "Dress neatly in proper shoes, and tie or pin your hair back so you never take a hand off the wheel to move it.",
      ms: "Berpakaian kemas dengan kasut yang sesuai, dan ikat rambut supaya tangan tidak perlu dialihkan dari stereng untuk membetulkannya.",
    },
    why: {
      en: "Brushing hair away while driving counts as a hand off the wheel, which is treated as dangerous.",
      ms: "Membetulkan rambut ketika memandu dikira tangan dialihkan dari stereng, yang dianggap berbahaya.",
    },
    sources: ["dsNotFail"],
    confidence: "medium",
  },
  {
    id: "day-cockpit-drill",
    category: "test-day",
    text: {
      en: "Before moving: seatbelt, seat, mirrors, handbrake, gear. Do it in the same order every time so you never skip the belt.",
      ms: "Sebelum bergerak: tali pinggang, tempat duduk, cermin, brek tangan, gear. Ikut urutan sama setiap kali supaya tali pinggang tidak terlupa.",
    },
    why: {
      en: "Forgetting the seatbelt costs marks immediately; a fixed routine removes the chance of forgetting.",
      ms: "Terlupa tali pinggang terus menjejaskan markah; rutin yang tetap mengelakkan terlupa.",
    },
    sources: ["dsPass10"],
    confidence: "high",
  },
  {
    id: "day-stall-stay-calm",
    category: "test-day",
    text: {
      en: "If you stall, stay calm: handbrake, neutral, restart and carry on. One stall is not an automatic fail.",
      ms: "Jika enjin mati, bertenang: brek tangan, neutral, hidupkan semula dan teruskan. Sekali enjin mati bukan gagal secara automatik.",
    },
    why: {
      en: "Instructors say a stall or two is forgiven; panicking afterwards is what causes real faults.",
      ms: "Jurulatih menyatakan enjin mati sekali dua dimaafkan; panik selepasnya yang menyebabkan kesalahan sebenar.",
    },
    sources: ["dsPass10"],
    confidence: "medium",
  },
  {
    id: "day-junction-both-ways",
    category: "test-day",
    text: {
      en: "At a junction, only pull out when the road is clear in both directions, even if one side looks far away.",
      ms: "Di simpang, hanya keluar apabila jalan kosong dari kedua-dua arah, walaupun kenderaan di satu arah nampak jauh.",
    },
    why: {
      en: "Pulling out with traffic approaching is listed by instructors among the instant fails.",
      ms: "Keluar simpang ketika kenderaan menghampiri disenaraikan oleh jurulatih sebagai antara gagal serta-merta.",
    },
    sources: ["dsPass10", "dsNotFail"],
    confidence: "high",
  },
  {
    id: "day-stop-behind-line",
    category: "test-day",
    text: {
      en: "Stop behind the stop line, never on it. Put on the handbrake when you wait so the car does not creep.",
      ms: "Berhenti di belakang garisan berhenti, jangan di atasnya. Tarik brek tangan semasa menunggu supaya kereta tidak bergerak sendiri.",
    },
    why: {
      en: "Creeping over the line at a junction or crossing is an easy fault to avoid.",
      ms: "Kereta yang terlajak melepasi garisan di simpang atau lintasan ialah kesalahan yang mudah dielakkan.",
    },
    sources: ["dsPass10", "dsFail5", "wob16Rules"],
    confidence: "high",
  },
  {
    id: "day-never-overtake-bus",
    category: "test-day",
    text: {
      en: "Never overtake a stopped bus, across double lines or on a bend during the road test, even if the examiner asks you to speed up.",
      ms: "Jangan memotong bas yang berhenti, merentas garisan berkembar atau di selekoh semasa ujian jalan raya, walaupun pemeriksa meminta anda memandu lebih laju.",
    },
    why: {
      en: "These are listed as instant fails; a request to go faster never overrides the road rules.",
      ms: "Ini disenaraikan sebagai gagal serta-merta; permintaan untuk lebih laju tidak mengatasi peraturan jalan raya.",
    },
    sources: ["dsPass10", "dsNotFail"],
    confidence: "high",
  },
  {
    id: "day-pedestrians-first",
    category: "test-day",
    text: {
      en: "Watch for pedestrians, cyclists and school children, and always give way to people on a crossing.",
      ms: "Awasi pejalan kaki, penunggang basikal dan murid sekolah, dan sentiasa beri laluan kepada orang di lintasan.",
    },
    why: {
      en: "Not giving way to pedestrians, or a near miss, is treated as an instant fail.",
      ms: "Tidak memberi laluan kepada pejalan kaki, atau hampir berlaku kemalangan, dianggap gagal serta-merta.",
    },
    sources: ["dsPass10", "dsNotFail"],
    confidence: "high",
  },
  {
    id: "day-etesting-exact",
    category: "test-day",
    text: {
      en: "Circuit tests are now recorded by e-testing cameras and sensors, so aim for clearly inside the lines, not \"close enough\".",
      ms: "Ujian litar kini direkod oleh kamera dan sensor e-ujian, jadi pastikan kereta jelas di dalam garisan, bukan \"lebih kurang\".",
    },
    why: {
      en: "JPJ brought in e-testing for the slope, parking, 3-point turn and S/Z courses to make marking objective.",
      ms: "JPJ memperkenalkan e-ujian untuk cerun, parkir, pusingan tiga penjuru serta selekoh S dan Z supaya pemarkahan lebih objektif.",
    },
    sources: ["soyaEtesting"],
    confidence: "high",
  },

  // ── Road driving ─────────────────────────────────────────────────────────────────────────────────────────────────
  {
    id: "road-three-second-gap",
    category: "road",
    text: {
      en: "Keep at least a three-second gap: when the car ahead passes a pole, you should be able to count three before you reach it. Double it in rain.",
      ms: "Kekalkan jarak sekurang-kurangnya tiga saat: apabila kereta di depan melepasi tiang, anda patut sempat mengira tiga sebelum sampai. Gandakan ketika hujan.",
    },
    why: {
      en: "Three seconds is roughly the time you need to notice and react; wet roads need far longer to stop.",
      ms: "Tiga saat lebih kurang masa yang diperlukan untuk sedar dan bertindak; jalan basah memerlukan jarak berhenti lebih jauh.",
    },
    sources: ["saysDefensive"],
    confidence: "high",
  },
  {
    id: "road-look-far-ahead",
    category: "road",
    text: {
      en: "Look several cars ahead, not just at the bumper in front; brake lights far ahead are your early warning.",
      ms: "Pandang beberapa kenderaan di depan, bukan hanya bampar di hadapan; lampu brek yang jauh ialah amaran awal.",
    },
    why: {
      en: "Seeing a slowdown early lets you ease off smoothly instead of braking hard.",
      ms: "Melihat kesesakan lebih awal membolehkan anda memperlahan dengan lancar dan bukannya membrek mengejut.",
    },
    sources: ["saysDefensive"],
    confidence: "high",
  },
  {
    id: "road-head-check-blind-spot",
    category: "road",
    text: {
      en: "Before every lane change, turn your head to check the blind spot; mirrors never show the whole picture.",
      ms: "Sebelum setiap tukar lorong, toleh untuk menyemak titik buta; cermin tidak pernah menunjukkan keadaan sepenuhnya.",
    },
    why: {
      en: "Motorcycles fit entirely in a car's blind spot and are often missed in mirrors.",
      ms: "Motosikal boleh berada sepenuhnya dalam titik buta kereta dan sering terlepas pandang dalam cermin.",
    },
    sources: ["wob16Rules", "mkjrMoto"],
    confidence: "high",
  },
  {
    id: "road-signal-early",
    category: "road",
    text: {
      en: "Signal a few seconds before you turn or change lanes, not while you are already moving across.",
      ms: "Beri isyarat beberapa saat sebelum membelok atau menukar lorong, bukan ketika kereta sudah melintas.",
    },
    why: {
      en: "A signal only helps if others see it before you move; a late signal is no warning at all.",
      ms: "Isyarat hanya membantu jika orang lain nampak sebelum anda bergerak; isyarat lewat bukan amaran langsung.",
    },
    sources: ["wob16Rules"],
    confidence: "high",
  },
  {
    id: "road-amber-is-stop",
    category: "road",
    text: {
      en: "Treat amber as \"stop if you safely can\", not \"speed up\".",
      ms: "Anggap lampu kuning sebagai \"berhenti jika selamat\", bukan \"pecut\".",
    },
    why: {
      en: "Racing the amber is a common cause of red-light crashes and sudden braking behind you.",
      ms: "Memecut ketika lampu kuning ialah punca biasa kemalangan lampu merah dan brek mengejut di belakang anda.",
    },
    sources: ["wob16Rules"],
    confidence: "high",
  },
  {
    id: "road-not-past-line",
    category: "road",
    text: {
      en: "Stop behind the white line at lights, never on the zebra crossing or the motorcycle box.",
      ms: "Berhenti di belakang garisan putih di lampu isyarat, jangan di atas lintasan zebra atau petak motosikal.",
    },
    why: {
      en: "Stopping over the line blocks pedestrians and the space meant for riders.",
      ms: "Berhenti melepasi garisan menghalang pejalan kaki dan ruang yang dikhaskan untuk penunggang.",
    },
    sources: ["wob16Rules"],
    confidence: "high",
  },
  {
    id: "road-no-chevron",
    category: "road",
    text: {
      en: "Never drive over chevron (striped) markings to jump a queue or reach an exit.",
      ms: "Jangan memandu di atas garisan chevron (berbelang) untuk memotong barisan atau mengejar susur keluar.",
    },
    why: {
      en: "Chevrons separate traffic flows; driving on them puts you where no one expects a car.",
      ms: "Chevron memisahkan aliran trafik; memandu di atasnya meletakkan anda di tempat yang tidak dijangka.",
    },
    sources: ["wob16Rules"],
    confidence: "high",
  },
  {
    id: "road-let-merge",
    category: "road",
    text: {
      en: "When others are merging, ease off and let them in instead of speeding up to close the gap.",
      ms: "Apabila kenderaan lain mencantum, perlahankan dan beri mereka masuk dan bukannya memecut untuk menutup ruang.",
    },
    why: {
      en: "Blocking a merge forces the other driver into a squeeze and is a common cause of side-swipes.",
      ms: "Menghalang cantuman memaksa pemandu lain berasak dan ialah punca biasa geseran sisi.",
    },
    sources: ["saysDefensive", "wob16Rules"],
    confidence: "high",
  },
  {
    id: "road-headlights-rain",
    category: "road",
    text: {
      en: "Turn your headlights on in rain, haze and dark car parks, so others can see you, not only so you can see.",
      ms: "Hidupkan lampu besar ketika hujan, jerebu dan di tempat letak kereta yang gelap supaya orang lain nampak anda, bukan sekadar untuk anda melihat.",
    },
    why: {
      en: "A grey car in grey rain is hard to spot; lights make you visible earlier.",
      ms: "Kereta kelabu dalam hujan sukar dilihat; lampu menjadikan anda kelihatan lebih awal.",
    },
    sources: ["wob16Rules"],
    confidence: "high",
  },
  {
    id: "road-no-hazards-moving",
    category: "road",
    text: {
      en: "Do not switch on hazard lights while moving, even in heavy rain. Slow down, keep your headlights on and increase the gap.",
      ms: "Jangan hidupkan lampu kecemasan ketika bergerak, walaupun hujan lebat. Perlahankan kenderaan, hidupkan lampu besar dan tambah jarak.",
    },
    why: {
      en: "Hazard lights disable your turn signals and confuse others; JPJ and PDRM say they are for a stationary vehicle only.",
      ms: "Lampu kecemasan melumpuhkan lampu isyarat membelok dan mengelirukan orang lain; JPJ dan PDRM menyatakan ia hanya untuk kenderaan yang tidak bergerak.",
    },
    sources: ["starHazardRain", "paultanHazardJpj", "paultanRainJkjr"],
    confidence: "high",
  },
  {
    id: "road-aquaplaning",
    category: "road",
    text: {
      en: "If the steering suddenly goes light on a wet road, ease off the accelerator, hold the wheel straight and do not brake hard.",
      ms: "Jika stereng tiba-tiba terasa ringan di jalan basah, lepaskan pedal minyak, pegang stereng lurus dan jangan brek mengejut.",
    },
    why: {
      en: "That is aquaplaning: the tyres are riding on water, and grip only returns as the car slows.",
      ms: "Itu akuaplan: tayar meluncur di atas air, dan cengkaman hanya kembali apabila kereta perlahan.",
    },
    sources: ["motoristFlood", "paultanRainJkjr"],
    confidence: "high",
  },
  {
    id: "road-flood-depth",
    category: "road",
    text: {
      en: "Avoid floodwater. If you cannot judge the depth, or it is flowing, turn back; even about 30 cm of moving water can push a car.",
      ms: "Elakkan air banjir. Jika kedalaman tidak dapat dianggar, atau air mengalir, patah balik; air mengalir sekitar 30 cm pun boleh menolak kereta.",
    },
    why: {
      en: "Experts advise not entering water deeper than about 10 cm, and the Civil Defence Force advises not driving through floods at all.",
      ms: "Pakar menasihatkan jangan masuk air yang lebih dalam daripada kira-kira 10 cm, dan APM menasihatkan agar tidak memandu melalui banjir langsung.",
    },
    sources: ["malaymailFlood", "starFlood2026"],
    confidence: "high",
  },
  {
    id: "road-after-water-brakes",
    category: "road",
    text: {
      en: "After driving through standing water, test your brakes gently at low speed; wet brakes grip less.",
      ms: "Selepas melalui air bertakung, uji brek perlahan-lahan pada kelajuan rendah; brek basah kurang mencengkam.",
    },
    why: {
      en: "Light braking dries the pads so they work normally when you really need them.",
      ms: "Membrek ringan mengeringkan pad brek supaya berfungsi seperti biasa apabila benar-benar diperlukan.",
    },
    sources: ["motoristFlood"],
    confidence: "high",
  },
  {
    id: "road-slow-past-water",
    category: "road",
    text: {
      en: "Drive through puddles and shallow water slowly, and let oncoming traffic pass first.",
      ms: "Lalui lopak dan air cetek dengan perlahan, dan biarkan kenderaan dari arah bertentangan lalu dahulu.",
    },
    why: {
      en: "Speed creates a bow wave that can soak your engine and splash riders and pedestrians.",
      ms: "Kelajuan menghasilkan ombak yang boleh membasahi enjin dan memercik penunggang serta pejalan kaki.",
    },
    sources: ["malaymailFlood"],
    confidence: "high",
  },
  {
    id: "road-emergency-vehicles",
    category: "road",
    text: {
      en: "Move aside for ambulances and fire engines, and never tail them closely to get through traffic.",
      ms: "Beri laluan kepada ambulans dan jentera bomba, dan jangan sekali-kali mengekori rapat untuk melepasi kesesakan.",
    },
    why: {
      en: "They can brake or turn suddenly, and following them closely is dangerous.",
      ms: "Mereka boleh membrek atau membelok secara tiba-tiba, dan mengekori rapat sangat berbahaya.",
    },
    sources: ["wob16Rules"],
    confidence: "high",
  },
  {
    id: "road-no-rubbernecking",
    category: "road",
    text: {
      en: "Do not slow down to look at a crash on the other side; keep your eyes on your own lane.",
      ms: "Jangan memperlahankan kenderaan untuk melihat kemalangan di seberang; tumpukan perhatian pada lorong sendiri.",
    },
    why: {
      en: "Rubbernecking causes jams and secondary crashes as drivers ahead brake without warning.",
      ms: "Perbuatan menjenguk menyebabkan kesesakan dan kemalangan susulan apabila pemandu di depan membrek tanpa amaran.",
    },
    sources: ["wob16Rules"],
    confidence: "high",
  },
  {
    id: "road-phone-holder",
    category: "road",
    text: {
      en: "Put your phone in a holder and set the navigation before you move. A phone on your lap or in your hand counts as use.",
      ms: "Letakkan telefon pada pemegang dan tetapkan navigasi sebelum bergerak. Telefon di riba atau di tangan dikira sebagai menggunakan telefon.",
    },
    why: {
      en: "Rule 17A only allows hands-free use, and it also applies at red lights and in traffic jams.",
      ms: "Kaedah 17A hanya membenarkan penggunaan bebas tangan, dan ia juga terpakai di lampu merah dan dalam kesesakan.",
    },
    sources: ["starPhoneLap", "starPhoneLight"],
    confidence: "high",
  },
  {
    id: "road-check-brake-lights",
    category: "road",
    text: {
      en: "Once a week, ask someone to check that all your brake lights work, including the third brake light.",
      ms: "Seminggu sekali, minta seseorang menyemak semua lampu brek berfungsi, termasuk lampu brek ketiga.",
    },
    why: {
      en: "Drivers behind rely on them, and a missing third brake light can bring a summons.",
      ms: "Pemandu di belakang bergantung padanya, dan lampu brek ketiga yang rosak boleh disaman.",
    },
    sources: ["paultanThirdBrake"],
    confidence: "medium",
  },

  // ── Malaysian road culture ───────────────────────────────────────────────────────────────────────────────────────
  {
    id: "culture-keep-left",
    category: "culture",
    text: {
      en: "On highways, keep left, use the right lane only to overtake, then move back. The right lane is not a \"fast lane\".",
      ms: "Di lebuh raya, kekal di kiri, gunakan lorong kanan hanya untuk memotong, kemudian kembali ke kiri. Lorong kanan bukan \"lorong laju\".",
    },
    why: {
      en: "MIROS says staying right without overtaking slows everyone behind you and causes congestion.",
      ms: "MIROS menyatakan kekal di kanan tanpa memotong melambatkan kenderaan di belakang dan menyebabkan kesesakan.",
    },
    sources: ["mirosKeepLeft", "motoristLaneHog"],
    confidence: "high",
  },
  {
    id: "culture-lane-hog-not-licence",
    category: "culture",
    text: {
      en: "Driving at the speed limit does not entitle you to stay in the right lane. Move left once you have passed.",
      ms: "Memandu pada had laju tidak memberi hak untuk kekal di lorong kanan. Kembali ke kiri sebaik selesai memotong.",
    },
    why: {
      en: "Lane hogging and speeding are separate issues: you can be within the limit and still in the wrong lane.",
      ms: "Menyekat lorong dan memandu laju ialah isu berbeza: anda boleh berada dalam had laju tetapi di lorong yang salah.",
    },
    sources: ["mirosKeepLeft", "carzLaneHog"],
    confidence: "high",
  },
  {
    id: "culture-no-tailgate-flash",
    category: "culture",
    text: {
      en: "Stuck behind a slow car on the right? Do not tailgate or keep flashing your lights; wait for a safe gap.",
      ms: "Terperangkap di belakang kereta perlahan di lorong kanan? Jangan mengekori rapat atau berulang kali memancar lampu; tunggu ruang yang selamat.",
    },
    why: {
      en: "MIROS warns that pressuring others leads to unsafe moves, and flashing often triggers road rage.",
      ms: "MIROS mengingatkan bahawa mendesak pemandu lain membawa kepada tindakan tidak selamat, dan memancar lampu sering mencetuskan kemarahan.",
    },
    sources: ["mirosKeepLeft"],
    confidence: "high",
  },
  {
    id: "culture-headlight-flash-ambiguous",
    category: "culture",
    text: {
      en: "A headlight flash has no official meaning in Malaysia. It might mean \"go ahead\", \"I'm coming\" or a warning, so never treat it as permission.",
      ms: "Pancaran lampu tiada maksud rasmi di Malaysia. Ia mungkin bermaksud \"silakan\", \"saya datang\" atau amaran, jadi jangan anggap ia satu kebenaran.",
    },
    why: {
      en: "Drivers use flashes for different things, so assuming one meaning can put you in front of a moving car.",
      ms: "Pemandu menggunakan pancaran lampu untuk tujuan berbeza, jadi menganggap satu maksud boleh meletakkan anda di hadapan kereta yang sedang bergerak.",
    },
    sources: ["mirosKeepLeft", "saysDefensive"],
    confidence: "medium",
  },
  {
    id: "culture-look-for-bikes",
    category: "culture",
    text: {
      en: "Before turning, changing lane or pulling out, take an extra look specifically for motorcycles.",
      ms: "Sebelum membelok, menukar lorong atau keluar simpang, ambil masa melihat secara khusus untuk motosikal.",
    },
    why: {
      en: "Motorcyclists are the most exposed road users, and in many crashes the driver simply did not see the bike.",
      ms: "Penunggang motosikal ialah pengguna jalan raya paling terdedah, dan dalam banyak kemalangan pemandu langsung tidak nampak motosikal itu.",
    },
    sources: ["mkjrMoto"],
    confidence: "high",
  },
  {
    id: "culture-bikes-filter",
    category: "culture",
    text: {
      en: "Expect motorcycles and delivery riders to pass between lanes in slow traffic, so check your mirror before you drift or open a door.",
      ms: "Jangka motosikal dan penghantar makanan melintas di antara lorong ketika trafik perlahan, jadi semak cermin sebelum beralih atau membuka pintu.",
    },
    why: {
      en: "Riders weaving between cars and lorries are a daily hazard on Malaysian roads.",
      ms: "Penunggang yang mencelah di antara kereta dan lori ialah bahaya harian di jalan raya Malaysia.",
    },
    sources: ["saysDefensive", "mkjrMoto"],
    confidence: "high",
  },
  {
    id: "culture-bike-space",
    category: "culture",
    text: {
      en: "Give motorcyclists a full lane width when overtaking, and leave extra room behind them; they can stop faster than you.",
      ms: "Beri ruang selebar satu lorong ketika memotong motosikal, dan tinggalkan jarak lebih di belakangnya; motosikal boleh berhenti lebih cepat daripada kereta.",
    },
    why: {
      en: "A small wobble or pothole can move a rider sideways into a car that passed too close.",
      ms: "Sedikit goyangan atau lubang jalan boleh menyebabkan penunggang terhuyung ke arah kereta yang memotong terlalu rapat.",
    },
    sources: ["mkjrMoto"],
    confidence: "high",
  },
  {
    id: "culture-roundabout-give-way",
    category: "culture",
    text: {
      en: "At a roundabout, give way to traffic already circulating, which comes from your right, even if you only want the first exit.",
      ms: "Di bulatan, beri laluan kepada kenderaan yang sudah berada di dalam bulatan (datang dari kanan), walaupun anda hanya mahu keluar di susur pertama.",
    },
    why: {
      en: "Cars inside the roundabout have priority; cutting in for a quick first exit is a common Malaysian mistake.",
      ms: "Kenderaan di dalam bulatan mempunyai keutamaan; mencelah untuk keluar di susur pertama ialah kesilapan biasa di Malaysia.",
    },
    sources: ["paultanRoundabout", "thelorryRoundabout"],
    confidence: "high",
  },
  {
    id: "culture-roundabout-lane",
    category: "culture",
    text: {
      en: "Taking the first exit? Get into the left lane before the roundabout, and signal left as you approach your exit.",
      ms: "Mahu keluar di susur pertama? Masuk ke lorong kiri sebelum bulatan, dan beri isyarat ke kiri apabila menghampiri susur keluar.",
    },
    why: {
      en: "Cutting across lanes inside a roundabout puts cars in each other's blind spots.",
      ms: "Memotong lorong di dalam bulatan meletakkan kenderaan dalam titik buta antara satu sama lain.",
    },
    sources: ["wob16Rules", "paultanRoundabout"],
    confidence: "high",
  },
  {
    id: "culture-toll-rfid-in-out",
    category: "culture",
    text: {
      en: "On closed toll highways, exit through the same payment type you entered with; if you entered by RFID, leave by RFID.",
      ms: "Di lebuh raya bertol tertutup, keluar menggunakan kaedah bayaran yang sama seperti semasa masuk; jika masuk melalui RFID, keluar juga melalui RFID.",
    },
    why: {
      en: "Mixing payment types between entry and exit can mean a penalty fare.",
      ms: "Mencampurkan kaedah bayaran antara masuk dan keluar boleh dikenakan tambang penalti.",
    },
    sources: ["malaymailRfid"],
    confidence: "medium",
  },
  {
    id: "culture-toll-pick-lane-early",
    category: "culture",
    text: {
      en: "Read the toll lane signs early and choose your lane before the plaza; never swerve across lanes at the last second.",
      ms: "Baca papan tanda lorong tol lebih awal dan pilih lorong sebelum plaza; jangan sekali-kali melencong merentasi lorong pada saat akhir.",
    },
    why: {
      en: "Lane types differ by plaza and keep changing, and late swerves near toll booths cause crashes.",
      ms: "Jenis lorong berbeza mengikut plaza dan sering berubah, dan melencong pada saat akhir berhampiran pondok tol menyebabkan kemalangan.",
    },
    sources: ["lowyatEnhancedRfid", "malaymailRfid"],
    confidence: "medium",
  },
  {
    id: "culture-toll-balance",
    category: "culture",
    text: {
      en: "Keep enough balance in your toll wallet before a trip. If the screen shows \"Baki Kurang\", stop calmly and reload; do not reverse out of the lane.",
      ms: "Pastikan baki dompet tol mencukupi sebelum perjalanan. Jika skrin menunjukkan \"Baki Kurang\", berhenti dengan tenang dan tambah nilai; jangan mengundur keluar dari lorong.",
    },
    why: {
      en: "Reversing at a toll plaza is dangerous; operators let you top up and drive through.",
      ms: "Mengundur di plaza tol berbahaya; pengendali membenarkan anda menambah nilai dan terus melalui lorong.",
    },
    sources: ["lowyatEnhancedRfid"],
    confidence: "medium",
  },
  {
    id: "culture-emergency-lane",
    category: "culture",
    text: {
      en: "Never use the emergency lane to skip a jam. It must stay clear for ambulances, police and breakdowns.",
      ms: "Jangan gunakan lorong kecemasan untuk mengelak kesesakan. Ia mesti dikosongkan untuk ambulans, polis dan kenderaan rosak.",
    },
    why: {
      en: "Blocking it delays help at the very crash causing the jam.",
      ms: "Menghalangnya melambatkan bantuan ke kemalangan yang menjadi punca kesesakan itu.",
    },
    sources: ["wob16Rules"],
    confidence: "high",
  },
  {
    id: "culture-let-aggressive-go",
    category: "culture",
    text: {
      en: "If someone drives aggressively, let them go. Arriving a minute later is better than a road-rage fight.",
      ms: "Jika ada yang memandu secara agresif, biarkan mereka pergi. Tiba seminit lewat lebih baik daripada bergaduh di jalan raya.",
    },
    why: {
      en: "Retaliating only raises the risk for both of you, and road-rage incidents escalate quickly.",
      ms: "Membalas hanya meningkatkan risiko untuk kedua-dua pihak, dan insiden kemarahan di jalan raya cepat memuncak.",
    },
    sources: ["saysDefensive"],
    confidence: "high",
  },
  {
    id: "culture-p-plates",
    category: "culture",
    text: {
      en: "After you pass, display the red P plate front and back for the whole probation, and carry your licence every time you drive.",
      ms: "Selepas lulus, pamerkan plat P merah di depan dan belakang sepanjang tempoh percubaan, dan bawa lesen setiap kali memandu.",
    },
    why: {
      en: "Not displaying the plate or carrying the licence are offences that add demerit points to a probationary licence.",
      ms: "Tidak mempamerkan plat atau tidak membawa lesen ialah kesalahan yang menambah mata demerit pada lesen percubaan.",
    },
    sources: ["wikiLicence", "dsPDrivers"],
    confidence: "high",
  },
];
