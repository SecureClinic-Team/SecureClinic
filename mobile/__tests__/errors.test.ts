import { ApiError, messageForStatus } from '@/utils/errors';

describe('API error messages', () => {
  it('returns a safe message for authorization failures', () => {
    expect(messageForStatus(401)).toContain('session');
    expect(messageForStatus(403)).toContain('autorisé');
  });

  it('does not expose server response details for unknown errors', () => {
    expect(messageForStatus(500)).toBe('Une erreur est survenue. Réessayez plus tard.');
    expect(new ApiError(409).message).toContain('créneau');
  });
});
