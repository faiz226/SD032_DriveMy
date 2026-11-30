import { useEffect, useRef, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { CaretRight } from "@/components/ui/icons";
import { useAuthStore } from "@/stores/authStore";
import { useLanguage } from "@/hooks/useLanguage";
import { PRIVACY_CONTACT_EMAIL, ROUTES } from "@/lib/constants";
import { EASTER_EGGS, recordEasterEgg, useEasterEggs } from "@/lib/easterEggs";
import { Switch } from "@/components/ui/switch";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Drawer,
  DrawerClose,
  DrawerDescription,
  DrawerFooter,
  DrawerHeader,
  DrawerPanel,
  DrawerPopup,
  DrawerTitle,
  DrawerTrigger,
} from "@/components/ui/drawer";
import { exportUserData, deleteAccount, resetProgress, AccountCleanupError } from "@/services/account.service";
import { invalidateLearnerData } from "@/lib/queryKeys";
import {
  getUserPendingStatus,
  getUserDeadLetterItems,
  retryUserDeadLetterItem,
  syncOfflineResults,
} from "@/services/results.service";
import { LocalSessionTerminationError } from "@/services/auth.service";
import { hasTelemetryConsent, writeConsent } from "@/lib/consent";
import { initTelemetry, shutdownTelemetry } from "@/lib/telemetry";
import { SettingsPanel, SettingsRow } from "./SettingsPrimitives";

const APP_VERSION = "v1.0.0";
const FEEDBACK_STORAGE_KEY = "drivemy-feedback-v1";

interface LocalFeedbackItem {
  id: string;
  kind: "bug" | "suggestion";
  message: string;
  createdAt: string;
}

function readLocalFeedback(): LocalFeedbackItem[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem(FEEDBACK_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as LocalFeedbackItem[]) : [];
  } catch {
    return [];
  }
}

