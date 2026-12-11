import { expect, test } from '@playwright/test';
import { cpSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { resolve, dirname, join } from 'node:path';
import type { Client } from '../../src/types/menu.ts';

function demoConfig<K extends keyof Client>(file: K): Client[K] {
  return JSON.parse(readFileSync(resolve('src', 'clients', 'demo', `${file}.json`), 'utf8')) as Client[K];
}

test('segundo cliente aislado, parametrización y reconciliación', async ({ page }, testInfo) => {
  test.skip(testInfo.project.name !== 'chrome', 'La configuración temporal se verifica una vez en Chrome');
  const slug = 'prueba-reutilizacion';
  const clients = resolve('src', 'clients');
  const directory = resolve(clients, slug);
  if (dirname(directory) !== clients) throw new Error('Ruta de prueba inválida');
  mkdirSync(directory);
  const write = (file: keyof Client, data: Client[keyof Client]) => writeFileSync(join(directory, `${file}.json`), JSON.stringify(data));
  try {
    const business = demoConfig('business');
    business.slug = slug;
    business.address = 'Dirección de prueba';
    business.mapUrl = 'https://example.com/';
    business.hours = [[{ start: '12:00', end: '14:00' }], [], [], [], [], [], []];
    const theme = { ...demoConfig('theme'), mode: 'dark', layout: 'list' } as const;
    const settings: Client['settings'] = {
      ...demoConfig('settings'), promotionFormat: 'banner', notes: false,
      methods: { delivery: false, pickup: true, table: false }, tableQr: false,
    };
    const menu = demoConfig('menu');
    cpSync(join(clients, 'demo', 'images'), join(directory, 'images'), { recursive: true });
    write('business', business); write('theme', theme); write('menu', menu); write('settings', settings);

    await page.setViewportSize({ width: 1440, height: 900 });
    const other = `./${slug}/?mesa=05`;
    await expect.poll(async () => (await page.request.get(other)).status()).toBe(200);
    await page.goto('./demo/');
    await page.locator('[data-add-product=papas]').click();
    const sidebar = page.locator('[data-cart-sidebar]');
    await expect(sidebar.locator('[data-cart-count]')).toHaveText('1');

    await page.clock.setFixedTime(new Date('2026-12-07T17:15:00Z'));
    await page.goto(other);
    await expect(page.locator('[data-theme=dark][data-layout=list]')).toBeVisible();
    await expect(page.locator('[data-promo-track] .promotion-card')).toHaveCount(1);
    await expect(page.locator('[data-business-status]')).toHaveText('Abierto ahora');
    await expect(page.locator('.business-location a')).toHaveAttribute('href', 'https://example.com/');
    await expect(sidebar.locator('[data-cart-empty]')).toBeVisible();

    await page.locator('[data-product=papas] [data-open-product]').click();
    await expect(page.locator('#product-note')).toHaveCount(0);
    await page.locator('[data-submit-product]').click();
    await page.locator('[data-add-product=hamburguesa]').click();
    await sidebar.locator('[data-cart-continue]').click();
    await expect(page.locator('#checkout-form input[name=method]')).toHaveCount(1);
    await expect(page.locator('[value=pickup]')).toBeChecked();
    await expect(page.locator('#checkout-table, #checkout-note')).toHaveCount(0);

    await page.goto('about:blank');
    menu.products.find(product => product.id === 'papas')!.priceCents = 210;
    menu.products.find(product => product.id === 'hamburguesa')!.available = false;
    write('menu', menu);
    await expect.poll(async () => (await (await page.request.get(other)).text()).includes('data-price="210"')).toBe(true);
    await page.goto(other);
    const total = sidebar.locator('[data-cart-total]');
    await expect(total).toContainText('2,10');
    await expect(sidebar.locator('[data-cart-continue]')).toBeDisabled();
    await expect(sidebar.locator('[data-unavailable]')).toBeVisible();
    await sidebar.locator('[data-accept-prices]').click();
    await sidebar.locator('[data-line-id]').filter({ has: page.locator('[data-line-unavailable]:visible') }).locator('[data-remove-line]').click();
    await page.clock.setFixedTime(new Date('2026-12-07T19:15:00Z'));
    await page.reload();
    await expect(page.locator('[data-business-status]')).toHaveText('Cerrado ahora');
    await sidebar.locator('[data-cart-continue]').click();
    await expect(page.locator('#checkout-form [data-closed-warning]')).toBeVisible();

    await page.goto('./demo/');
    await expect(total).toContainText('1,99');
    await page.goto('about:blank');
    write('settings', { ...settings, mode: 'informative', search: false, photos: false, prices: false, promotions: false, location: false, hours: false });
    await expect.poll(async () => (await (await page.request.get(other)).text()).includes('data-cart-sidebar')).toBe(false);
    await page.goto(other);
    await expect(page.locator('#checkout-dialog, #cart-dialog, [data-search-panel], [data-business-status], [data-promotions], .product-card img')).toHaveCount(0);
    await page.locator('[data-product=papas] [data-open-product]').click();
    await expect(page.locator('#product-dialog')).toBeVisible();
    await expect(page.locator('[data-detail-price], [data-submit-product]')).toHaveCount(0);

    await page.goto('about:blank');
    write('settings', { ...settings, prices: false });
    await expect.poll(async () => (await page.request.get(other)).status()).toBe(500);
    const validation = spawnSync(process.execPath, ['scripts/validate.ts'], { encoding: 'utf8' });
    expect(validation.status).toBe(1);
    expect(validation.stderr).toContain(`${slug}/settings.json`);
  } finally {
    rmSync(directory, { recursive: true });
  }
});
