import { Request, Response } from 'express';
import { bookingService } from '../services/bookingService';
import { sendSuccess, sendError } from '../utils/response';

export const bookingController = {
  async getSeats(req: Request, res: Response) {
    try {
      const { showId } = req.params;
      const data = await bookingService.getShowSeats(showId);
      return sendSuccess(res, data);
    } catch (error: any) {
      return sendError(res, error.message || 'Failed to fetch seats', 500);
    }
  },

  async lockSeats(req: Request, res: Response) {
    try {
      const { showId, seatIds } = req.body;
      const user = (req as any).user || { userId: 'guest_user' };
      const result = await bookingService.lockSeats(showId, seatIds, user.userId);
      if (!result.success) {
        return sendError(res, `Seats unavailable: ${result.conflicts?.join(', ')}`, 409);
      }
      return sendSuccess(res, result, 'Seats locked successfully');
    } catch (error: any) {
      return sendError(res, error.message || 'Seat locking failed', 400);
    }
  },

  async confirmBooking(req: Request, res: Response) {
    try {
      const { lockToken } = req.body;
      const user = (req as any).user || { userId: 'guest_user' };
      const result = await bookingService.confirmBooking(lockToken, user.userId);
      return sendSuccess(res, result, 'Booking confirmed', 201);
    } catch (error: any) {
      return sendError(res, error.message || 'Booking confirmation failed', 400);
    }
  }
};
