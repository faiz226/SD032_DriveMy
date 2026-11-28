/**
 * Keeps an installed app on the latest deploy.
 *
 * A home-screen app (iOS standalone) is resumed, not reloaded, when it is opened again, so the browser never
 * navigates and never checks for a new service worker. The app then keeps serving the build it was installed
 * with: new CSS and motion never arrive, while the same site in Safari (a fresh navigation) is current. Asking the
 * registration to update whenever the app comes back to the foreground, and every hour while it stays open, lets
 * the autoUpdate worker (skipWaiting + clientsClaim) take over and reload the page onto the new build.
 */
export const UPDATE_INTERVAL_MS = 60 * 60 * 1000;

type Updatable = Pick<ServiceWorkerRegistration, "update">;

export function watchForUpdates(
  registration: Updatable,
  doc: Pick<Document, "visibilityState" | "addEventListener" | "removeEventListener"> = document,
  intervalMs = UPDATE_INTERVAL_MS,
): () => void {
  // An update check can fail offline; the next one will try again.
  const check = () => void registration.update().catch(() => {});
  const onVisible = () => {
    if (doc.visibilityState === "visible") check();
  };
  doc.addEventListener("visibilitychange", onVisible);
  const timer = setInterval(check, intervalMs);
  return () => {
    doc.removeEventListener("visibilitychange", onVisible);
    clearInterval(timer);
  };
}
