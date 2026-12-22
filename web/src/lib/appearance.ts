export function appearance(s?: { brandFont: string; brandColor: string; logo: string } | null) {
  return { font: s?.brandFont ?? 'default', color: s?.brandColor ?? '#1d5a3b', logo: s?.logo ?? '' };
}
