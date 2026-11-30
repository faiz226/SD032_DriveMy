/**
 * Real photos for the part pictures. Until a photo is added here (and the file put in public/rpk/), a part shows
 * its drawing. A photo carries its own hotspot positions, as PERCENTAGES of the photo (x across, y down), placed on
 * the outer edge/bezel of each part so pinpoint dots never obscure mirrors, caps, or labels (F6).
 */
export interface PartPhoto {
  src: string;
  /** Optional larger sizes, e.g. "/a-1200.webp 1200w, /a-2000.webp 2000w". */
  srcSet?: string;
  /** One [x %, y %] per step, in step order; null where the photo shows nothing for that step (it stays unmarked). */
  spots: ([number, number] | null)[];
}

export const PART_PHOTOS: Record<string, PartPhoto> = {
  // Steps in order: oil dipstick (top edge of yellow ring), brake fluid (cap rim), power steering unit (upper edge),
  // gearbox housing (lower edge), radiator cap (top bezel), belts (edge), fan shroud (lower edge), battery terminal (top edge).
  "rpk-engine": {
    src: "/rpk/engine-bay-1200.webp",
    srcSet: "/rpk/engine-bay-1200.webp 1200w, /rpk/engine-bay-2000.webp 2000w",
    spots: [[29.2, 26], [30.5, 16], [17.5, 23], [28, 50], [60.8, 44.5], [39, 44], [47, 56], [72, 21.5]],
  },
  // Steps: front tyre (lower rim edge), rear tyre (lower rim edge), headlight (outer lower corner),
  // wipers (upper blade tip), side mirror (outer housing tip), windscreen (upper edge), under car (not visible).
  "rpk-exterior": {
    src: "/rpk/exterior-1200.webp",
    srcSet: "/rpk/exterior-1200.webp 1200w, /rpk/exterior-2000.webp 2000w",
    spots: [[24, 86], [80, 86], [12, 69], [24, 33], [38.5, 74.5], [35, 22], null],
  },
  // Steps: triangle (top apex), first-aid kit (bottom edge below "+"), torch (lens rim),
  // extinguisher (top shoulder above label), jack (bottom frame edge), cables (top edge), toolkit (bottom edge), water (unmarked).
  "rpk-boot": {
    src: "/rpk/boot-1200.webp",
    srcSet: "/rpk/boot-1200.webp 1200w, /rpk/boot-2000.webp 2000w",
    spots: [[27.5, 35.5], [25, 64.5], [34, 65.5], [40, 34], [53, 55.5], [70, 42.5], [72, 68.5], null],
  },
  // Steps: handbrake (handle tip), pedals (bottom edge of brake pedal), seat slide lever (outer edge),
  // steering wheel (top rim edge), gear lever (knob top edge), head restraint (top crest).
  "rsm-position": {
    src: "/rpk/position-1200.webp",
    srcSet: "/rpk/position-1200.webp 1200w, /rpk/position-2000.webp 2000w",
    spots: [[46.5, 54.5], [83.5, 74.5], [33, 86.5], [66.5, 22.5], [55.5, 48], [19, 4.5]],
  },
  // Steps: rear-view mirror (top bezel edge — mirror glass unobstructed), side mirror (top housing edge — glass unobstructed),
  // pull belt (unmarked), belt buckle (top-left edge).
  "rsm-mirrors": {
    src: "/rpk/mirrors-1200.webp",
    srcSet: "/rpk/mirrors-1200.webp 1200w, /rpk/mirrors-2000.webp 2000w",
    spots: [[50, 9.5], [92, 27.5], null, [58.5, 91.5]],
  },
  // Steps: instrument panel (top hood edge), gear lever (knob left edge), accelerator pedal (bottom edge),
  // hazard & A/C switches (top edge above red hazard triangle).
  "rsm-controls": {
    src: "/rpk/controls-1200.webp",
    srcSet: "/rpk/controls-1200.webp 1200w, /rpk/controls-2000.webp 2000w",
    spots: [[76.5, 4.5], [33.5, 46], [81, 69.5], [37.5, 12.5]],
  },
};
