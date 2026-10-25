
import { useEffect, useState } from "react";
import { useLanguage } from "./LanguageContext";
import { translateText } from "./translate";

export function useTranslations(texts) {
  const { language } = useLanguage();
  const [translations, setTranslations] = useState(texts);

  useEffect(() => {
    let active = true;

    async function translateAll() {
      if (language === "en") {
        setTranslations(texts);
        return;
      }

      const entries = Object.entries(texts);

      const results = await Promise.all(
        entries.map(async ([key, value]) => {
          try {
            return [key, await translateText(value, language)];
          } catch (error) {
            console.error("Translation error:", error);
            return [key, value];
          }
        })
      );

      if (active) {
        setTranslations(Object.fromEntries(results));
      }
    }

    translateAll();

    return () => {
      active = false;
    };
  }, [language, texts]);

  return translations;
}
