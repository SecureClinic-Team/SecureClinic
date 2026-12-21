import qrcode from 'qrcode-generator'

// Dessine un QR code en SVG à partir d'un texte. Tout se fait dans le navigateur :
// le texte (ici la clé secrète) n'est envoyé à aucun site.
export default function QrCode({ text, label }: { text: string; label: string }) {
  const qr = qrcode(0, 'M') // 0 : la taille s'adapte au texte, M : correction d'erreurs moyenne
  qr.addData(text)
  qr.make()

  // Un petit carré noir pour chaque case sombre.
  const size = qr.getModuleCount()
  let squares = ''
  for (let row = 0; row < size; row++) {
    for (let col = 0; col < size; col++) {
      if (qr.isDark(row, col)) squares += `M${col},${row}h1v1h-1z`
    }
  }

  // Marge blanche de 4 cases autour (nécessaire pour que le téléphone lise le code).
  return (
    <svg viewBox={`-4 -4 ${size + 8} ${size + 8}`} role="img" aria-label={label} className="qr-code">
      <rect x="-4" y="-4" width={size + 8} height={size + 8} fill="#fff" />
      <path d={squares} fill="#000" />
    </svg>
  )
}
