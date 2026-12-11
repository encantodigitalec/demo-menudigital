import { schemas, slugPattern } from './schema.ts';
import type { Client } from '../../types/menu.ts';

export type ConfigFile = keyof Client;
export const configFiles = ['business', 'theme', 'menu', 'settings'] as const;

export function parseConfigJson(slug: string, file: ConfigFile, content: string | undefined): unknown {
  if (content === undefined) throw new Error(`[${slug}/${file}.json] Falta el archivo.`);
  try { return JSON.parse(content); }
  catch (error) { throw new Error(`[${slug}/${file}.json] ${String(error)}`); }
}

export function validateClient(slug: string, source: Partial<Record<ConfigFile, unknown>>, imageExists: (path: string) => boolean): Client {
  function fail(file: ConfigFile, field: string, message: string): never {
    throw new Error(`[${slug}/${file}.json] ${field}: ${message}`);
  }

  function parse<K extends ConfigFile>(file: K): Client[K] {
    const result = schemas[file].safeParse(source[file]);
    if (!result.success) {
      const issues = result.error.issues.map(issue => `${issue.path.join('.') || '(archivo)'}: ${issue.message}`);
      fail(file, 'Configuración inválida', issues.join(' | '));
    }
    return result.data as Client[K];
  }

  const business = parse('business');
  const theme = parse('theme');
  const menu = parse('menu');
  const settings = parse('settings');

  if (!slugPattern.test(slug) || slug !== business.slug) fail('business', 'slug', 'Debe coincidir con el directorio del cliente.');
  if (settings.mode === 'interactive' && !settings.prices) fail('settings', 'prices', 'El modo interactivo requiere precios visibles.');
  if (settings.mode === 'interactive' && !Object.values(settings.methods).some(Boolean)) fail('settings', 'methods', 'Activa una modalidad de pedido.');
  if (settings.tableQr && (settings.mode !== 'interactive' || !settings.methods.table)) fail('settings', 'tableQr', 'Requiere modo interactivo y modalidad de mesa.');

  function checkImage(file: ConfigFile, field: string, path?: string) {
    if (path && !imageExists(path)) fail(file, field, `No se encuentra ${path}.`);
  }

  function checkIds<T>(entries: T[], field: string, getId: (entry: T) => string) {
    const ids = new Set<string>();
    entries.forEach((entry, index) => {
      const value = getId(entry);
      if (ids.has(value)) fail('menu', `${field}.${index}`, `ID duplicado: ${value}.`);
      ids.add(value);
    });
    return ids;
  }

  checkImage('business', 'logo', business.logo);
  checkImage('business', 'cover', business.cover);
  if (business.cover && !business.coverAlt) fail('business', 'coverAlt', 'Describe la portada.');
  const categoryIds = checkIds(menu.categories, 'categories', entry => entry.id);
  const productIds = checkIds(menu.products, 'products', entry => entry.id);
  checkIds(menu.promotions, 'promotions', entry => entry.productId);

  menu.categories.forEach((entry, index) => checkImage('menu', `categories.${index}.image`, entry.image));
  menu.products.forEach((entry, index) => {
    if (!categoryIds.has(entry.categoryId)) fail('menu', `products.${index}.categoryId`, 'Categoría inexistente.');
    checkImage('menu', `products.${index}.image`, entry.image);
    if (entry.image && !entry.imageAlt) fail('menu', `products.${index}.imageAlt`, 'Describe la foto.');
  });
  menu.promotions.forEach((entry, index) => {
    if (!productIds.has(entry.productId)) fail('menu', `promotions.${index}.productId`, 'Producto inexistente.');
    checkImage('menu', `promotions.${index}.image`, entry.image);
  });
  return { business, theme, menu, settings };
}
