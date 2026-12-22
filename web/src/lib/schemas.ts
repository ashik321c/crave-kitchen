import { z } from 'zod';

const note = z.string().max(80).optional().default('');
export const SIZE_NAMES = ['Quarter', 'Half', 'Full', 'Small', 'Medium', 'Large'] as const;
const FAMILY: Record<string, number> = { Quarter: 0, Half: 0, Full: 0, Small: 1, Medium: 1, Large: 1 };
const size = z.enum(['', ...SIZE_NAMES]).optional().default('');
export const lineSchema = z.object({ mid: z.string().min(1).max(40), qty: z.number().int().min(1).max(99), note, size });
const sizesSchema = z.array(z.object({ n: z.enum(SIZE_NAMES), p: z.number().int().min(1).max(100000) })).max(3)
  .refine((a) => new Set(a.map((x) => x.n)).size === a.length, 'Each size can be used once')
  .refine((a) => new Set(a.map((x) => FAMILY[x.n])).size <= 1, 'Use either Quarter/Half/Full or Small/Medium/Large, not both');
export const linesSchema = z.array(lineSchema).min(1).max(40);

export const createOrderSchema = z.object({
  type: z.enum(['dine', 'take', 'del']),
  tableId: z.string().max(20).nullable().optional(),
  customer: z.string().max(60).optional().default(''),
  phone: z.string().max(20).regex(/^[0-9+\s-]*$/, 'digits only').optional().default(''),
  items: linesSchema,
  discType: z.enum(['pct', 'flat']).optional().default('pct'),
  discVal: z.number().min(0).max(100000).optional().default(0),
}).refine((v) => !(v.discType === 'pct' && v.discVal > 100), { message: 'Discount % must be 0–100', path: ['discVal'] })
  .refine((v) => v.type !== 'del' || v.phone.replace(/\D/g, '').length >= 10, { message: 'Delivery needs a 10-digit phone number', path: ['phone'] });

export const opSchema = z.discriminatedUnion('op', [
  z.object({ op: z.literal('ks'), ks: z.enum(['preparing', 'ready', 'served']) }),
  z.object({ op: z.literal('done'), index: z.number().int().min(0).max(200), done: z.boolean() }),
  z.object({ op: z.literal('settle'), expectedTotal: z.number().int().nonnegative(), expectedKot: z.number().int().positive(), method: z.enum(['Cash', 'Card', 'UPI']) }),
  z.object({ op: z.literal('cancel') }),
]);

export const reviewSchema = z.object({ decision: z.enum(['accept', 'reject']) });
export const addItemsSchema = z.object({ items: linesSchema });
export const loginSchema = z.object({ staffId: z.string().min(1).max(40), pin: z.string().regex(/^\d{4,6}$/, '4–6 digits') });

export const configSchema = z.object({
  settings: z.object({
    name: z.string().trim().min(1).max(60),
    address: z.string().max(140).default(''),
    phone: z.string().max(30).default(''),
    gstin: z.string().max(20).default(''),
    gstRate: z.number().min(0).max(28),
    currency: z.string().min(1).max(4),
    requireApproval: z.boolean().optional(),
  }),
  menu: z.array(z.object({
    id: z.string().regex(/^m\d{1,5}$/),
    name: z.string().trim().min(1).max(60),
    price: z.number().int().min(1).max(100000),
    cat: z.string().min(1).max(30),
    veg: z.boolean(),
    sizes: sizesSchema.optional().nullable(),
  })).max(500),
});

export const availSchema = z.object({ avail: z.boolean() });
export const staffCreateSchema = z.object({ name: z.string().trim().min(1).max(40), role: z.enum(['waiter', 'kitchen', 'cashier', 'manager']), pin: z.string().regex(/^\d{4,6}$/, '4–6 digits') });
export const staffPatchSchema = z.object({ name: z.string().trim().min(1).max(40).optional(), role: z.enum(['waiter', 'kitchen', 'cashier', 'manager']).optional(), pin: z.string().regex(/^\d{4,6}$/).optional(), active: z.boolean().optional() });
export const publicOrderSchema = z.object({ token: z.string().min(8).max(40), items: z.array(lineSchema.extend({ qty: z.number().int().min(1).max(20) })).min(1).max(30), name: z.string().max(40).optional().default('') });
const phone10 = z.string().max(20).transform((v) => v.replace(/[\s-]/g, '').replace(/^(\+91|0)/, '')).refine((v) => /^[6-9]\d{9}$/.test(v), 'Enter a 10-digit mobile number');
export const takeawaySchema = z.object({
  items: z.array(lineSchema.extend({ qty: z.number().int().min(1).max(20) })).min(1).max(30),
  name: z.string().trim().min(2, 'Enter your name').max(40),
  phone: phone10,
});
export const photoSchema = z.object({ data: z.string().max(560_000) });
export const eraseSchema = z.object({ confirm: z.literal('ERASE') });
