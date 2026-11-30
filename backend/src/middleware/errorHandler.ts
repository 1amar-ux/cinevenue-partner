import { Request, Response, NextFunction } from 'express';
import { logger } from '../utils/logger';
import { sendError } from '../utils/response';

export function errorHandler(err: any, req: Request, res: Response, next: NextFunction) {
  logger.error(`Unhandled error at ${req.method} ${req.url}:`, err);
  return sendError(res, err.message || 'Internal server error', err.status || 500);
}
