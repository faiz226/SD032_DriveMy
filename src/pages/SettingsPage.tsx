import { useLanguage } from "@/hooks/useLanguage";
import { ProfileMilestonesSection } from "./settings/ProfileMilestonesSection";
import { DisplayNotificationsSection } from "./settings/DisplayNotificationsSection";
import { DangerZoneSection } from "./settings/DangerZoneSection";

export function SettingsPage() {
  const { t } = useLanguage();

  return (
    <div className="page-shell max-w-2xl mx-auto space-y-6 overflow-x-hidden">
      <header className="page-header">
        <h1 className="page-title">{t("settings.title")}</h1>
        <p className="page-lead">{t("settings.preferences")}</p>
      </header>

      {/* Grouped iOS-style hierarchy: Profile -> Preferences -> Notifications -> Data & privacy -> About -> Account -> Danger zone */}
      <div className="space-y-6">
        <ProfileMilestonesSection />
        <DisplayNotificationsSection />
        <DangerZoneSection />
      </div>
    </div>
  );
}
