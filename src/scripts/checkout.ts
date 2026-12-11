import { methodIds, tableFromUrl, validateOrder, type OrderFields } from '../core/checkout/order.ts';
import { orderMessage, whatsappLink } from '../integrations/whatsapp.ts';
import type { Method } from '../types/menu.ts';
import type { initCart } from './cart.ts';
import { openDialog } from './dialog.ts';

export function initCheckout(root: HTMLElement, cart: ReturnType<typeof initCart>, money: (cents: number) => string) {
  const dialog = root.querySelector<HTMLDialogElement>('#checkout-dialog')!;
  const form = dialog.querySelector<HTMLFormElement>('#checkout-form')!;
  const heading = dialog.querySelector<HTMLElement>('[data-dialog-title]')!;
  const review = dialog.querySelector<HTMLElement>('[data-checkout-review]')!;
  const reviewButton = dialog.querySelector<HTMLButtonElement>('[data-review-order]')!;
  const methodError = form.querySelector<HTMLElement>('#checkout-method-error')!;
  const radio = Array.from(form.querySelectorAll<HTMLInputElement>('[name="method"]'));
  const conditional = form.querySelectorAll<HTMLElement>('[data-for-method]');
  const message = review.querySelector<HTMLTextAreaElement>('#order-message')!;
  const send = dialog.querySelector<HTMLAnchorElement>('[data-whatsapp]')!;
  const instructions = review.querySelector<HTMLElement>('[data-send-instructions]')!;
  const noWhatsApp = review.querySelector<HTMLElement>('[data-no-whatsapp]')!;
  const long = review.querySelector<HTMLElement>('[data-long-message]')!;
  const copy = review.querySelector<HTMLButtonElement>('[data-copy-order]')!;
  const copyStatus = review.querySelector<HTMLElement>('[data-copy-status]')!;
  const fields = ['name', 'address', 'reference', 'table', 'note'] as const;
  const subtotal = form.querySelector<HTMLElement>('[data-checkout-subtotal]')!;
  const table = radio.find(option => option.value === 'table');

  function input(field: keyof OrderFields) {
    return form.querySelector<HTMLInputElement | HTMLTextAreaElement>(`#checkout-${field}`);
  }
  function chosenMethod() {
    const value = radio.find(entry => entry.checked)?.value as Method | undefined;
    return value && methodIds.includes(value) ? value : undefined;
  }
  function showMethod() {
    const method = chosenMethod();
    for (const block of conditional) {
      block.hidden = block.dataset['forMethod'] !== method;
      for (const field of block.querySelectorAll<HTMLInputElement>('input')) field.disabled = block.hidden;
    }
  }
  function methodInvalid(invalid: boolean) {
    methodError.hidden = !invalid;
    for (const option of radio) {
      option.setAttribute('aria-invalid', String(invalid));
      if (invalid) option.setAttribute('aria-describedby', methodError.id);
      else option.removeAttribute('aria-describedby');
    }
  }
  function showFieldError(field: keyof OrderFields, error = '') {
    const control = input(field);
    if (!control) return;
    const target = form.querySelector<HTMLElement>(`#checkout-${field}-error`)!;
    target.hidden = !error;
    target.textContent = error;
    control.setAttribute('aria-invalid', String(!!error));
  }
  function goToReview(show: boolean) {
    form.hidden = show;
    review.hidden = !show;
    reviewButton.hidden = show;
    send.hidden = !show || !send.hasAttribute('href');
    copyStatus.hidden = true;
    heading.textContent = show ? 'Revisa tu pedido' : 'Datos del pedido';
    heading.focus({ preventScroll: true });
    const body = dialog.querySelector('.drawer__body')!;
    body.scrollTop = 0;
  }

  if (table && form.dataset['qr'] === 'true') {
    const prefill = tableFromUrl(window.location.search);
    if (prefill) {
      table.checked = true;
      input('table')!.value = prefill;
    }
  }

  for (const option of radio) option.addEventListener('change', () => {
    methodInvalid(false);
    for (const field of fields) showFieldError(field);
    showMethod();
  });
  for (const field of fields) input(field)?.addEventListener('input', () => showFieldError(field));
  showMethod();

  root.addEventListener('menu:continue', event => {
    const summary = cart.summarize();
    if (!summary.ready) return;
    subtotal.textContent = money(summary.subtotal);
    methodInvalid(false);
    for (const field of fields) showFieldError(field);
    goToReview(false);
    openDialog(dialog, (event as CustomEvent<HTMLElement>).detail);
  });

  dialog.querySelector('[data-back-checkout]')!.addEventListener('click', () => {
    if (!review.hidden) goToReview(false);
    else dialog.close();
  });

  form.addEventListener('submit', event => {
    event.preventDefault();
    const method = chosenMethod();
    if (!method) { methodInvalid(true); radio[0]?.focus(); return; }
    const values = Object.fromEntries(fields.map(field => [field, input(field)?.value ?? ''])) as unknown as OrderFields;
    const result = validateOrder(method, values);
    for (const field of fields) showFieldError(field, result.errors[field]);
    const invalid = fields.find(field => result.errors[field]);
    if (invalid) { input(invalid)?.focus(); return; }
    const summary = cart.summarize();
    if (!result.data || !summary.ready) return;
    const items = summary.lines.map(line => ({ name: line.product!.name, quantity: line.quantity, note: line.note, subtotal: line.subtotal }));
    message.value = orderMessage(result.data, items, summary.subtotal, money);

    const link = whatsappLink(form.dataset['phone'], message.value);
    if (link) send.href = link.url;
    else send.removeAttribute('href');
    instructions.hidden = !link;
    noWhatsApp.hidden = !!link;
    long.hidden = !link?.manual;
    copy.hidden = !!link && !link.manual;
    goToReview(true);
  });

  copy.addEventListener('click', async () => {
    try {
      await navigator.clipboard.writeText(message.value);
      copyStatus.textContent = 'Mensaje copiado.';
    } catch {
      message.focus();
      message.select();
      message.setSelectionRange(0, message.value.length);
      copyStatus.textContent = 'Mensaje seleccionado. Usa la opción Copiar de tu dispositivo.';
    }
    copyStatus.hidden = false;
  });
}
