import { createContext, useCallback, useContext, useMemo, useState } from 'react';
import en from './en';
import id from './id';
import zh from './zh';

export const LANGS = { en, id, zh };
const STORAGE_KEY = 'qr-stock-lang';

/** Resolve "a.b.c" in a dictionary and interpolate {placeholders}. */
export function translate(lang, key, vars) {
  const walk = (dict) => key.split('.').reduce((o, k) => (o == null ? o : o[k]), dict);
  let value = walk(LANGS[lang]);
  if (typeof value !== 'string') value = walk(en);
  if (typeof value !== 'string') return key;
  return vars ? value.replace(/\{(\w+)\}/g, (_, k) => (vars[k] != null ? vars[k] : '')) : value;
}

const I18nContext = createContext(null);

export function I18nProvider({ children, initial }) {
  const [lang, setLangState] = useState(() => initial || localStorage.getItem(STORAGE_KEY) || 'en');
  const setLang = useCallback((l) => {
    localStorage.setItem(STORAGE_KEY, l);
    document.documentElement.lang = l;
    setLangState(l);
  }, []);
  const t = useCallback((key, vars) => translate(lang, key, vars), [lang]);
  const value = useMemo(() => ({ lang, setLang, t }), [lang, setLang, t]);
  return <I18nContext.Provider value={value}>{children}</I18nContext.Provider>;
}

export const useI18n = () => useContext(I18nContext);