export function DangerZoneSection() {
  const { t, language } = useLanguage();
  const isMs = language === "ms";
  const navigate = useNavigate();
  const { user, signOut } = useAuthStore();
  const queryClient = useQueryClient();
  const eggs = useEasterEggs();
  const versionTaps = useRef(0);
  const [durianUnlocked, setDurianUnlocked] = useState(false);
  const [feedbackOpen, setFeedbackOpen] = useState(false);
  const [feedbackKind, setFeedbackKind] = useState<"bug" | "suggestion">("bug");
  const [feedbackMessage, setFeedbackMessage] = useState("");
  const [savedFeedbackCount, setSavedFeedbackCount] = useState(() => readLocalFeedback().length);

  const handleVersionTap = () => {
    versionTaps.current += 1;
    if (versionTaps.current < 5) return;
    versionTaps.current = 0;
    recordEasterEgg("settings-durian");
    setDurianUnlocked(true);
    toast.success(
      isMs
        ? "Musim durian! Pewangi kereta Musang King dibuka."
        : "Durian season! Musang King car air freshener unlocked.",
    );
  };

  const handleFeedbackSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = feedbackMessage.trim();
    if (!trimmed) return;
    const items = readLocalFeedback();
    const next: LocalFeedbackItem[] = [
      {
        id: `${Date.now()}`,
        kind: feedbackKind,
        message: trimmed,
        createdAt: new Date().toISOString(),
      },
      ...items,
    ].slice(0, 30);
    try {
      window.localStorage.setItem(FEEDBACK_STORAGE_KEY, JSON.stringify(next));
      setSavedFeedbackCount(next.length);
      setFeedbackMessage("");
      setFeedbackOpen(false);
      toast.success(
        isMs
          ? "Maklum balas disimpan di peranti ini. Terima kasih!"
          : "Feedback saved on this device. Thank you!",
      );
    } catch {
      toast.error(t("common.error"));
    }
  };

  const [isDeleting, setIsDeleting] = useState(false);
  const [isExporting, setIsExporting] = useState(false);
  const [telemetryOn, setTelemetryOn] = useState(() => hasTelemetryConsent());

  const handleTelemetryChange = (next: boolean) => {
    writeConsent(next ? "granted" : "denied");
    setTelemetryOn(next);
    if (next) {
      initTelemetry();
    } else {
      shutdownTelemetry();
    }
  };

  const [isResetting, setIsResetting] = useState(false);
  const [resetConfirmText, setResetConfirmText] = useState("");
  const [deleteConfirmText, setDeleteConfirmText] = useState("");
  const [resetStep, setResetStep] = useState(1);
  const [deleteStep, setDeleteStep] = useState(1);

  const [queueStatus, setQueueStatus] = useState<{ pendingCount: number; deadLetterCount: number }>({
    pendingCount: 0,
    deadLetterCount: 0,
  });
  const [isRetryingQueue, setIsRetryingQueue] = useState(false);

  useEffect(() => {
    const currentUserId = user?.id;
    if (currentUserId) {
      getUserPendingStatus(currentUserId)
        .then((status) => {
          if (useAuthStore.getState().user?.id === currentUserId) {
            setQueueStatus(status);
          }
        })
        .catch(() => undefined);
    } else {
      setQueueStatus({ pendingCount: 0, deadLetterCount: 0 });
    }
  }, [user?.id]);

  const handleRetryFailedQueue = async () => {
    const actionUserId = user?.id;
    if (!actionUserId) return;
    setIsRetryingQueue(true);
    try {
      const deadItems = await getUserDeadLetterItems(actionUserId);
      for (const item of deadItems) {
        if (useAuthStore.getState().user?.id !== actionUserId) return;
        await retryUserDeadLetterItem(item.table, item.id, actionUserId);
      }
      if (useAuthStore.getState().user?.id !== actionUserId) return;
      await syncOfflineResults(actionUserId);
      if (useAuthStore.getState().user?.id !== actionUserId) return;
      const updated = await getUserPendingStatus(actionUserId);
      if (useAuthStore.getState().user?.id === actionUserId) {
        setQueueStatus(updated);
        toast.success(
          deadItems.length > 0
            ? t("settings.retrySuccess")
            : t("settings.syncSuccess"),
        );
      }
    } catch {
      toast.error(t("common.error"));
    } finally {
      setIsRetryingQueue(false);
    }
  };

  const handleResetProgress = async () => {
    if (!user?.id) {
      toast.error(t("common.error"));
      return;
    }
    setIsResetting(true);
    try {
      await resetProgress(user.id);
      await invalidateLearnerData(queryClient);
      toast.success(t("settings.progressResetSuccess"));
    } catch {
      toast.error(t("common.error"));
    } finally {
      setIsResetting(false);
    }
  };

  const handleExportData = async () => {
    if (!user?.id) {
      toast.error(t("common.error"));
      return;
    }
    setIsExporting(true);
    try {
      const blob = await exportUserData(user.id);
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `drivemy-data-${user.id}.json`;
      a.click();
      URL.revokeObjectURL(url);
      toast.success(t("settings.dataExported"));
    } catch {
      toast.error(t("common.error"));
    } finally {
      setIsExporting(false);
    }
  };

  const handleDeleteAccount = async () => {
    if (!user?.id) {
      toast.error(t("common.error"));
      return;
    }
    const initiatingToken = useAuthStore.getState().session?.access_token;
    const initiatingUserId = user.id;
    setIsDeleting(true);
    try {
      await deleteAccount();
      try {
        await signOut();
      } catch (signOutErr) {
        console.warn("[settings] Local cleanup during signout after deletion had error:", signOutErr);
      }
      const currentToken = useAuthStore.getState().session?.access_token;
      const currentUserId = useAuthStore.getState().user?.id;
      const isStillOutgoingOrCleared =
        !currentToken ||
        (initiatingToken ? currentToken === initiatingToken : currentUserId === initiatingUserId);
      if (isStillOutgoingOrCleared) {
        navigate(ROUTES.AUTH);
        toast.success(t("settings.accountDeleted"));
      }
    } catch (err) {
      const currentToken = useAuthStore.getState().session?.access_token;
      const currentUserId = useAuthStore.getState().user?.id;
      const isStillOutgoingOrCleared =
        !currentToken ||
        (initiatingToken ? currentToken === initiatingToken : currentUserId === initiatingUserId);
      if (
        err instanceof AccountCleanupError ||
        (err as { name?: string })?.name === "AccountCleanupError"
      ) {
        try {
          await signOut();
        } catch {
          // ignore
        }
        if (isStillOutgoingOrCleared) {
          navigate(ROUTES.AUTH);
          toast.warning(t("settings.accountDeletedPartialCleanup"));
        }
      } else {
        toast.error(t("common.error"));
      }
    } finally {
      setIsDeleting(false);
    }
  };

  const handleSignOut = async () => {
    const initiatingToken = useAuthStore.getState().session?.access_token;
    const initiatingUserId = user?.id;
    try {
      await signOut();
      const currentToken = useAuthStore.getState().session?.access_token;
      const currentUserId = useAuthStore.getState().user?.id;
      const isStillOutgoingOrCleared =
        !currentToken ||
        (initiatingToken ? currentToken === initiatingToken : currentUserId === initiatingUserId);
      if (isStillOutgoingOrCleared) {
        navigate(ROUTES.AUTH);
        toast.success(t("settings.signOut"));
      }
    } catch (err) {
      const currentToken = useAuthStore.getState().session?.access_token;
      const currentUserId = useAuthStore.getState().user?.id;
      const isStillOutgoingOrCleared =
        !currentToken ||
        (initiatingToken ? currentToken === initiatingToken : currentUserId === initiatingUserId);
      if (
        err instanceof LocalSessionTerminationError ||
        (err as { name?: string })?.name === "LocalSessionTerminationError"
      ) {
        if (isStillOutgoingOrCleared) {
          navigate(ROUTES.AUTH);
          toast.warning(t("settings.signOutPartialCleanup"));
        }
      } else {
        if (isStillOutgoingOrCleared) {
          navigate(ROUTES.AUTH);
          toast.error(t("common.error"));
        }
      }
    }
  };

  return (
    <>
      {/* Data and privacy: Offline sync, Export, optional Error reporting */}
      <SettingsPanel title={t("settings.dataPrivacy")}>
        <SettingsRow
          label={t("settings.offlineRecoveryTitle")}
          description={t("settings.offlineRecoveryDesc", {
            pending: queueStatus.pendingCount,
            dead: queueStatus.deadLetterCount,
          })}
        >
          <Button
            type="button"
            variant="outline"
            size="sm"
            className="w-full sm:w-auto min-h-11"
            onClick={handleRetryFailedQueue}
            disabled={
              isRetryingQueue ||
              (queueStatus.pendingCount === 0 && queueStatus.deadLetterCount === 0)
            }
            loading={isRetryingQueue}
            loadingLabel={t("common.loading")}
          >
            {queueStatus.deadLetterCount > 0
              ? t("settings.retryFailedSubmissions")
              : t("settings.syncPendingResults")}
          </Button>
        </SettingsRow>

        <SettingsRow
          label={t("settings.exportData")}
          description={t("settings.exportDataDesc")}
        >
          <Button
            type="button"
            variant="outline"
            size="sm"
            className="w-full sm:w-auto min-h-11"
            onClick={handleExportData}
            loading={isExporting}
            loadingLabel={t("common.loading")}
          >
            {t("settings.exportData")}
          </Button>
        </SettingsRow>

        {import.meta.env.VITE_SENTRY_DSN && (
          <div className="flex items-center justify-between gap-4 px-4 py-3.5 sm:px-5">
            <div className="min-w-0 space-y-0.5">
              <p className="text-sm font-medium text-foreground">{t("settings.telemetry")}</p>
              <p className="text-xs leading-relaxed text-muted-foreground">{t("settings.telemetryDesc")}</p>
            </div>
            <div className="inline-flex min-h-11 min-w-11 shrink-0 items-center justify-end">
              <Switch
                checked={telemetryOn}
                onCheckedChange={handleTelemetryChange}
                aria-label={t("settings.telemetry")}
              />
            </div>
          </div>
        )}
      </SettingsPanel>

      {/* About: Road sign credits, Privacy policy, Feedback, Support, Eggs, Version */}
      <SettingsPanel title={t("settings.about")}>
        <Link
          to={ROUTES.SIGN_CREDITS}
          className="flex min-h-12 items-center justify-between gap-3 px-4 py-3.5 sm:px-5 transition-colors hover:bg-muted/45 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring"
        >
          <div className="min-w-0 space-y-0.5">
            <p className="text-sm font-medium text-foreground">{t("settings.signCredits")}</p>
            <p className="text-xs leading-relaxed text-muted-foreground">{t("settings.signCreditsDesc")}</p>
          </div>
          <CaretRight size={16} className="shrink-0 text-muted-foreground" aria-hidden="true" />
        </Link>

        <Link
          to={ROUTES.PRIVACY}
          className="flex min-h-12 items-center justify-between gap-3 px-4 py-3.5 sm:px-5 transition-colors hover:bg-muted/45 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring"
        >
          <div className="min-w-0 space-y-0.5">
            <p className="text-sm font-medium text-foreground">{t("settings.privacyPolicy")}</p>
            <p className="text-xs leading-relaxed text-muted-foreground">{t("settings.privacyPolicyDesc")}</p>
          </div>
          <CaretRight size={16} className="shrink-0 text-muted-foreground" aria-hidden="true" />
        </Link>

        {PRIVACY_CONTACT_EMAIL && (
          <a
            href={`mailto:${PRIVACY_CONTACT_EMAIL}?subject=DriveMy%20Support`}
            className="flex min-h-12 items-center justify-between gap-3 px-4 py-3.5 sm:px-5 transition-colors hover:bg-muted/45 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring"
          >
            <div className="min-w-0 space-y-0.5">
              <p className="text-sm font-medium text-foreground">{isMs ? "Sokongan & hubungan" : "Support & contact"}</p>
              <p className="text-xs leading-relaxed text-muted-foreground">{PRIVACY_CONTACT_EMAIL}</p>
            </div>
            <CaretRight size={16} className="shrink-0 text-muted-foreground" aria-hidden="true" />
          </a>
        )}

        <div className="px-4 py-3.5 sm:px-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="min-w-0 space-y-0.5">
              <p className="text-sm font-medium text-foreground">
                {isMs ? "Laporkan masalah atau cadangan" : "Report a problem or suggest"}
              </p>
              <p className="text-xs leading-relaxed text-muted-foreground">
                {isMs
                  ? savedFeedbackCount > 0
                    ? `Disimpan secara tempatan di peranti ini (${savedFeedbackCount} nota).`
                    : "Nota disimpan secara tempatan pada peranti ini untuk rujukan."
                  : savedFeedbackCount > 0
                    ? `Saved locally on this device (${savedFeedbackCount} notes).`
                    : "Saved locally on this device — no backend required."}
              </p>
            </div>
            <Button
              type="button"
              variant="outline"
              size="sm"
              className="min-h-11"
              onClick={() => setFeedbackOpen((v) => !v)}
              aria-expanded={feedbackOpen}
            >
              {feedbackOpen ? (isMs ? "Tutup" : "Close") : isMs ? "Tulis nota" : "Write note"}
            </Button>
          </div>
          {feedbackOpen && (
            <form onSubmit={handleFeedbackSubmit} className="mt-3 space-y-3 rounded-xl border border-border bg-muted/35 p-3.5">
              <div className="flex flex-wrap gap-2">
                {(["bug", "suggestion"] as const).map((kind) => (
                  <button
                    key={kind}
                    type="button"
                    onClick={() => setFeedbackKind(kind)}
                    aria-pressed={feedbackKind === kind}
                    className={`min-h-9 cursor-pointer rounded-full border px-3 text-xs font-semibold transition-colors ${
                      feedbackKind === kind
                        ? "border-brand-ink bg-brand text-brand-foreground"
                        : "border-border bg-card text-muted-foreground hover:text-foreground"
                    }`}
                  >
                    {kind === "bug"
                      ? isMs ? "Masalah / pepijat" : "Problem / bug"
                      : isMs ? "Cadangan" : "Suggestion"}
                  </button>
                ))}
              </div>
              <textarea
                value={feedbackMessage}
                onChange={(e) => setFeedbackMessage(e.target.value)}
                rows={3}
                maxLength={500}
                placeholder={
                  isMs
                    ? "Ceritakan skrin mana atau apa yang boleh diperbaiki"
                    : "Tell us which screen or detail can be improved"
                }
                aria-label={isMs ? "Butiran maklum balas" : "Feedback details"}
                className="w-full rounded-lg border border-border bg-card px-3 py-2 text-sm text-foreground placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              />
              <div className="flex flex-wrap items-center justify-between gap-2">
                {PRIVACY_CONTACT_EMAIL && (
                  <a
                    href={`mailto:${PRIVACY_CONTACT_EMAIL}?subject=${encodeURIComponent(`DriveMy ${feedbackKind}`)}&body=${encodeURIComponent(feedbackMessage)}`}
                    className="text-xs font-medium text-brand-ink underline underline-offset-4 dark:text-brand"
                  >
                    {isMs ? "Hantar melalui e-mel" : "Send via email"}
                  </a>
                )}
                <Button type="submit" size="sm" variant="brand" className="min-h-10" disabled={!feedbackMessage.trim()}>
                  {isMs ? "Simpan maklum balas" : "Save feedback"}
                </Button>
              </div>
            </form>
          )}
        </div>

        <div className="flex min-h-12 items-center justify-between gap-3 px-4 py-3.5 sm:px-5">
          <div className="min-w-0 space-y-0.5">
            <p className="text-sm font-medium text-foreground">
              {isMs ? "Kejutan jalan raya" : "Roadside Easter eggs"}
            </p>
            <p className="text-xs leading-relaxed text-muted-foreground">
              {isMs
                ? "Kejutan kecil budaya jalan raya Malaysia yang ditemui dalam aplikasi."
                : "Hidden Malaysian road-culture surprises discovered around the app."}
            </p>
          </div>
          <span className="type-figure shrink-0 rounded-full border border-border bg-muted/60 px-2.5 py-1 text-xs font-bold tabular-nums text-foreground">
            {isMs
              ? `Kejutan ditemui: ${eggs.found.length}/${EASTER_EGGS.length}`
              : `Eggs found: ${eggs.found.length}/${EASTER_EGGS.length}`}
          </span>
        </div>

        <div className="flex min-h-12 items-center justify-between gap-3 px-4 py-3.5 sm:px-5">
          <p className="text-sm font-medium text-foreground">
            {t("settings.version")}
            {durianUnlocked && (
              <span className="ml-2 rounded-full bg-brand/20 px-2 py-0.5 text-[11px] font-bold text-brand-ink dark:text-brand">
                Musang King
              </span>
            )}
          </p>
          <button
            type="button"
            onClick={handleVersionTap}
            className="min-h-11 cursor-pointer rounded-lg px-2 font-mono text-xs font-medium text-muted-foreground hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            {APP_VERSION}
          </button>
        </div>
      </SettingsPanel>

      {/* Account: Sign out */}
      <SettingsPanel title={t("settings.account")}>
        <SettingsRow
          label={t("settings.signOut")}
          description={t("settings.signOutDesc")}
        >
          <Button
            type="button"
            variant="outline"
            size="sm"
            className="w-full sm:w-auto min-h-11"
            onClick={handleSignOut}
          >
            {t("settings.signOut")}
          </Button>
        </SettingsRow>
      </SettingsPanel>

      {/* Danger zone: Reset progress, Delete account */}
      <SettingsPanel title={t("settings.dangerZoneTitle")} className="border-destructive/40">
        <SettingsRow
          label={t("settings.resetProgress")}
          description={t("settings.resetProgressDesc")}
        >
          <Drawer
            onOpenChange={(open: boolean) => {
              if (!open) {
                setResetConfirmText("");
                setResetStep(1);
              }
            }}
          >
            <DrawerTrigger asChild>
              <Button
                type="button"
                variant="destructive"
                size="sm"
                className="w-full sm:w-auto min-h-11"
                loading={isResetting}
                loadingLabel={t("common.resetting")}
              >
                {t("settings.resetProgress")}
              </Button>
            </DrawerTrigger>
            <DrawerPopup showBar>
              {resetStep === 1 ? (
                <>
                  <DrawerHeader className="text-center">
                    <DrawerTitle>{t("settings.resetProgress")}</DrawerTitle>
                    <DrawerDescription>
                      {t("settings.resetProgressConfirm")}
                    </DrawerDescription>
                  </DrawerHeader>
                  <DrawerFooter
                    className="justify-center sm:justify-center flex-row gap-2 mt-4"
                    variant="bare"
                  >
                    <DrawerClose asChild>
                      <Button variant="ghost">{t("common.cancel")}</Button>
                    </DrawerClose>
                    <Button variant="destructive" onClick={() => setResetStep(2)}>
                      {t("settings.confirmSure")}
                    </Button>
                  </DrawerFooter>
                </>
              ) : (
                <>
                  <DrawerHeader className="text-center">
                    <DrawerTitle>{t("settings.finalConfirmTitle")}</DrawerTitle>
                    <DrawerDescription>{t("settings.finalConfirmDesc")}</DrawerDescription>
                  </DrawerHeader>
                  <DrawerPanel>
                    <div className="mx-auto max-w-xs space-y-2 px-4">
                      <Label
                        htmlFor="reset-confirm-input"
                        className="block text-center text-xs text-muted-foreground"
                      >
                        {t("settings.confirmInputLabel")}
                      </Label>
                      <Input
                        id="reset-confirm-input"
                        value={resetConfirmText}
                        onChange={(e) => setResetConfirmText(e.target.value.toUpperCase())}
                        placeholder="CONFIRM"
                        className="text-center tracking-widest font-mono"
                        autoFocus
                      />
                    </div>
                  </DrawerPanel>
                  <DrawerFooter
                    className="justify-center sm:justify-center flex-row gap-2 mt-4"
                    variant="bare"
                  >
                    <Button variant="ghost" onClick={() => setResetStep(1)}>
                      {t("common.back")}
                    </Button>
                    <DrawerClose asChild>
                      <Button
                        variant="destructive"
                        onClick={handleResetProgress}
                        disabled={resetConfirmText !== "CONFIRM"}
                      >
                        {t("settings.resetProgress")}
                      </Button>
                    </DrawerClose>
                  </DrawerFooter>
                </>
              )}
            </DrawerPopup>
          </Drawer>
        </SettingsRow>

        <SettingsRow
          label={t("settings.deleteAccount")}
          description={t("settings.deleteAccountDesc")}
        >
          <Drawer
            onOpenChange={(open: boolean) => {
              if (!open) {
                setDeleteConfirmText("");
                setDeleteStep(1);
              }
            }}
          >
            <DrawerTrigger asChild>
              <Button
                type="button"
                variant="destructive"
                size="sm"
                className="w-full sm:w-auto min-h-11"
                loading={isDeleting}
                loadingLabel={t("common.deleting")}
              >
                {t("settings.deleteAccount")}
              </Button>
            </DrawerTrigger>
            <DrawerPopup showBar>
              {deleteStep === 1 ? (
                <>
                  <DrawerHeader className="text-center">
                    <DrawerTitle>{t("settings.deleteAccount")}</DrawerTitle>
                    <DrawerDescription>
                      {t("settings.deleteAccountConfirm")}
                    </DrawerDescription>
                  </DrawerHeader>
                  <DrawerFooter
                    className="justify-center sm:justify-center flex-row gap-2 mt-4"
                    variant="bare"
                  >
                    <DrawerClose asChild>
                      <Button variant="ghost">{t("common.cancel")}</Button>
                    </DrawerClose>
                    <Button variant="destructive" onClick={() => setDeleteStep(2)}>
                      {t("settings.confirmSure")}
                    </Button>
                  </DrawerFooter>
                </>
              ) : (
                <>
                  <DrawerHeader className="text-center">
                    <DrawerTitle>{t("settings.finalConfirmTitle")}</DrawerTitle>
                    <DrawerDescription>{t("settings.finalConfirmDesc")}</DrawerDescription>
                  </DrawerHeader>
                  <DrawerPanel>
                    <div className="mx-auto max-w-xs space-y-2 px-4">
                      <Label
                        htmlFor="delete-confirm-input"
                        className="block text-center text-xs text-muted-foreground"
                      >
                        {t("settings.confirmInputLabel")}
                      </Label>
                      <Input
                        id="delete-confirm-input"
                        value={deleteConfirmText}
                        onChange={(e) => setDeleteConfirmText(e.target.value.toUpperCase())}
                        placeholder="CONFIRM"
                        className="text-center tracking-widest font-mono"
                        autoFocus
                      />
                    </div>
                  </DrawerPanel>
                  <DrawerFooter
                    className="justify-center sm:justify-center flex-row gap-2 mt-4"
                    variant="bare"
                  >
                    <Button variant="ghost" onClick={() => setDeleteStep(1)}>
                      {t("common.back")}
                    </Button>
                    <DrawerClose asChild>
                      <Button
                        variant="destructive"
                        onClick={handleDeleteAccount}
                        disabled={deleteConfirmText !== "CONFIRM"}
                      >
                        {t("settings.deleteAccount")}
                      </Button>
                    </DrawerClose>
                  </DrawerFooter>
                </>
              )}
            </DrawerPopup>
          </Drawer>
        </SettingsRow>
      </SettingsPanel>
    </>
  );
}
