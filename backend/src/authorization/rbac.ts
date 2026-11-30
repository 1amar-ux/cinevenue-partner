import { Request, Response, NextFunction } from 'express';
import { sendError } from '../utils/response';

/**
 * Role-Based Access Control authorization middleware
 */
export function requireRoles(allowedRoles: string[]) {
  return (req: Request, res: Response, next: NextFunction) => {
    const user = (req as any).user;
    if (!user) {
      return sendError(res, 'Unauthorized: Authentication required', 401);
    }

    const hasRole = allowedRoles.some(r => user.role.includes(r.toUpperCase()));
    if (!hasRole) {
      return sendError(res, `Forbidden: Insufficient privileges for role ${user.role}`, 403);
    }

    next();
  };
}
