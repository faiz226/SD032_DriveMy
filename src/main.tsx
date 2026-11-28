import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import "./index.css";
import App from "./App";
import { toast } from "sonner";
import { initTelemetry } from "./lib/telemetry";
import { installSquircles } from "./lib/squircle";

// Telemetry starts ONLY if the user has already granted consent. A first-time
// visitor sends nothing until they choose — see components/shared/ConsentBanner.
initTelemetry();

// ─── PWA service worker registration ─────────────────────────────────────────
import { registerSW } from "virtual:pwa-register";
import { useLanguageStore } from "./stores/languageStore";
import { watchForUpdates } from "./lib/swUpdates";

const register = () => {
  // autoUpdate (vite.config.ts): a new version's worker takes over and the page reloads onto it by itself
  registerSW({
    onOfflineReady() {
      const t = useLanguageStore.getState().t;
      toast.success(t("pwa.offlineReady"), { duration: 3000 });
    },
    onRegisteredSW(_swUrl: string, registration: ServiceWorkerRegistration | undefined) {
      console.info("[DriveMy] Service worker registered:", registration?.scope);
      // A home-screen app is resumed, never re-navigated, so it must ask for new builds itself.
      if (registration) watchForUpdates(registration);
    },
    onRegisterError(error: unknown) {
      console.error("[DriveMy] Service worker registration failed:", error);
    },
  });
};

// The simulator's first visit needs the bandwidth for its car and 3D engine; the service worker's precache
// (about 4 MB) waits until the car is ready, or 30 s. Every other route registers as before.
if (/^\/(simulations\/|dev\/sim\/)/.test(window.location.pathname)) {
  let registered = false;
  const once = () => { if (!registered) { registered = true; register(); } };
  window.addEventListener("sim:ready", once, { once: true });
  window.setTimeout(once, 30_000);
} else {
  register();
}

// ─── Mount ────────────────────────────────────────────────────────────────────
const rootElement = document.getElementById("root");
if (!rootElement) {
  throw new Error(
    "[DriveMy] Root element #root not found. Check index.html."
  );
}

installSquircles();

createRoot(rootElement).render(
  <StrictMode>
    <App />
  </StrictMode>
);
