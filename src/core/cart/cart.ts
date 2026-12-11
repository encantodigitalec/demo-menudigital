import { MAX_CART_LINES, MAX_QUANTITY, PRODUCT_NOTE_LIMIT } from './limits.ts';

export interface CartLine { lineId: string; productId: string; quantity: number; note: string }
export interface CartState { lines: CartLine[]; prices: Record<string, number> }
export interface CartProduct { name: string; available: boolean; priceCents: number | undefined }
export type CartCatalog = ReadonlyMap<string, CartProduct>;
export type CartSelection = Omit<CartLine, 'lineId'> & { lineId?: string };
export const emptyCart = (): CartState => ({ lines: [], prices: {} });
export const cartKey = (slug: string) => `menus:v1:${slug}:cart`;

function savedPrice(state: CartState, productId: string) {
  return Object.hasOwn(state.prices, productId) ? state.prices[productId] : undefined;
}

function validQuantity(quantity: number) {
  return Number.isInteger(quantity) && quantity >= 1 && quantity <= MAX_QUANTITY;
}
function normalizeNote(note: string) { return note.trim().slice(0, PRODUCT_NOTE_LIMIT); }

export function selectItem(state: CartState, selection: CartSelection, catalog: CartCatalog): CartState | undefined {
  const product = catalog.get(selection.productId);
  const previous = selection.lineId ? state.lines.find(line => line.lineId === selection.lineId) : undefined;
  if (!product?.available || product.priceCents === undefined || !validQuantity(selection.quantity)) return;
  if (selection.lineId && previous?.productId !== selection.productId) return;

  const note = normalizeNote(selection.note);
  const match = state.lines.find(line => line !== previous && line.productId === selection.productId && line.note === note);
  const quantity = selection.quantity + (match?.quantity ?? 0);
  if (!validQuantity(quantity) || (!match && !previous && state.lines.length >= MAX_CART_LINES)) return;

  const replaced = match ?? previous;
  const usedIds = new Set(state.lines.map(line => line.lineId));
  let index = 1;
  while (!replaced && usedIds.has(`line-${index}`)) index++;
  const line: CartLine = { lineId: replaced?.lineId ?? `line-${index}`, productId: selection.productId, quantity, note };
  const lines = replaced
    ? state.lines.filter(entry => !match || entry !== previous).map(entry => entry === replaced ? line : entry)
    : [...state.lines, line];
  const price = savedPrice(state, selection.productId) ?? product.priceCents;
  return { lines, prices: { ...state.prices, [selection.productId]: price } };
}

export function removeItem(state: CartState, lineId: string): CartState {
  const lines = state.lines.filter(line => line.lineId !== lineId);
  const prices = Object.fromEntries(
    Object.entries(state.prices).filter(([productId]) => lines.some(line => line.productId === productId)),
  );
  return { lines, prices };
}

export function summarizeCart(state: CartState, catalog: CartCatalog) {
  const lines = state.lines.map(line => {
    const product = catalog.get(line.productId);
    const price = product?.priceCents;
    const available = !!product?.available && price !== undefined;
    const previous = savedPrice(state, line.productId);
    return {
      ...line, product, available,
      subtotal: available ? price * line.quantity : 0,
      priceChanged: available && previous !== undefined && previous !== price,
    };
  });
  const count = lines.reduce((total, line) => total + line.quantity, 0);
  const subtotal = lines.reduce((total, line) => total + line.subtotal, 0);
  const unavailable = lines.some(line => !line.available);
  const priceChanged = lines.some(line => line.priceChanged);
  return { lines, count, subtotal, unavailable, priceChanged, ready: count > 0 && !unavailable && !priceChanged };
}

export function acceptPrices(state: CartState, catalog: CartCatalog): CartState {
  const prices = new Map<string, number>();
  for (const { productId } of state.lines) {
    const price = catalog.get(productId)?.priceCents;
    if (price !== undefined) prices.set(productId, price);
  }
  return { lines: state.lines, prices: Object.fromEntries(prices) };
}

export function decodeCart(raw: string | null, slug: string): CartState {
  if (raw === null) return emptyCart();
  const data: unknown = JSON.parse(raw);
  if (typeof data !== 'object' || !data) throw new Error('Carrito inválido');
  const saved = data as { version?: unknown; slug?: unknown; lines?: unknown; prices?: unknown };
  if (saved.version !== 1 || saved.slug !== slug || !Array.isArray(saved.lines) || saved.lines.length > MAX_CART_LINES) {
    throw new Error('Formato de carrito inválido');
  }
  const lines: CartLine[] = [];
  const ids = new Set<string>();
  const keys = new Set<string>();
  for (const value of saved.lines as unknown[]) {
    if (!value || typeof value !== 'object') continue;
    const line = value as Partial<CartLine>;
    if (typeof line.lineId !== 'string' || !/^[\w-]{1,80}$/.test(line.lineId) || ids.has(line.lineId) ||
      typeof line.productId !== 'string' || !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(line.productId) ||
      typeof line.quantity !== 'number' || !validQuantity(line.quantity) || typeof line.note !== 'string') continue;
    const note = normalizeNote(line.note);
    const key = JSON.stringify([line.productId, note]);
    if (keys.has(key)) continue;
    ids.add(line.lineId);
    keys.add(key);
    lines.push({ lineId: line.lineId, productId: line.productId, quantity: line.quantity, note });
  }
  const prices = new Map<string, number>();
  if (saved.prices && typeof saved.prices === 'object') {
    for (const { productId } of lines) {
      const price = Object.hasOwn(saved.prices, productId) ? (saved.prices as Record<string, unknown>)[productId] : undefined;
      if (typeof price === 'number' && Number.isSafeInteger(price) && price >= 0 && price <= 10_000_000) prices.set(productId, price);
    }
  }
  return { lines, prices: Object.fromEntries(prices) };
}

export function encodeCart(state: CartState, slug: string) {
  return JSON.stringify({ version: 1, slug, ...state });
}
