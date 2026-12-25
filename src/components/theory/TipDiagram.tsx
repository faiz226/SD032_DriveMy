import { TIP_VISUAL_MANIFEST } from "./tips-art/manifest";

interface TipDiagramProps {
  tipId: string;
  lang: "en" | "ms";
}

/**
 * Renders the bespoke, theme-consistent motoring-manual illustration for an individual
 * driving tip ID. Always sits on a dark graphite stage (#161513) so contrast stays crisp
 * in both light and dark app themes.
 */
export function TipDiagram({ tipId, lang }: TipDiagramProps) {
  const entry = TIP_VISUAL_MANIFEST[tipId];
  if (!entry) return null;

  return (
    <figure className="m-0 overflow-hidden rounded-xl border border-border/70 bg-[#161513] dark:border-white/12">
      <div className="flex h-[98px] w-full items-center justify-center sm:h-auto sm:aspect-[320/120] [&>svg]:h-full [&>svg]:w-auto [&>svg]:max-w-full">{entry.render(lang)}</div>
      <figcaption className="sr-only">{entry.alt[lang]}</figcaption>
    </figure>
  );
}
