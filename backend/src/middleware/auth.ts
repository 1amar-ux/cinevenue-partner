import { Request, Response, NextFunction } from 'express';
import { verifyPartnerToken } from '../authentication/jwt';
import { sendError } from '../utils/response';

export function authenticatePartner(req: Request, res: Response, next: NextFunction) {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return sendError(res, 'Missing or malformed Authorization header', 401);
  }

  const token = authHeader.substring(7);
  const user = verifyPartnerToken(token);
  if (!user) {
    return sendError(res, 'Invalid or expired token', 401);
  }

  (req as any).user = user;
  next();
}
