import { useEffect, useMemo, useState, type ReactNode } from 'react'
import { LANGUAGES, type Lang } from './translations.ts'
import { LangContext, makeLang } from './useLang.ts'

const KEY = 'lang'

function storedLang(): Lang {
  const saved = localStorage.getItem(KEY)
  return saved && saved in LANGUAGES ? (saved as Lang) : 'fr'
}

// Garde la langue choisie (dans le navigateur : rien de sensible) et règle la page :
// lang="ar" dir="rtl" fait lire l'arabe de droite à gauche et aide les lecteurs d'écran.
export default function LangProvider({ children }: { children: ReactNode }) {
  const [lang, setLang] = useState<Lang>(storedLang)

  useEffect(() => {
    document.documentElement.lang = lang
    document.documentElement.dir = LANGUAGES[lang].dir
    localStorage.setItem(KEY, lang)
  }, [lang])

  const value = useMemo(() => makeLang(lang, setLang), [lang])
  return <LangContext.Provider value={value}>{children}</LangContext.Provider>
}
