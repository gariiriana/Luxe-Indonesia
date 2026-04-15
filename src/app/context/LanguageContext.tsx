import React, { createContext, useContext, useState, useCallback, ReactNode } from "react";
import { translations, TranslationKeys } from "../lib/translations";

export type Language = "id" | "en";

// Shared translation resolver function
function resolveTranslation(key: string, lang: Language): string {
  const keys = key.split(".");
  let result: any = translations[lang];
  for (const k of keys) {
    if (result && typeof result === "object" && k in result) {
      result = result[k];
    } else {
      // Fallback to Indonesian
      let fallback: any = translations["id"];
      for (const fk of keys) {
        if (fallback && typeof fallback === "object" && fk in fallback) {
          fallback = fallback[fk];
        } else {
          return key;
        }
      }
      return typeof fallback === "string" ? fallback : key;
    }
  }
  return typeof result === "string" ? result : key;
}

interface LanguageContextType {
  lang: Language;
  setLang: (lang: Language) => void;
  t: (key: string) => string;
}

const LanguageContext = createContext<LanguageContextType>({
  lang: "id",
  setLang: () => {},
  t: (key: string) => resolveTranslation(key, "id"),
});

export function LanguageProvider({ children }: { children: ReactNode }) {
  const [lang, setLangState] = useState<Language>(() => {
    try {
      return (localStorage.getItem("iluxe_lang") as Language) || "id";
    } catch {
      return "id";
    }
  });

  const setLang = useCallback((newLang: Language) => {
    setLangState(newLang);
    try {
      localStorage.setItem("iluxe_lang", newLang);
    } catch {}
  }, []);

  const t = useCallback(
    (key: string): string => resolveTranslation(key, lang),
    [lang]
  );

  return (
    <LanguageContext.Provider value={{ lang, setLang, t }}>
      {children}
    </LanguageContext.Provider>
  );
}

export function useLanguage() {
  return useContext(LanguageContext);
}