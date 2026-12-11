import type { ImageMetadata } from 'astro';
import { configFiles, parseConfigJson, validateClient } from './validate.ts';

const configs = import.meta.glob<string>('/src/clients/*/*.json', { eager: true, import: 'default', query: '?raw' });
const images = import.meta.glob<ImageMetadata>('/src/clients/*/images/*.{webp,jpeg,jpg,png,avif}', { eager: true, import: 'default' });
const root = '/src/clients/';

export function clientImage(slug: string, path?: string) {
  return path ? images[`${root}${slug}/${path}`] : undefined;
}

export function loadClients() {
  const slugs = new Set(Object.keys(configs).map(path => path.slice(root.length).split('/')[0]!));
  if (!slugs.size) throw new Error('No existen clientes con configuración en src/clients/.');
  return Array.from(slugs).sort().map(slug => {
    const source = Object.fromEntries(configFiles.map(file => [file, parseConfigJson(slug, file, configs[`${root}${slug}/${file}.json`])]));
    return validateClient(slug, source, path => !!clientImage(slug, path));
  });
}
