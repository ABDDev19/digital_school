import { useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { Award, BarChart3, Bell, BookOpenCheck, CheckCircle2, Clock3, Gamepad2, Languages, LockKeyhole, Music2, ShieldCheck, SlidersHorizontal, Trophy, UserRound, Volume2 } from "lucide-react";
import { useApp } from "../context/AppContext.jsx";
import LanguagePicker from "../components/LanguagePicker.jsx";

const defaults = { soundEffects: true, backgroundMusic: false, learningReminders: true, notifyLessons: true, notifyGames: true, notifyAchievements: true };
const sections = [
  { id: "account", key: "settingsAccount", icon: UserRound },
  { id: "progress", key: "settingsProgress", icon: BarChart3 },
  { id: "achievements", key: "settingsAchievements", icon: Trophy },
  { id: "notifications", key: "settingsNotifications", icon: Bell },
  { id: "language", key: "settingsLanguage", icon: Languages },
  { id: "preferences", key: "settingsPreferences", icon: SlidersHorizontal },
  { id: "privacy", key: "settingsPrivacy", icon: ShieldCheck },
];
const storageKey = (id) => "little-academy-settings:" + (id || "student");
function readPreferences(id) {
  try { return { ...defaults, ...JSON.parse(localStorage.getItem(storageKey(id)) || "{}") }; }
  catch { return { ...defaults }; }
}
function Card({ children, className = "" }) { return <section className={"student-settings-card " + className}>{children}</section>; }
function Heading({ icon: Icon, title, description }) {
  return <div className="student-settings-section-title"><span><Icon size={19} /></span><div><h2>{title}</h2>{description && <p>{description}</p>}</div></div>;
}
function Empty({ icon: Icon, title, description }) {
  return <div className="student-settings-empty"><span><Icon size={22} /></span><div><strong>{title}</strong><p>{description}</p></div></div>;
}
function SwitchRow({ icon: Icon, label, description, checked, onChange }) {
  return <div className="student-setting-row"><span className="student-setting-icon"><Icon size={18} /></span><span className="student-setting-copy"><strong>{label}</strong>{description && <small>{description}</small>}</span><button type="button" role="switch" aria-checked={checked} aria-label={label} className={"student-setting-switch" + (checked ? " is-on" : "")} onClick={() => onChange(!checked)}><span /></button></div>;
}
function DataField({ label, value }) {
  return <div className="student-settings-data-field"><span>{label}</span><strong>{value || "—"}</strong></div>;
}

export default function StudentSettingsPage() {
  const { user, t } = useApp();
  const [params, setParams] = useSearchParams();
  const [prefs, setPrefs] = useState(() => readPreferences(user?.id));
  useEffect(() => { localStorage.setItem(storageKey(user?.id), JSON.stringify(prefs)); }, [prefs, user?.id]);
  const requested = params.get("section");
  const active = sections.some((item) => item.id === requested) ? requested : "account";
  const current = sections.find((item) => item.id === active) || sections[0];
  const CurrentIcon = current.icon;
  const setSection = (id) => id === "account" ? setParams({}) : setParams({ section: id });
  const setPref = (key, value) => setPrefs((state) => ({ ...state, [key]: value }));
  const image = user?.profilePictureUrl || user?.avatarUrl || user?.photoUrl;
  const initials = (user?.name || "S").trim().split(/\s+/).slice(0, 2).map((part) => part[0]).join("").toUpperCase();

  return <main className="student-settings-page">
    <header className="student-settings-header"><span>{t("settings")}</span><h1>{t("studentSettingsTitle")}</h1><p>{t("studentSettingsIntro")}</p></header>
    <div className="student-settings-layout">
      <nav className="student-settings-nav" role="tablist" aria-label={t("settings")}>
        {sections.map(({ id, key, icon: Icon }) => <button key={id} type="button" role="tab" aria-selected={active === id} aria-controls="student-settings-panel" id={"student-setting-tab-" + id} className={"student-settings-tab" + (active === id ? " is-active" : "")} onClick={() => setSection(id)}><Icon size={18} /><span>{t(key)}</span></button>)}
      </nav>
      <div className="student-settings-panel" id="student-settings-panel" role="tabpanel" aria-labelledby={"student-setting-tab-" + active} tabIndex={0}>
        <Heading icon={CurrentIcon} title={t(current.key)} />
        {active === "account" && <div className="student-settings-stack">
          <Card><div className="student-settings-profile"><div className="student-settings-avatar">{image ? <img src={image} alt={t("profilePicture")} /> : initials}</div><div><h3>{user?.name || "—"}</h3><p>{t("profilePicture")}</p></div></div>
            {!image && <p className="student-settings-inline-note">{t("profilePictureUnavailable")}</p>}
            <div className="student-settings-data-grid"><DataField label={t("studentName")} value={user?.name} /><DataField label={t("usernameEmail")} value={user?.email} /><DataField label={t("assignedGrade")} value={user?.grade} /></div>
          </Card>
          <Card className="student-settings-tip"><ShieldCheck size={19} /><p>{t("accountDetailsUseStudentRecord")}</p></Card>
        </div>}
        {active === "progress" && <div className="student-settings-stack">
          <div className="student-settings-metrics">{[["overallLearningProgress", SlidersHorizontal], ["completedLessons", BookOpenCheck], ["completedGames", Gamepad2]].map(([key, Icon]) => <Card className="student-settings-metric" key={key}><span><Icon size={19} /></span><small>{t(key)}</small><strong>—</strong><p>{t("activityDataUnavailable")}</p></Card>)}</div>
          <Card><Heading icon={BarChart3} title={t("subjectProgress")} description={t("activityDataUnavailable")} /><Empty icon={BookOpenCheck} title={t("noSubjectProgress")} description={t("activityDataUnavailable")} /></Card>
          <Card><Heading icon={Clock3} title={t("learningHistory")} description={t("activityDataUnavailable")} /><Empty icon={Clock3} title={t("noLearningHistory")} description={t("activityDataUnavailable")} /></Card>
        </div>}

        {active === "achievements" && <div className="student-settings-stack">{[
          ["earnedBadges", Award, "noEarnedBadges"], ["trophies", Trophy, "noTrophies"],
          ["learningMilestones", CheckCircle2, "noLearningMilestones"], ["lockedAchievements", LockKeyhole, "lockedAchievementsUnavailable"],
        ].map(([key, Icon, emptyKey]) => <Card key={key}><Heading icon={Icon} title={t(key)} /><Empty icon={Icon} title={t(emptyKey)} description={t("activityDataUnavailable")} /></Card>)}</div>}
        {active === "notifications" && <div className="student-settings-stack">
          <Card><Heading icon={Bell} title={t("notificationHistory")} description={t("notificationHistoryDescription")} /><Empty icon={Bell} title={t("notificationHistoryEmpty")} description={t("notificationHistoryDescription")} /></Card>
          <Card><Heading icon={SlidersHorizontal} title={t("notificationPreferences")} description={t("notificationPreferencesDescription")} />
            <SwitchRow icon={BookOpenCheck} label={t("newLessons")} checked={prefs.notifyLessons} onChange={(v) => setPref("notifyLessons", v)} />
            <SwitchRow icon={Gamepad2} label={t("newGames")} checked={prefs.notifyGames} onChange={(v) => setPref("notifyGames", v)} />
            <SwitchRow icon={Award} label={t("achievementAlerts")} checked={prefs.notifyAchievements} onChange={(v) => setPref("notifyAchievements", v)} />
          </Card>
        </div>}
        {active === "language" && <Card><Heading icon={Languages} title={t("settingsLanguage")} description={t("languagePreferenceDescription")} /><div className="student-settings-language"><LanguagePicker /></div></Card>}
        {active === "preferences" && <Card><Heading icon={SlidersHorizontal} title={t("settingsPreferences")} description={t("preferencesDescription")} />
          <SwitchRow icon={Volume2} label={t("soundEffects")} description={t("soundEffectsDescription")} checked={prefs.soundEffects} onChange={(v) => setPref("soundEffects", v)} />
          <SwitchRow icon={Music2} label={t("backgroundMusic")} description={t("backgroundMusicDescription")} checked={prefs.backgroundMusic} onChange={(v) => setPref("backgroundMusic", v)} />
          <SwitchRow icon={Clock3} label={t("learningReminders")} description={t("learningRemindersDescription")} checked={prefs.learningReminders} onChange={(v) => setPref("learningReminders", v)} />
        </Card>}
        {active === "privacy" && <Card><Heading icon={ShieldCheck} title={t("accountSecurity")} description={t("accountSecurityDescription")} />
          <div className="student-settings-security-row"><span><LockKeyhole size={19} /></span><div><strong>{t("passwordManagement")}</strong><p>{t("passwordManagementUnavailable")}</p></div><button disabled>{t("notAvailable")}</button></div>
          <div className="student-settings-security-row"><span><ShieldCheck size={19} /></span><div><strong>{t("accountSecurity")}</strong><p>{t("secureSessionDescription")}</p></div><small>{t("active")}</small></div>
        </Card>}
      </div>
    </div>
  </main>;
}

