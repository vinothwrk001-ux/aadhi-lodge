import { createContext, useContext, useEffect, useMemo, useState } from 'react';
import en from '../locales/en';
import ta from '../locales/ta';

const dictionaries = { en, ta };

const LanguageContext = createContext(null);

const resolveKey = (obj, path) =>
  path.split('.').reduce((acc, part) => (acc && acc[part] !== undefined ? acc[part] : undefined), obj);

export function LanguageProvider({ children }) {
  const [lang, setLang] = useState(() => {
    const saved = typeof window !== 'undefined' ? window.localStorage.getItem('aap_lang') : null;
    return saved === 'ta' ? 'ta' : 'en';
  });

  useEffect(() => {
    window.localStorage.setItem('aap_lang', lang);
    document.documentElement.lang = lang;
  }, [lang]);

  const value = useMemo(() => {
    const dict = dictionaries[lang] || en;

    const t = (key, vars = {}) => {
      let raw = resolveKey(dict, key) ?? resolveKey(en, key) ?? key;
      if (typeof raw !== 'string') return key;
      for (const [k, v] of Object.entries(vars)) {
        raw = raw.replace(new RegExp(`{{\\s*${k}\\s*}}`, 'g'), String(v));
      }
      return raw;
    };

    const pickLocalized = (localizedObj, fallback = '') => {
      if (!localizedObj) return fallback;
      if (typeof localizedObj === 'string') return localizedObj;
      return localizedObj[lang] || localizedObj.en || fallback;
    };

    return {
      lang,
      setLang,
      toggleLang: () => setLang((prev) => (prev === 'en' ? 'ta' : 'en')),
      t,
      pickLocalized
    };
  }, [lang]);

  return <LanguageContext.Provider value={value}>{children}</LanguageContext.Provider>;
}

export const useLanguage = () => {
  const ctx = useContext(LanguageContext);
  if (!ctx) throw new Error('useLanguage must be used within LanguageProvider');
  return ctx;
};
