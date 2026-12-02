import { z } from 'zod';

export type TranslateFn = (key: string, vars?: Record<string, string | number>) => string;

const PHONE_PATTERN = /^\+?[0-9\s\-()]{7,30}$/;

export function buildWholesaleSchema(t: TranslateFn) {
  return z.object({
    contact_name: z
      .string()
      .min(2, t('validation.minLength', { min: 2 }))
      .max(150, t('validation.maxLength', { max: 150 })),
    company_name: z.string().max(200, t('validation.maxLength', { max: 200 })).optional(),
    phone: z
      .string()
      .min(7, t('validation.minLength', { min: 7 }))
      .max(30, t('validation.maxLength', { max: 30 }))
      .regex(PHONE_PATTERN, t('validation.phone')),
    email: z
      .string()
      .min(1, t('validation.required'))
      .email(t('validation.email'))
      .max(200, t('validation.maxLength', { max: 200 })),
    product_type: z
      .string()
      .min(1, t('validation.required'))
      .max(150, t('validation.maxLength', { max: 150 })),
    quantity: z
      .string()
      .min(1, t('validation.required'))
      .refine((value) => Number.isFinite(Number(value)) && Number(value) > 0, {
        message: t('validation.quantity'),
      })
      .refine((value) => Number(value) <= 10_000_000, {
        message: t('validation.maxLength', { max: 10_000_000 }),
      }),
    message: z.string().max(2000, t('validation.maxLength', { max: 2000 })).optional(),
  });
}

export function buildLogisticsSchema(t: TranslateFn) {
  return z.object({
    contact_name: z
      .string()
      .min(2, t('validation.minLength', { min: 2 }))
      .max(150, t('validation.maxLength', { max: 150 })),
    company_name: z.string().max(200, t('validation.maxLength', { max: 200 })).optional(),
    phone: z
      .string()
      .min(7, t('validation.minLength', { min: 7 }))
      .max(30, t('validation.maxLength', { max: 30 }))
      .regex(PHONE_PATTERN, t('validation.phone')),
    email: z
      .string()
      .min(1, t('validation.required'))
      .email(t('validation.email'))
      .max(200, t('validation.maxLength', { max: 200 })),
    cargo_description: z
      .string()
      .min(5, t('validation.minLength', { min: 5 }))
      .max(2000, t('validation.maxLength', { max: 2000 })),
    pickup_location: z
      .string()
      .min(3, t('validation.minLength', { min: 3 }))
      .max(300, t('validation.maxLength', { max: 300 })),
    destination: z
      .string()
      .min(3, t('validation.minLength', { min: 3 }))
      .max(300, t('validation.maxLength', { max: 300 })),
    extra_info: z.string().max(2000, t('validation.maxLength', { max: 2000 })).optional(),
  });
}

export function buildContactSchema(t: TranslateFn) {
  return z.object({
    name: z
      .string()
      .min(2, t('validation.minLength', { min: 2 }))
      .max(150, t('validation.maxLength', { max: 150 })),
    email: z
      .string()
      .min(1, t('validation.required'))
      .email(t('validation.email'))
      .max(200, t('validation.maxLength', { max: 200 })),
    phone: z.string().max(30, t('validation.maxLength', { max: 30 })).optional(),
    subject: z.string().max(200, t('validation.maxLength', { max: 200 })).optional(),
    message: z
      .string()
      .min(5, t('validation.minLength', { min: 5 }))
      .max(2000, t('validation.maxLength', { max: 2000 })),
  });
}

export function buildLoginSchema(t: TranslateFn) {
  return z.object({
    email: z
      .string()
      .min(1, t('validation.required'))
      .email(t('validation.email'))
      .max(200, t('validation.maxLength', { max: 200 })),
    password: z.string().min(1, t('validation.required')),
  });
}

export function buildUserSchema(t: TranslateFn) {
  return z.object({
    email: z
      .string()
      .min(1, t('validation.required'))
      .email(t('validation.email'))
      .max(200, t('validation.maxLength', { max: 200 })),
    full_name: z
      .string()
      .min(2, t('validation.minLength', { min: 2 }))
      .max(150, t('validation.maxLength', { max: 150 })),
    password: z.string().min(8, t('validation.passwordMin')),
    role: z.enum(['ADMIN', 'EDITOR']),
    is_active: z.boolean(),
  });
}

export function buildPasswordSchema(t: TranslateFn) {
  return z.object({
    current_password: z.string().min(1, t('validation.required')),
    new_password: z.string().min(8, t('validation.passwordMin')),
  });
}

const optionalCoordinate = (t: TranslateFn) =>
  z
    .string()
    .optional()
    .refine(
      (value) => value === undefined || value === '' || (Number.isFinite(Number(value)) && Number(value) >= -180 && Number(value) <= 180),
      { message: t('validation.invalidType') },
    );

export function buildStationSchema(t: TranslateFn) {
  return z.object({
    name: z
      .string()
      .min(2, t('validation.minLength', { min: 2 }))
      .max(150, t('validation.maxLength', { max: 150 })),
    address: z
      .string()
      .min(2, t('validation.minLength', { min: 2 }))
      .max(300, t('validation.maxLength', { max: 300 })),
    city: z
      .string()
      .min(1, t('validation.required'))
      .max(100, t('validation.maxLength', { max: 100 })),
    region: z
      .string()
      .min(1, t('validation.required'))
      .max(100, t('validation.maxLength', { max: 100 })),
    latitude: optionalCoordinate(t),
    longitude: optionalCoordinate(t),
    description: z.string().max(2000, t('validation.maxLength', { max: 2000 })).optional(),
    image_url: z.string().optional(),
    verification_status: z.enum(['VERIFIED', 'UNVERIFIED', 'PENDING']),
    is_published: z.boolean(),
  });
}

