import { expect, test } from '@playwright/test';
import type { AxeResults } from 'axe-core';

test('catálogo estático, búsqueda y navegación por categorías', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', error => errors.push(error.message));
  page.on('console', entry => { if (entry.type() === 'error') errors.push(entry.text()); });
  page.on('response', response => { if (response.status() >= 400) errors.push(response.url()); });
  await page.goto('./');
  const menu = page.locator('.menu-page');
  await page.getByRole('link', { name: 'Modo oscuro' }).click();
  await expect(menu).toHaveCSS('background-color', 'rgb(23, 26, 23)');
  await page.goBack();
  await page.getByRole('link', { name: 'Modo claro' }).click();
  await expect(page).toHaveURL(/\/demo\/\?tema=claro$/);
  const theme = page.getByRole('button', { name: 'Modo oscuro' });
  await expect(theme).toHaveAttribute('aria-pressed', 'false');
  await theme.click();
  await expect(menu).toHaveCSS('background-color', 'rgb(23, 26, 23)');
  await page.reload();
  await expect(theme).toHaveAttribute('aria-pressed', 'true');
  await theme.click();
  await expect(menu).toHaveCSS('background-color', 'rgb(248, 247, 244)');
  await expect(page.locator('[data-product]')).toHaveCount(13);
  await expect(page.locator('.cover img')).toHaveAttribute('srcset', /480w/);
  await expect.poll(() => page.locator('.cover img').evaluate((image: HTMLImageElement) => image.naturalWidth)).toBeGreaterThan(0);
  await expect(page.locator('[data-product=agua] .food-placeholder')).toBeVisible();
  await expect(page.locator('[data-add-product=camarones]')).toBeDisabled();

  const nextPromotion = page.locator('[data-promo-step="1"]');
  if (await nextPromotion.isVisible()) {
    await nextPromotion.click();
    await expect.poll(() => page.locator('[data-promo-track]').evaluate(track => track.scrollLeft)).toBeGreaterThan(0);
  }
  const category = page.locator('[href="#categoria-carta"]');
  await category.click();
  await expect(category).toHaveAttribute('aria-current', 'location');
  expect(await page.locator('#categoria-carta').evaluate(heading => heading.getBoundingClientRect().top)).toBeGreaterThan(55);

  const search = page.getByRole('searchbox', { name: 'Buscar en el menú' });
  await search.fill('SANDWICH');
  await expect(page.locator('[data-product]:visible')).toHaveCount(1);
  await expect(page.locator('[data-product=sandwich]')).toBeVisible();
  await search.fill('CHOCOLATE');
  await expect(page.locator('[data-product=brownie]')).toBeVisible();
  await search.fill('sin coincidencias 8294');
  await expect(page.getByText('Sin resultados')).toBeVisible();
  await page.locator('[data-reset-search]').click();
  await expect(page.locator('[data-product]:visible')).toHaveCount(13);
  await page.locator('[data-product=papas] img').evaluate(image => image.dispatchEvent(new Event('error')));
  await expect(page.locator('[data-product=papas] .food-placeholder')).toBeVisible();
  expect(errors).toEqual([]);
});

test('detalle accesible, cantidades y carrito persistente', async ({ page }) => {
  await page.goto('./demo/');
  const opener = page.locator('[data-product=papas] [data-open-product]');
  const dialog = page.locator('#product-dialog');
  await opener.press('Enter');
  await expect(dialog.getByRole('heading')).toBeFocused();
  expect(await page.evaluate(() => getComputedStyle(document.documentElement).overflow)).toBe('hidden');
  const quantity = dialog.locator('#product-quantity');
  await quantity.fill('1.5');
  await expect(quantity).toHaveAttribute('aria-invalid', 'true');
  await dialog.locator('[data-submit-product]').click();
  await expect(quantity).toBeFocused();
  await quantity.fill('3');
  await dialog.locator('#product-note').fill('Sin sal');
  await dialog.locator('[data-submit-product]').click();
  await expect(dialog).toBeHidden();
  await expect(opener).toBeFocused();
  expect(await page.evaluate(() => getComputedStyle(document.documentElement).overflow)).toBe('visible');

  await page.reload();
  const mobile = page.viewportSize()!.width < 1120;
  if (mobile) await page.locator('[data-cart-bar]').click();
  const cart = page.locator(mobile ? '#cart-dialog' : '[data-cart-sidebar]');
  await expect(cart.locator('[data-cart-total]')).toContainText('5,97');
  await expect(cart.getByText('Sin sal')).toBeVisible();
  await cart.getByRole('button', { name: 'Editar Papas crujientes' }).click();
  await expect(quantity).toHaveValue('3');
  await quantity.fill('2');
  await dialog.locator('[data-submit-product]').click();
  await expect(cart.locator('[data-cart-total]')).toContainText('3,98');
  await expect(cart.getByRole('button', { name: 'Editar Papas crujientes' })).toBeFocused();
  await cart.locator('[data-clear-cart]').click();
  await page.locator('#clear-cart-dialog [data-close-dialog]').first().click();
  await expect(cart.locator('[data-line-id]')).toHaveCount(1);
  await cart.locator('[data-clear-cart]').click();
  await page.locator('[data-confirm-clear]').click();
  await expect(cart.getByText('Tu pedido está vacío')).toBeVisible();
  await expect(cart.getByRole('button', { name: 'Ver menú' })).toBeFocused();
});

