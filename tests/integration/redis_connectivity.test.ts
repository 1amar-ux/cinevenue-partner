import { cache } from '../../infrastructure/redis/redisClient';

async function runRedisConnectivityTests() {
  console.log('>>> [Tests: Redis & Cache Infrastructure] Starting verification...');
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

  // 1. Health ping
  const pingResponse = await cache.ping();
  assert(pingResponse === 'PONG', 'Redis / Cache manager responds to PING with PONG');

  // 2. Cache SET & GET
  const testKey = 'test:partner_session:active';
  const testVal = { theatreId: 'th_2', status: 'ONLINE', activeTerminals: 4 };

  await cache.set(testKey, testVal, 60);
  const retrieved = await cache.get<typeof testVal>(testKey);
  assert(retrieved !== null && retrieved.theatreId === 'th_2', 'Cache SET and GET stores and retrieves typed object');

  // 3. Cache DEL
  await cache.del(testKey);
  const deletedVal = await cache.get(testKey);
  assert(deletedVal === null, 'Cache DEL purges key');

  // 4. TTL expiration
  const expKey = 'test:expiring_key';
  await cache.set(expKey, 'temporary', 0.05); // 50ms TTL
  await new Promise(r => setTimeout(r, 70));
  const expiredVal = await cache.get(expKey);
  assert(expiredVal === null, 'Expired key automatically evicted after TTL');

  console.log(`>>> [Tests: Redis & Cache Infrastructure] Passed ${passed}/${total} checks.\n`);
}

runRedisConnectivityTests().catch(err => {
  console.error(err);
  process.exit(1);
});
