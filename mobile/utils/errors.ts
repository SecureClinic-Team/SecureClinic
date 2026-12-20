export function messageForStatus(status: number): string {
  switch (status) {
    case 0:
      return "Impossible de joindre le serveur. Vérifiez votre connexion.";
    case 401:
      return 'Votre session a expiré. Connectez-vous à nouveau.';
    case 403:
      return "Vous n'êtes pas autorisé à consulter ces informations.";
    case 404:
      return 'Les informations demandées sont introuvables.';
    case 409:
      return "Ce créneau vient d'être réservé. Choisissez-en un autre.";
    case 422:
      return 'Les informations envoyées ne sont pas valides.';
    case 429:
      return 'Trop de demandes. Réessayez dans un moment.';
    default:
      return 'Une erreur est survenue. Réessayez plus tard.';
  }
}

export class ApiError extends Error {
  constructor(
    public readonly status: number,
    message = messageForStatus(status),
    public readonly payload?: unknown,
  ) {
    super(message);
    this.name = 'ApiError';
  }
}
