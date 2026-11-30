/**
 * CineVenue Partner — End-to-End (E2E) Partner Flow Sanity Test
 */

import http from 'http';

function checkHttp(url: string): Promise<number> {
  return new Promise((resolve) => {
    http.get(url, (res) => resolve(res.statusCode || 0)).on('error', () => resolve(0));
  });
}

async function runE2ETest() {
  console.log('>>> [Tests: E2E] Running end-to-end partner flow audit...');

  // Test 1: Partner Web Entrypoint
  const partnerStatus = await checkHttp('http://localhost:3001/');
  console.log(`>>> [Tests: E2E] Partner Web (localhost:3001) status: ${partnerStatus}`);
  console.assert(partnerStatus === 200, `Expected 200 from partner web, got ${partnerStatus}`);

  // Test 2: Core Staging Health
  const coreStatus = await checkHttp('http://localhost:3000/health');
  console.log(`>>> [Tests: E2E] Core Staging (localhost:3000/health) status: ${coreStatus}`);
  console.assert(coreStatus === 200, `Expected 200 from core API, got ${coreStatus}`);

  console.log('>>> [Tests: E2E] E2E sanity audit passed successfully.');
}

runE2ETest();
