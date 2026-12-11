import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { configFiles, validateClient } from '../src/core/config/validate.ts';

function source() {
  return Object.fromEntries(configFiles.map(file => [
    file, JSON.parse(readFileSync(new URL(`../src/clients/demo/${file}.json`, import.meta.url), 'utf8')),
  ]));
}

test('configuración válida y diagnóstico por cliente, archivo y campo', () => {
  const data = source();
  assert.equal(validateClient('demo', data, () => true).business.slug, 'demo');
  data['menu'].products[0].priceCents = -1;
  assert.throws(() => validateClient('demo', data, () => true), /demo\/menu\.json.*products\.0\.priceCents/);
});

test('reglas cruzadas, referencias e imágenes', () => {
  const data = source();
  data['settings'].prices = false;
  assert.throws(() => validateClient('demo', data, () => true), /demo\/settings\.json.*prices/);
  data['settings'].prices = true;
  data['menu'].products[0].categoryId = 'inexistente';
  assert.throws(() => validateClient('demo', data, () => true), /menu\.json.*categoryId/);
  const missing = source();
  missing['business'].cover = 'images/inexistente.webp';
  assert.throws(() => validateClient('demo', missing, () => false), /business\.json.*cover/);
});
