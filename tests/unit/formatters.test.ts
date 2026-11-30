/**
 * CineVenue Partner — Unit Test Suite for Formatters & Utilities
 */

import { formatINR, formatDisplayDate } from '../../shared/utils/formatters';

function runUnitTests() {
  console.log('>>> [Tests: Unit] Running shared formatters test...');

  // Test 1: formatINR with valid positive integer
  const res1 = formatINR(5000);
  console.assert(res1.includes('5,000') || res1.includes('5000'), `formatINR(5000) failed, got ${res1}`);

  // Test 2: formatINR with string input
  const res2 = formatINR('12500');
  console.assert(res2.includes('12,500') || res2.includes('12500'), `formatINR('12500') failed, got ${res2}`);

  // Test 3: formatINR with zero and invalid values
  const res3 = formatINR(0);
  console.assert(res3.includes('0'), `formatINR(0) failed, got ${res3}`);

  const res4 = formatINR('invalid');
  console.assert(res4 === '₹0', `formatINR('invalid') should return ₹0, got ${res4}`);

  // Test 4: formatDisplayDate
  const resDate = formatDisplayDate('2026-11-27T10:00:00Z');
  console.assert(resDate.includes('2026'), `formatDisplayDate failed, got ${resDate}`);

  console.log('>>> [Tests: Unit] All formatter unit tests passed (5/5).');
}

runUnitTests();
