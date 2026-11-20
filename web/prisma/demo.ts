// Demo menu (Arabian / Kuzhimandi style) shared by the seed (fresh databases), migration 0003 (existing databases)
// and the offline single-file app. Prices are whole rupees. Ids start at m101 so they never clash with the old menu.
export type SizeName = 'Quarter' | 'Half' | 'Full' | 'Small' | 'Medium' | 'Large';
export type Dish = { id: string; name: string; cat: string; veg: boolean; price: number; sizes?: { n: SizeName; p: number }[]; avail?: boolean };

const QHF = (q: number, h: number, f: number) => [{ n: 'Quarter' as const, p: q }, { n: 'Half' as const, p: h }, { n: 'Full' as const, p: f }];
const SML = (s: number, m: number, l: number) => [{ n: 'Small' as const, p: s }, { n: 'Medium' as const, p: m }, { n: 'Large' as const, p: l }];

export const CATS = ['Mandi & Madfoon', 'Al Faham & Grills', 'Shawarma & Rolls', 'Arabic Starters', 'Breads & Rice', 'Desserts', 'Juices & Shakes', 'Mojitos', 'Tea & Drinks'];

const RAW: Omit<Dish, 'id' | 'price'>[] = [
  { name: 'Chicken Kuzhimandi', cat: 'Mandi & Madfoon', veg: false, sizes: QHF(220, 420, 820) },
  { name: 'Al Faham Mandi', cat: 'Mandi & Madfoon', veg: false, sizes: QHF(240, 460, 880) },
  { name: 'Shawai Mandi', cat: 'Mandi & Madfoon', veg: false, sizes: QHF(240, 460, 880) },
  { name: 'Mutton Kuzhimandi', cat: 'Mandi & Madfoon', veg: false, sizes: QHF(380, 740, 1450) },
  { name: 'Beef Kuzhimandi', cat: 'Mandi & Madfoon', veg: false, sizes: QHF(300, 580, 1120) },
  { name: 'Chicken Madfoon', cat: 'Mandi & Madfoon', veg: false, sizes: QHF(250, 480, 920) },
  { name: 'Mutton Madfoon', cat: 'Mandi & Madfoon', veg: false, sizes: QHF(400, 780, 1500) },
  { name: 'Chicken Majboos', cat: 'Mandi & Madfoon', veg: false, sizes: QHF(230, 440, 840) },
  { name: 'Fish Mandi', cat: 'Mandi & Madfoon', veg: false, avail: false },
  { name: 'Al Faham Chicken', cat: 'Al Faham & Grills', veg: false, sizes: QHF(160, 300, 580) },
  { name: 'Peri Peri Al Faham', cat: 'Al Faham & Grills', veg: false, sizes: QHF(170, 320, 620) },
  { name: 'Shawai Chicken', cat: 'Al Faham & Grills', veg: false, sizes: QHF(160, 300, 580) },
  { name: 'Shish Tawook', cat: 'Al Faham & Grills', veg: false },
  { name: 'Mixed Grill Platter', cat: 'Al Faham & Grills', veg: false },
  { name: 'Chicken Shawarma Roll', cat: 'Shawarma & Rolls', veg: false },
  { name: 'Spicy Shawarma Roll', cat: 'Shawarma & Rolls', veg: false },
  { name: 'Chicken Shawarma Plate', cat: 'Shawarma & Rolls', veg: false },
  { name: 'Beef Shawarma Roll', cat: 'Shawarma & Rolls', veg: false },
  { name: 'Falafel Wrap', cat: 'Shawarma & Rolls', veg: true },
  { name: 'Hummus', cat: 'Arabic Starters', veg: true },
  { name: 'Mutabal', cat: 'Arabic Starters', veg: true },
  { name: 'Falafel (6 pc)', cat: 'Arabic Starters', veg: true },
  { name: 'Fattoush Salad', cat: 'Arabic Starters', veg: true },
  { name: 'Tabbouleh', cat: 'Arabic Starters', veg: true },
  { name: 'Lentil Soup (Shorba)', cat: 'Arabic Starters', veg: true },
  { name: 'Garlic Toum Dip', cat: 'Arabic Starters', veg: true },
  { name: 'Kuboos (2 pc)', cat: 'Breads & Rice', veg: true },
  { name: 'Kerala Porotta', cat: 'Breads & Rice', veg: true },
  { name: 'Mandi Rice', cat: 'Breads & Rice', veg: true },
  { name: 'Ghee Rice', cat: 'Breads & Rice', veg: true },
  { name: 'Kunafa', cat: 'Desserts', veg: true },
  { name: 'Umm Ali', cat: 'Desserts', veg: true },
  { name: 'Baklava (4 pc)', cat: 'Desserts', veg: true },
  { name: 'Mango Falooda', cat: 'Desserts', veg: true },
  { name: 'Lime Mint', cat: 'Juices & Shakes', veg: true, sizes: SML(60, 80, 100) },
  { name: 'Avocado Shake', cat: 'Juices & Shakes', veg: true, sizes: SML(140, 180, 220) },
  { name: 'Sharjah Shake', cat: 'Juices & Shakes', veg: true, sizes: SML(120, 150, 190) },
  { name: 'Fresh Orange Juice', cat: 'Juices & Shakes', veg: true, sizes: SML(100, 130, 160) },
  { name: 'Mango Shake', cat: 'Juices & Shakes', veg: true, sizes: SML(110, 140, 170) },
  { name: 'Classic Mojito', cat: 'Mojitos', veg: true, sizes: SML(110, 140, 170) },
  { name: 'Blue Curacao Mojito', cat: 'Mojitos', veg: true, sizes: SML(120, 150, 180) },
  { name: 'Passion Fruit Mojito', cat: 'Mojitos', veg: true, sizes: SML(120, 150, 180) },
  { name: 'Sulaimani', cat: 'Tea & Drinks', veg: true },
  { name: 'Arabic Coffee (Gahwa)', cat: 'Tea & Drinks', veg: true },
  { name: 'Masala Tea', cat: 'Tea & Drinks', veg: true },
  { name: 'Mineral Water', cat: 'Tea & Drinks', veg: true },
];

/** One-price dishes. */
const ONE: Record<string, number> = {
  'Fish Mandi': 340, 'Shish Tawook': 260, 'Mixed Grill Platter': 890,
  'Chicken Shawarma Roll': 120, 'Spicy Shawarma Roll': 130, 'Chicken Shawarma Plate': 220, 'Beef Shawarma Roll': 140, 'Falafel Wrap': 120,
  Hummus: 150, Mutabal: 160, 'Falafel (6 pc)': 170, 'Fattoush Salad': 160, Tabbouleh: 160, 'Lentil Soup (Shorba)': 120, 'Garlic Toum Dip': 30,
  'Kuboos (2 pc)': 20, 'Kerala Porotta': 25, 'Mandi Rice': 140, 'Ghee Rice': 150,
  Kunafa: 220, 'Umm Ali': 180, 'Baklava (4 pc)': 200, 'Mango Falooda': 170,
  Sulaimani: 30, 'Arabic Coffee (Gahwa)': 60, 'Masala Tea': 40, 'Mineral Water': 30,
};

export const MENU: Dish[] = RAW.map((d, i) => ({
  ...d,
  id: 'm' + (101 + i),
  price: d.sizes ? Math.min(...d.sizes.map((s) => s.p)) : ONE[d.name],
}));

for (const d of MENU) if (!Number.isInteger(d.price) || d.price <= 0) throw new Error('demo menu: missing price for ' + d.name);
