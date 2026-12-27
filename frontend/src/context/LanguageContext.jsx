import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { messages } from "../i18n/messages.js";

const STORAGE_KEY = "simplici.lang";
const LanguageContext = createContext(null);

// Looks up a text in the chosen language, falls back to English, and fills {placeholders}.
export function translate(lang, key, vars) {
  let text = messages[lang]?.[key] ?? messages.en[key];
  if (text === undefined) {
    if (import.meta.env.DEV) console.warn(`[i18n] missing text: ${key}`);
    return key;
  }
  if (vars) text = text.replace(/\{(\w+)\}/g, (match, name) => (vars[name] ?? match));
  return text;
}

export function LanguageProvider({ children }) {
  const [lang, setLang] = useState(() => {
    try {
      return localStorage.getItem(STORAGE_KEY) === "bn" ? "bn" : "en";
    } catch {
      return "en";
    }
  });

  useEffect(() => {
    document.documentElement.lang = lang;
    try {
      localStorage.setItem(STORAGE_KEY, lang);
    } catch {
      /* ignore */
    }
  }, [lang]);

  const t = useCallback((key, vars) => translate(lang, key, vars), [lang]);

  // Known error codes of the API get a translated message; others keep the server message.
  const errorText = useCallback(
    (err) => {
      if (!err) return "";
      const key = `errors.${err.code}`;
      const known = messages[lang]?.[key] ?? messages.en[key];
      return known ?? err.message ?? translate(lang, "errors.UNKNOWN");
    },
    [lang],
  );

  const value = useMemo(() => ({ lang, setLang, t, errorText }), [lang, t, errorText]);
  return <LanguageContext.Provider value={value}>{children}</LanguageContext.Provider>;
}

export const useI18n = () => useContext(LanguageContext);

// Sets the browser tab title of a page.
export function useDocumentTitle(title) {
  useEffect(() => {
    document.title = title ? `${title} | SimpliCI` : "SimpliCI";
  }, [title]);
}
