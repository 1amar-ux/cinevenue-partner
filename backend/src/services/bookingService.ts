import { cache } from '../../../infrastructure/redis/redisClient';

export interface SeatLockResult {
  success: boolean;
  lockToken?: string;
  lockedSeats: string[];
  expiresInSeconds: number;
  conflicts?: string[];
}

export class BookingService {
  async getShowSeats(showId: string): Promise<{ showId: string; lockedSeats: string[]; bookedSeats: string[] }> {
    const lockedSeats = await cache.get<string[]>(`show:${showId}:locked_seats`) || [];
    const bookedSeats = await cache.get<string[]>(`show:${showId}:booked_seats`) || [];
    return { showId, lockedSeats, bookedSeats };
  }

  async lockSeats(showId: string, seatIds: string[], userId: string): Promise<SeatLockResult> {
    if (!seatIds || seatIds.length === 0) {
      throw new Error('At least one seat must be selected');
    }

    const { lockedSeats, bookedSeats } = await this.getShowSeats(showId);
    const unavailableSeats = new Set([...lockedSeats, ...bookedSeats]);

    const conflicts = seatIds.filter(seat => unavailableSeats.has(seat));
    if (conflicts.length > 0) {
      return {
        success: false,
        lockedSeats: [],
        conflicts,
        expiresInSeconds: 0
      };
    }

    const lockToken = `lock_${Date.now()}_${Math.random().toString(36).substring(2, 9)}`;
    const newLockedSeats = [...lockedSeats, ...seatIds];
    const ttlSeconds = 480; // 8 minutes

    await cache.set(`show:${showId}:locked_seats`, newLockedSeats, ttlSeconds);
    await cache.set(`lock:${lockToken}`, { showId, seatIds, userId }, ttlSeconds);

    return {
      success: true,
      lockToken,
      lockedSeats: seatIds,
      expiresInSeconds: ttlSeconds
    };
  }

  async confirmBooking(lockToken: string, userId: string): Promise<{ success: boolean; bookingId: string; seats: string[] }> {
    const lockInfo = await cache.get<{ showId: string; seatIds: string[]; userId: string }>(`lock:${lockToken}`);
    if (!lockInfo) {
      throw new Error('Lock token has expired or is invalid');
    }

    const { showId, seatIds } = lockInfo;
    const { bookedSeats } = await this.getShowSeats(showId);
    const updatedBooked = [...bookedSeats, ...seatIds];

    await cache.set(`show:${showId}:booked_seats`, updatedBooked, 86400); // 24hr hold
    await cache.del(`lock:${lockToken}`);

    const bookingId = `bk_${Date.now()}_${Math.floor(Math.random() * 1000)}`;
    return { success: true, bookingId, seats: seatIds };
  }
}

export const bookingService = new BookingService();
