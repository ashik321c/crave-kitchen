// Seeds restaurant config only (never demo bills). Safe to run on every deploy: it only fills what is missing.
import 'dotenv/config';
import crypto from 'node:crypto';
import bcrypt from 'bcryptjs';
import { PrismaClient } from '../src/generated/prisma/client';
import { PrismaPg } from '@prisma/adapter-pg';

const db = new PrismaClient({ adapter: new PrismaPg({ connectionString: process.env.DATABASE_URL!, max: 1 }) });

const MENU: [string, number, string, boolean, boolean?][] = [
  ['Paneer Tikka', 260, 'Starters', true], ['Hara Bhara Kebab', 210, 'Starters', true], ['Masala Papad', 70, 'Starters', true], ['Crispy Corn', 190, 'Starters', true],
  ['Chicken Tikka', 320, 'Starters', false], ['Tandoori Chicken (Half)', 340, 'Starters', false], ['Fish Amritsari', 360, 'Starters', false], ['Chicken 65', 290, 'Starters', false],
  ['Paneer Butter Masala', 290, 'Main Course', true], ['Dal Makhani', 240, 'Main Course', true], ['Kadai Paneer', 280, 'Main Course', true], ['Malai Kofta', 270, 'Main Course', true], ['Chana Masala', 210, 'Main Course', true],
  ['Butter Chicken', 360, 'Main Course', false], ['Chicken Chettinad', 340, 'Main Course', false], ['Mutton Rogan Josh', 420, 'Main Course', false], ['Prawn Malabar Curry', 440, 'Main Course', false, false],
  ['Tandoori Roti', 30, 'Breads', true], ['Butter Naan', 60, 'Breads', true], ['Garlic Naan', 70, 'Breads', true], ['Laccha Paratha', 65, 'Breads', true], ['Missi Roti', 50, 'Breads', true], ['Cheese Naan', 110, 'Breads', true],
  ['Steamed Rice', 120, 'Rice & Biryani', true], ['Jeera Rice', 150, 'Rice & Biryani', true], ['Veg Dum Biryani', 260, 'Rice & Biryani', true], ['Chicken Dum Biryani', 320, 'Rice & Biryani', false], ['Mutton Biryani', 390, 'Rice & Biryani', false], ['Egg Biryani', 260, 'Rice & Biryani', false],
  ['Veg Hakka Noodles', 210, 'Chinese', true], ['Chilli Paneer', 250, 'Chinese', true], ['Veg Manchurian', 220, 'Chinese', true], ['Chicken Fried Rice', 250, 'Chinese', false], ['Chilli Chicken', 290, 'Chinese', false], ['Chicken Schezwan Noodles', 260, 'Chinese', false],
  ['Gulab Jamun (2 pc)', 90, 'Desserts', true], ['Rasmalai', 120, 'Desserts', true], ['Gajar Halwa', 140, 'Desserts', true], ['Kulfi Falooda', 160, 'Desserts', true], ['Brownie with Ice Cream', 190, 'Desserts', true],
  ['Masala Chai', 50, 'Beverages', true], ['Filter Coffee', 70, 'Beverages', true], ['Sweet Lassi', 90, 'Beverages', true], ['Mango Lassi', 110, 'Beverages', true], ['Fresh Lime Soda', 80, 'Beverages', true], ['Cold Coffee', 140, 'Beverages', true], ['Mineral Water', 30, 'Beverages', true], ['Soft Drink', 60, 'Beverages', true],
];

async function main() {
  await db.setting.upsert({ where: { id: 1 }, update: {}, create: { id: 1, name: 'CREV KITCHEN' } });
  await db.counter.upsert({ where: { id: 'main' }, update: {}, create: { id: 'main' } });
  if ((await db.menuItem.count()) === 0) {
    await db.menuItem.createMany({ data: MENU.map(([name, price, cat, veg, avail], i) => ({ id: 'm' + (i + 1), name, price, cat, veg, avail: avail !== false, sort: i })) });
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
    if (!/^\d{4,6}$/.test(pin)) throw new Error('OWNER_PIN (4–6 digits) must be set to create the first Owner account.');
    await db.staff.create({ data: { name: 'Owner', role: 'manager', pinHash: await bcrypt.hash(pin, 10) } });
    console.log('Created Owner account (manager)');
  }
}

main().then(() => db.$disconnect()).catch(async (e) => { console.error(e.message || e); await db.$disconnect(); process.exit(1); });
