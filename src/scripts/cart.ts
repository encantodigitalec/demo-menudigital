import { acceptPrices, cartKey, decodeCart, emptyCart, encodeCart, removeItem, selectItem, summarizeCart } from '../core/cart/cart.ts';
import { openDialog } from './dialog.ts';
import type { initProducts, DisplayProduct, ProductSelection } from './products.ts';

export function initCart(
  root: HTMLElement, products: ReadonlyMap<string, DisplayProduct>, formatMoney: (cents: number) => string,
  detail: ReturnType<typeof initProducts>,
) {
  const slug = root.dataset['slug']!;
  const key = cartKey(slug);
  const warning = root.querySelector<HTMLElement>('[data-storage-warning]')!;
  const bar = root.querySelector<HTMLButtonElement>('[data-cart-bar]')!;
  const status = root.querySelector<HTMLElement>('[data-cart-status]')!;
  const panel = root.querySelector<HTMLDialogElement>('#cart-dialog')!;
  const productDialog = root.querySelector<HTMLDialogElement>('#product-dialog')!;
  const clearDialog = root.querySelector<HTMLDialogElement>('#clear-cart-dialog')!;
  const confirm = clearDialog.querySelector<HTMLButtonElement>('[data-confirm-clear]')!;
  const template = root.querySelector<HTMLTemplateElement>('[data-cart-item-template]')!;
  const page = root.closest<HTMLElement>('.menu-page')!;
  const summaryRoots = Array.from(root.querySelectorAll<HTMLElement>('[data-cart-summary]'));
  let state = emptyCart();

  try { state = decodeCart(localStorage.getItem(key), slug); }
  catch { warning.hidden = false; }

  function summarize() { return summarizeCart(state, products); }

  function focusSummary(summary: HTMLElement) {
    const target = Array.from(summary.querySelectorAll<HTMLElement>('[data-cart-menu], [data-cart-continue]:not(:disabled)'))
      .find(entry => entry.getClientRects().length);
    if (target) target.focus({ preventScroll: true });
    else if (panel.open) panel.querySelector<HTMLElement>('h2')?.focus({ preventScroll: true });
    else root.querySelector<HTMLElement>('#catalogo')?.focus({ preventScroll: true });
  }

  function render() {
    const cart = summarize();
    const hasProducts = cart.count > 0;
    bar.hidden = !hasProducts;
    page.classList.toggle('has-cart', hasProducts);
    for (const count of root.querySelectorAll<HTMLElement>('[data-cart-count]')) {
      count.textContent = count.closest('[data-cart-bar]') ? `${cart.count} ${cart.count === 1 ? 'producto' : 'productos'}` : String(cart.count);
      count.hidden = !hasProducts;
    }
    for (const total of root.querySelectorAll<HTMLElement>('[data-cart-total]')) total.textContent = formatMoney(cart.subtotal);

    for (const summary of summaryRoots) {
      summary.querySelector<HTMLElement>('[data-cart-empty]')!.hidden = hasProducts;
      summary.querySelector<HTMLElement>('[data-cart-populated]')!.hidden = !hasProducts;
      summary.querySelector<HTMLElement>('[data-unavailable]')!.hidden = !cart.unavailable;
      summary.querySelector<HTMLElement>('[data-changed-prices]')!.hidden = !cart.priceChanged;
      summary.querySelector<HTMLButtonElement>('[data-cart-continue]')!.disabled = !cart.ready;
      const list = summary.querySelector('[data-cart-lines]')!;
      list.replaceChildren(...cart.lines.map(line => {
        const row = template.content.firstElementChild!.cloneNode(true) as HTMLElement;
        const name = line.product?.name ?? 'Producto retirado';
        row.dataset['lineId'] = line.lineId;
        row.querySelector('[data-line-name]')!.textContent = name;
        row.querySelector('[data-line-quantity]')!.textContent = `× ${line.quantity}`;
        const subtotal = row.querySelector<HTMLElement>('[data-line-subtotal]')!;
        subtotal.textContent = formatMoney(line.subtotal);
        subtotal.hidden = !line.available;
        const note = row.querySelector<HTMLElement>('[data-line-note]')!;
        note.textContent = line.note;
        note.hidden = !line.note;
        row.querySelector<HTMLElement>('[data-line-unavailable]')!.hidden = line.available;
        const edit = row.querySelector<HTMLButtonElement>('[data-edit-line]')!;
        edit.hidden = !line.available;
        edit.setAttribute('aria-label', `Editar ${name}`);
        const remove = row.querySelector<HTMLButtonElement>('[data-remove-line]')!;
        remove.setAttribute('aria-label', `Eliminar ${name}`);
        return row;
      }));
    }
  }

  function commit(next: typeof state, announcement: string) {
    state = next;
    try { localStorage.setItem(key, encodeCart(state, slug)); }
    catch { warning.hidden = false; }
    render();
    status.textContent = announcement;
  }

  bar.addEventListener('click', () => openDialog(panel, bar));
  for (const button of root.querySelectorAll<HTMLButtonElement>('[data-cart-menu]')) button.disabled = false;
  for (const summary of summaryRoots) summary.addEventListener('click', event => {
    const button = (event.target as Element).closest<HTMLButtonElement>('button');
    if (!button) return;
    const line = state.lines.find(entry => entry.lineId === button.closest<HTMLElement>('[data-line-id]')?.dataset['lineId']);
    if (button.matches('[data-edit-line]') && line) detail.open(line.productId, button, line);
    if (button.matches('[data-remove-line]') && line) {
      const index = state.lines.indexOf(line);
      commit(removeItem(state, line.lineId), 'Producto eliminado del pedido.');
      const remaining = Array.from(summary.querySelectorAll<HTMLElement>('[data-remove-line]'));
      const target = remaining[Math.min(index, remaining.length - 1)];
      if (target) target.focus({ preventScroll: true });
      else focusSummary(summary);
    }
    if (button.matches('[data-accept-prices]')) {
      commit(acceptPrices(state, products), 'Precios actuales aceptados.');
      focusSummary(summary);
    }
    if (button.matches('[data-clear-cart]')) openDialog(clearDialog, button);
    if (button.matches('[data-cart-menu]')) {
      if (panel.open) panel.close();
      root.querySelector<HTMLElement>('#catalogo')?.focus();
    }
    if (button.matches('[data-cart-continue]') && summarize().ready) {
      root.dispatchEvent(new CustomEvent('menu:continue', { detail: button }));
    }
  });
  confirm.addEventListener('click', () => {
    commit(emptyCart(), 'Pedido vaciado.');
    const summary = panel.open ? summaryRoots[1]! : summaryRoots[0]!;
    clearDialog.addEventListener('close', () => focusSummary(summary), { once: true });
    clearDialog.close();
  });

  function select(selection: ProductSelection) {
    const next = selectItem(state, selection, products);
    if (!next) return false;
    const focusedSummary = summaryRoots.find(summary => summary.getClientRects().length && !summary.closest('dialog:not([open])'));
    commit(next, selection.lineId ? 'Producto actualizado.' : `Agregaste ${products.get(selection.productId)?.name} a tu pedido. ${next.lines.reduce((sum, line) => sum + line.quantity, 0)} en total.`);
    if (selection.lineId && focusedSummary) {
      const currentSummary = panel.open ? panel.querySelector<HTMLElement>('[data-cart-summary]')! : focusedSummary;
      const line = next.lines.find(entry => entry.productId === selection.productId && entry.note === selection.note);
      productDialog.addEventListener('close', () => {
        const edit = Array.from(currentSummary.querySelectorAll<HTMLButtonElement>('[data-edit-line]'))
          .find(button => button.closest<HTMLElement>('[data-line-id]')?.dataset['lineId'] === line?.lineId);
        if (edit) edit.focus({ preventScroll: true });
        else focusSummary(currentSummary);
      }, { once: true });
    }
    return true;
  }

  for (const add of root.querySelectorAll<HTMLButtonElement>('[data-add-product]')) {
    const product = products.get(add.dataset['addProduct']!);
    if (!product) continue;
    add.disabled = !product.available;
    add.addEventListener('click', () => {
      const accepted = select({ productId: product.id, quantity: 1, note: '' });
      if (!accepted) status.textContent = 'Alcanzaste el límite de unidades en este pedido.';
      else if (!matchMedia('(prefers-reduced-motion: reduce)').matches) {
        add.animate([{ transform: 'scale(.94)' }, { transform: 'scale(1)' }], { duration: 170 });
      }
    });
  }
  root.addEventListener('menu:selection', event => {
    if (!select((event as CustomEvent<ProductSelection>).detail)) event.preventDefault();
  });
  render();
  return { summarize };
}
