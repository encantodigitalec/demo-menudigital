import { methodLabels, type OrderData } from '../core/checkout/order.ts';

export const phonePattern = /^[1-9]\d{7,14}$/;
export const MAX_PREFILLED_URL = 1800;
interface OrderItem { name: string; quantity: number; note: string; subtotal: number }

export function orderMessage(order: OrderData, items: OrderItem[], subtotal: number, money: (cents: number) => string) {
  const lines = ['NUEVO PEDIDO', `Cliente: ${order.name}`, `Modalidad: ${methodLabels[order.method]}`];
  if (order.method === 'delivery') {
    lines.push(`Dirección: ${order.address}`);
    if (order.reference) lines.push(`Referencia: ${order.reference}`);
  }
  if (order.method === 'table') lines.push(`Mesa: ${order.table}`);
  lines.push('', 'DETALLE');
  for (const item of items) {
    lines.push(`${item.quantity} × ${item.name} — ${money(item.subtotal)}`);
    if (item.note) lines.push(`  Observación: ${item.note}`);
  }
  lines.push('', `Subtotal productos: ${money(subtotal)}`);
  if (order.method === 'delivery') lines.push('Envío: Por confirmar', 'Total final: Por confirmar');
  if (order.note) lines.push(`Observaciones generales: ${order.note}`);
  const time = { delivery: 'tiempo de entrega', pickup: 'hora de retiro', table: 'tiempo de atención' };
  lines.push('', `Por favor confirmar disponibilidad, valor final, forma de pago y ${time[order.method]}.`);
  return lines.join('\n');
}

export function whatsappLink(phone: string | undefined, message: string) {
  if (!phone || !phonePattern.test(phone)) return undefined;
  const base = `https://wa.me/${phone}`;
  let encoded: string;
  try { encoded = `${base}?text=${encodeURIComponent(message)}`; }
  catch { return { url: base, manual: true }; }
  return encoded.length > MAX_PREFILLED_URL ? { url: base, manual: true } : { url: encoded, manual: false };
}
