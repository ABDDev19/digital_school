import { createContext, useContext, useEffect, useState } from "react";
import { directionFor, translations } from "../i18n.js";
import { localizeCopy } from "../i18nContent.js";
import { apiRequest } from "../lib/api.js";

const AppContext = createContext(null);

export const useApp = () => useContext(AppContext);

export function AppProvider({ children }) {
  const [user, setUser] = useState(() => {
    try {
      const stored = JSON.parse(localStorage.getItem("ds-demo-user") || "null");
      return stored?.role === "student" ? stored : null;
    } catch {
      return null;
    }
  });
  const [authReady, setAuthReady] = useState(false);
  const [language, setLanguageState] = useState(
    () => localStorage.getItem("ds-language") || "en",
  );
  const [xp, setXp] = useState(() =>
    Number(localStorage.getItem("ds-demo-xp") || 420),
  );
  const [streak, setStreak] = useState(() =>
    Number(localStorage.getItem("ds-demo-streak") || 6),
  );
  const [toast, setToast] = useState("");
  const t = (key) =>
    translations[language]?.[key] || translations.en[key] || key;

  useEffect(() => {
    document.documentElement.lang = language;
    document.documentElement.dir = directionFor(language);
    localStorage.setItem("ds-language", language);
  }, [language]);
  useEffect(() => {
    let active = true;
    apiRequest("/api/auth/me")
      .then(({ user: serverUser }) => {
        if (!active) return;
        if (serverUser) {
          const preferred = serverUser.preferredLanguage || "en";
          const gradeNumber = String(serverUser.grade || "").match(/\d{1,2}/)?.[0];
          const profile = {
            ...serverUser,
            role: String(serverUser.role).toLowerCase(),
            grade: gradeNumber ? `Grade ${gradeNumber}` : serverUser.grade,
            language: preferred,
          };
          setUser(profile);
          setLanguageState(preferred);
          localStorage.setItem("ds-demo-user", JSON.stringify(profile));
        } else if (localStorage.getItem("ds-demo-user")) {
          try {
            if (JSON.parse(localStorage.getItem("ds-demo-user") || "null")?.role !== "student") {
              localStorage.removeItem("ds-demo-user");
            }
          } catch { localStorage.removeItem("ds-demo-user"); }
        }
      })
      .catch(() => {})
      .finally(() => { if (active) setAuthReady(true); });
    return () => { active = false; };
  }, []);
  useEffect(() => {
    localStorage.setItem("ds-demo-xp", String(xp));
  }, [xp]);

  const signIn = (profile) => {
    setUser(profile);
    const preferred = profile.preferredLanguage || profile.language;
    if (preferred && ["en", "fa", "ps"].includes(preferred)) setLanguageState(preferred);
    if (profile.role === "student") localStorage.setItem("ds-demo-user", JSON.stringify(profile));
    else localStorage.removeItem("ds-demo-user");
  };
  const signOut = () => {
    if (user?.role === "admin") void apiRequest("/api/auth/logout", { method: "POST" }).catch(() => {});
    setUser(null);
    localStorage.removeItem("ds-demo-user");
  };
  const setLanguage = (value) => {
    if (!["en", "fa", "ps"].includes(value)) return;
    setLanguageState(value);
    if (!user) return;
    setUser((current) => current ? { ...current, language: value, preferredLanguage: value } : current);
    void apiRequest("/api/auth/preferences", {
      method: "PATCH",
      body: { preferredLanguage: value.toUpperCase() },
    }).catch(() => {
      setToast(translations[value]?.languageSaveFailed || translations.en.languageSaveFailed);
      window.setTimeout(() => setToast(""), 3200);
    });
  };
  const addXp = (amount = 25) => {
    setXp((value) => value + amount);
    setStreak((value) => Math.max(value, 6));
    setToast(localizeCopy(language, `+${amount} XP added to your demo progress!`));
    window.setTimeout(() => setToast(""), 2600);
  };

  return (
    <AppContext.Provider
      value={{
        user,
        authReady,
        signIn,
        signOut,
        language,
        setLanguage,
        t,
        xp,
        streak,
        addXp,
        toast,
      }}>
      {children}
    </AppContext.Provider>
  );
}
