import { z } from 'zod';
import { phonePattern } from '../../integrations/whatsapp.ts';

export const slugPattern = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const text = z.string().trim().min(1);
const id = text.regex(slugPattern);
const image = text.regex(/^images\/[a-z0-9][a-z0-9._-]*\.(webp|jpeg|jpg|png|avif)$/, 'Usa una ruta local en minúsculas images/archivo.ext');
const color = text.regex(/^#[0-9a-f]{6}$/i, 'Usa un color hexadecimal de seis dígitos');
const opening = text.regex(/^(?:[01]\d|2[0-3]):[0-5]\d$/);
const closing = text.regex(/^(?:(?:[01]\d|2[0-3]):[0-5]\d|24:00)$/);
const interval = z.strictObject({ start: opening, end: closing }).refine(({ start, end }) => start !== end, {
  path: ['end'], message: 'La hora de cierre debe diferir de la apertura',
});
const httpsUrl = z.url({ protocol: /^https$/ }).refine(value => {
  const url = URL.parse(value);
  return !!url && !url.username && !url.password;
}, 'Usa HTTPS sin credenciales');
const palette = z.strictObject({
  background: color, surface: color, text: color, muted: color, accent: color, onAccent: color,
  border: color, success: color, error: color, soft: color, cover: color,
});
const ranked = { order: z.number().int().nonnegative(), enabled: z.boolean() };

export const schemas = {
  business: z.strictObject({
    slug: id, name: text.optional(), logo: image.optional(), cover: image.optional(),
    coverAlt: text.optional(), description: text.optional(), whatsapp: text.regex(phonePattern).optional(),
    address: text.optional(), mapUrl: httpsUrl.optional(),
    timeZone: text.refine(value => {
      try { new Intl.DateTimeFormat('es-EC', { timeZone: value }); return true; } catch { return false; }
    }, 'Zona horaria inválida'),
    currency: text.regex(/^[A-Z]{3}$/).refine(value => Intl.supportedValuesOf('currency').includes(value), 'Moneda ISO 4217 inválida'),
    locale: text.refine(value => {
      try { return Intl.NumberFormat.supportedLocalesOf(value).length > 0; } catch { return false; }
    }, 'Configuración regional inválida'),
    hours: z.array(z.array(interval)).length(7).optional(),
    demo: z.boolean().default(false),
  }),
  theme: z.strictObject({
    mode: z.enum(['light', 'dark']), palettes: z.strictObject({ light: palette, dark: palette }),
    layout: z.enum(['list', 'grid']), font: z.enum(['system', 'humanist']),
    radius: z.number().int().min(8).max(32), shadow: z.enum(['none', 'subtle']),
    cover: z.strictObject({ enabled: z.boolean(), position: z.enum(['center', 'top', 'right']) }),
  }),
  menu: z.strictObject({
    categories: z.array(z.strictObject({ id, name: text, image: image.optional(), ...ranked })),
    products: z.array(z.strictObject({
      id, categoryId: id, name: text, description: text, priceCents: z.number().int().min(0).max(10_000_000),
      image: image.optional(), imageAlt: text.optional(), available: z.boolean(), featured: z.boolean(), ...ranked,
    })),
    promotions: z.array(z.strictObject({
      productId: id, title: text.optional(), image: image.optional(), ...ranked,
    })),
  }),
  settings: z.strictObject({
    mode: z.enum(['informative', 'interactive']),
    search: z.boolean(), photos: z.boolean(), prices: z.boolean(), notes: z.boolean(),
    promotions: z.boolean(), promotionFormat: z.enum(['carousel', 'banner']),
    methods: z.strictObject({ delivery: z.boolean(), pickup: z.boolean(), table: z.boolean() }),
    hours: z.boolean(), location: z.boolean(), tableQr: z.boolean(), deliveryNotice: text,
  }),
};
