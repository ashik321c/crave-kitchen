type Line = { mid: string; size: string; qty: number; note: string };
type Dish = { avail: boolean; sizes: { n: string }[] };

export function readDraft(raw: string | null, menu: ReadonlyMap<string,Dish>) {
  const empty = { lines: [] as Line[], removed: false };
  if (!raw) return empty;
  try {
    const saved = JSON.parse(raw);
    if (!Number.isFinite(saved?.expires) || saved.expires <= Date.now() || !Array.isArray(saved.lines)) return empty;
    const lines: Line[] = saved.lines.slice(0, 40).filter((l: Line) => {
      const dish = menu.get(l?.mid);
      return dish?.avail && Number.isInteger(l.qty) && l.qty > 0 && l.qty <= 20 &&
        typeof l.note === 'string' && l.note.length <= 80 &&
        (dish.sizes.length ? dish.sizes.some(s => s.n === l.size) : l.size === '');
    });
    return { lines, removed: lines.length !== saved.lines.length };
  } catch { return empty; }
}
