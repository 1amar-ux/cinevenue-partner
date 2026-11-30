import { Request, Response, NextFunction } from 'express';
import { sendError } from '../utils/response';

export function validateTheatreId(req: Request, res: Response, next: NextFunction) {
  const theatreId = req.params.theatreId || req.params.id;
  if (!theatreId || typeof theatreId !== 'string') {
    return sendError(res, 'Invalid or missing theatreId parameter', 400);
  }
  next();
}
