import { memo, useState, useRef, useId, isValidElement, cloneElement } from "react";
import { Outlet, NavLink, useNavigate, useLocation } from "react-router-dom";
import { MotionConfig } from "motion/react";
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
import { UserAvatar } from "@/components/shared/UserAvatar";
import { BrandMark } from "@/components/shared/BrandMark";
import { LanguageToggle } from "@/components/shared/LanguageToggle";
import { OfflineBanner } from "@/components/shared/OfflineBanner";
import { ErrorBoundary } from "@/components/shared/ErrorBoundary";
import { SwapIcon } from "@/components/ui/swap-icon";
import { NAV_DESTINATIONS } from "@/app/navigation";
import * as Dialog from "@radix-ui/react-dialog";
import {
  Drawer,
  DrawerPopup,
  DrawerTitle,
  DrawerDescription,
  DrawerClose,
} from "@/components/ui/drawer";
import { useLanguage } from "@/hooks/useLanguage";
import { useTheme } from "@/hooks/useTheme";
import { useAuthStore } from "@/stores/authStore";
import { useUIStore } from "@/stores/uiStore";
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
  isMobile?: boolean;
  collapsed?: boolean;
  onToggleCollapse?: () => void;
}

function Sidebar({ onClose, isMobile = false, collapsed = false, onToggleCollapse }: SidebarProps) {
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
        !isMobile && "glass-bar rounded-[24px] will-change-transform"
      )}
    >
      <div
        className={cn(
          "flex shrink-0 border-b border-foreground/10 dark:border-white/10",
          isMobile
            ? "h-[calc(4rem_+_env(safe-area-inset-top))] items-center justify-between px-4 pt-[env(safe-area-inset-top)]"
            : collapsed
              ? "flex-col items-center gap-2 py-3 px-2"
              : "h-16 items-center justify-between px-4"
        )}
      >
        {!collapsed ? (
          <BrandMark className="glass-ink select-none whitespace-nowrap" />
        ) : (
          <>
            <BrandMark wordmark={false} className="glass-ink" />
            <span className="sr-only">DriveMy</span>
          </>
        )}

        <div className="flex items-center gap-1">
          {!isMobile && onToggleCollapse && (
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

// ─── Mobile bottom nav bar ────────────────────────────────────────────────────

function MobileBottomNav() {
  const { t } = useLanguage();
  const location = useLocation();
  const navigate = useNavigate();
  const reduceMotion = useUIStore((s) => s.reduceMotion);
  const [moreOpen, setMoreOpen] = useState(false);
  const moreActive = MORE_ITEMS.some((item) => location.pathname.startsWith(item.href));
  const activeTabIndex = moreActive
    ? MOBILE_TABS.length
    : MOBILE_TABS.findIndex((item) =>
        item.end ? location.pathname === item.href : location.pathname.startsWith(item.href)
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
      "min-h-[50px] rounded-full px-1 py-1.5 text-[11px] font-bold leading-none transition-[color,transform] duration-200 ease-spring",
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
      className="glass-bar fixed inset-x-3 bottom-[max(0.75rem,env(safe-area-inset-bottom))] z-30 grid md:hidden grid-cols-5 items-center overflow-visible rounded-full p-1.5 touch-pan-y"
      aria-label="Mobile navigation"
    >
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
          >
            <span aria-hidden="true" className="glass-lens-halo" />
          </span>
        </span>
      )}

      {MOBILE_TABS.map((item, idx) => (
        <NavLink
          key={item.href}
          to={item.href}
          end={item.end}
          draggable={false}
          className={({ isActive }) => tabClass(isScrubbing ? visualActiveIdx === idx : isActive)}
        >
          {({ isActive }) => {
            const highlighted = isScrubbing ? visualActiveIdx === idx : isActive;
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

      <Drawer open={moreOpen} onOpenChange={setMoreOpen}>
        <button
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

        <DrawerPopup showBar className="origin-bottom-right">
          <div className="flex items-center justify-between px-5 pt-3 pb-2">
            <DrawerTitle>{t("nav.more")}</DrawerTitle>
            <DrawerClose
              aria-label={t("common.close")}
              className={cn(
                "glass-control glass-pill glass-ink",
                "inline-flex h-11 w-11 items-center justify-center rounded-full",
                "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              )}
            >
              <X size={18} weight="bold" aria-hidden />
            </DrawerClose>
          </div>
          <DrawerDescription className="sr-only">{t("nav.more")}</DrawerDescription>
          <ul className="divide-y divide-foreground/10 dark:divide-white/10 px-3">
            {MORE_ITEMS.map((item) => (
              <li key={item.href}>
                <NavLink
                  to={item.href}
                  onClick={() => setMoreOpen(false)}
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
        </DrawerPopup>
      </Drawer>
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
export function AppLayout({ showSidebar: showSidebarProp = true }: AppLayoutProps) {
  const { t } = useLanguage();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [headerScrolled, setHeaderScrolled] = useState(false);
  const mobileMenuId = useId();
  const sidebarCollapsed = useUIStore((s) => s.sidebarCollapsed);
  const toggleSidebar = useUIStore((s) => s.toggleSidebar);
  const examMode = useUIStore((s) => s.examMode);
  const reduceMotion = useUIStore((s) => s.reduceMotion);
  const location = useLocation();

  // An exam in progress gets the screen to itself. The nav is removed rather
  // than hidden, so it is also out of the tab order and the accessibility tree
  // — a learner tabbing through a timed test cannot land on "Simulator".
  const showSidebar = showSidebarProp && !examMode;
  // The simulator draws full screen over the shell: keep the menu behind it out of the tab order and the reading order.
  const behindSimulator = /^\/simulations\/[^/]+/.test(location.pathname) ? true : undefined;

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

        {showSidebar && (
          <aside
            className={cn(
              "hidden md:flex flex-col flex-shrink-0 p-3 z-30 overflow-visible",
              sidebarCollapsed ? "w-[5.75rem]" : "w-[17.5rem]"
            )}
            aria-label="Main navigation"
            inert={behindSimulator}
          >
            <Sidebar collapsed={sidebarCollapsed} onToggleCollapse={toggleSidebar} />
          </aside>
        )}

        {showSidebar && (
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
                <Sidebar isMobile onClose={() => setMobileOpen(false)} />
              </Dialog.Content>
            </Dialog.Portal>
          </Dialog.Root>
        )}

        <div className="flex min-h-0 flex-1 flex-col overflow-clip min-w-0 relative">
          {showSidebar && (
            <>
              {/* Safe-area scroll edge mask keeps scrolled page content clear of the iOS status bar (F15b/F19) */}
              <div
                aria-hidden="true"
                className="scroll-edge-top pointer-events-none fixed inset-x-0 top-0 z-20 h-[calc(env(safe-area-inset-top)+2rem)] md:hidden"
              />
              <header
                data-scrolled={headerScrolled ? "true" : undefined}
                className="glass-bar fixed inset-x-3 top-[max(0.625rem,env(safe-area-inset-top))] z-40 flex md:hidden h-14 touch-manipulation items-center justify-between gap-1.5 rounded-full px-1.5"
                role="banner"
                inert={behindSimulator}
              >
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

                  <BrandMark className="glass-ink select-none truncate [&_i]:h-5 [&_i]:w-2 [&_span]:text-[1.125rem] sm:[&_i]:h-6 sm:[&_i]:w-2.5 sm:[&_span]:text-[1.3rem]" />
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
              showSidebar && "pt-[calc(4.75rem+env(safe-area-inset-top))] md:pt-0 pb-28 md:pb-0"
            )}
            tabIndex={-1}
          >
            <OfflineBanner />
            <RouteContent routeKey={location.pathname} />
          </main>

          {showSidebar && <div inert={behindSimulator}><MobileBottomNav /></div>}
        </div>
      </div>
    </MotionConfig>
  );
}
