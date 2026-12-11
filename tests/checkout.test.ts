import assert from 'node:assert/strict';
import { test } from 'node:test';
import { tableFromUrl, validateOrder } from '../src/core/checkout/order.ts';
import { openingStatus } from '../src/core/hours/status.ts';
import { orderMessage, whatsappLink } from '../src/integrations/whatsapp.ts';
import type { Hours } from '../src/types/menu.ts';

const fields = { name: ' Inés ', address: 'Calle #4 & 5', reference: '', table: '05', note: '¡Gracias! 😋' };

test('modalidades exigen los campos aplicables, mesa QR conserva ceros', () => {
  assert.equal(validateOrder('delivery', { ...fields, name: '', address: '' }).data, undefined);
  assert.ok(validateOrder('delivery', fields).data);
  assert.ok(validateOrder('pickup', { ...fields, address: '', table: '' }).data);
  assert.equal(validateOrder('table', { ...fields, table: '@05' }).data, undefined);
  assert.equal(validateOrder('table', fields).data?.method, 'table');
  assert.equal(tableFromUrl('?mesa=05'), '05');
  assert.equal(tableFromUrl('?mesa=00000000000'), undefined);
  assert.equal(tableFromUrl('?mesa=%3C05%3E'), undefined);
});

test('mensaje reversible, únicamente datos de la modalidad, sin costo de envío inventado', () => {
  const items = [{ name: 'Hamburguesa', quantity: 1, note: 'Queso & ají #2', subtotal: 550 }];
  const money = (cents: number) => `USD ${(cents / 100).toFixed(2)}`;
  const delivery = orderMessage(validateOrder('delivery', fields).data!, items, 550, money);
  assert.match(delivery, /Dirección: Calle #4 & 5/);
  assert.match(delivery, /Envío: Por confirmar\nTotal final: Por confirmar/);
  assert.doesNotMatch(delivery, /Mesa:|Referencia:/);
  const table = orderMessage(validateOrder('table', fields).data!, items, 550, money);
  assert.match(table, /Mesa: 05/);
  assert.doesNotMatch(table, /Dirección:|Envío:/);
  const pickup = orderMessage(validateOrder('pickup', fields).data!, items, 550, money);
  assert.match(pickup, /hora de retiro/);
  assert.doesNotMatch(pickup, /Dirección:|Mesa:/);
  const reservedTestNumber = '12025550123';
  assert.equal(new URL(whatsappLink(reservedTestNumber, delivery)!.url).searchParams.get('text'), delivery);
  assert.equal(whatsappLink(reservedTestNumber, delivery.repeat(100))?.manual, true);
  assert.equal(whatsappLink('+12025550123', delivery), undefined);
  assert.equal(whatsappLink(undefined, delivery), undefined);
});

test('estado operativo usa Guayaquil, franjas múltiples y cruces de medianoche', () => {
  const hours: Hours = [[{ start: '12:00', end: '14:00' }, { start: '20:00', end: '02:00' }], [], [], [], [], [], []];
  const status = openingStatus(hours, 'America/Guayaquil')!;
  assert.equal(status(new Date('2026-12-07T17:00:00Z')), true);
  assert.equal(status(new Date('2026-12-07T19:00:00Z')), false);
  assert.equal(status(new Date('2026-12-08T06:59:00Z')), true);
  assert.equal(status(new Date('2026-12-08T07:00:00Z')), false);
  assert.equal(status(new Date('2026-12-09T06:00:00Z')), false);
  assert.equal(openingStatus(undefined, 'America/Guayaquil'), undefined);
});
