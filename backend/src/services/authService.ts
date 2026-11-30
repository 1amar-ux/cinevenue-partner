import { cache } from '../../../infrastructure/redis/redisClient';

export interface PasswordResetRecord {
  email: string;
  token: string;
  expiresAt: number;
}

export class AuthService {
  async initiatePasswordRecovery(email: string): Promise<{ token: string; expiresInMinutes: number }> {
    const normalizedEmail = email.trim().toLowerCase();
    const token = Math.floor(100000 + Math.random() * 900000).toString();
    const expiresInSeconds = 900; // 15 minutes

    await cache.set(`pwd_reset:${normalizedEmail}`, token, expiresInSeconds);

    return { token, expiresInMinutes: 15 };
  }

  async verifyResetToken(email: string, token: string): Promise<boolean> {
    const normalizedEmail = email.trim().toLowerCase();
    const storedToken = await cache.get<string>(`pwd_reset:${normalizedEmail}`);
    return storedToken === token.trim();
  }

  async resetPassword(email: string, token: string, newPassword: string): Promise<{ success: boolean; message: string }> {
    const isValid = await this.verifyResetToken(email, token);
    if (!isValid) {
      throw new Error('Invalid or expired reset token');
    }

    if (!newPassword || newPassword.length < 8) {
      throw new Error('Password must be at least 8 characters long');
    }

    const normalizedEmail = email.trim().toLowerCase();
    await cache.del(`pwd_reset:${normalizedEmail}`);

    return { success: true, message: 'Password reset successfully' };
  }
}

export const authService = new AuthService();
