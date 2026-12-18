import { useNavigate } from 'react-router'
import { useAuth } from '../auth/useAuth.ts'
import { ROLE_LABELS, homePathOf, type Role } from '../auth/screens.ts'
import { useLang } from '../i18n/useLang.ts'

// OUTIL DE DÉVELOPPEMENT : entre avec un faux compte pour voir les écrans.
// Il n'est affiché que si import.meta.env.DEV est vrai (voir LoginPage),
// donc il n'existe plus dans le site construit pour la production.
// À supprimer quand la vraie connexion sera branchée.
export default function DevSignIn() {
  const { signIn } = useAuth()
  const navigate = useNavigate()
  const { t } = useLang()

  function enterAs(role: Role) {
    signIn({ name: `Compte fictif (${ROLE_LABELS[role]})`, role })
    navigate(homePathOf(role))
  }

  return (
    <div className="dev-box">
      <p className="hint">{t('Mode développement : entrer avec un faux compte')}</p>
      <div className="dev-buttons">
        {(Object.keys(ROLE_LABELS) as Role[]).map((role) => (
          <button key={role} type="button" onClick={() => enterAs(role)}>
            {t(ROLE_LABELS[role])}
          </button>
        ))}
      </div>
    </div>
  )
}
