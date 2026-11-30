import { Request, Response } from 'express';
import { theatreBackendService } from '../services/theatreBackendService';
import { sendSuccess, sendError } from '../utils/response';

export const theatreController = {
  async getTheatreDetails(req: Request, res: Response) {
    const theatreId = req.params.id || req.params.theatreId;
    const token = (req.headers.authorization || '').replace('Bearer ', '');
    const result = await theatreBackendService.getTheatre(theatreId, token);
    if (!result.ok) {
      return sendError(res, result.data?.error || 'Failed to fetch theatre', result.status);
    }
    return sendSuccess(res, result.data);
  },

  async getScreens(req: Request, res: Response) {
    const theatreId = req.params.id || req.params.theatreId;
    const token = (req.headers.authorization || '').replace('Bearer ', '');
    const result = await theatreBackendService.getScreens(theatreId, token);
    if (!result.ok) {
      return sendError(res, result.data?.error || 'Failed to fetch screens', result.status);
    }
    return sendSuccess(res, result.data);
  }
};
