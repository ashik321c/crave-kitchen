// Hand-drawn style chalk doodles for the customer menu board. Original line drawings (stroke = currentColor).
import type { SVGProps } from 'react';

type P = SVGProps<SVGSVGElement> & { size?: number };
const base = (size = 48, p: P) => ({
  width: size, height: size, viewBox: '0 0 64 64', fill: 'none', stroke: 'currentColor', strokeWidth: 2.2,
  strokeLinecap: 'round' as const, strokeLinejoin: 'round' as const, 'aria-hidden': true, ...p,
});

/** Kerala-style glass of chai with steam */
export function TeaGlass({ size, ...p }: P) {
  return (
    <svg {...base(size, p)}>
      <path d="M20 22c1 12 2.2 24 3.6 33.5.2 1.4 1.4 2.4 2.8 2.4h11.3c1.4 0 2.6-1 2.8-2.4C42 46 43.2 34 44 22" />
      <path d="M19 22.2c8.5 1.1 17.5 1.1 26 0" />
      <path d="M21.6 31.5c7 1 13.8 1 20.8 0" />
      <path d="M24 37l1 15M40 37l-1 15M32 33v20" opacity=".35" />
      <path d="M27 17c-2-2.5 2-4.5 0-7.5M33 16c-2-2.5 2-5 0-8M39 17c-2-2.5 2-4.5 0-7.5" />
    </svg>
  );
}

/** Mandi pot (handi) with lid and steam */
export function MandiPot({ size, ...p }: P) {
  return (
    <svg {...base(size, p)}>
      <path d="M12 33c0 11 9 18.5 20 18.5S52 44 52 33" />
      <path d="M9.5 33h45" />
      <path d="M15 33c1.5-6 8.5-10 17-10s15.5 4 17 10" />
      <path d="M29 23c0-2.2 1.3-3.6 3-3.6s3 1.4 3 3.6" />
      <path d="M12 38c-3 .5-4.5 2-4.5 3.6M52 38c3 .5 4.5 2 4.5 3.6" />
      <path d="M22 16c-1.6-2.2 1.6-3.8 0-6.2M32 13.5c-1.6-2.2 1.6-4 0-6.5M42 16c-1.6-2.2 1.6-3.8 0-6.2" />
      <path d="M20 42c3 2 7 3 12 3" opacity=".4" />
    </svg>
  );
}

/** Grilled chicken leg */
export function Drumstick({ size, ...p }: P) {
  return (
    <svg {...base(size, p)}>
      <path d="M38.5 25.5c5.5-5.5 4.5-14-2.5-17s-15.5 1-19 9.5c-2.6 6.4-1 12 3.5 15.5" />
      <path d="M20.5 33.5c4.5 3.5 10 4 13.5.5l4.5-8.5" />
      <path d="M34 34l9.5 9.5" />
      <path d="M43.5 43.5c-2.6.4-3.6 3.6-1.6 5.4 1.6 1.4 4 .8 4.6-1 1.8.8 4.4-.2 4.6-2.4.2-2.6-2.8-3.8-4.6-2.4-.4-1.4-1.6-1.8-3-1.6z" />
      <path d="M24 17l3 3M29 13.5l3 3M22 24l3 3" opacity=".5" />
    </svg>
  );
}

/** Arabic hanging lantern */
export function Lantern({ size, ...p }: P) {
  return (
    <svg {...base(size, p)}>
      <path d="M32 3v7" />
      <path d="M28 10h8l2 4H26z" />
      <path d="M26 14c-5 4-8 9-8 15 0 9 6 15 14 18 8-3 14-9 14-18 0-6-3-11-8-15" />
      <path d="M32 14v33M25 18c-2 4-3 7.5-3 11 0 6 3 10 6 13M39 18c2 4 3 7.5 3 11 0 6-3 10-6 13" opacity=".55" />
      <path d="M27 47h10l-2 5h-6z" />
      <path d="M32 52v6" />
      <path d="M30 29c0-2 1-3.5 2-4.5 1 1 2 2.5 2 4.5s-1 3-2 3-2-1-2-3z" />
    </svg>
  );
}

/** Shawarma roll in paper */
export function Shawarma({ size, ...p }: P) {
  return (
    <svg {...base(size, p)}>
      <path d="M22 56l-9-31c6-4 14-6 22-5 4 .5 7.5 1.6 10.5 3.2" />
      <path d="M45.5 23.2C49 25 51 27.5 51 30l-14 26z" />
      <path d="M13 25c4 2.4 9 3.2 14 2.4 6-1 12-1 18.5-4.2" />
      <path d="M18 34l20-3M20 41l17-2.6M22 48l13-2" opacity=".5" />
      <path d="M20 22c1-4 4-7 8-8M34 13c3 0 6 2 8 5" />
      <path d="M26 15c1.5-2 4-2.5 6-1.5" opacity=".6" />
    </svg>
  );
}

/** Tall juice glass with straw and lemon */
export function Juice({ size, ...p }: P) {
  return (
    <svg {...base(size, p)}>
      <path d="M19 18l4 38c.2 1.2 1.2 2 2.4 2h13.2c1.2 0 2.2-.8 2.4-2l4-38z" />
      <path d="M20.5 28h23" />
      <path d="M36 18l6-13 5 1" />
      <circle cx="44" cy="18" r="6" />
      <path d="M44 12v12M38.5 15.5l11 5" opacity=".6" />
      <circle cx="28" cy="40" r="1.4" /><circle cx="35" cy="46" r="1.4" /><circle cx="30" cy="51" r="1.2" />
    </svg>
  );
}

