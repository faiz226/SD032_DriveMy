import type { RoadSignItem } from "@/content/theory";

/**
 * Compute a grouping key for mirror pairs (left/right, start/end) and series variants
 * (Option 1/Option 2, lane closed left/middle/right) so related signs appear side-by-side
 * (Law of Proximity & Law of Similarity).
 */
function pairFamilyKey(sign: RoadSignItem): string {
  const normalized = sign.name
    .toLowerCase()
    .replace(/\((option|pilihan)\s*\d+\)/gi, "")
    .replace(/\bin\s+\d+\s*(m|metres?|meters?|km)\b/gi, "")
    .replace(/\b\d+\s*(m|metres?|meters?|km)\s*(ahead|away)?\b/gi, "")
    .replace(/\b(to the )?(left|right|middle)\b/gi, "<dir>")
    .replace(/\b(on the )?(left|right|middle)\b/gi, "<dir>")
    .replace(/\b(from the )?(left|right)\b/gi, "<dir>")
    .replace(/\b(start|end|begins?|ends?)\b/gi, "<edge>")
    .replace(/\b(one|two)\s+lanes?\b/gi, "<n> lane")
    .replace(/\b(non-tolled|toll)\b/gi, "<toll>")
    .replace(/\s+/g, " ")
    .trim();

  return `${sign.type}::${normalized}`;
}

/** Deterministic within-pair order: left/start/option 1 first, middle next, right/end/option 2 after. */
function pairVariantRank(sign: RoadSignItem): number {
  const n = sign.name.toLowerCase();
  if (/\bleft\b/.test(n) && !/\bright\b/.test(n)) return 0;
  if (/\bmiddle\b/.test(n)) return 1;
  if (/\bright\b/.test(n) && !/\bleft\b/.test(n)) return 2;
  if (/\b(start|begins?)\b/.test(n)) return 0;
  if (/\b(end|ends?)\b/.test(n)) return 2;
  if (/\boption\s*1\b/.test(n)) return 0;
  if (/\boption\s*2\b/.test(n)) return 1;
  if (/\bone\s+lane\b/.test(n)) return 0;
  if (/\btwo\s+lanes?\b/.test(n)) return 1;
  return 1;
}

/**
 * Reorder a sign list so mirror pairs and series variants always appear adjacent and
 * 2-card mirror pairs start on an even index (so they land side-by-side in 2-col and 4-col grids).
 */
export function orderSignsWithPairs(signs: RoadSignItem[]): RoadSignItem[] {
  if (signs.length <= 2) return signs;

  const groups = new Map<string, RoadSignItem[]>();
  for (const sign of signs) {
    const key = pairFamilyKey(sign);
    const list = groups.get(key);
    if (list) list.push(sign);
    else groups.set(key, [sign]);
  }

  // Build ordered blocks (singletons and grouped pairs/triplets) preserving first appearance
  const seenKeys = new Set<string>();
  const blocks: RoadSignItem[][] = [];
  for (const sign of signs) {
    const key = pairFamilyKey(sign);
    if (seenKeys.has(key)) continue;
    seenKeys.add(key);
    const members = groups.get(key)!;
    if (members.length > 1) {
      members.sort((a, b) => pairVariantRank(a) - pairVariantRank(b));
    }
    blocks.push(members);
  }

  // Align 2-card pairs to even indices by pulling the next same-category singleton ahead when needed.
  const result: RoadSignItem[] = [];
  const used = new Array<boolean>(blocks.length).fill(false);

  for (let i = 0; i < blocks.length; i++) {
    if (used[i]) continue;
    const block = blocks[i];

    if (block.length === 2 && result.length % 2 === 1) {
      const cat = block[0].type;
      let spacerIdx = -1;
      for (let j = i + 1; j < blocks.length; j++) {
        if (!used[j] && blocks[j].length === 1 && blocks[j][0].type === cat) {
          spacerIdx = j;
          break;
        }
      }
      if (spacerIdx !== -1) {
        used[spacerIdx] = true;
        result.push(...blocks[spacerIdx]);
      }
    }

    used[i] = true;
    result.push(...block);
  }

  return result;
}
