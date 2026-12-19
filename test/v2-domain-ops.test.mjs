import test from 'node:test';
import assert from 'node:assert/strict';
import { compareRfqQuotesV2 } from '../lib/v2-domain-ops.js';

test('compareRfqQuotesV2 normalizes landed cost and ranks vendors deterministically', () => {
  const res = compareRfqQuotesV2(
    [
      { vendorId: 'V-A', unitPriceText: '100.00', quantity: 10, freightText: '200.00', leadTimeDays: 10 },
      { vendorId: 'V-B', unitPriceText: '95.00', quantity: 10, freightText: '50.00', leadTimeDays: 5 },
    ],
    {
      snapshotId: 'rfq-2026',
      effectiveFrom: '2026-01-01',
      effectiveTo: '2026-12-31',
      priceWeightBps: 7000,
      leadTimeWeightBps: 3000,
    },
    '2026-06-01',
  );
  assert.equal(res.schemaVersion, 'DomainResult/v1');
  assert.equal(res.data[0]?.vendorId, 'V-B');
  assert.equal(res.data[0]?.landedTotalFormatted, '1000.00');
  assert.equal(res.data[0]?.compositeScoreBps, 10000);
});
