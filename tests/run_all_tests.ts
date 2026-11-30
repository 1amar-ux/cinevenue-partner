import { execSync } from 'child_process';
import path from 'path';

async function runAllSuites() {
  console.log('================================================================================');
  console.log('       CINEVENUE PARTNER – FULL ENTERPRISE VERIFICATION HARNESS');
  console.log('================================================================================\n');

  const projectRoot = process.cwd();
  const coreRoot = 'D:\\cinevenuefinal';

  const testSuites = [
    { name: 'Unit: Formatters & Shared Helpers', cmd: `npx tsx tests/unit/formatters.test.ts` },
    { name: 'Integration: Dev Server HTTP Status', cmd: `npx tsx tests/integration/partner_rbac.test.ts` },
    { name: 'Integration: Auth & Password Recovery', cmd: `npx tsx tests/integration/auth_password_recovery.test.ts` },
    { name: 'Integration: Booking & Seat Locking', cmd: `npx tsx tests/integration/booking_seat_lock.test.ts` },
    { name: 'Integration: Payment & Webhook Security', cmd: `npx tsx tests/integration/payment_webhook.test.ts` },
    { name: 'Integration: Redis & Cache Infrastructure', cmd: `npx tsx tests/integration/redis_connectivity.test.ts` },
    { name: 'Integration: Mobile Android Validation', cmd: `npx tsx tests/integration/mobile_android_validation.test.ts` },
    { name: 'E2E: Partner & Core Sanity Flow', cmd: `npx tsx tests/e2e/partner_flow.test.ts` },
    { name: 'External Acceptance: Brand Intro & 7.5s Sequence', cmd: `npx tsx ${path.join(coreRoot, 'tests', 'test_partner_brand_intro.ts')}` },
    { name: 'External Acceptance: Navigation & RBAC Matrix', cmd: `npx tsx ${path.join(coreRoot, 'tests', 'test_theatre_navigation_rbac.ts')}` }
  ];

  let passedSuites = 0;

  for (const suite of testSuites) {
    try {
      console.log(`\n--- Running [${suite.name}] ---`);
      const output = execSync(suite.cmd, { cwd: projectRoot, encoding: 'utf-8', stdio: 'pipe' });
      console.log(output.trim());
      passedSuites++;
    } catch (err: any) {
      console.error(`[SUITE FAILED] ${suite.name}`);
      console.error(err.stdout || err.stderr || err.message);
      process.exit(1);
    }
  }

  console.log('\n================================================================================');
  console.log(`  ALL TEST SUITES PASSED: ${passedSuites}/${testSuites.length} SUITES VERIFIED CLEANLY`);
  console.log('================================================================================\n');
}

runAllSuites();
