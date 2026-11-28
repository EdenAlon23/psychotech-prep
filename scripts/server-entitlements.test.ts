import assert from 'node:assert/strict';
import { createHmac } from 'node:crypto';

import { activePlanForExam, examFromProductName } from '../server/entitlements';
import { parseLemonWebhook, verifyLemonSignature } from '../server/lemonsqueezy';

assert.equal(activePlanForExam([], 'sat'), 'free');
assert.equal(
  activePlanForExam(
    [{ plan: 'pass', examId: 'sat', validUntil: '2099-01-01T00:00:00Z', licenseKey: 'x' }],
    'sat',
  ),
  'pass',
);
assert.equal(
  activePlanForExam(
    [{ plan: 'pass', examId: 'sat', validUntil: '2099-01-01T00:00:00Z', licenseKey: 'x' }],
    'gmat',
  ),
  'free',
);
assert.equal(
  activePlanForExam(
    [{ plan: 'pass', examId: null, validUntil: '2099-01-01T00:00:00Z', licenseKey: 'x' }],
    'gmat',
  ),
  'pass',
);
assert.equal(
  activePlanForExam(
    [{ plan: 'pass', examId: 'sat', validUntil: '2000-01-01T00:00:00Z', licenseKey: 'x' }],
    'sat',
  ),
  'free',
);

assert.equal(examFromProductName('Exam pass', 'SAT'), 'sat');
assert.equal(examFromProductName('GMAT Focus pass', null), 'gmat');
assert.equal(examFromProductName('satisfaction bundle'), undefined);

const body = JSON.stringify({
  meta: { event_name: 'license_key_created' },
  data: {
    id: 'evt_1',
    attributes: {
      user_email: 'buyer@example.com',
      key: 'AAAA-BBBB-CCCC-DDDD',
      created_at: '2026-11-01T00:00:00Z',
      product_name: 'Exam pass',
      variant_name: 'SAT',
    },
  },
});
const grant = parseLemonWebhook(body);
assert.ok(grant);
assert.equal(grant!.email, 'buyer@example.com');
assert.equal(grant!.examId, 'sat');
assert.equal(grant!.licenseKey, 'AAAA-BBBB-CCCC-DDDD');

const secret = 'whsec_test';
const sig = createHmac('sha256', secret).update(body).digest('hex');
assert.equal(verifyLemonSignature(body, sig, secret), true);
assert.equal(verifyLemonSignature(body, 'bad', secret), false);
assert.equal(verifyLemonSignature(body, null, secret), false);

console.log('server entitlement checks passed');
