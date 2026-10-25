
import {
  createContext,
  useContext,
  useState,
  useEffect,
  useCallback,
} from "react";

const LanguageContext = createContext(null);

function getSavedLanguage() {
  try {
    return (
      localStorage.getItem("preferredLanguage") ||
      localStorage.getItem("language") ||
      "en"
    );
  } catch {
    return "en";
  }
}

export function LanguageProvider({ children }) {
  const [language, setLanguageState] = useState(getSavedLanguage);

  const setLanguage = useCallback((lang) => {
    setLanguageState(lang);

    try {
      localStorage.setItem("preferredLanguage", lang);
      localStorage.setItem("language", lang);
    } catch {
      // Language still updates if storage is unavailable.
    }
  }, []);

  useEffect(() => {
    document.documentElement.lang = language;
    document.documentElement.dir = ["ar", "he", "fa"].includes(
      language
    )
      ? "rtl"
      : "ltr";
  }, [language]);

  return (
    <LanguageContext.Provider value={{ language, setLanguage }}>
      {children}
    </LanguageContext.Provider>
  );
}

export function useLanguage() {
  const context = useContext(LanguageContext);

  if (!context) {
    throw new Error(
      "useLanguage must be used inside LanguageProvider"
    );
  }

  return context;
}
