import type { Client, Product } from '../../types/menu.ts';

export function activeCatalog(menu: Client['menu']) {
  const productsByCategory = new Map<string, Product[]>();
  const products = new Map<string, Product>();
  for (const category of menu.categories.filter(entry => entry.enabled).sort((a, b) => a.order - b.order)) {
    const matches = menu.products.filter(entry => entry.enabled && entry.categoryId === category.id).sort((a, b) => a.order - b.order);
    if (!matches.length) continue;
    productsByCategory.set(category.id, matches);
    for (const product of matches) products.set(product.id, product);
  }
  const categories = menu.categories.filter(entry => productsByCategory.has(entry.id)).sort((a, b) => a.order - b.order);
  const promotions = menu.promotions.filter(entry => entry.enabled && products.get(entry.productId)?.available).sort((a, b) => a.order - b.order);
  return { categories, productsByCategory, products, promotions };
}

export function searchText(value: string) {
  return value.normalize('NFD').replace(/\p{Diacritic}/gu, '').toLowerCase().trim();
}
