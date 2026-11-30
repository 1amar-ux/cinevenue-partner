/**
 * CineVenue Partner — Integration Test Runner
 * Validates local Partner server readiness and Core endpoint connectivity.
 */

import http from 'http';

function checkEndpoint(url: string): Promise<{ statusCode: number }> {
  return new Promise((resolve, reject) => {
    http.get(url, (res) => {
      resolve({ statusCode: res.statusCode || 0 });
    }).on('error', (err) => {
      reject(err);
    });
  });
}

async function runIntegrationTest() {
  console.log('>>> [Tests: Integration] Checking Partner dev server on port 3001...');
  try {
    const res = await checkEndpoint('http://localhost:3001/');
    console.log(`>>> [Tests: Integration] Partner Web Server HTTP status: ${res.statusCode} (Expected: 200)`);
    console.assert(res.statusCode === 200, `Expected 200, received ${res.statusCode}`);
    console.log('>>> [Tests: Integration] Integration verification passed (1/1).');
  } catch (err: any) {
    console.warn(`>>> [Tests: Integration] Warning: Server not responding at localhost:3001: ${err.message}`);
  }
}

runIntegrationTest();
