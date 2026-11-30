import { authService } from '../../backend/src/services/authService';

async function runAuthPasswordRecoveryTests() {
  console.log('>>> [Tests: Auth & Password Recovery] Starting verification...');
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

  // 1. Password recovery initiation
  const testEmail = 'partner.owner@cinevenue.com';
  const recovery = await authService.initiatePasswordRecovery(testEmail);
  assert(typeof recovery.token === 'string' && recovery.token.length === 6, 'Recovery token generated with 6-digit OTP');
  assert(recovery.expiresInMinutes === 15, 'Recovery token TTL set to 15 minutes');

  // 2. Token verification
  const isValid = await authService.verifyResetToken(testEmail, recovery.token);
  assert(isValid === true, 'Valid reset token passes verification');

  const isInvalid = await authService.verifyResetToken(testEmail, '999999');
  assert(isInvalid === false, 'Invalid reset token is rejected');

  // 3. Password reset execution
  const resetResult = await authService.resetPassword(testEmail, recovery.token, 'SuperSecret2026!');
  assert(resetResult.success === true, 'Password reset succeeds with valid token and strong password');

  // 4. One-time use verification
  let reusedFailed = false;
  try {
    await authService.resetPassword(testEmail, recovery.token, 'AnotherPassword2026!');
  } catch {
    reusedFailed = true;
  }
  assert(reusedFailed, 'Re-using consumed reset token is strictly rejected');

  // 5. Password complexity requirement
  const secondRecovery = await authService.initiatePasswordRecovery(testEmail);
  let weakPasswordFailed = false;
  try {
    await authService.resetPassword(testEmail, secondRecovery.token, 'short');
  } catch {
    weakPasswordFailed = true;
  }
  assert(weakPasswordFailed, 'Passwords under 8 characters are strictly rejected');

  console.log(`>>> [Tests: Auth & Password Recovery] Passed ${passed}/${total} checks.\n`);
}

runAuthPasswordRecoveryTests().catch(err => {
  console.error(err);
  process.exit(1);
});
