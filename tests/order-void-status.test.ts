import { describe, test } from 'node:test';
import assert from 'node:assert';
import { CHECKOUT_ORDER_STATUS, PAYMENT_STATUS, isValidPaymentStateTransition } from '../lib/payments/domain.ts';

describe('Plan 0.2: VOID order status', () => {
  test('VOID is an order status', () => {
    assert.strictEqual(CHECKOUT_ORDER_STATUS.VOID, 'VOID');
  });

  test('no transition leaves VOID (a webhook cannot complete, fail or reverse a voided order)', () => {
    for (const next of [...Object.values(PAYMENT_STATUS), CHECKOUT_ORDER_STATUS.EXPIRED]) {
      assert.strictEqual(isValidPaymentStateTransition('VOID', next), false, `VOID -> ${next}`);
    }
    assert.strictEqual(isValidPaymentStateTransition('VOID', 'VOID'), true);
  });

  test('existing transitions are unchanged', () => {
    assert.strictEqual(isValidPaymentStateTransition('PENDING', 'COMPLETED'), true);
    assert.strictEqual(isValidPaymentStateTransition('COMPLETED', 'REVERSED'), true);
    assert.strictEqual(isValidPaymentStateTransition('REVERSED', 'COMPLETED'), false);
  });
});
