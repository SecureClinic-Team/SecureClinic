// Enregistre le fichier reçu : un lien temporaire, supprimé juste après.
// Le nom ne contient aucune donnée personnelle.
export default function saveFile(file: Blob, name: string) {
  const url = URL.createObjectURL(file)
  const link = document.createElement('a')
  link.href = url
  link.download = name
  link.click()
  URL.revokeObjectURL(url)
}
