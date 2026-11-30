import { bookingService } from '../../backend/src/services/bookingService';

async function runBookingSeatLockTests() {
  console.log('>>> [Tests: Booking & Seat Locking] Starting verification...');
  let passed = 0;
  let total = 0;

  function assert(condition: boolean, desc: string) {
    total++;
    if (!condition) {
      console.error(`[FAIL] ${desc}`);
      throw new Error(`Assertion failed: ${desc}`);
    }
    console.log(`   [PASS] ${desc}`);
    passed++;
  }

  const showId = `show_test_${Date.now()}`;
  const userA = 'usr_alice';
  const userB = 'usr_bob';

  // 1. Lock available seats
  const lockResult = await bookingService.lockSeats(showId, ['C1', 'C2'], userA);
  assert(lockResult.success === true, 'User A locks available seats C1 and C2');
  assert(typeof lockResult.lockToken === 'string', 'Lock token generated');
  assert(lockResult.expiresInSeconds === 480, 'Seat lock duration set to 8 minutes (480s)');

  // 2. Prevent concurrent double-locking
  const conflictResult = await bookingService.lockSeats(showId, ['C2', 'C3'], userB);
  assert(conflictResult.success === false, 'User B blocked from locking contested seat C2');
  assert(conflictResult.conflicts?.includes('C2') === true, 'Conflict identified seat C2');

  // 3. Confirm booking with valid lock
  const confirmResult = await bookingService.confirmBooking(lockResult.lockToken!, userA);
  assert(confirmResult.success === true, 'User A confirms booking with valid lock token');
  assert(confirmResult.seats.includes('C1') && confirmResult.seats.includes('C2'), 'Seats C1 and C2 reserved');

  // 4. Prevent re-confirming already confirmed lock
  let replayFailed = false;
  try {
    await bookingService.confirmBooking(lockResult.lockToken!, userA);
  } catch {
    replayFailed = true;
  }
  assert(replayFailed, 'Consumed lock token cannot be used again');

  // 5. Verify booked seats are unavailable for future locks
  const futureConflict = await bookingService.lockSeats(showId, ['C1'], userB);
  assert(futureConflict.success === false, 'Booked seat C1 permanently unavailable for new locks');

  console.log(`>>> [Tests: Booking & Seat Locking] Passed ${passed}/${total} checks.\n`);
}

runBookingSeatLockTests().catch(err => {
  console.error(err);
  process.exit(1);
});
