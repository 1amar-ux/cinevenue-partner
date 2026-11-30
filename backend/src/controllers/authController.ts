import { Request, Response } from 'express';
import { authService } from '../services/authService';
import { sendSuccess, sendError } from '../utils/response';

export const authController = {
  async forgotPassword(req: Request, res: Response) {
    try {
      const { email } = req.body;
      if (!email) {
        return sendError(res, 'Email is required', 400);
      }
      const result = await authService.initiatePasswordRecovery(email);
      return sendSuccess(res, result, 'Recovery token generated successfully');
    } catch (error: any) {
      return sendError(res, error.message || 'Password recovery initiation failed', 500);
    }
  },

  async verifyToken(req: Request, res: Response) {
    try {
      const { email, token } = req.body;
      if (!email || !token) {
        return sendError(res, 'Email and token are required', 400);
      }
      const isValid = await authService.verifyResetToken(email, token);
      if (!isValid) {
        return sendError(res, 'Invalid or expired token', 400);
      }
      return sendSuccess(res, { valid: true }, 'Token verified');
    } catch (error: any) {
      return sendError(res, error.message || 'Token verification failed', 500);
    }
  },

  async resetPassword(req: Request, res: Response) {
    try {
      const { email, token, newPassword } = req.body;
      if (!email || !token || !newPassword) {
        return sendError(res, 'Email, token, and newPassword are required', 400);
      }
      const result = await authService.resetPassword(email, token, newPassword);
      return sendSuccess(res, result, 'Password updated successfully');
    } catch (error: any) {
      return sendError(res, error.message || 'Password reset failed', 400);
    }
  }
};