export function buildProductSchema(t: TranslateFn) {
  return z.object({
    name: z
      .string()
      .min(2, t('validation.minLength', { min: 2 }))
      .max(150, t('validation.maxLength', { max: 150 })),
    slug: z.string().max(150, t('validation.maxLength', { max: 150 })).optional(),
    category_id: z.string().optional(),
    description: z
      .string()
      .min(2, t('validation.minLength', { min: 2 }))
      .max(2000, t('validation.maxLength', { max: 2000 })),
    specs: z.string().max(4000, t('validation.maxLength', { max: 4000 })).optional(),
    image_url: z.string().optional(),
    is_published: z.boolean(),
  });
}

export function buildCategorySchema(t: TranslateFn) {
  return z.object({
    name: z
      .string()
      .min(2, t('validation.minLength', { min: 2 }))
      .max(100, t('validation.maxLength', { max: 100 })),
    slug: z.string().max(150, t('validation.maxLength', { max: 150 })).optional(),
    code: z
      .string()
      .min(2, t('validation.minLength', { min: 2 }))
      .max(50, t('validation.maxLength', { max: 50 })),
    description: z.string().max(1000, t('validation.maxLength', { max: 1000 })).optional(),
    sort_order: z.string().optional(),
  });
}

export function buildServiceSchema(t: TranslateFn) {
  return z.object({
    title: z
      .string()
      .min(2, t('validation.minLength', { min: 2 }))
      .max(150, t('validation.maxLength', { max: 150 })),
    slug: z.string().max(150, t('validation.maxLength', { max: 150 })).optional(),
    summary: z
      .string()
      .min(2, t('validation.minLength', { min: 2 }))
      .max(500, t('validation.maxLength', { max: 500 })),
    description: z
      .string()
      .min(2, t('validation.minLength', { min: 2 }))
      .max(4000, t('validation.maxLength', { max: 4000 })),
    cta_text: z.string().max(100, t('validation.maxLength', { max: 100 })).optional(),
    cta_url: z.string().max(300, t('validation.maxLength', { max: 300 })).optional(),
    image_url: z.string().optional(),
    sort_order: z.string().optional(),
    is_published: z.boolean(),
  });
}

export function buildNewsSchema(t: TranslateFn) {
  return z.object({
    title: z
      .string()
      .min(2, t('validation.minLength', { min: 2 }))
      .max(200, t('validation.maxLength', { max: 200 })),
    slug: z
      .string()
      .min(2, t('validation.minLength', { min: 2 }))
      .max(200, t('validation.maxLength', { max: 200 })),
    summary: z
      .string()
      .min(2, t('validation.minLength', { min: 2 }))
      .max(500, t('validation.maxLength', { max: 500 })),
    content: z
      .string()
      .min(2, t('validation.minLength', { min: 2 }))
      .max(20000, t('validation.maxLength', { max: 20000 })),
    image_url: z.string().optional(),
    published_at: z.string().optional(),
    is_published: z.boolean(),
  });
}

export function buildSettingsSchema(t: TranslateFn) {
  return z.object({
    company_name: z
      .string()
      .min(2, t('validation.minLength', { min: 2 }))
      .max(200, t('validation.maxLength', { max: 200 })),
    legal_name: z
      .string()
      .min(2, t('validation.minLength', { min: 2 }))
      .max(200, t('validation.maxLength', { max: 200 })),
    director: z.string().max(200, t('validation.maxLength', { max: 200 })),
    registration_date: z.string().max(20, t('validation.maxLength', { max: 20 })),
    main_activity: z.string().max(500, t('validation.maxLength', { max: 500 })),
    activities: z.string().max(4000, t('validation.maxLength', { max: 4000 })),
    mission: z.string().max(2000, t('validation.maxLength', { max: 2000 })),
    values: z.string().max(2000, t('validation.maxLength', { max: 2000 })),
    phone: z.string().max(30, t('validation.maxLength', { max: 30 })),
    email: z
      .string()
      .max(200, t('validation.maxLength', { max: 200 }))
      .refine((value) => value === '' || /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value), {
        message: t('validation.email'),
      }),
    address: z.string().max(300, t('validation.maxLength', { max: 300 })),
    working_hours: z.string().max(200, t('validation.maxLength', { max: 200 })),
    map_latitude: z.string().optional(),
    map_longitude: z.string().optional(),
    disclaimer: z.string().max(1000, t('validation.maxLength', { max: 1000 })),
  });
}

/** Parses the admin "specs" textarea (`Ключ: Значение` per line) into a record. */export function parseSpecs(text: string): Record<string, string> {
  const result: Record<string, string> = {};
  text
    .split('\n')
    .map((line) => line.trim())
    .filter(Boolean)
    .forEach((line) => {
      const separator = line.indexOf(':');
      if (separator === -1) {
        result[line] = '';
        return;
      }
      const key = line.slice(0, separator).trim();
      const value = line.slice(separator + 1).trim();
      if (key) result[key] = value;
    });
  return result;
}

/** Serialises a specs record back into the textarea format. */
export function stringifySpecs(specs: Record<string, string> | null | undefined): string {
  if (!specs) return '';
  return Object.entries(specs)
    .map(([key, value]) => `${key}: ${value}`)
    .join('\n');
}