/** Mojito glass with mint leaves */
export function Mojito({ size, ...p }: P) {
  return (
    <svg {...base(size, p)}>
      <path d="M17 20h30l-3 33c-.2 2.4-2.2 4-4.6 4H24.6c-2.4 0-4.4-1.6-4.6-4z" />
      <path d="M20 31c8 1.4 16 1.4 24 0" />
      <path d="M26 24c2-5 7-6.5 10-5-1 4-5 6.5-10 5z" />
      <path d="M33 21c3-3.5 8-3.5 10-1-2 3-6.5 3.6-10 1z" />
      <rect x="25" y="38" width="6" height="6" rx="1" transform="rotate(-12 28 41)" />
      <rect x="34" y="42" width="6" height="6" rx="1" transform="rotate(10 37 45)" />
      <path d="M38 20l5-14" />
    </svg>
  );
}

/** Kunafa / pudding dessert */
export function Dessert({ size, ...p }: P) {
  return (
    <svg {...base(size, p)}>
      <ellipse cx="32" cy="46" rx="22" ry="6" />
      <path d="M14 44c0-10 8-18 18-18s18 8 18 18" />
      <path d="M18 36c4 1.6 8 2.4 14 2.4s10-.8 14-2.4" opacity=".55" />
      <path d="M25 31l1.5 3M31 29l1 3.5M37 31l-1 3M42 34l-1.5 2.5M21 35l2 2" opacity=".7" />
      <path d="M32 26c-1.5-3 0-6 3-7.5" />
      <circle cx="36" cy="17.5" r="2.4" />
    </svg>
  );
}

/** Round flat bread (kuboos / porotta) */
export function Bread({ size, ...p }: P) {
  return (
    <svg {...base(size, p)}>
      <ellipse cx="32" cy="34" rx="24" ry="17" />
      <path d="M32 34c0-4 5-5.5 8-3s1.5 8-4 9.5-11-2-11-8 6-11.5 13-11 12 6 11 12" />
      <path d="M14 28l2 1M18 44l2-1M48 44l-2-1" opacity=".5" />
    </svg>
  );
}

/** Starter bowl (hummus with falafel) */
export function Bowl({ size, ...p }: P) {
  return (
    <svg {...base(size, p)}>
      <path d="M8 32h48c0 12-10 21-24 21S8 44 8 32z" />
      <path d="M22 53l-1 4h22l-1-4" />
      <circle cx="24" cy="26" r="5" /><circle cx="35" cy="24" r="5.5" /><circle cx="44" cy="28" r="4" />
      <path d="M14 38c4 3.5 10 5 18 5" opacity=".45" />
      <path d="M22 25l2 1M33 22l2 2M43 27l1 1" opacity=".6" />
    </svg>
  );
}

/** Arabic coffee pot (dallah) */
export function Dallah({ size, ...p }: P) {
  return (
    <svg {...base(size, p)}>
      <path d="M26 14h12l-2 6c6 4 9 11 9 19 0 7-3 13-7 16H26c-4-3-7-9-7-16 0-8 3-15 9-19z" />
      <path d="M32 6c2 0 3 1.5 3 3.5S34 14 32 14s-3-2.5-3-4.5S30 6 32 6z" />
      <path d="M45 34c4 0 7-3 7-7s-3-7-7-7" />
      <path d="M19 30c-5-2-9-6-11-12 3 0 6 2 9 5" />
      <path d="M23 40h18M24 46h16" opacity=".5" />
    </svg>
  );
}

/** Small hand-drawn sparkle */
export function Sparkle({ size = 18, ...p }: P) {
  return (
    <svg {...base(size, p)}>
      <path d="M32 6c1.5 12 6 18.5 20 26-14 7.5-18.5 14-20 26-1.5-12-6-18.5-20-26 14-7.5 18.5-14 20-26z" />
    </svg>
  );
}

/** Leaf sprig */
export function Leaf({ size = 28, ...p }: P) {
  return (
    <svg {...base(size, p)}>
      <path d="M10 54C22 42 34 30 54 10" />
      <path d="M20 44c-6-2-9-7-8-13 6 1 10 5 8 13zM30 34c-6-2-9-7-8-13 6 1 10 5 8 13zM40 24c-5-2-8-6-7-11 5 1 9 4 7 11z" />
      <path d="M24 40c6 1 11-1 14-6-6-2-11 0-14 6zM34 30c6 1 11-1 13-6-5-2-10 0-13 6z" />
    </svg>
  );
}

/** Wavy chalk underline */
export function Squiggle({ className = '' }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 200 12" preserveAspectRatio="none" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" aria-hidden="true">
      <path d="M3 7c12-5 22 5 34 0s22-5 34 0 22 5 34 0 22-5 34 0 22 5 34 0 18-4 24-1" />
    </svg>
  );
}

const BY_CAT: Record<string, (p: P) => React.JSX.Element> = {
  'Biriyani - Rice': MandiPot, 'Mandi - Rice': MandiPot, Alfaham: Drumstick, 'Fresh Juice': Juice,
  Chinese: Bowl, 'Veg Curry': Bowl, Breads: Bread, Tea: TeaGlass,
  'Mandi & Madfoon': MandiPot, 'Al Faham & Grills': Drumstick, 'Shawarma & Rolls': Shawarma, 'Arabic Starters': Bowl,
  'Breads & Rice': Bread, Desserts: Dessert, 'Juices & Shakes': Juice, Mojitos: Mojito, 'Tea & Drinks': TeaGlass,
};

/** Doodle for a menu category (falls back to the pot). */
export function CatDoodle({ cat, ...p }: P & { cat: string }) {
  const D = BY_CAT[cat] || MandiPot;
  return <D {...p} />;
}
