import { memo, startTransition, useState, useRef, useId, useEffect, isValidElement, cloneElement } from "react";
import { createPortal } from "react-dom";
import { Outlet, NavLink, Link, useNavigate, useLocation } from "react-router-dom";
import { MotionConfig } from "motion/react";
import { toast } from "sonner";
import {
  Gear,
  SignOut,
  List,
  X,
  CaretLeft,
  SquaresFour,
  Translate,
  Sun,
  Moon,
} from "@/components/ui/icons";
import myviBody from "@/assets/car/myvi-body.svg";
import { UserAvatar } from "@/components/shared/UserAvatar";
import { BrandMark } from "@/components/shared/BrandMark";
import { LanguageToggle } from "@/components/shared/LanguageToggle";
import { OfflineBanner } from "@/components/shared/OfflineBanner";
import { ErrorBoundary } from "@/components/shared/ErrorBoundary";
import { SwapIcon } from "@/components/ui/swap-icon";
import { NAV_DESTINATIONS } from "@/app/navigation";
import * as Dialog from "@radix-ui/react-dialog";
import { useLanguage } from "@/hooks/useLanguage";
import { useTheme } from "@/hooks/useTheme";
import { useAuthStore } from "@/stores/authStore";
import { useUIStore } from "@/stores/uiStore";
import { recordEasterEgg } from "@/lib/easterEggs";
import { cn } from "@/lib/utils";
import { ROUTES } from "@/lib/constants";
import type { TranslationKey } from "@/lib/translations";

/** Memoized route outlet so toggling sidebar/drawer never reconciles the active page tree. */
const RouteContent = memo(function RouteContent({ routeKey }: { routeKey: string }) {
  return (
    <div key={routeKey} className="page-enter min-h-full">
      <ErrorBoundary>
        <Outlet />
      </ErrorBoundary>
    </div>
  );
});

// ─── Nav item definition ──────────────────────────────────────────────────────

/** Icon stroke follows the label: a regular label gets a regular stroke, the current page a heavier one. */
function withWeight(icon: React.ReactNode, weight: "regular" | "bold") {
  return isValidElement<{ weight?: string }>(icon) ? cloneElement(icon, { weight }) : icon;
}

interface NavItem {
  labelKey: TranslationKey;
  href: string;
  icon: React.ReactNode;
  end?: boolean;
  tabKey?: TranslationKey;
}

// Every destination in navigation.ts, in the order learners meet them.
const NAV_ITEMS: NavItem[] = NAV_DESTINATIONS.map(({ icon: Icon, ...item }) => ({
  ...item,
  icon: <Icon weight="regular" className="h-5 w-5" />,
}));

const UTILITY_ITEMS: NavItem[] = [
  { labelKey: "nav.settings", href: ROUTES.SETTINGS, icon: <Gear weight="regular" className="h-5 w-5" /> },
];

// The phone bar holds four tabs and a "More" sheet; everything else in the menu lives in that sheet.
const MOBILE_TABS: NavItem[] = NAV_ITEMS.filter((item) => item.tabKey);
const MORE_ORDER = [ROUTES.SIMULATIONS, ROUTES.PROGRESS, ROUTES.COLOR_VISION, ROUTES.RPK_RSM];
const MORE_ITEMS: NavItem[] = [
  ...MORE_ORDER.map((href) => NAV_ITEMS.find((item) => item.href === href)).filter((item): item is NavItem => !!item),
  ...UTILITY_ITEMS,
];

// ─── Quick theme toggle ───────────────────────────────────────────────────────

function ThemeToggleButton({ className, flat = false }: { className?: string; flat?: boolean }) {
  const { t } = useLanguage();
  const { isDark, setTheme } = useTheme();
  const nextLabel = t(isDark ? "settings.theme.light" : "settings.theme.dark");
  const ariaLabel = `${t("settings.theme")}: ${nextLabel}`;

  return (
    <button
      type="button"
      onClick={() => setTheme(isDark ? "light" : "dark")}
      aria-label={ariaLabel}
      title={ariaLabel}
      className={cn(
        "glass-control glass-ink",
        !flat && "glass-pill",
        "inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-full",
        "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
        className
      )}
    >
      <SwapIcon id={isDark ? "sun" : "moon"}>
        {isDark ? (
          <Sun className="h-5 w-5" aria-hidden />
        ) : (
          <Moon className="h-5 w-5" aria-hidden />
        )}
      </SwapIcon>
    </button>
  );
}

// ─── Sidebar nav link ─────────────────────────────────────────────────────────

interface SideNavLinkProps {
  item: NavItem;
  collapsed?: boolean;
  onClick?: () => void;
}

function SideNavLink({ item, collapsed = false, onClick }: SideNavLinkProps) {
  const { t } = useLanguage();
  const label = t(item.labelKey);

  return (
    <NavLink
      to={item.href}
      end={item.end}
      onClick={onClick}
      aria-label={collapsed ? label : undefined}
      title={collapsed ? label : undefined}
      className={({ isActive }) =>
        cn(
          "glass-control relative flex min-w-0 items-center h-11 rounded-full no-underline overflow-hidden",
          collapsed ? "w-11 justify-center px-0 gap-0" : "w-full px-3.5 gap-3",
          "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
          isActive ? "glass-ink font-semibold" : "glass-muted font-medium hover:text-foreground"
        )
      }
    >
      {({ isActive }) => (
        <>
          {isActive && (
            <span
              aria-hidden="true"
              className="glass-pill pointer-events-none absolute inset-0 rounded-full"
            />
          )}
          <span
            aria-hidden
            className={cn("relative z-10 shrink-0", isActive && "glass-accent-icon")}
          >
            {withWeight(item.icon, isActive ? "bold" : "regular")}
          </span>
          <span
            aria-hidden={collapsed || undefined}
            className={cn(
              "relative z-10 min-w-0 text-sm tracking-tight whitespace-nowrap overflow-hidden text-ellipsis",
              collapsed ? "hidden" : "sidebar-label-in"
            )}
          >
            {label}
          </span>
          {isActive && <span className="sr-only">{t("a11y.currentPage")}</span>}
        </>
      )}
    </NavLink>
  );
}