test('checkout por QR, domicilio, retiro y mensaje precargado en WhatsApp', async ({ page }) => {
  await page.goto('./demo/?mesa=05');
  await page.locator('[data-add-product=papas]').click();
  const mobile = page.viewportSize()!.width < 1120;
  if (mobile) await page.locator('[data-cart-bar]').click();
  const cart = page.locator(mobile ? '#cart-dialog' : '[data-cart-sidebar]');
  const checkoutOpener = cart.locator('[data-cart-continue]');
  await checkoutOpener.click();
  const checkout = page.locator('#checkout-dialog');
  const review = checkout.locator('[data-review-order]');
  const message = checkout.locator('#order-message');
  const back = checkout.locator('[data-back-checkout]');
  await expect(checkout.locator('[value=table]')).toBeChecked();
  await expect(checkout.locator('#checkout-table')).toHaveValue('05');
  await review.click();
  await expect(checkout.getByLabel('Nombre', { exact: true })).toBeFocused();
  await checkout.locator('#checkout-name').fill('Inés & Sol');
  await checkout.locator('#checkout-table').fill('@05');
  await review.click();
  await expect(checkout.locator('#checkout-table-error')).toBeVisible();
  await checkout.locator('#checkout-table').fill('05');
  await review.click();
  await expect(message).toHaveValue(/Mesa: 05/);
  await expect(checkout.locator('[data-copy-order]')).toBeHidden();
  const send = checkout.getByRole('link', { name: 'Abrir WhatsApp' });
  await expect(send).toBeVisible();
  const chat = new URL((await send.getAttribute('href'))!);
  expect(chat.origin + chat.pathname).toBe('https://wa.me/593999122191');
  expect(chat.searchParams.get('text')).toBe(await message.inputValue());

  await back.click();
  await checkout.getByLabel('Domicilio').check();
  await review.click();
  await expect(checkout.locator('#checkout-address')).toBeFocused();
  await checkout.locator('#checkout-address').fill('Calle 4 #23');
  await checkout.locator('#checkout-reference').fill('Puerta roja');
  await review.click();
  await expect(message).toHaveValue(/Calle 4 #23[\s\S]*Total final: Por confirmar/);
  expect(await message.inputValue()).not.toContain('Mesa:');
  await back.click();
  await checkout.getByLabel('Retiro').check();
  await expect(checkout.locator('#checkout-address')).toBeHidden();
  await review.click();
  await expect(message).toHaveValue(/hora de retiro/);
  expect(await message.inputValue()).not.toMatch(/Calle 4|Puerta roja|Mesa:/);
  await page.keyboard.press('Escape');
  await expect(checkoutOpener).toBeFocused();
  const saved = await page.evaluate(() => localStorage.getItem('menus:v1:demo:cart'));
  expect(saved).toContain('"productId":"papas"');
  expect(saved).not.toMatch(/Calle 4|Puerta roja|Inés/);
});

test('matriz responsive, teclado, texto ampliado y accesibilidad', async ({ page }, testInfo) => {
  test.skip(testInfo.project.name !== 'chrome', 'Matriz completa de anchos y axe en Chrome');
  test.setTimeout(60_000);
  await page.setViewportSize({ width: 320, height: 840 });
  await page.goto('./demo/');
  await page.keyboard.press('Tab');
  await expect(page.getByRole('link', { name: 'Saltar al catálogo' })).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(page.locator('#catalogo')).toBeFocused();

  for (const width of [320, 375, 390, 768, 1024, 1440, 1920]) {
    await page.setViewportSize({ width, height: 840 });
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(width);
  }
  await page.setViewportSize({ width: 390, height: 840 });
  await page.addScriptTag({ path: 'node_modules/axe-core/axe.min.js' });
  const verifyAxe = () => page.evaluate(async () => {
    const { violations } = await (window as unknown as { axe: { run: () => Promise<AxeResults> } }).axe.run();
    return violations.map(violation => ({ id: violation.id, nodes: violation.nodes.map(node => node.target) }));
  });
  expect(await verifyAxe()).toEqual([]);
  const opener = page.locator('[data-product=papas] [data-open-product]');
  await opener.press('Enter');
  expect(await verifyAxe()).toEqual([]);
  await page.keyboard.press('Escape');
  await page.evaluate(() => { document.documentElement.style.fontSize = '200%'; });
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(390);
  await page.setViewportSize({ width: 390, height: 320 });
  await opener.press('Enter');
  await expect.poll(async () => {
    const action = await page.locator('[data-submit-product]').boundingBox();
    return action ? action.y + action.height : Infinity;
  }).toBeLessThanOrEqual(320);
});

test('catálogo legible sin JavaScript y carrito resiliente', async ({ page, browser }, testInfo) => {
  test.skip(testInfo.project.name !== 'chrome', 'Almacenamiento bloqueado y HTML puro en Chrome');
  await page.goto('./demo/');
  await page.evaluate(() => localStorage.setItem('menus:v1:demo:cart', '{'));
  await page.reload();
  await expect(page.locator('[data-storage-warning]')).toBeVisible();
  await page.locator('[data-add-product=papas]').click();
  await expect(page.locator('[data-cart-sidebar] [data-cart-count]')).toHaveText('1');

  const blocked = await browser.newPage();
  await blocked.addInitScript(() => Object.defineProperty(window, 'localStorage', { get() { throw new Error('Bloqueado'); } }));
  await blocked.goto(page.url());
  await expect(blocked.locator('[data-storage-warning]')).toBeVisible();
  await blocked.locator('[data-add-product=papas]').click();
  await expect(blocked.locator('[data-cart-sidebar] [data-cart-count]')).toHaveText('1');
  await blocked.close();

  const noJs = await browser.newPage({ javaScriptEnabled: false });
  await noJs.goto(page.url());
  await expect(noJs.getByText(/Activa JavaScript para preparar/)).toBeVisible();
  await expect(noJs.locator('[data-product]')).toHaveCount(13);
  await expect(noJs.locator('[data-cart-bar]')).toBeHidden();
  await noJs.close();
});
