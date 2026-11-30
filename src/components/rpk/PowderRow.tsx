import {
  AutomotiveBattery,
  CarAlert,
  Droplet,
  FuelStation,
  OilBarrel,
  Tire,
  type Icon,
} from "@/components/ui/icons";
import { useLanguage } from "@/hooks/useLanguage";
import type { TranslationKey } from "@/lib/translations/en";

/**
 * The POWDER pre-drive check rendered as one unified Hugeicons stroke-rounded set
 * in DriveMy's Obsidian / Warm Stone + Signal Amber palette (F4).
 */
const TILES: { letter: string; key: TranslationKey; Icon: Icon }[] = [
  { letter: "P", key: "rpk.powder.petrol", Icon: FuelStation },
  { letter: "O", key: "rpk.powder.oil", Icon: OilBarrel },
  { letter: "W", key: "rpk.powder.water", Icon: Droplet },
  { letter: "D", key: "rpk.powder.damage", Icon: CarAlert },
  { letter: "E", key: "rpk.powder.electric", Icon: AutomotiveBattery },
  { letter: "R", key: "rpk.powder.rubber", Icon: Tire },
];

export function PowderRow() {
  const { t } = useLanguage();
  return (
    <div className="mt-4 rounded-2xl border border-border/70 bg-muted/35 p-3">
      <p className="text-xs font-semibold tracking-wide text-muted-foreground">{t("rpk.powderTitle")}</p>
      <ul className="mt-2.5 grid grid-cols-3 gap-2">
        {TILES.map(({ letter, key, Icon }) => (
          <li
            key={letter}
            className="flex flex-col items-center gap-1.5 rounded-xl border border-border/60 bg-card px-2 py-2.5 text-center"
          >
            <span className="grid h-9 w-9 place-items-center rounded-lg border border-border/70 bg-muted/60 text-foreground">
              <Icon size={20} strokeWidth={1.75} aria-hidden="true" />
            </span>
            <span className="text-xs leading-tight font-medium text-muted-foreground">
              <span className="font-extrabold text-brand-ink dark:text-brand">{letter}</span>{" "}
              {t(key)}
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
}
