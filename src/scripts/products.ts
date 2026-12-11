import { MAX_QUANTITY } from '../core/cart/limits.ts';
import { openDialog } from './dialog.ts';

export interface DisplayProduct {
  id: string;
  name: string;
  description: string;
  priceCents: number | undefined;
  available: boolean;
  photo: HTMLImageElement | null;
  card: HTMLElement;
}
export interface ProductSelection { productId: string; quantity: number; note: string; lineId?: string }
type FormatMoney = (cents: number) => string;

export function readProducts(root: HTMLElement) {
  const products = new Map<string, DisplayProduct>();
  for (const card of root.querySelectorAll<HTMLElement>('[data-product]')) {
    const id = card.dataset['product']!;
    products.set(id, {
      id, card,
      name: card.querySelector('[data-product-name]')!.textContent.trim(),
      description: card.querySelector('[data-product-description]')!.textContent.trim(),
      available: card.dataset['available'] === 'true',
      priceCents: card.dataset['price'] === undefined ? undefined : Number(card.dataset['price']),
      photo: card.querySelector('img'),
    });
  }
  return products;
}

export function initProducts(root: HTMLElement, products: ReadonlyMap<string, DisplayProduct>, formatMoney: FormatMoney) {
  const dialog = root.querySelector<HTMLDialogElement>('#product-dialog')!;
  const heading = dialog.querySelector<HTMLElement>('[data-dialog-title]')!;
  const description = dialog.querySelector<HTMLElement>('[data-detail-description]')!;
  const price = dialog.querySelector<HTMLElement>('[data-detail-price]');
  const sold = dialog.querySelector<HTMLElement>('[data-detail-sold]')!;
  const image = dialog.querySelector<HTMLImageElement>('[data-detail-image]');
  const placeholder = dialog.querySelector<HTMLElement>('.food-placeholder');
  const form = dialog.querySelector<HTMLFormElement>('#product-form');
  const quantity = form?.querySelector<HTMLInputElement>('#product-quantity');
  const quantityError = form?.querySelector<HTMLElement>('#product-quantity-error');
  const note = form?.querySelector<HTMLTextAreaElement>('#product-note');
  const error = form?.querySelector<HTMLElement>('[data-product-error]');
  const submit = dialog.querySelector<HTMLButtonElement>('[data-submit-product]');
  const back = dialog.querySelector<HTMLButtonElement>('[data-detail-back]')!;
  const steps = Array.from(dialog.querySelectorAll<HTMLButtonElement>('[data-quantity-step]'));
  let current: DisplayProduct | undefined;
  let editing: string | undefined;

  function showError(message: string) {
    if (!error) return;
    error.textContent = message;
    error.hidden = !message;
  }

  function updateQuantity() {
    if (!quantity || !quantityError || !submit || current?.priceCents === undefined) return;
    const count = quantity.valueAsNumber;
    const valid = quantity.validity.valid;
    quantityError.hidden = valid;
    quantity.setAttribute('aria-invalid', String(!valid));
    submit.textContent = valid ? `${editing ? 'Guardar' : 'Agregar'} · ${formatMoney(current.priceCents * count)}` : 'Revisar cantidad';
    for (const step of steps) {
      const direction = Number(step.dataset['quantityStep']);
      step.disabled = valid && (direction < 0 ? count <= 1 : count >= MAX_QUANTITY);
    }
  }

  function open(productId: string, opener: HTMLElement, line?: ProductSelection) {
    const product = products.get(productId);
    if (!product) return;
    current = product;
    editing = line?.lineId;
    heading.textContent = product.name;
    description.textContent = product.description;
    if (price && product.priceCents !== undefined) price.textContent = formatMoney(product.priceCents);
    sold.hidden = product.available;
    if (form) form.hidden = !product.available;
    if (submit) submit.hidden = !product.available;
    back.hidden = !!submit && product.available;
    if (quantity) quantity.value = String(line?.quantity ?? 1);
    if (note) note.value = line?.note ?? '';
    showError('');
    if (image && placeholder) {
      const photo = product.photo;
      placeholder.hidden = !!photo && !photo.hidden;
      image.hidden = !placeholder.hidden;
      if (!image.hidden && photo) {
        image.alt = photo.alt;
        image.src = photo.getAttribute('src') ?? photo.src;
        image.srcset = photo.srcset;
        image.sizes = '(max-width: 560px) 90vw, 500px';
      } else {
        image.removeAttribute('src');
        image.removeAttribute('srcset');
      }
    }
    updateQuantity();
    openDialog(dialog, opener);
  }

  for (const button of root.querySelectorAll<HTMLButtonElement>('[data-open-product]')) {
    button.disabled = false;
    button.addEventListener('click', () => open(button.dataset['openProduct']!, button));
  }
  quantity?.addEventListener('input', () => { showError(''); updateQuantity(); });
  for (const step of steps) step.addEventListener('click', () => {
    if (!quantity) return;
    const count = quantity.validity.valid ? quantity.valueAsNumber : 1;
    const next = Math.min(MAX_QUANTITY, Math.max(1, count + Number(step.dataset['quantityStep'])));
    quantity.value = String(next);
    if (next === 1 || next === MAX_QUANTITY) quantity.focus({ preventScroll: true });
    showError('');
    updateQuantity();
  });

  form?.addEventListener('submit', event => {
    event.preventDefault();
    if (!current?.available || !quantity) return;
    if (!quantity.validity.valid) { quantity.focus(); return; }
    const selection: ProductSelection = { productId: current.id, quantity: quantity.valueAsNumber, note: note?.value.trim() ?? '' };
    if (editing) selection.lineId = editing;
    const accepted = root.dispatchEvent(new CustomEvent<ProductSelection>('menu:selection', { detail: selection, cancelable: true }));
    if (accepted) dialog.close();
    else showError('Revisa el límite de unidades en tu pedido.');
  });

  return { open };
}
