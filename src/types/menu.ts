import type { z } from 'zod';
import type { schemas } from '../core/config/schema.ts';

export type Client = { [K in keyof typeof schemas]: z.infer<(typeof schemas)[K]> };
export type Business = Client['business'];
export type Product = Client['menu']['products'][number];
export type Category = Client['menu']['categories'][number];
export type Hours = NonNullable<Business['hours']>;
export type Settings = Client['settings'];
export type Method = keyof Settings['methods'];
