import { LANGUAGES, type Lang } from '../i18n/translations.ts'
import { useLang } from '../i18n/useLang.ts'

// Bouton à trois positions : FR | EN | عربي. La langue choisie est marquée (aria-pressed),
// et chaque bouton porte le nom complet de sa langue pour les lecteurs d'écran.
const SHORT: Record<Lang, string> = { fr: 'FR', en: 'EN', ar: 'عربي' }

export default function LangSwitch() {
  const { lang, setLang, t } = useLang()

  return (
    <div className="lang-switch" role="group" aria-label={t('Langue')}>
      {(Object.keys(LANGUAGES) as Lang[]).map((code) => (
        <button
          key={code}
          type="button"
          lang={code}
          aria-label={LANGUAGES[code].name}
          aria-pressed={code === lang}
          onClick={() => setLang(code)}
        >
          {SHORT[code]}
        </button>
      ))}
    </div>
  )
}
