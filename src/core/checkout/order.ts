import type { Method } from '../../types/menu.ts';
import { GENERAL_NOTE_LIMIT } from '../cart/limits.ts';

export const methodLabels = { delivery: 'Domicilio', pickup: 'Retiro', table: 'Mesa' } satisfies Record<Method, string>;
export const methodIds = ['delivery', 'pickup', 'table'] as const;
export const tablePattern = /^[A-Za-z0-9][A-Za-z0-9-]{0,9}$/;
export const nameLimit = 80;
export const addressLimit = 200;
export const referenceLimit = 120;
const tableLimit = 10;
export { tableLimit };

export interface OrderFields { name: string; address: string; reference: string; table: string; note: string }
export type OrderData = { name: string; note: string } & (
  | { method: 'delivery'; address: string; reference: string }
  | { method: 'pickup' }
  | { method: 'table'; table: string }
);

export function tableFromUrl(query: string) {
  const parameter = new URLSearchParams(query).get('mesa');
  return parameter && tablePattern.test(parameter) ? parameter : undefined;
}

export function validateOrder(method: Method, input: OrderFields): { errors: Partial<Record<keyof OrderFields, string>>; data?: OrderData } {
  const name = input.name.trim();
  const note = input.note.trim().slice(0, GENERAL_NOTE_LIMIT);
  const errors: Partial<Record<keyof OrderFields, string>> = {};
  if (!name || name.length > nameLimit) errors.name = `Ingresa tu nombre (máximo ${nameLimit} caracteres).`;
  if (method === 'delivery') {
    const address = input.address.trim();
    const reference = input.reference.trim().slice(0, referenceLimit);
    if (!address || address.length > addressLimit) errors.address = `Ingresa la dirección (máximo ${addressLimit} caracteres).`;
    return Object.keys(errors).length ? { errors } : { errors, data: { method, name, address, reference, note } };
  }
  if (method === 'table') {
    const table = input.table.trim();
    if (!tablePattern.test(table)) errors.table = 'Ingresa un número o código de hasta 10 letras, números o guiones.';
    return Object.keys(errors).length ? { errors } : { errors, data: { method, name, table, note } };
  }
  return Object.keys(errors).length ? { errors } : { errors, data: { method, name, note } };
}
