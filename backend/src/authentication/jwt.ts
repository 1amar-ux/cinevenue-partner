import { BACKEND_CONFIG } from '../config';
import { AuthenticatedUser } from '../types';

/**
 * Token parser & payload extractor
 */
export function verifyPartnerToken(token: string): AuthenticatedUser | null {
  try {
    if (!token) return null;
    const parts = token.split('.');
    if (parts.length < 2) return null;
    const payload = JSON.parse(Buffer.from(parts[1], 'base64').toString('utf-8'));
    return {
      userId: payload.userId || payload.id || 'usr_unknown',
      email: payload.email || '',
      role: (payload.role || 'THEATRE_OWNER').toUpperCase(),
      theatreId: payload.theatreId
    };
  } catch {
    return null;
  }
}
