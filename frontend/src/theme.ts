// Thème clair ou sombre. Le choix est gardé dans le navigateur (rien de sensible).
// Il vaut data-theme="dark" sur <html> ; le CSS fait le reste (voir index.css).

export type Theme = 'light' | 'dark'

const KEY = 'theme'

export function currentTheme(): Theme {
  return document.documentElement.dataset.theme === 'dark' ? 'dark' : 'light'
}

// Au démarrage : le choix gardé, sinon le réglage du système.
export function applyStoredTheme() {
  const saved = localStorage.getItem(KEY)
  const dark = saved ? saved === 'dark' : matchMedia('(prefers-color-scheme: dark)').matches
  document.documentElement.dataset.theme = dark ? 'dark' : 'light'
}

// Change de thème. Le nouveau thème s'étend depuis le bouton comme une tache d'encre.
// Sans View Transitions (vieux navigateur) ou avec « réduire les animations » : changement direct.
export function switchTheme(from: HTMLElement): Theme {
  const next: Theme = currentTheme() === 'dark' ? 'light' : 'dark'
  const apply = () => {
    document.documentElement.dataset.theme = next
    localStorage.setItem(KEY, next)
  }

  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches
  if (calm || !document.startViewTransition) {
    apply()
    return next
  }

  const box = from.getBoundingClientRect()
  const x = box.left + box.width / 2
  const y = box.top + box.height / 2
  // Rayon assez grand pour atteindre le coin le plus éloigné
  const radius = Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y))

  document.startViewTransition(apply).ready.then(() => {
    document.documentElement.animate(
      { clipPath: [`circle(0px at ${x}px ${y}px)`, `circle(${radius}px at ${x}px ${y}px)`] },
      { duration: 700, easing: 'cubic-bezier(0.22, 1, 0.36, 1)', pseudoElement: '::view-transition-new(root)' },
    )
  })
  return next
}
