// Le profil du patient connecté. FAUSSES données pour l'instant.
//
// Contrat proposé (à faire valider par Noura) :
//   GET  /profile           -> { name, email, phone, mfa_enabled }
//   POST /password          -> { current_password, new_password }
// Les mots de passe ne sont jamais gardés ni affichés par le front.

export type Profile = { name: string; email: string; phone: string; mfaEnabled: boolean }

// Règle de mot de passe du projet (proposée) : 12 caractères minimum.
export const MIN_PASSWORD_LENGTH = 12

export async function getProfile(): Promise<Profile> {
  return { name: 'Compte fictif', email: 'patient@exemple.com', phone: '06 00 00 00 00', mfaEnabled: false }
}

export async function changePassword(currentPassword: string, newPassword: string): Promise<void> {
  // Fausse réponse : le vrai contrôle du mot de passe actuel se fera sur le serveur.
  void currentPassword
  void newPassword
}
