import { createContext, useContext } from 'react'
import { LANGUAGES, TEXTS, type Lang } from './translations.ts'

// Tout ce qu'un écran peut demander à la langue courante.
export type LangValue = {
  lang: Lang
  setLang: (lang: Lang) => void
  locale: string // « fr-FR », « ar-MA »… pour Intl
  t: (text: string, values?: Record<string, string | number>) => string
  formatDate: (iso: string) => string // « 18 décembre 2026 »
  formatDateTime: (iso: string) => string // « ven. 18 déc. 2026, 17:43 »
}

// Construit la langue courante : t() traduit un texte français, puis remplace les {mots}.
export function makeLang(lang: Lang, setLang: (lang: Lang) => void): LangValue {
  const { locale } = LANGUAGES[lang]
  const dictionary = lang === 'fr' ? null : TEXTS[lang]
  const dateTime = new Intl.DateTimeFormat(locale, {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  })
  const dateOnly = new Intl.DateTimeFormat(locale, { dateStyle: 'long' })

  function t(text: string, values: Record<string, string | number> = {}) {
    let result = text
    if (dictionary) {
      if (text in dictionary) result = dictionary[text]
    }
    for (const [name, value] of Object.entries(values)) result = result.replaceAll(`{${name}}`, String(value))
    return result
  }

  return {
    lang,
    setLang,
    locale,
    t,
    formatDate: (iso) => dateOnly.format(new Date(iso)),
    formatDateTime: (iso) => dateTime.format(new Date(iso)),
  }
}

// Sans LangProvider (par exemple dans un test), la langue est le français.
export const LangContext = createContext<LangValue>(makeLang('fr', () => {}))

export function useLang() {
  return useContext(LangContext)
}
