import test from 'node:test';
import assert from 'node:assert/strict';
import {
  filterOrders,
  orderCounts,
  componentUnits,
  availablePacks,
} from '../src/order-utils.js';
const rows = [
  {
    number: 'BN-1',
    status: 'PLACED',
    customer: { name: 'Example', phone: '1234567890' },
    createdAt: new Date(2026, 11, 1, 23, 50).toISOString(),
  },
  {
    number: 'BN-2',
    status: 'DELIVERED',
    customer: { name: 'Other' },
    createdAt: new Date(2026, 11, 2, 0, 5).toISOString(),
  },
];
test('status, search and inclusive local date filter', () => {
  assert.deepEqual(
    filterOrders(rows, {
      status: 'PLACED',
      query: 'example',
      from: '2026-12-01',
      to: '2026-12-01',
    }),
    [rows[0]]
  );
  assert.deepEqual(filterOrders(rows, { to: '2026-12-01' }), [rows[0]]);
});
test('status counts include missing states as zero', () =>
  assert.deepEqual(orderCounts(rows), {
    all: 2,
    PLACED: 1,
    CONFIRMED: 0,
    DELIVERED: 1,
    CANCELLED: 0,
  }));
test('combo quantity represents total items required', () =>
  assert.equal(componentUnits({ quantity: 2 }, { quantity: 3 }), 6));
const part = {
  active: true,
  productStatus: 'active',
  categoryActive: true,
  stock: 30,
  quantity: 2,
  price: 12000,
};
test('shared combo availability is constrained by least available variant', () =>
  assert.equal(
    availablePacks([part, { ...part, stock: 12, quantity: 1 }]),
    12
  ));
test('inactive, invalid and missing components cannot be purchased', () => {
  for (const patch of [
    { active: false },
    { categoryActive: false },
    { quantity: 0 },
    { price: 0 },
    { productStatus: 'draft' },
  ])
    assert.equal(availablePacks([{ ...part, ...patch }]), 0);
  assert.equal(availablePacks([]), 0);
});
