import assert from 'node:assert/strict';
import { test } from 'node:test';
import { acceptPrices, cartKey, decodeCart, emptyCart, encodeCart, removeItem, selectItem, summarizeCart } from '../src/core/cart/cart.ts';

const catalog = new Map([['papas', { name: 'Papas', available: true, priceCents: 199 }]]);
const item = { productId: 'papas', quantity: 1, note: ' Sin sal ' };

test('cálculos exactos y agrupación por observación normalizada', () => {
  let state = selectItem(emptyCart(), { ...item, quantity: 2 }, catalog)!;
  state = selectItem(state, item, catalog)!;
  assert.equal(summarizeCart(state, catalog).subtotal, 597);
  assert.equal(state.lines.length, 1);
  assert.equal(state.lines[0]!.note, 'Sin sal');
  state = selectItem(state, { ...item, note: 'Con sal' }, catalog)!;
  assert.equal(state.lines.length, 2);
  state = selectItem(state, { ...item, lineId: state.lines[1]!.lineId, quantity: 2 }, catalog)!;
  assert.equal(state.lines[0]!.quantity, 5);
  assert.equal(removeItem(state, state.lines[0]!.lineId).lines.length, 0);
});

test('rechaza cantidades incorrectas, agotados y sumas fuera de límite', () => {
  for (const quantity of [-1, 0, 1.5, 100]) assert.equal(selectItem(emptyCart(), { ...item, quantity }, catalog), undefined);
  assert.equal(selectItem(emptyCart(), item, new Map()), undefined);
  const full = selectItem(emptyCart(), { ...item, quantity: 99 }, catalog)!;
  assert.equal(selectItem(full, item, catalog), undefined);
});

test('persistencia versionada, aislamiento, datos corruptos y reconciliación', () => {
  const original = selectItem(emptyCart(), item, catalog)!;
  const stored = encodeCart(original, 'demo');
  assert.deepEqual(decodeCart(stored, 'demo'), original);
  assert.throws(() => decodeCart(stored, 'segundo'));
  assert.throws(() => decodeCart('!', 'demo'));
  assert.notEqual(cartKey('demo'), cartKey('segundo'));
  const current = new Map([['papas', { name: 'Papas', available: true, priceCents: 210 }]]);
  const updated = summarizeCart(original, current);
  assert.equal(updated.subtotal, 210);
  assert.equal(updated.priceChanged, true);
  assert.equal(updated.ready, false);
  assert.equal(summarizeCart(acceptPrices(original, current), current).ready, true);
  assert.equal(summarizeCart(original, new Map()).unavailable, true);
});
