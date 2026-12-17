import { createContext, useContext, useEffect, useState } from "react";
import { directionFor, translations } from "../i18n.js";
import { localizeCopy } from "../i18nContent.js";

const AppContext = createContext(null);

export const useApp = () => useContext(AppContext);

export function AppProvider({ children }) {
  const [user, setUser] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem("ds-demo-user") || "null");
    } catch {
      return null;
    }
  });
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
    localStorage.setItem("ds-demo-xp", String(xp));
  }, [xp]);

  const signIn = (profile) => {
    setUser(profile);
    localStorage.setItem("ds-demo-user", JSON.stringify(profile));
  };
  const signOut = () => {
    setUser(null);
    localStorage.removeItem("ds-demo-user");
  };
  const setLanguage = (value) => setLanguageState(value);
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