// ─── Sidebar ──────────────────────────────────────────────────────────────────

interface SidebarProps {
  onClose?: () => void;
  onHomeLogoClick?: (e: React.MouseEvent<HTMLAnchorElement>) => void;
  isMobile?: boolean;
  collapsed?: boolean;
  onToggleCollapse?: () => void;
  hideToggleButton?: boolean;
}

function Sidebar({ onClose, onHomeLogoClick, isMobile = false, collapsed = false, onToggleCollapse, hideToggleButton = false }: SidebarProps) {
  const { t, language, setLanguage } = useLanguage();
  const { isDark, setTheme } = useTheme();
  const { signOut, user } = useAuthStore();
  const navigate = useNavigate();

  const handleSignOut = async () => {
    await signOut();
    navigate(ROUTES.AUTH);
  };

  const handleLangToggle = () => {
    setLanguage(language === "en" ? "ms" : "en");
  };

  const handleThemeToggle = () => {
    setTheme(isDark ? "light" : "dark");
  };

  const themeTooltip = `${t("settings.theme")}: ${t(isDark ? "settings.theme.light" : "settings.theme.dark")}`;

  const displayName =
    (user?.user_metadata?.["full_name"] as string | undefined) ??
    user?.email?.split("@")[0] ??
    "Guest";

  return (
    <div
      className={cn(
        "flex h-full w-full flex-col overflow-hidden",
        !isMobile && "relative isolate rounded-[24px]"
      )}
    >
      {!isMobile && (
        <span
          aria-hidden="true"
          className="glass-bar pointer-events-none absolute inset-0 -z-10 rounded-[24px] [contain:strict]"
        />
      )}
      <div
        className={cn(
          "flex shrink-0 border-b border-foreground/10 dark:border-white/10",
          isMobile
            ? "h-[calc(4rem_+_env(safe-area-inset-top))] items-center justify-between px-4 pt-[env(safe-area-inset-top)]"
            : collapsed
              ? "flex-col items-center gap-2 py-3 px-2 pt-14"
              : "h-16 items-center justify-between px-4 pr-12"
        )}
      >
        {!collapsed ? (
          <Link
            to={ROUTES.DASHBOARD}
            onClick={(e) => {
              onHomeLogoClick?.(e);
              if (!e.defaultPrevented) onClose?.();
            }}
            aria-label={`DriveMy — ${t("nav.tab.home")}`}
            className="inline-flex min-h-11 items-center rounded-xl px-1 no-underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            <BrandMark className="glass-ink select-none whitespace-nowrap" />
          </Link>
        ) : (
          <Link
            to={ROUTES.DASHBOARD}
            onClick={(e) => {
              onHomeLogoClick?.(e);
              if (!e.defaultPrevented) onClose?.();
            }}
            aria-label={`DriveMy — ${t("nav.tab.home")}`}
            title={`DriveMy — ${t("nav.tab.home")}`}
            className="inline-flex h-11 w-11 items-center justify-center rounded-xl no-underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            <BrandMark wordmark={false} className="glass-ink" />
          </Link>
        )}

        <div className="flex items-center gap-1">
          {!isMobile && onToggleCollapse && !hideToggleButton && (
            <button
              type="button"
              onClick={onToggleCollapse}
              aria-label={collapsed ? t("a11y.expandSidebar") : t("a11y.collapseSidebar")}
              aria-expanded={!collapsed}
              className="glass-control glass-muted inline-flex h-11 w-11 items-center justify-center rounded-full hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              <CaretLeft
                className={cn(
                  "h-5 w-5 transition-transform [transition-duration:220ms] [transition-timing-function:var(--ease-spring)] motion-reduce:transition-none",
                  collapsed && "rotate-180"
                )}
                aria-hidden
              />
            </button>
          )}
          {isMobile && (
            <button
              type="button"
              onClick={onClose}
              aria-label={t("a11y.closeMenu")}
              className="glass-control glass-pill glass-ink inline-flex h-11 w-11 items-center justify-center rounded-full focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              <X size={18} weight="bold" aria-hidden />
            </button>
          )}
        </div>
      </div>

      <nav
        className={cn(
          "flex-1 overflow-y-auto overflow-x-hidden py-3 space-y-1",
          collapsed && !isMobile ? "flex flex-col items-center px-2" : "px-2.5"
        )}
        aria-label="Main navigation"
      >
        {NAV_ITEMS.map((item) => (
          <SideNavLink key={item.href} item={item} collapsed={collapsed && !isMobile} onClick={onClose} />
        ))}
      </nav>

      <div
        className={cn(
          "h-px shrink-0 bg-foreground/10 dark:bg-white/10",
          collapsed && !isMobile ? "mx-auto my-2 w-8" : "mx-3"
        )}
        aria-hidden
      />

      {collapsed && !isMobile ? (
        <div className="flex flex-col items-center gap-1 py-2.5 px-2">
          {UTILITY_ITEMS.map((item) => (
            <SideNavLink key={item.href} item={item} collapsed onClick={onClose} />
          ))}

          <button
            type="button"
            onClick={handleThemeToggle}
            aria-label={themeTooltip}
            title={themeTooltip}
            className="glass-control glass-muted inline-flex h-11 w-11 items-center justify-center rounded-full hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            <SwapIcon id={isDark ? "sun" : "moon"}>
              {isDark ? (
                <Sun className="h-5 w-5" aria-hidden />
              ) : (
                <Moon className="h-5 w-5" aria-hidden />
              )}
            </SwapIcon>
          </button>

          <button
            type="button"
            onClick={handleLangToggle}
            aria-label={t("a11y.toggleLanguage")}
            title={language === "en" ? "Bahasa Malaysia" : "English"}
            className="glass-control glass-muted inline-flex h-11 w-11 items-center justify-center rounded-full hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            <Translate weight="regular" className="h-5 w-5" aria-hidden />
          </button>

          <button
            type="button"
            onClick={handleSignOut}
            aria-label={t("nav.signOut")}
            title={t("nav.signOut")}
            className="glass-control inline-flex h-11 w-11 items-center justify-center rounded-full text-destructive hover:bg-destructive/15 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            <SignOut weight="regular" className="h-5 w-5" aria-hidden />
          </button>
        </div>
      ) : (
        <>
          <div className="py-2.5 px-2.5 space-y-1">
            {UTILITY_ITEMS.map((item) => (
              <SideNavLink key={item.href} item={item} onClick={onClose} />
            ))}

            <button
              type="button"
              onClick={handleSignOut}
              aria-label={t("nav.signOut")}
              className={cn(
                "glass-control flex items-center gap-3 rounded-full h-11 w-full px-3.5",
                "text-sm font-medium glass-muted",
                "hover:bg-destructive/12 hover:text-destructive",
                "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              )}
            >
              <SignOut className="h-5 w-5 shrink-0" aria-hidden />
              <span className="min-w-0 whitespace-nowrap overflow-hidden text-ellipsis">
                {t("nav.signOut")}
              </span>
            </button>
          </div>

          <div className="flex flex-col gap-3 px-3.5 py-3 shrink-0 border-t border-foreground/10 dark:border-white/10">
            <div className="flex items-center justify-between gap-2">
              <LanguageToggle variant="pill" />
              <ThemeToggleButton />
            </div>

            <div className="flex items-center gap-2.5 min-w-0">
              <UserAvatar className="h-8 w-8 text-xs" />
              <div className="min-w-0">
                <p className="glass-ink text-xs font-semibold truncate">{displayName}</p>
                {user?.email && (
                  <p className="glass-muted text-[11px] truncate">{user.email}</p>
                )}
              </div>
            </div>
          </div>
        </>
      )}
    </div>
  );
}

const MemoSidebar = memo(Sidebar);

// ─── Desktop sidebar rail & GPU content shift ────────────────────────────────

function DesktopSidebarRail({
  onHomeLogoClick,
}: {
  onHomeLogoClick: (e: React.MouseEvent<HTMLAnchorElement>) => void;
}) {
  const { t } = useLanguage();
  const sidebarCollapsed = useUIStore((s) => s.sidebarCollapsed);
  const toggleSidebar = useUIStore((s) => s.toggleSidebar);
  const reduceMotion = useUIStore((s) => s.reduceMotion);

  const handlePointerMove = (e: React.PointerEvent<HTMLElement>) => {
    if (reduceMotion || e.pointerType !== "mouse") return;
    const target = e.currentTarget.querySelector<HTMLElement>(".glass-bar");
    if (!target) return;
    const rect = target.getBoundingClientRect();
    const x = Math.max(0, Math.min(100, ((e.clientX - rect.left) / Math.max(1, rect.width)) * 100));
    const y = Math.max(0, Math.min(100, ((e.clientY - rect.top) / Math.max(1, rect.height)) * 100));
    target.style.setProperty("--glass-px", `${x.toFixed(1)}%`);
    target.style.setProperty("--glass-py", `${y.toFixed(1)}%`);
  };

  return (
    <aside
      onPointerMove={handlePointerMove}
      className="hidden md:block fixed inset-y-3 left-3 z-30 w-[16rem] pointer-events-none"
      aria-label="Main navigation"
    >
      <button
        type="button"
        onClick={() => {
          window.setTimeout(() => {
            startTransition(() => toggleSidebar());
          }, 0);
        }}
        aria-label={sidebarCollapsed ? t("a11y.expandSidebar") : t("a11y.collapseSidebar")}
        aria-expanded={!sidebarCollapsed}
        className={cn(
          "desktop-sidebar-motion glass-control glass-muted pointer-events-auto absolute top-2.5 left-2.5 z-30 inline-flex h-11 w-11 items-center justify-center rounded-full hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring transition-transform [transition-duration:220ms] [transition-timing-function:var(--ease-spring)] motion-reduce:transition-none will-change-transform",
          sidebarCollapsed ? "translate-x-0" : "translate-x-[11.75rem]"
        )}
      >
        <CaretLeft
          className={cn(
            "desktop-sidebar-motion h-5 w-5 transition-transform [transition-duration:220ms] [transition-timing-function:var(--ease-spring)] motion-reduce:transition-none",
            sidebarCollapsed && "rotate-180"
          )}
          aria-hidden
        />
      </button>

      <div
        aria-hidden={sidebarCollapsed || undefined}
        inert={sidebarCollapsed || undefined}
        className={cn(
          "desktop-sidebar-motion absolute inset-0 transition-[opacity,transform] [transition-duration:220ms] [transition-timing-function:var(--ease-spring)] motion-reduce:transition-none will-change-transform",
          sidebarCollapsed ? "opacity-0 -translate-x-3 pointer-events-none" : "opacity-100 translate-x-0 pointer-events-auto"
        )}
      >
        <MemoSidebar collapsed={false} hideToggleButton onHomeLogoClick={onHomeLogoClick} />
      </div>

      <div
        aria-hidden={!sidebarCollapsed || undefined}
        inert={!sidebarCollapsed || undefined}
        className={cn(
          "desktop-sidebar-motion absolute inset-y-0 left-0 w-[4.25rem] transition-[opacity,transform] [transition-duration:220ms] [transition-timing-function:var(--ease-spring)] motion-reduce:transition-none will-change-transform",
          sidebarCollapsed ? "opacity-100 translate-x-0 pointer-events-auto" : "opacity-0 -translate-x-2 pointer-events-none"
        )}
      >
        <MemoSidebar collapsed hideToggleButton onHomeLogoClick={onHomeLogoClick} />
      </div>
    </aside>
  );
}

function DesktopContentShift({ showSidebar, children }: { showSidebar: boolean; children: React.ReactNode }) {
  const sidebarCollapsed = useUIStore((s) => s.sidebarCollapsed);
  return (
    <div
      className={cn(
        "desktop-sidebar-motion min-h-full transition-transform [transition-duration:240ms] [transition-timing-function:var(--ease-spring)] motion-reduce:transition-none",
        showSidebar && sidebarCollapsed && "md:-translate-x-[5.875rem]"
      )}
    >
      {children}
    </div>
  );
}

// ─── Mobile bottom nav bar ────────────────────────────────────────────────────

const PRELOAD_MOBILE_TAB: Record<string, () => Promise<unknown>> = {
  [ROUTES.DASHBOARD]: () => import("@/pages/DashboardPage"),
  [ROUTES.THEORY]: () => import("@/pages/TheoryPage"),
  [ROUTES.QUIZ]: () => import("@/pages/QuizPage"),
  [ROUTES.MOCK_TEST]: () => import("@/pages/MockTestPage"),
};

function MobileBottomNav() {
  const { t } = useLanguage();
  const location = useLocation();
  const navigate = useNavigate();
  const reduceMotion = useUIStore((s) => s.reduceMotion);
  const [moreOpen, setMoreOpen] = useState(false);
  const [pendingNav, setPendingNav] = useState<{ from: string; to: string } | null>(null);
  const pendingHref = pendingNav && pendingNav.from === location.pathname ? pendingNav.to : null;
  const moreBtnRef = useRef<HTMLButtonElement | null>(null);
  const moreSheetRef = useRef<HTMLDivElement | null>(null);
  const moreTitleId = useId();

  useEffect(() => {
    if (!moreOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setMoreOpen(false);
        moreBtnRef.current?.focus({ preventScroll: true });
      }
    };
    window.addEventListener("keydown", onKeyDown);
    const raf = requestAnimationFrame(() => {
      moreSheetRef.current?.querySelector<HTMLElement>("button, [href]")?.focus({ preventScroll: true });
    });
    return () => {
      window.removeEventListener("keydown", onKeyDown);
      cancelAnimationFrame(raf);
    };
  }, [moreOpen]);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      void PRELOAD_MOBILE_TAB[ROUTES.QUIZ]?.();
      void PRELOAD_MOBILE_TAB[ROUTES.MOCK_TEST]?.();
    }, 50);
    return () => window.clearTimeout(timer);
  }, []);

  const effectivePath = pendingHref ?? location.pathname;
  const moreActive = MORE_ITEMS.some((item) => effectivePath.startsWith(item.href));
  const activeTabIndex = moreActive
    ? MOBILE_TABS.length
    : MOBILE_TABS.findIndex((item) =>
        item.end ? effectivePath === item.href : effectivePath.startsWith(item.href)
      );

  // Track real tab transitions so initial mount sits calm while every tap triggers the App Store lift-stretch-settle lens.
  const [prevTab, setPrevTab] = useState(activeTabIndex);
  const [glideTick, setGlideTick] = useState(0);
  if (activeTabIndex !== prevTab) {
    setPrevTab(activeTabIndex);
    if (prevTab >= 0 && activeTabIndex >= 0) {
      setGlideTick((n) => n + 1);
    }
  }

  // Interactive App Store thumb-scrub across the floating glass tab bar (aqzq1X_EuFY, t=5.8..9.6s):
  // dragging >8px lifts the refractive glass lens past the bar rims via direct GPU transforms (zero React re-renders per pixel).
  const [scrubHoveredIdx, setScrubHoveredIdx] = useState<number | null>(null);
  const carrierRef = useRef<HTMLSpanElement | null>(null);
  const lensRef = useRef<HTMLSpanElement | null>(null);
  const dragRef = useRef<{
    pointerId: number;
    startX: number;
    lastX: number;
    barLeft: number;
    slotWidth: number;
    dragging: boolean;
    hoveredIdx: number;
  } | null>(null);
  const suppressClickRef = useRef(false);

  const handlePointerDown = (e: React.PointerEvent<HTMLElement>) => {
    if (reduceMotion || !e.isPrimary) return;
    if (e.pointerType === "mouse" && e.button !== 0) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const innerWidth = Math.max(1, rect.width - 12);
    dragRef.current = {
      pointerId: e.pointerId,
      startX: e.clientX,
      lastX: e.clientX,
      barLeft: rect.left + 6,
      slotWidth: innerWidth / 5,
      dragging: false,
      hoveredIdx: activeTabIndex,
    };
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLElement>) => {
    const d = dragRef.current;
    if (!d || d.pointerId !== e.pointerId) return;
    if (!d.dragging) {
      if (Math.abs(e.clientX - d.startX) < 8) return;
      d.dragging = true;
      suppressClickRef.current = true;
      try {
        e.currentTarget.setPointerCapture(e.pointerId);
      } catch {
        // Ignore capture failure on synthetic events
      }
      if (carrierRef.current) carrierRef.current.style.transition = "none";
      if (lensRef.current) lensRef.current.setAttribute("data-scrubbing", "true");
    }
    const rawSlot = (e.clientX - d.barLeft) / d.slotWidth - 0.5;
    const clampedPos = Math.max(-0.14, Math.min(4.14, rawSlot));
    const hoveredIdx = Math.max(0, Math.min(4, Math.round(rawSlot)));
    const vel = Math.abs(e.clientX - d.lastX);
    d.lastX = e.clientX;
    const stretchX = 1.2 + Math.min(0.14, vel * 0.012);
    if (carrierRef.current) {
      carrierRef.current.style.transform = `translate3d(${(clampedPos * 100).toFixed(2)}%, 0, 0)`;
    }
    if (lensRef.current) {
      lensRef.current.style.transform = `scaleX(${stretchX.toFixed(3)}) scaleY(1.36)`;
    }
    if (hoveredIdx !== d.hoveredIdx || scrubHoveredIdx === null) {
      d.hoveredIdx = hoveredIdx;
      setScrubHoveredIdx(hoveredIdx);
    }
  };

  const finishScrub = (e: React.PointerEvent<HTMLElement>, commit: boolean) => {
    const d = dragRef.current;
    if (!d || d.pointerId !== e.pointerId) return;
    dragRef.current = null;
    if (!d.dragging) return;
    try {
      if (e.currentTarget.hasPointerCapture(e.pointerId)) {
        e.currentTarget.releasePointerCapture(e.pointerId);
      }
    } catch {
      // Ignore release failure
    }
    const targetIdx = d.hoveredIdx;
    if (carrierRef.current) {
      carrierRef.current.style.transition = "";
      carrierRef.current.style.transform = `translate3d(${(commit && targetIdx >= 0 ? targetIdx : activeTabIndex) * 100}%, 0, 0)`;
    }
    if (lensRef.current) {
      lensRef.current.removeAttribute("data-scrubbing");
      lensRef.current.style.transform = "";
    }
    setScrubHoveredIdx(null);
    if (commit && targetIdx >= 0) {
      if (targetIdx === MOBILE_TABS.length) {
        setMoreOpen(true);
      } else {
        const target = MOBILE_TABS[targetIdx];
        if (target && targetIdx !== activeTabIndex) {
          navigate(target.href);
        }
      }
    }
    window.setTimeout(() => {
      suppressClickRef.current = false;
    }, 60);
  };

  const handleClickCapture = (e: React.MouseEvent<HTMLElement>) => {
    if (suppressClickRef.current) {
      e.preventDefault();
      e.stopPropagation();
      suppressClickRef.current = false;
    }
  };

  const isScrubbing = scrubHoveredIdx !== null;
  const visualActiveIdx = isScrubbing ? scrubHoveredIdx : activeTabIndex;

  const tabClass = (active: boolean) =>
    cn(
      "glass-control glass-tab-item relative z-10 flex min-w-0 flex-col items-center justify-center gap-0.5 no-underline select-none",
      "min-h-[50px] rounded-full px-1 py-1.5 text-[11px] font-bold leading-none transition-transform [transition-duration:200ms] ease-spring motion-reduce:transition-none",
      "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
      active ? "glass-ink scale-[1.05]" : "glass-muted hover:text-foreground"
    );

  return (
    <nav
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={(e) => finishScrub(e, true)}
      onPointerCancel={(e) => finishScrub(e, false)}
      onClickCapture={handleClickCapture}
      className="fixed inset-x-3 bottom-[max(0.75rem,env(safe-area-inset-bottom))] z-30 grid md:hidden grid-cols-5 items-center overflow-visible rounded-full p-1.5 touch-pan-y isolate"
      aria-label="Mobile navigation"
    >
      <span
        aria-hidden="true"
        className="glass-bar pointer-events-none absolute inset-0 -z-10 rounded-full [contain:strict]"
      />
      {/* App Store sliding, lifting, stretching glass lens (aqzq1X_EuFY):
          slides via soft spring translate3d, expands past top/bottom rims while gliding or scrubbing,
          and settles softly back inside the bar. */}
      {activeTabIndex >= 0 && (
        <span
          ref={carrierRef}
          aria-hidden="true"
          className="pointer-events-none absolute top-1.5 bottom-1.5 left-1.5 z-0 w-[calc((100%-0.75rem)/5)] transition-transform [transition-duration:340ms] [transition-timing-function:var(--ease-spring-lens)] will-change-transform motion-reduce:transition-none"
          style={{ transform: `translate3d(${activeTabIndex * 100}%, 0, 0)` }}
        >
          <span
            ref={lensRef}
            className={cn(
              "glass-pill glass-lens block h-full w-full rounded-full transition-transform [transition-duration:240ms] [transition-timing-function:var(--ease-spring-lens)] will-change-transform motion-reduce:transition-none",
              !isScrubbing && glideTick > 0 && (glideTick % 2 === 0 ? "glass-lens-glide-a" : "glass-lens-glide-b")
            )}
          />
        </span>
      )}

      {MOBILE_TABS.map((item, idx) => (
        <NavLink
          key={item.href}
          to={item.href}
          end={item.end}
          draggable={false}
          onPointerDown={() => {
            void PRELOAD_MOBILE_TAB[item.href]?.();
          }}
          onClick={(e) => {
            if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return;
            if (item.end ? location.pathname === item.href : location.pathname.startsWith(item.href)) return;
            e.preventDefault();
            setPendingNav({ from: location.pathname, to: item.href });
            window.setTimeout(() => {
              startTransition(() => {
                navigate(item.href);
              });
            }, 0);
          }}
          className={({ isActive }) => tabClass(isScrubbing ? visualActiveIdx === idx : pendingHref ? pendingHref === item.href : isActive)}
        >
          {({ isActive }) => {
            const highlighted = isScrubbing ? visualActiveIdx === idx : pendingHref ? pendingHref === item.href : isActive;
            return (
              <>
                <span
                  aria-hidden
                  className={cn(
                    "relative z-10 flex h-6 w-6 items-center justify-center",
                    highlighted ? "glass-accent-icon" : "glass-muted"
                  )}
                >
                  {withWeight(item.icon, highlighted ? "bold" : "regular")}
                </span>
                <span className="relative z-10 max-w-full truncate">{t(item.tabKey!)}</span>
                {isActive && <span className="sr-only">{t("a11y.currentPage")}</span>}
              </>
            );
          }}
        </NavLink>
      ))}

      <button
        ref={moreBtnRef}
        type="button"
        onClick={() => setMoreOpen(true)}
        aria-haspopup="dialog"
        aria-expanded={moreOpen}
        className={tabClass(isScrubbing ? visualActiveIdx === MOBILE_TABS.length : moreActive)}
      >
        <span
          aria-hidden
          className={cn(
            "relative z-10 flex h-6 w-6 items-center justify-center",
            (isScrubbing ? visualActiveIdx === MOBILE_TABS.length : moreActive)
              ? "glass-accent-icon"
              : "glass-muted"
          )}
        >
          <SquaresFour
            weight={(isScrubbing ? visualActiveIdx === MOBILE_TABS.length : moreActive) ? "bold" : "regular"}
            className="h-5 w-5"
          />
        </span>
        <span className="relative z-10 max-w-full truncate">{t("nav.more")}</span>
        {moreActive && <span className="sr-only">{t("a11y.currentPage")}</span>}
      </button>

      {/* Lightweight portal sheet mounted only while open: zero Radix hideOthers/remove-scroll reflow on 4x CPU mobile. */}
      {moreOpen &&
        typeof document !== "undefined" &&
        createPortal(
          <div className="fixed inset-0 z-50 md:hidden">
            <div
              aria-hidden="true"
              onClick={() => {
                setMoreOpen(false);
                moreBtnRef.current?.focus({ preventScroll: true });
              }}
              className="fixed inset-0 bg-black/55"
            />
            <div
              ref={moreSheetRef}
              role="dialog"
              aria-modal="true"
              aria-labelledby={moreTitleId}
              data-state="open"
              className="glass-sheet glass-sheet-grow fixed inset-x-3 bottom-[max(0.75rem,env(safe-area-inset-bottom))] z-10 flex max-h-[85dvh] origin-bottom-right flex-col rounded-3xl outline-none will-change-transform [contain:layout_style]"
            >
              <div
                aria-hidden="true"
                className="mx-auto mt-3 h-1.5 w-11 shrink-0 rounded-full bg-foreground/25 dark:bg-white/30"
              />
              <div className="flex items-center justify-between px-5 pt-3 pb-2">
                <h2 id={moreTitleId} className="glass-ink font-heading text-lg font-extrabold leading-none tracking-tight">
                  {t("nav.more")}
                </h2>
                <button
                  type="button"
                  onClick={() => {
                    setMoreOpen(false);
                    moreBtnRef.current?.focus({ preventScroll: true });
                  }}
                  aria-label={t("common.close")}
                  className={cn(
                    "glass-control glass-pill glass-ink cursor-pointer",
                    "inline-flex h-11 w-11 items-center justify-center rounded-full",
                    "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                  )}
                >
                  <X size={18} weight="bold" aria-hidden />
                </button>
              </div>
              <div className="overflow-y-auto pb-[max(1rem,env(safe-area-inset-bottom))]">
                <ul className="divide-y divide-foreground/10 dark:divide-white/10 px-3">
                  {MORE_ITEMS.map((item) => (
                    <li key={item.href}>
                      <NavLink
                        to={item.href}
                        onPointerDown={() => {
            void PRELOAD_MOBILE_TAB[item.href]?.();
          }}
          onClick={(e) => {
                          if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return;
                          e.preventDefault();
                          setMoreOpen(false);
                          startTransition(() => {
                            navigate(item.href);
                          });
                        }}
                        className={({ isActive }) =>
                          cn(
                            "glass-control glass-ink flex min-h-[52px] items-center gap-3.5 rounded-xl px-2 text-[15px] font-bold no-underline",
                            "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                            isActive && "font-extrabold"
                          )
                        }
                      >
                        {({ isActive }) => (
                          <>
                            <span
                              aria-hidden
                              className={cn("shrink-0", isActive ? "glass-accent-icon" : "glass-muted")}
                            >
                              {withWeight(item.icon, isActive ? "bold" : "regular")}
                            </span>
                            <span className="min-w-0 flex-1 truncate">{t(item.labelKey)}</span>
                            {isActive && (
                              <>
                                <span aria-hidden className="h-2 w-2 shrink-0 rounded-full bg-brand" />
                                <span className="sr-only">{t("a11y.currentPage")}</span>
                              </>
                            )}
                          </>
                        )}
                      </NavLink>
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          </div>,
          document.body
        )}
    </nav>
  );
}

// ─── AppLayout ────────────────────────────────────────────────────────────────

interface AppLayoutProps {
  showSidebar?: boolean;
}

/**
 * The app shell for every signed-in page. The menu lives on the left: from md
 * up it is a floating Liquid Glass rail that folds into an icon rail, and on a
 * phone a floating glass top bar opens the same menu as a glass sheet from the
 * left while a floating glass tab bar keeps the main destinations a thumb away.
 * The simulator draws over all of it.
 */
const KONAMI_SEQ = [
  "ArrowUp",
  "ArrowUp",
  "ArrowDown",
  "ArrowDown",
  "ArrowLeft",
  "ArrowRight",
  "ArrowLeft",
  "ArrowRight",
  "b",
  "a",
] as const;

export function AppLayout({ showSidebar: showSidebarProp = true }: AppLayoutProps) {
  const { t, language } = useLanguage();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [headerScrolled, setHeaderScrolled] = useState(false);
  const [myviRunKey, setMyviRunKey] = useState(0);
  const logoTapsRef = useRef<{ count: number; last: number }>({ count: 0, last: 0 });
  const mobileMenuId = useId();
  const examMode = useUIStore((s) => s.examMode);
  const activeSession = useUIStore((s) => s.activeSession);
  const setActiveSession = useUIStore((s) => s.setActiveSession);
  const reduceMotion = useUIStore((s) => s.reduceMotion);
  const location = useLocation();
  const navigate = useNavigate();
  const [confirmLeaveOpen, setConfirmLeaveOpen] = useState(false);

  const isHome = location.pathname === ROUTES.DASHBOARD;

  // Clicking the DriveMy lockup routes Home from every page; on Home itself, 7 taps trigger the Myvi easter egg.
  // If an unsaved active session is flagged, ask before leaving.
  const handleHomeLogoClick = (e: React.MouseEvent<HTMLAnchorElement>) => {
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return;
    if (activeSession || examMode) {
      e.preventDefault();
      setConfirmLeaveOpen(true);
      return;
    }
    if (isHome) {
      e.preventDefault();
      const now = Date.now();
      const prev = logoTapsRef.current;
      const count = now - prev.last < 1500 ? prev.count + 1 : 1;
      logoTapsRef.current = { count, last: now };
      if (count >= 7) {
        logoTapsRef.current = { count: 0, last: 0 };
        recordEasterEgg("header-myvi");
        setMyviRunKey((k) => k + 1);
        toast(
          language === "ms"
            ? "Vroom! Myvi melintas laluan header."
            : "Vroom! King of the road spotted in the header.",
          { duration: 2200 },
        );
      }
    }
  };

  // Easter egg #7: Konami code outside exams unlocks a subtle Sepang Night Rally salute.
  useEffect(() => {
    if (examMode) return;
    let idx = 0;
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (target && (target.tagName === "INPUT" || target.tagName === "TEXTAREA" || target.isContentEditable)) {
        return;
      }
      const key = e.key.length === 1 ? e.key.toLowerCase() : e.key;
      if (key === KONAMI_SEQ[idx]) {
        idx += 1;
        if (idx === KONAMI_SEQ.length) {
          idx = 0;
          recordEasterEgg("konami-night-rally");
          toast.success(
            language === "ms"
              ? "Mod Litar Sepang dibuka — pandu cermat, lulus bergaya!"
              : "Sepang Night Rally unlocked — steady hands, smooth lines!",
            { duration: 2800 },
          );
        }
      } else {
        idx = key === KONAMI_SEQ[0] ? 1 : 0;
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [examMode, language]);

  // An exam in progress gets the screen to itself. The nav is removed rather
  // than hidden, so it is also out of the tab order and the accessibility tree
  // — a learner tabbing through a timed test cannot land on "Simulator".
  // The simulator draws full screen over the shell: remove the sidebar, header and tab bar so they never overlap or trap focus.
  const behindSimulator = /^\/simulations\/[^/]+/.test(location.pathname);
  const showSidebar = showSidebarProp && !examMode && !behindSimulator;

  return (
    <MotionConfig reducedMotion={reduceMotion ? "always" : "user"}>
      <div className="flex h-[100dvh] w-full overflow-clip">
        <a
          href="#main-content"
          className={cn(
            "sr-only focus:not-sr-only",
            "fixed top-2 left-2 z-[60] rounded-md bg-primary px-4 py-2",
            "text-primary-foreground text-sm font-medium shadow-lg",
            "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
          )}
        >
          {t("a11y.skipToContent")}
        </a>

        {showSidebar && <DesktopSidebarRail onHomeLogoClick={handleHomeLogoClick} />}

        {showSidebar && mobileOpen && (
          <Dialog.Root open={mobileOpen} onOpenChange={setMobileOpen}>
            <Dialog.Portal>
              <Dialog.Overlay className="fixed inset-0 z-40 bg-overlay/50 md:hidden" />
              <Dialog.Content
                id={mobileMenuId}
                aria-describedby={undefined}
                onOpenAutoFocus={(e) => {
                  e.preventDefault();
                  const node = e.currentTarget as HTMLElement;
                  requestAnimationFrame(() => {
                    node.querySelector<HTMLElement>("button, [href]")?.focus({ preventScroll: true });
                  });
                }}
                className="glass-sheet fixed inset-y-0 left-0 z-50 h-full w-72 max-w-[85vw] flex-shrink-0 origin-left rounded-r-3xl overflow-hidden md:hidden outline-none will-change-transform [contain:layout_style] data-[state=open]:animate-in data-[state=closed]:animate-out data-[state=closed]:slide-out-to-left-full data-[state=open]:slide-in-from-left-full data-[state=open]:[animation-duration:var(--motion-sheet-open)] data-[state=closed]:[animation-duration:var(--motion-sheet-close)] data-[state=open]:ease-spring data-[state=closed]:ease-in"
              >
                <Dialog.Title className="sr-only">{t("a11y.openMenu")}</Dialog.Title>
                <Sidebar isMobile onClose={() => setMobileOpen(false)} onHomeLogoClick={handleHomeLogoClick} />
              </Dialog.Content>
            </Dialog.Portal>
          </Dialog.Root>
        )}

        <div className="flex min-h-0 flex-1 flex-col overflow-clip min-w-0 relative">
          {showSidebar && (
            <>
              {/* Safe-area scroll edge masks keep scrolled dark/bright content clear of mobile floating glass bars (G01) */}
              <div
                aria-hidden="true"
                className="scroll-edge-top pointer-events-none fixed inset-x-0 top-0 z-20 h-[calc(env(safe-area-inset-top)+4.5rem)] md:hidden"
              />
              <div
                aria-hidden="true"
                className="scroll-edge-bottom pointer-events-none fixed inset-x-0 bottom-0 z-20 h-[calc(env(safe-area-inset-bottom)+5.25rem)] md:hidden"
              />
              <header
                data-scrolled={headerScrolled ? "true" : undefined}
                className="glass-bar fixed inset-x-3 top-[max(0.625rem,env(safe-area-inset-top))] z-40 flex md:hidden h-14 touch-manipulation items-center justify-between gap-1.5 rounded-full px-1.5"
                role="banner"
              >
                {myviRunKey > 0 && (
                  <img
                    key={myviRunKey}
                    src={myviBody}
                    alt=""
                    aria-hidden="true"
                    className="header-myvi-drive pointer-events-none absolute top-1/2 left-0 z-30 h-5 w-auto -translate-y-1/2 select-none"
                  />
                )}
                <div className="flex min-w-0 items-center gap-1">
                  <button
                    type="button"
                    onClick={() => setMobileOpen(true)}
                    aria-label={t("a11y.openMenu")}
                    aria-expanded={mobileOpen}
                    aria-controls={mobileMenuId}
                    className="glass-control glass-ink relative z-10 inline-flex h-11 w-11 min-h-[44px] min-w-[44px] shrink-0 touch-manipulation items-center justify-center rounded-full focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                  >
                    <List className="h-5 w-5 pointer-events-none" aria-hidden />
                  </button>

                  <Link
                    to={ROUTES.DASHBOARD}
                    onClick={handleHomeLogoClick}
                    aria-label={`DriveMy — ${t("nav.tab.home")}`}
                    aria-current={isHome ? "page" : undefined}
                    className="inline-flex min-h-11 min-w-0 items-center rounded-xl px-1 no-underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                  >
                    <BrandMark className="glass-ink select-none truncate [&_i]:h-5 [&_i]:w-2 [&_span]:text-[1.125rem] sm:[&_i]:h-6 sm:[&_i]:w-2.5 sm:[&_span]:text-[1.3rem]" />
                  </Link>
                </div>

                <div className="flex shrink-0 items-center gap-0.5">
                  <ThemeToggleButton flat />
                  <LanguageToggle
                    variant="pill"
                    className="border-0 bg-transparent shadow-none bg-none"
                  />
                  <NavLink
                    to={ROUTES.SETTINGS}
                    aria-label={t("nav.settings")}
                    className="hidden min-[390px]:grid h-11 w-11 place-items-center rounded-full focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                  >
                    <UserAvatar className="h-8 w-8 text-xs" />
                  </NavLink>
                </div>
              </header>
            </>
          )}

          <main
            id="main-content"
            onScroll={(e) => {
              const next = e.currentTarget.scrollTop > 12;
              if (next !== headerScrolled) setHeaderScrolled(next);
            }}
            className={cn(
              "scroll-stable flex-1 overflow-y-auto canvas-subtle",
              showSidebar && "pt-[calc(4.75rem+env(safe-area-inset-top))] md:pt-0 pb-28 md:pb-0 md:pl-[17.5rem]"
            )}
            tabIndex={-1}
          >
            <DesktopContentShift showSidebar={showSidebar}>
              <OfflineBanner />
              <RouteContent routeKey={location.pathname} />
            </DesktopContentShift>
          </main>

          {showSidebar && <MobileBottomNav />}
        </div>
      </div>

      {confirmLeaveOpen && (
        <Dialog.Root open={confirmLeaveOpen} onOpenChange={setConfirmLeaveOpen}>
          <Dialog.Portal>
            <Dialog.Overlay className="fixed inset-0 z-[90] bg-black/70 backdrop-blur-[4px]" />
            <Dialog.Content
              aria-describedby="leave-session-desc"
              className="glass-sheet fixed left-1/2 top-1/2 z-[95] w-[calc(100%-2rem)] max-w-sm -translate-x-1/2 -translate-y-1/2 rounded-3xl p-6 focus:outline-none"
            >
              <Dialog.Title className="glass-ink font-heading text-lg font-extrabold">
                {language === "ms" ? "Keluar dari sesi semasa?" : "Leave current session?"}
              </Dialog.Title>
              <Dialog.Description id="leave-session-desc" className="glass-muted mt-2 text-sm leading-relaxed">
                {language === "ms"
                  ? "Kemajuan yang belum disimpan dalam sesi ini mungkin hilang."
                  : "Unsaved progress in this session may be lost."}
              </Dialog.Description>
              <div className="mt-5 flex justify-end gap-2.5">
                <button
                  type="button"
                  onClick={() => setConfirmLeaveOpen(false)}
                  className="glass-control inline-flex min-h-11 items-center justify-center rounded-xl border border-border bg-card px-4 text-sm font-semibold text-foreground hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                >
                  {language === "ms" ? "Kekal" : "Stay"}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setConfirmLeaveOpen(false);
                    setActiveSession(false);
                    navigate(ROUTES.DASHBOARD);
                  }}
                  className="inline-flex min-h-11 items-center justify-center rounded-xl bg-brand px-4 text-sm font-semibold text-brand-foreground hover:bg-brand/90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                >
                  {language === "ms" ? "Ke Utama" : "Go Home"}
                </button>
              </div>
            </Dialog.Content>
          </Dialog.Portal>
        </Dialog.Root>
      )}
    </MotionConfig>
  );
}
