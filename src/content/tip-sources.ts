/**
 * Public sources behind the driving tips and road-law summaries. Every tip and law cites at least one of these by id.
 * Accessed dates are when the page (or its search listing) was read for DriveMy. Pages change: re-check before quoting
 * a figure. Official sources (JPJ, PDRM, MIROS, gov.my) outrank news, which outranks blogs and forums.
 */
export type SourceKind = "official" | "news" | "school" | "forum" | "reference";

export interface TipSource {
  title: string;
  url: string;
  kind: SourceKind;
  /** ISO date the page was read. */
  accessed: string;
}

const A = "2026-11-30";

export const TIP_SOURCES = {
  dsPass10: { title: "10 Ways Of Passing Your JPJ Road Test (driving-school.com.my, 2010)", url: "https://driving-school.com.my/?p=1822", kind: "school", accessed: A },
  dsFail5: { title: "5 Reasons Why Students Fail Their JPJ Practical Driving Test (driving-school.com.my, 2009)", url: "https://driving-school.com.my/?p=1641", kind: "school", accessed: A },
  dsNotFail: { title: "How Not To Fail In J.P.J. Road Test (driving-school.com.my, 2009)", url: "https://driving-school.com.my/?p=239", kind: "school", accessed: A },
  dsClutch: { title: "Vehicle Side Parking – Learn How To Control The Clutch (driving-school.com.my, 2010)", url: "https://driving-school.com.my/?p=2711", kind: "school", accessed: A },
  dsDemerit: { title: "Demerit System – How The \"P\" License Can Be Withdrawn (driving-school.com.my)", url: "https://driving-school.com.my/?p=94", kind: "school", accessed: A },
  dsPDrivers: { title: "A Few Things Probational Drivers In Malaysia Should Observe (driving-school.com.my)", url: "https://driving-school.com.my/?p=3862", kind: "school", accessed: A },
  lowyatSide: { title: "UJIAN JPJ SIDE PARKING! (Lowyat.NET forum, 2015)", url: "https://forum.lowyat.net/topic/3597110/all", kind: "forum", accessed: A },
  ciciImkeda: { title: "Tips Lulus Parking Sisi & 3 Penjuru IMKEDA Cheras (Mumbling Cici, 2019)", url: "https://mumblingcici.blogspot.com/2019/09/tips-lulus-parking-sisi-3-penjuru.html", kind: "forum", accessed: A },
  blogSidePark: { title: "Tips mudah untuk ujian side parking (tipsbelajarmemandu blog)", url: "http://tipsbelajarmemandu.blogspot.com/2008/07/tips-mudah-untuk-ujian-side-parking.html", kind: "forum", accessed: A },
  soyaEtesting: { title: "JPJ begins automated driving test e-testing (SoyaCincau, Mar 2024)", url: "https://soyacincau.com/2024/03/07/jpj-begins-automated-driving-test-e-testing-to-fight-against-lesen-kopi-and-bribery/", kind: "news", accessed: A },
  saysHillFail: { title: "\"Gagal\" – Dah Lepas Naik Bukit, Kereta Berundur (SAYS Seismik)", url: "https://says.com/my/seismik/gagal-dah-lepas-naik-bukit-gadis-kecewa-bila-suruh-turun-kereta-berundur-pula", kind: "news", accessed: A },
  saysDefensive: { title: "What Is Defensive Driving & Why Malaysians Should Start Practising It (SAYS, Mar 2026)", url: "https://says.com/my/imho/defensive-driving-guide-malaysia-roads", kind: "news", accessed: A },
  wob16Rules: { title: "16 Basic Traffic Rules Malaysians Get Wrong (WORLD OF BUZZ)", url: "https://worldofbuzz.com/16-basic-traffic-rules-malaysians-get-wrong-time", kind: "news", accessed: A },
  starHazardRain: { title: "QuickCheck: Should you use hazard lights when driving in the rain? (The Star, Mar 2026)", url: "https://www.thestar.com.my/news/true-or-not/2026/03/25/quickcheck-should-you-use-hazard-lights-when-driving-in-the-rain", kind: "news", accessed: A },
  paultanHazardJpj: { title: "JPJ reminds drivers how to correctly use hazard lights (paultan.org, Jul 2026)", url: "https://paultan.org/2026/07/01/jpj-reminds-drivers-how-to-correctly-use-hazard-lights/", kind: "news", accessed: A },
  mirosKeepLeft: { title: "Not a fast lane: MIROS tells motorists to keep left, overtake right (Malay Mail, Sep 2026)", url: "https://www.malaymail.com/news/malaysia/2026/09/01/not-a-fast-lane-miros-tells-malaysian-motorists-to-keep-left-overtake-right/233025", kind: "news", accessed: A },
  motoristLaneHog: { title: "Lane hogging in Malaysia is illegal and punishable (Motorist, Aug 2025)", url: "https://www.motorist.my/article/4988/lane-hogging-in-malaysia-is-illegal-and-punishable", kind: "news", accessed: A },
  carzLaneHog: { title: "Reminder: lane hogging isn't just annoying, it's also a punishable offence (Carz, Feb 2025)", url: "https://www.carz.com.my/2025/02/reminder-lane-hogging-isnt-just-annoying-its-also-a-punishable-offence", kind: "news", accessed: A },
  paultanRta2020: { title: "Road Transport Act amendments detailed (paultan.org, Jul 2020)", url: "https://paultan.org/2020/07/29/road-transport-act-amendments-detailed-increased-fines-and-longer-jail-terms-not-just-for-drink-driving/", kind: "news", accessed: A },
  vibesRtaEffective: { title: "Amendments increasing penalties for drunk driving to come into effect on Oct 23 (The Vibes, 2020)", url: "https://www.thevibes.com/articles/news/3560/amendments-increasing-penalties-for-drunk-driving-to-come-into-effect-on-oct-23", kind: "news", accessed: A },
  nstBac2026: { title: "Malaysia retains 0.05 blood alcohol limit (NST, Jul 2026)", url: "https://www.nst.com.my/amp/news/nation/2026/07/1477726/malaysia-retains-005-blood-alcohol-limit-police-study-tougher-drink", kind: "news", accessed: A },
  starPhoneLap: { title: "QuickCheck: Can you be fined for leaving your phone on your lap while driving? (The Star, Nov 2026)", url: "https://www.thestar.com.my/news/true-or-not/2026/11/18/quickcheck-can-you-be-fined-for-leaving-your-phone-on-your-lap-while-driving", kind: "news", accessed: A },
  starPhoneLight: { title: "QuickCheck: Can you use your phone while stopped at a traffic light? (The Star, Jun 2025)", url: "https://www.thestar.com.my/news/true-or-not/2025/06/02/quickcheck-can-you-use-your-phone-while-stopped-at-a-traffic-light", kind: "news", accessed: A },
  paultanPhoneCompound: { title: "Phone use while driving now a compound offence (paultan.org, Nov 2023)", url: "https://paultan.org/2023/11/06/phone-use-while-driving-now-a-compound-offence", kind: "news", accessed: A },
  paultanSeatbelt: { title: "Mandatory seatbelt use in passenger vehicles to be enforced soon – JPJ (paultan.org, Sep 2025)", url: "https://paultan.org/2025/09/12/mandatory-seatbelt-use-in-passenger-vehicles-to-be-enforced-soon-all-occupants-need-to-buckle-up-jpj/", kind: "news", accessed: A },
  malaymailRearBelt: { title: "Rear seat belt summons in Nilai sparks online debate (Malay Mail, Feb 2026)", url: "https://www.malaymail.com/news/malaysia/2026/02/11/rear-seat-belt-summons-in-nilai-sparks-online-debate-over-enforcement/208896", kind: "news", accessed: A },
  soyaCrs: { title: "Child restraint system: grace period until end of 2020 (SoyaCincau, Aug 2020)", url: "https://soyacincau.com/2020/08/13/transport-minister-malaysia-crs-child-restraint-system-extension-grace-period-no-fine/", kind: "news", accessed: A },
  mkjrChild: { title: "Seat Belts & Child Safety (MKJR road safety council)", url: "https://www.mkjr.my/road-safety/child-safety", kind: "official", accessed: A },
  bernamaCrs2025: { title: "Five Years On, Why Are Child Car Seats Still Not Widely Used? (Bernama, 2025)", url: "https://bernama.com/en/bfokus/news.php?id=2492463", kind: "news", accessed: A },
  borneoHelmet: { title: "Heavy penalty for motorcyclists not wearing helmets (Borneo Post, Dec 2016)", url: "https://pressreader.com/malaysia/the-borneo-post-sabah/20161230/281736974119052", kind: "news", accessed: A },
  wikiSpeed: { title: "National Speed Limits (Malaysia) – Wikipedia", url: "https://en.wikipedia.org/wiki/National_Speed_Limits_(Malaysia)", kind: "reference", accessed: A },
  wikiLicence: { title: "Driving licence in Malaysia – Wikipedia (probationary licence)", url: "https://en.wikipedia.org/wiki/Driving_licence_in_Malaysia", kind: "reference", accessed: A },
  mygovKejara: { title: "Understanding the KEJARA system (malaysia.gov.my)", url: "https://www.malaysia.gov.my/en/categories/transportation/driving-license/understanding-the-kejara-system", kind: "official", accessed: A },
  paultanKejaraRevamp: { title: "Govt should speed up revamped KEJARA system (paultan.org, Jul 2026)", url: "https://paultan.org/2026/07/15/govt-should-speed-up-introduction-of-revamped-kejara-system-fines-not-enough-road-safety-experts/", kind: "news", accessed: A },
  paultanAwas: { title: "AES speed cameras updated – AWAS gets new pole design (paultan.org, Aug 2024)", url: "https://paultan.org/2024/08/07/aes-speed-cameras-in-malaysia-updated-awas-setup-gets-new-pole-design-now-less-visible-to-drivers", kind: "news", accessed: A },
  malaymailP2P: { title: "What to know about the new point-to-point speed system pilot (Malay Mail, Apr 2025)", url: "https://www.malaymail.com/news/malaysia/2025/04/03/speeding-no-more-what-to-know-about-the-new-point-to-point-system-pilot-testing-starting-in-june/171310", kind: "news", accessed: A },
  malaymailFlood: { title: "Navigating flash floods: top tips for safe driving (Malay Mail, Oct 2024)", url: "https://www.malaymail.com/news/malaysia/2024/10/17/navigating-flash-floods-malay-mails-top-tips-for-safe-driving/153837", kind: "news", accessed: A },
  motoristFlood: { title: "How To: Drive Through a Flood (Motorist, 2025)", url: "https://www.motorist.my/article/706/how-to-drive-through-a-flood", kind: "news", accessed: A },
  starFlood2026: { title: "Flooded roads are not to be underestimated (The Star, Nov 2026)", url: "https://www.thestar.com.my/news/nation/2026/11/12/flooded-roads-are-not-to-be-underestimated", kind: "news", accessed: A },
  paultanRainJkjr: { title: "Don't use hazard lights when driving in the rain – JKJR (paultan.org, Dec 2023)", url: "https://paultan.org/2023/12/27/dont-use-hazard-lights-when-driving-in-the-rain-jkjr/", kind: "news", accessed: A },
  malaymailRfid: { title: "Extra RFID lanes added to PLUS toll plazas (Malay Mail, Mar 2023)", url: "https://www.malaymail.com/news/malaysia/2023/03/26/works-minister-extra-12-rfid-lanes-added-to-plus-toll-plazas-ahead-of-schedule/61604", kind: "news", accessed: A },
  lowyatEnhancedRfid: { title: "Touch 'n Go enhanced RFID lane (Lowyat.NET, 2026)", url: "https://www.lowyat.net/2026/399241/touch-n-go-enhanced-rfid-lane/", kind: "news", accessed: A },
  paultanRoundabout: { title: "JPJ reminds motorists how to use a roundabout (paultan.org, Jun 2026)", url: "https://paultan.org/2026/06/26/jpj-reminds-motorists-how-to-use-a-roundabout/", kind: "news", accessed: A },
  thelorryRoundabout: { title: "The correct way to use a roundabout in Malaysia (TheLorry)", url: "https://thelorry.com/my/blog/the-correct-way-to-use-a-roundabout-in-malaysia/", kind: "news", accessed: A },
  mkjrMoto: { title: "Motorcycle Safety in Malaysia: Ride Safely, Arrive Alive (MKJR)", url: "https://mkjr.my/?p=1778", kind: "official", accessed: A },
  ontarioTurns: { title: "Turns and steering – Official MTO Truck Handbook (Ontario)", url: "https://www.ontario.ca/document/official-ministry-transportation-mto-truck-handbook/turns-and-steering", kind: "official", accessed: A },
  trucknetCorners: { title: "Tight urban corners (TruckNet UK forum)", url: "https://www.trucknetuk.com/t/tight-urban-corners/154361", kind: "forum", accessed: A },
  passmefastRefs: { title: "Driving manoeuvres tips – reference points (PassMeFast)", url: "https://www.passmefast.co.uk/driving-manoeuvres-tips", kind: "school", accessed: A },
  paultanThirdBrake:{ title: "PDRM third brake light reminder (paultan.org, Dec 2022)", url: "https://paultan.org/2022/12/19/pdrm-third-brake-light-reminder", kind: "news", accessed: A },
} satisfies Record<string, TipSource>;

export type TipSourceId = keyof typeof TIP_SOURCES;
