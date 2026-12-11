import { existsSync } from 'node:fs';
import { mkdir, writeFile } from 'node:fs/promises';
import { basename, resolve } from 'node:path';
import { parseArgs } from 'node:util';
import QRCode from 'qrcode';
import { slugPattern } from '../src/core/config/schema.ts';
import { tablePattern } from '../src/core/checkout/order.ts';

const usage = 'npm run qr -- <URL-del-menú> [--out qr-output] [--mesa 05] [--mesa A-2]';

async function main() {
  const { values, positionals } = parseArgs({
    allowPositionals: true,
    options: {
      out: { type: 'string', default: 'qr-output' },
      mesa: { type: 'string', multiple: true, default: [] },
      help: { type: 'boolean' },
    },
  });
  if (values.help) { console.log(usage); return; }
  if (positionals.length !== 1) throw new Error('Indica una URL de menú.');
  const url = new URL(positionals[0]);
  const local = ['localhost', '127.0.0.1', '[::1]'].includes(url.hostname);
  if (!(url.protocol === 'https:' || (url.protocol === 'http:' && local)) || url.username || url.password || url.search || url.hash) {
    throw new Error('Usa una URL HTTPS sin credenciales, parámetros ni fragmento. HTTP solo está permitido en la máquina local.');
  }
  if (!url.pathname.endsWith('/')) url.pathname += '/';
  const slug = basename(url.pathname);
  if (!slugPattern.test(slug)) throw new Error('La URL debe terminar en el slug del negocio.');
  if (values.mesa.some(code => !tablePattern.test(code))) throw new Error('El código de mesa debe tener de 1 a 10 letras, números o guiones y empezar con letra o número.');
  const tables = [...new Set(values.mesa)];
  if (new Set(tables.map(code => code.toLowerCase())).size !== tables.length) {
    throw new Error('Usa códigos de mesa que produzcan nombres de archivo distintos en cualquier sistema.');
  }

  const output = resolve(values.out);
  const targets = [{ file: resolve(output, `${slug}.svg`), url }];
  for (const code of tables) {
    const tableUrl = new URL(url);
    tableUrl.searchParams.set('mesa', code);
    targets.push({ file: resolve(output, `${slug}-mesa-${code}.svg`), url: tableUrl });
  }
  const existing = targets.find(target => existsSync(target.file));
  if (existing) throw new Error(`El archivo ya existe: ${existing.file}`);
  await mkdir(output, { recursive: true });
  for (const target of targets) {
    const svg = await QRCode.toString(target.url.href, { type: 'svg', errorCorrectionLevel: 'M', margin: 4 });
    await writeFile(target.file, svg, { encoding: 'utf8', flag: 'wx' });
    console.log(`${target.file} → ${target.url.href}`);
  }
}

main().catch(error => {
  console.error(error instanceof Error ? error.message : String(error));
  console.error(usage);
  process.exitCode = 1;
});
