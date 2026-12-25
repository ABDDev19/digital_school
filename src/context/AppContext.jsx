import { createContext, useCallback, useContext, useEffect, useRef, useState } from "react";
import { directionFor, translations } from "../i18n.js";
import { localizeCopy } from "../i18nContent.js";
import { apiRequest } from "../lib/api.js";
import FeedbackPopup from "../components/FeedbackPopup.jsx";

const AppContext = createContext(null);

export const useApp = () => useContext(AppContext);

export function usePopupFeedback(message, tone = "info") {
  const { notify } = useApp();
  useEffect(() => {
    if (message) notify(message, tone);
  }, [message, tone, notify]);
}

export function usePopupMessageState(tone = "info") {
  const { notify } = useApp();
  const [message, setMessage] = useState("");
  const updateMessage = useCallback((value) => {
    setMessage(value);
    if (value) notify(value, tone);
  }, [notify, tone]);
  return [message, updateMessage];
}

export function AppProvider({ children }) {
  const [user, setUser] = useState(null);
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
  const [notices, setNotices] = useState([]);
  const [confirmation, setConfirmation] = useState(null);
  const feedbackId = useRef(0);
  const pendingAnswer = useRef(null);
  const dismissNotice = useCallback((id) => setNotices((current) => current.filter((notice) => notice.id !== id)), []);
  const notify = useCallback((message, tone = "info") => {
    if (!message) return;
    const id = ++feedbackId.current;
    setNotices((current) => [...current.slice(-2), { id, message, tone }]);
  }, []);
  const confirmAction = useCallback((message, options = {}) => {
    pendingAnswer.current?.(false);
    return new Promise((resolve) => {
      pendingAnswer.current = resolve;
      setConfirmation({ id: ++feedbackId.current, message, ...options });
    });
  }, []);
  const answerConfirmation = useCallback((answer) => {
    pendingAnswer.current?.(answer);
    pendingAnswer.current = null;
    setConfirmation(null);
  }, []);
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
        } else {
          setUser(null);
          localStorage.removeItem("ds-demo-user");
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
    localStorage.removeItem("ds-demo-user");
  };
  const signOut = () => {
    if (user) void apiRequest("/api/auth/logout", { method: "POST" }).catch(() => {});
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
      notify(translations[value]?.languageSaveFailed || translations.en.languageSaveFailed, "error");
    });
  };
  const addXp = (amount = 25) => {
    setXp((value) => value + amount);
    setStreak((value) => Math.max(value, 6));
    notify(localizeCopy(language, `+${amount} XP added to your demo progress!`), "success");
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
        notify,
        confirmAction,
      }}>
      {children}
      <FeedbackPopup request={confirmation} notices={notices} language={language} onAnswer={answerConfirmation} onDismiss={dismissNotice} />
    </AppContext.Provider>
  );
}
