// Seeds restaurant config only (never demo bills). Safe to run on every deploy: it only fills what is missing.
import 'dotenv/config';
import crypto from 'node:crypto';
import bcrypt from 'bcryptjs';
import { PrismaClient } from '../src/generated/prisma/client';
import { PrismaPg } from '@prisma/adapter-pg';
import { pgConfig } from '../src/lib/pgssl';
import fs from 'node:fs';
import path from 'node:path';
import { MENU } from './demo';

const db = new PrismaClient({ adapter: new PrismaPg(pgConfig((process.env.SUPABASE_DIRECT_URL || process.env.SB2_POSTGRES_URL_NON_POOLING || process.env.SB_POSTGRES_URL_NON_POOLING || process.env.SUPABASE_DATABASE_URL || process.env.DATABASE_URL)!, { max: 1 })) });


async function main() {
  await db.setting.upsert({ where: { id: 1 }, update: {}, create: { id: 1, name: 'CRAVE KITCHEN' } });
  await db.counter.upsert({ where: { id: 'main' }, update: {}, create: { id: 'main' } });
  if ((await db.menuItem.count()) === 0) {
    const photo = (id: string) => (fs.existsSync(path.join(process.cwd(), 'public/dishes', id + '.jpg')) ? `/dishes/${id}.jpg` : '');
    await db.menuItem.createMany({ data: MENU.map((d, i) => ({ id: d.id, name: d.name, price: d.price, cat: d.cat, veg: d.veg, serveDirect: d.name === "Mineral Water", avail: d.avail !== false, sort: i, photo: photo(d.id), sizes: d.sizes ?? undefined })) });
    console.log('Seeded', MENU.length, 'dishes');
  }
  if ((await db.diningTable.count()) === 0) {
    const tables: { id: string; name: string; zone: string; seats: number }[] = [];
    for (let i = 1; i <= 8; i++) tables.push({ id: 'A' + i, name: 'A' + i, zone: 'Hall A', seats: 4 });
    for (let i = 1; i <= 4; i++) tables.push({ id: 'B' + i, name: 'B' + i, zone: 'Hall B', seats: 2 });
    for (let i = 1; i <= 2; i++) tables.push({ id: 'G' + i, name: 'G' + i, zone: 'Garden', seats: 6 });
    await db.diningTable.createMany({ data: tables.map((t, i) => ({ ...t, sort: i, token: crypto.randomBytes(9).toString('base64url') })) });
    console.log('Seeded', tables.length, 'tables');
  }
  if ((await db.staff.count()) === 0) {
    const pin = process.env.OWNER_PIN || '';
    if (!/^\d{4}$/.test(pin)) throw new Error('OWNER_PIN (4 digits) must be set to create the first Owner account.');
    await db.staff.create({ data: { name: 'Owner', role: 'manager', pinHash: await bcrypt.hash(pin, 10) } });
    console.log('Created Owner account (manager)');
  }
}

main().then(() => db.$disconnect()).catch(async (e) => { console.error(e.message || e); await db.$disconnect(); process.exit(1); });
