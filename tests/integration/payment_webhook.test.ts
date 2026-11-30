import crypto from 'crypto';
import { paymentService, PaymentWebhookPayload } from '../../backend/src/services/paymentService';

async function runPaymentWebhookTests() {
  console.log('>>> [Tests: Payment & Webhook Security] Starting verification...');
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

  const secret = 'partner_secret_test_key_xyz';
  const samplePayload: PaymentWebhookPayload = {
    eventId: `evt_${Date.now()}_test`,
    eventType: 'payment.captured',
    bookingId: 'bk_98765',
    theatreId: 'th_2',
    amount: 75000,
    currency: 'INR',
    timestamp: new Date().toISOString()
  };

  const payloadString = JSON.stringify(samplePayload);
  const validSignature = crypto.createHmac('sha256', secret).update(payloadString).digest('hex');
  const invalidSignature = 'invalid_tampered_signature_abc123';

  // 1. Signature verification
  const isValid = paymentService.verifyWebhookSignature(payloadString, validSignature, secret);
  assert(isValid === true, 'Legitimate HMAC SHA256 webhook signature verified');

  const isInvalid = paymentService.verifyWebhookSignature(payloadString, invalidSignature, secret);
  assert(isInvalid === false, 'Forged or tampered webhook signature rejected');

  // 2. Idempotent webhook event processing
  const firstProcess = await paymentService.processWebhookEvent(samplePayload);
  assert(firstProcess.status === 'PROCESSED_SUCCESS', 'First webhook arrival processed successfully');

  const secondProcess = await paymentService.processWebhookEvent(samplePayload);
  assert(secondProcess.status === 'IDEMPOTENT_SKIPPED', 'Duplicate webhook event skipped via idempotency cache');

  // 3. Financial settlement access segregation
  const ownerSummary = paymentService.getSettlementSummary('th_2', 'THEATRE_OWNER');
  assert(ownerSummary.gross === 1250000, 'Theatre Owner authorized to view settlement summary');
  assert(ownerSummary.netPayable > 0, 'Net payable calculation computed');

  let cashierBlocked = false;
  try {
    paymentService.getSettlementSummary('th_2', 'CASHIER');
  } catch (err: any) {
    cashierBlocked = err.message.includes('Forbidden');
  }
  assert(cashierBlocked, 'Cashier role strictly blocked from settlement summaries');

  let checkerBlocked = false;
  try {
    paymentService.getSettlementSummary('th_2', 'TICKET_CHECKER');
  } catch (err: any) {
    checkerBlocked = err.message.includes('Forbidden');
  }
  assert(checkerBlocked, 'Ticket Checker role strictly blocked from settlement summaries');

  console.log(`>>> [Tests: Payment & Webhook Security] Passed ${passed}/${total} checks.\n`);
}

runPaymentWebhookTests().catch(err => {
  console.error(err);
  process.exit(1);
});
