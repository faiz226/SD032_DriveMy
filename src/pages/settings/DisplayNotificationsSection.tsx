import { useState } from "react";
import { Sun, Moon, Monitor } from "@/components/ui/icons";
import { useLanguage } from "@/hooks/useLanguage";
import { useOsReducedMotion } from "@/hooks/useTheme";
import { LanguageToggle } from "@/components/shared/LanguageToggle";
import { useThemeStore } from "@/stores/themeStore";
import { useUIStore, type TransparencyLevel } from "@/stores/uiStore";
import { Switch } from "@/components/ui/switch";
import { cn } from "@/lib/utils";
import { SettingsPanel, SettingsRow } from "./SettingsPrimitives";

const NOTIFICATIONS_STORAGE_KEY = "drivemy-notifications-pref";

function readNotificationsPref(): boolean {
  try {
    return localStorage.getItem(NOTIFICATIONS_STORAGE_KEY) === "true";
  } catch {
    return false;
  }
}

const TRANSPARENCY_OPTIONS: TransparencyLevel[] = ["clear", "default", "frosted", "solid"];

export function DisplayNotificationsSection() {
  const { t, language } = useLanguage();
  const { theme, setTheme } = useThemeStore();
  const transparency = useUIStore((s) => s.transparency);
  const setTransparency = useUIStore((s) => s.setTransparency);
  const reduceMotion = useUIStore((s) => s.reduceMotion);
  const setReduceMotion = useUIStore((s) => s.setReduceMotion);
  const osReducedMotion = useOsReducedMotion();
  const effectiveReduceMotion = reduceMotion || osReducedMotion;

  const [notificationsOn, setNotificationsOn] = useState<boolean>(() => readNotificationsPref());
  const handleNotificationsToggle = (next: boolean) => {
    setNotificationsOn(next);
    try {
      localStorage.setItem(NOTIFICATIONS_STORAGE_KEY, String(next));
    } catch {
      // Ignore storage errors in private browsing
    }
  };

  return (
    <>
      <SettingsPanel title={t("settings.preferences")}>
        <SettingsRow label={t("settings.language")}>
          <LanguageToggle variant="pill" />
        </SettingsRow>

        <SettingsRow label={t("settings.theme")}>
          <div
            role="radiogroup"
            aria-label={t("settings.theme")}
            className="inline-flex w-full sm:w-auto rounded-full bg-muted dark:bg-background p-1 border border-border/70 select-none"
          >
            {(["light", "dark", "system"] as const).map((tKey) => {
              const isActive = theme === tKey;
              const Icon = tKey === "light" ? Sun : tKey === "dark" ? Moon : Monitor;
              return (
                <button
                  key={tKey}
                  type="button"
                  role="radio"
                  aria-checked={isActive}
                  onClick={() => setTheme(tKey)}
                  className={cn(
                    "flex flex-1 sm:flex-none min-h-11 items-center justify-center gap-1.5 px-3.5 rounded-full text-xs font-semibold transition-[color,background-color,border-color,box-shadow,transform] duration-200 ease-spring active:scale-[0.97] motion-reduce:active:scale-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                    isActive
                      ? "bg-card text-foreground shadow-sm border border-border/70 dark:bg-secondary dark:text-foreground dark:border-white/20"
                      : "text-muted-foreground hover:text-foreground border border-transparent",
                  )}
                >
                  <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
                  <span>{t(`settings.theme.${tKey}`)}</span>
                </button>
              );
            })}
          </div>
        </SettingsRow>

        <SettingsRow
          label={t("settings.transparency")}
          description={t("settings.transparencyDesc")}
          stacked
        >
          <div
            role="radiogroup"
            aria-label={t("settings.transparency")}
            className="grid w-full grid-cols-4 rounded-full bg-muted dark:bg-background p-1 border border-border/70 select-none"
          >
            {TRANSPARENCY_OPTIONS.map((level) => {
              const isActive = transparency === level;
              return (
                <button
                  key={level}
                  type="button"
                  role="radio"
                  aria-checked={isActive}
                  onClick={() => setTransparency(level)}
                  className={cn(
                    "flex min-h-11 items-center justify-center rounded-full px-2 text-xs font-semibold transition-[color,background-color,border-color,box-shadow,transform] duration-200 ease-spring active:scale-[0.97] motion-reduce:active:scale-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                    isActive
                      ? "bg-card text-foreground shadow-sm border border-border/70 dark:bg-secondary dark:text-foreground dark:border-white/20"
                      : "text-muted-foreground hover:text-foreground border border-transparent",
                  )}
                >
                  <span>{t(`settings.transparency.${level}`)}</span>
                </button>
              );
            })}
          </div>
        </SettingsRow>

        <div className="flex items-center justify-between gap-4 px-4 py-3.5 sm:px-5">
          <div className="min-w-0 space-y-1">
            <div className="flex flex-wrap items-center gap-2">
              <p className="text-sm font-medium text-foreground">{t("settings.reduceMotion")}</p>
              {osReducedMotion && (
                <span className="pill pill-warning text-[11px]">
                  {language === "ms" ? "Dipaksa oleh sistem" : "Forced by OS"}
                </span>
              )}
            </div>
            <p className="text-xs leading-relaxed text-muted-foreground">
              {osReducedMotion
                ? language === "ms"
                  ? "Peranti anda mengaktifkan Kurangkan Gerakan (cth. Kesan animasi Windows dimatikan). DriveMy mengekalkan pudar silang ringkas."
                  : "Your device's Reduce Motion (e.g. Windows Animation effects off) is active. DriveMy keeps short calm cross-fades."
                : t("settings.reduceMotionDesc")}
            </p>
          </div>
          <div className="inline-flex min-h-11 min-w-11 shrink-0 items-center justify-end">
            <Switch
              checked={effectiveReduceMotion}
              disabled={osReducedMotion}
              onCheckedChange={setReduceMotion}
              aria-label={t("settings.reduceMotion")}
            />
          </div>
        </div>
      </SettingsPanel>

      <SettingsPanel title={t("settings.notifications")}>
        <div className="flex items-center justify-between gap-4 px-4 py-3.5 sm:px-5">
          <div className="min-w-0 space-y-0.5">
            <p className="text-sm font-medium text-foreground">{t("settings.notifications")}</p>
            <p className="text-xs leading-relaxed text-muted-foreground">{t("settings.notificationsDesc")}</p>
          </div>
          <div className="inline-flex min-h-11 min-w-11 shrink-0 items-center justify-end">
            <Switch
              checked={notificationsOn}
              onCheckedChange={handleNotificationsToggle}
              aria-label={t("settings.notifications")}
            />
          </div>
        </div>
      </SettingsPanel>
    </>
  );
}
