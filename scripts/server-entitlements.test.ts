import assert from 'node:assert/strict';
import { createHmac } from 'node:crypto';

import { activePlanForExam, examFromProductName, planFromProductName } from '../server/entitlements';
import { parseLemonWebhook, verifyLemonSignature } from '../server/lemonsqueezy';

assert.equal(activePlanForExam([], 'sat'), 'free');
assert.equal(
  activePlanForExam(
    [{ plan: 'plus', examId: 'sat', validUntil: '2099-01-01T00:00:00Z', licenseKey: 'x' }],
    'sat',
  ),
  'plus',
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
    [{ plan: 'plus', examId: null, validUntil: '2099-01-01T00:00:00Z', licenseKey: 'x' }],
    'gmat',
  ),
  'plus',
);
assert.equal(
  activePlanForExam(
    [{ plan: 'pro', examId: 'sat', validUntil: '2099-01-01T00:00:00Z', licenseKey: 'x' }],
    'gmat',
  ),
  'pro',
);
assert.equal(
  activePlanForExam(
    [
      { plan: 'plus', examId: 'sat', validUntil: '2099-01-01T00:00:00Z', licenseKey: 'x' },
      { plan: 'org', examId: null, validUntil: '2099-01-01T00:00:00Z', licenseKey: 'y' },
    ],
    'sat',
  ),
  'org',
);
assert.equal(
  activePlanForExam(
    [{ plan: 'plus', examId: 'sat', validUntil: '2000-01-01T00:00:00Z', licenseKey: 'x' }],
    'sat',
  ),
  'free',
);

assert.equal(examFromProductName('Exam pass', 'SAT'), 'sat');
assert.equal(examFromProductName('GMAT Focus pass', null), 'gmat');
assert.equal(examFromProductName('satisfaction bundle'), undefined);
assert.equal(planFromProductName('Pro bundle', null).plan, 'pro');
assert.equal(planFromProductName('Energy', '15').energy, 15);
assert.equal(planFromProductName('Organization Team', '10 seats').seats, 10);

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
assert.equal(grant!.plan, 'plus');
assert.equal(grant!.licenseKey, 'AAAA-BBBB-CCCC-DDDD');

const proBody = JSON.stringify({
  meta: { event_name: 'subscription_created' },
  data: {
    id: 'evt_pro',
    attributes: {
      user_email: 'pro@example.com',
      created_at: '2026-11-01T00:00:00Z',
      product_name: 'Pro annual',
      variant_name: 'All exams',
    },
  },
});
const proGrant = parseLemonWebhook(proBody);
assert.equal(proGrant!.plan, 'pro');

const secret = 'whsec_test';
const sig = createHmac('sha256', secret).update(body).digest('hex');
assert.equal(verifyLemonSignature(body, sig, secret), true);
assert.equal(verifyLemonSignature(body, 'bad', secret), false);
assert.equal(verifyLemonSignature(body, null, secret), false);

console.log('server entitlement checks passed');
