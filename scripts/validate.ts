import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { configFiles, parseConfigJson, validateClient } from '../src/core/config/validate.ts';

try {
  const root = new URL('../src/clients/', import.meta.url);
  const clients = readdirSync(root, { withFileTypes: true }).filter(entry => entry.isDirectory());
  if (!clients.length) throw new Error('No existen clientes en src/clients/.');

  for (const { name } of clients) {
    const directory = new URL(`${name}/`, root);
    const source = Object.fromEntries(configFiles.map(file => {
      const path = new URL(`${file}.json`, directory);
      return [file, parseConfigJson(name, file, existsSync(path) ? readFileSync(path, 'utf8') : undefined)];
    }));
    validateClient(name, source, path => {
      const file = new URL(path, directory);
      return existsSync(file) && statSync(file).isFile();
    });
    console.log(`Configuración válida: ${name}`);
  }
} catch (error) {
  console.error(error instanceof Error ? error.message : String(error));
  process.exitCode = 1;
}
