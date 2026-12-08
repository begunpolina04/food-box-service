const { test } = require('node:test');
const assert = require('node:assert/strict');
const { upcomingDelivery, presentOrder } = require('../data/deliverySchedule');

test('next selected weekday is in the future (including same weekday)', () => {
  const tuesday = new Date('2026-12-08T12:00:00Z');
  assert.equal(upcomingDelivery(2, tuesday), '2026-12-15');
  assert.equal(upcomingDelivery(3, tuesday), '2026-12-09');
  assert.equal(upcomingDelivery(1, tuesday), '2026-12-14');
});

test('date computation handles the year boundary', () => {
  assert.equal(upcomingDelivery(1, new Date('2026-12-31T12:00:00Z')), '2027-01-04');
  assert.equal(upcomingDelivery(0), null);
});

test('paused or unavailable subscriptions have no upcoming delivery date', () => {
  const record = (paused, isActive) => ({ toJSON: () => ({ deliveryDay: 3, paused, plan: { isActive }, skippedDelivery: null }) });
  assert.equal(presentOrder(record(true, true)).nextDeliveryDate, null);
  assert.equal(presentOrder(record(false, false)).nextDeliveryDate, null);
});
